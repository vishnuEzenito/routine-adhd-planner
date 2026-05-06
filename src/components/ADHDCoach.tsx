import { useState } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { Brain, Sparkles, Send, Lightbulb, RefreshCw, Clock } from 'lucide-react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { toast } from 'sonner';
import { motion } from 'motion/react';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export default function ADHDCoach() {
  const [advice, setAdvice] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateAdvice = async () => {
    setIsGenerating(true);
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `
        You are an expert ADHD Coach focusing on executive function and time management. 
        A user is building a routine based on their habits. 
        Based on ADHD management principles (specifically oriented around time-boxing, reducing overwhelm, and building transition buffers), 
        provide 3-4 actionable tips for a daily schedule.
        
        Keep it brief, encouraging, and focused on "one thing at a time".
        Use the following structure:
        - A small encouragement.
        - 3 specific tips with headings.
        - One "low energy" alternative for when things get overwhelming.
      `;
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      setAdvice(response.text());
    } catch (error) {
      toast.error('Failed to get advice from Gemini');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="border border-primary/10 shadow-xl bg-white rounded-[2rem] overflow-hidden">
        <div className="bg-[#6C5CE7]/5 p-12 text-center border-b border-border">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-white shadow-xl shadow-primary/20 rotate-3">
            <Sparkles size={40} />
          </div>
          <h2 className="text-4xl font-bold tracking-tight text-[#1E272E]">ADHD AI Insights</h2>
          <p className="max-w-md mx-auto mt-4 text-lg text-secondary font-medium">
            Strategic adjustments based on your habits and executive function needs.
          </p>
        </div>
        
        <CardContent className="p-8 lg:p-12 flex flex-col items-center gap-8">
          {!advice && !isGenerating && (
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
              {[
                { title: "Time Boxing", detail: "Protect focus by dedicating specific slots.", icon: <Clock size={16} /> },
                { title: "Transitions", detail: "Plan 15min gaps between tasks.", icon: <RefreshCw size={16} /> },
                { title: "Dopamine", detail: "Mix boring tasks with interests.", icon: <Sparkles size={16} /> },
                { title: "Overwhelm", detail: "If stuck, do the smallest 2-minute step.", icon: <Brain size={16} /> }
              ].map((pill, i) => (
                <div key={i} className="p-6 rounded-2xl bg-gray-50 border border-border flex items-start gap-4 hover:bg-white hover:shadow-md transition-all">
                  <div className="p-2 bg-white rounded-lg shadow-sm text-primary">{pill.icon}</div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground mb-1">{pill.title}</h4>
                    <p className="text-xs text-secondary leading-relaxed">{pill.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Button 
            size="lg" 
            onClick={generateAdvice} 
            disabled={isGenerating}
            className="rounded-2xl px-10 py-8 h-auto text-xl shadow-xl shadow-primary/20 hover:shadow-primary/30 transition-all font-bold bg-primary hover:scale-105 active:scale-95"
          >
            {isGenerating ? (
              <RefreshCw className="mr-3 h-6 w-6 animate-spin" />
            ) : (
              <Brain className="mr-3 h-6 w-6" />
            )}
            {advice ? 'Refresh Strategy' : 'Get My Daily Strategy'}
          </Button>

          {advice && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full"
            >
              <div className="p-8 rounded-[2rem] bg-gray-50/50 border border-border shadow-inner">
                <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-[0.2em] mb-6">
                  <Lightbulb size={16} />
                  <span>Coach Guidance</span>
                </div>
                <ScrollArea className="h-[450px] pr-4">
                  <div className="prose prose-slate max-w-none prose-p:leading-loose prose-p:text-lg prose-headings:tracking-tight prose-headings:font-bold">
                    <div className="whitespace-pre-wrap text-[#2D3436] font-medium leading-[1.8]">
                      {advice}
                    </div>
                  </div>
                </ScrollArea>
                
                <div className="mt-8 pt-6 border-t border-border flex items-center justify-between">
                  <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest">
                    Framework-Aligned Insight
                  </p>
                  <Button variant="outline" size="sm" className="rounded-xl border-border bg-white text-xs font-bold text-secondary">
                    <Send size={14} className="mr-2" />
                    Export to Tracker
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
