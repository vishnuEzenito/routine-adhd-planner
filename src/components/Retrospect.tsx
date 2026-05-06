import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import { Star, MessageSquare, Save, Trash2, Trophy, Zap, CloudOff, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'motion/react';

export default function Retrospect() {
  const [mood, setMood] = useState<number | null>(null);
  const [reflection, setReflection] = useState('');
  const [didWell, setDidWell] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!mood && !reflection) {
      toast.error('Please add some thoughts or a mood rating.');
      return;
    }
    
    setIsSaving(true);
    // Simulate saving to sheet for now, as we'd need a specific column structure
    setTimeout(() => {
      setIsSaving(false);
      toast.success('Retrospection saved! Great job reflecting.');
      setMood(null);
      setReflection('');
      setDidWell([]);
    }, 1000);
  };

  const toggleDidWell = (item: string) => {
    setDidWell(prev => 
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-12 pb-24">
      <div className="text-center space-y-3">
        <h2 className="text-4xl font-bold tracking-tight text-[#1E272E]">Daily Retrospect</h2>
        <p className="text-lg text-secondary font-medium">Review your day to refine tomorrow's framework.</p>
      </div>

      <div className="grid gap-8">
        <Card className="border border-border shadow-sm bg-white rounded-[2rem] overflow-hidden">
          <CardHeader className="p-8 lg:p-10 border-b border-border bg-gray-50/50">
            <CardTitle className="text-xl font-bold">How was your focus energy?</CardTitle>
            <CardDescription className="text-sm font-medium">Rate the quality of your executive function today.</CardDescription>
          </CardHeader>
          <CardContent className="p-10 lg:p-12">
            <div className="flex justify-between items-center max-w-md mx-auto">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setMood(star)}
                  className={`group transition-all p-4 rounded-[1.5rem] flex flex-col items-center gap-3
                    ${mood === star ? 'bg-primary/10 text-primary scale-110 shadow-inner' : 'text-slate-200 hover:text-primary/40 hover:bg-gray-50'}`}
                >
                  <Star size={40} fill={mood && mood >= star ? "currentColor" : "none"} strokeWidth={1.5} />
                  <span className={`text-[10px] font-bold uppercase tracking-widest transition-opacity ${mood === star ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                    {star === 1 ? 'Taxed' : star === 3 ? 'Balanced' : star === 5 ? 'Flow' : ''}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="border border-border shadow-sm bg-white rounded-[2rem] overflow-hidden">
            <CardHeader className="p-8 border-b border-border bg-gray-50/50">
              <CardTitle className="text-lg font-bold">Key Wins</CardTitle>
            </CardHeader>
            <CardContent className="p-8 grid gap-3">
               {[
                 { id: 'timebox', icon: <Trophy size={16} />, label: 'Stayed in Timeboxes' },
                 { id: 'start', icon: <Zap size={16} />, label: 'Easier Initialization' },
                 { id: 'transition', icon: <MessageSquare size={16} />, label: 'Smooth Transitions' },
                 { id: 'rest', icon: <CloudOff size={16} />, label: 'Intentional Rest' },
               ].map((item) => (
                 <div 
                  key={item.id}
                  onClick={() => toggleDidWell(item.id)}
                  className={`flex items-center gap-4 p-5 rounded-2xl border-2 transition-all cursor-pointer
                    ${didWell.includes(item.id) 
                      ? 'border-primary bg-primary/5 text-primary shadow-sm' 
                      : 'border-border bg-transparent hover:border-border/80 text-secondary'}`}
                 >
                   <div className={`${didWell.includes(item.id) ? 'text-primary' : 'text-muted-foreground'}`}>{item.icon}</div>
                   <span className="text-sm font-bold">{item.label}</span>
                 </div>
               ))}
            </CardContent>
          </Card>

          <Card className="border border-border shadow-sm bg-white rounded-[2rem] overflow-hidden flex flex-col">
            <CardHeader className="p-8 border-b border-border bg-gray-50/50">
              <CardTitle className="text-lg font-bold">Tomorrow's Pivot</CardTitle>
            </CardHeader>
            <CardContent className="p-8 flex-1 flex flex-col gap-6">
              <Textarea 
                placeholder="What one small change would make tomorrow feel smoother?"
                value={reflection}
                onChange={(e) => setReflection(e.target.value)}
                className="flex-1 rounded-2xl border-border bg-gray-50/30 p-6 resize-none focus:bg-white transition-all text-sm font-medium leading-relaxed min-h-[200px]"
              />
              <Button 
                onClick={handleSave} 
                disabled={isSaving}
                className="w-full rounded-2xl py-6 h-auto text-base font-bold shadow-xl shadow-primary/20 bg-primary hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                {isSaving ? (
                  <RefreshCw size={18} className="mr-2 animate-spin" />
                ) : (
                  <Save size={18} className="mr-2" />
                )}
                {isSaving ? 'Logging Review...' : 'Save Retrospect'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
