import { useEffect, useState } from 'react';
import { googleApi } from './lib/google-api';
import { Button } from './components/ui/button';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import { Layout, Calendar, Brain, LogOut, History } from 'lucide-react';
import GanttPlanner from './components/GanttPlanner';
import DailyTracker from './components/DailyTracker';
import ADHDCoach from './components/ADHDCoach';
import Retrospect from './components/Retrospect';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [activeTab, setActiveTab ] = useState('tracker');

  useEffect(() => {
    checkAuth();
    
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        setIsAuthenticated(true);
        toast.success('Successfully connected to Google!');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const checkAuth = async () => {
    try {
      const { isAuthenticated } = await googleApi.getStatus();
      setIsAuthenticated(isAuthenticated);
    } catch (error) {
      setIsAuthenticated(false);
    }
  };

  const handleLogin = async () => {
    try {
      const { url } = await googleApi.getAuthUrl();
      window.open(url, 'oauth_popup', 'width=600,height=700');
    } catch (error) {
      toast.error('Failed to start login flow');
    }
  };

  const handleLogout = async () => {
    await googleApi.logout();
    setIsAuthenticated(false);
    toast.info('Logged out');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <header className="h-16 px-6 lg:px-8 flex items-center justify-between border-b border-border bg-white sticky top-0 z-50">
        <div className="flex items-center space-x-4">
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center text-white font-bold leading-none">R</div>
          <h1 className="text-lg font-semibold tracking-tight text-[#1E272E]">Routine</h1>
          <span className="text-[10px] font-bold px-2 py-1 bg-accent text-accent-foreground rounded uppercase tracking-wider">Synced</span>
        </div>
        
        <nav className="flex items-center space-x-1 lg:space-x-6">
          <div className="hidden md:flex space-x-1">
            {[
              { id: 'tracker', label: 'Daily View', icon: <Layout size={14} /> },
              { id: 'planner', label: 'Master Schedule', icon: <Calendar size={14} /> },
              { id: 'review', label: 'Retrospect', icon: <History size={14} /> },
              { id: 'coach', label: 'AI Coach', icon: <Brain size={14} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-sm font-medium transition-all flex items-center gap-2 rounded-md
                  ${activeTab === tab.id 
                    ? 'text-primary bg-primary/5 shadow-sm' 
                    : 'text-secondary hover:bg-gray-50'}`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
          
          <div className="h-4 w-[1px] bg-border hidden md:block mx-2"></div>

          <Button 
            variant="ghost" 
            size="sm" 
            onClick={isAuthenticated ? handleLogout : handleLogin}
            className="text-secondary hover:text-destructive text-xs font-semibold"
          >
            {isAuthenticated ? (
              <><LogOut size={14} className="mr-2" />Exit</>
            ) : (
              <>Connect Google Calendar</>
            )}
          </Button>
        </nav>
      </header>

      <main className="h-[calc(100vh-64px)] overflow-y-auto p-4 lg:p-8">
        {/* Mobile Nav */}
        <div className="md:hidden flex overflow-x-auto gap-2 pb-4">
           {['tracker', 'planner', 'review', 'coach'].map(t => (
             <Button
              key={t}
              size="sm"
              variant={activeTab === t ? 'default' : 'outline'}
              onClick={() => setActiveTab(t)}
              className="capitalize whitespace-nowrap rounded-full px-4"
             >
               {t}
             </Button>
           ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className={activeTab === 'planner' ? 'h-[calc(100vh-130px)]' : ''}
          >
            {activeTab === 'planner' && <GanttPlanner />}
            {activeTab === 'tracker' && <DailyTracker />}
            {activeTab === 'coach' && <ADHDCoach />}
            {activeTab === 'review' && <Retrospect />}
          </motion.div>
        </AnimatePresence>
      </main>

      <Toaster position="bottom-center" />
    </div>
  );
}
