import React, { useEffect, useState } from 'react';
import { apiService } from '../services/api';
import { Database, Brain, Sparkles, CheckCircle2 } from 'lucide-react';

export const Navbar: React.FC = () => {
  const [health, setHealth] = useState<any>(null);

  const fetchHealth = async () => {
    try {
      const data = await apiService.getHealth();
      setHealth(data);
    } catch (e) {
      setHealth({
        database: { status: 'Error' },
        groq: { configured: false },
        langgraph: { status: 'Error' },
        llm: { status: 'Offline' }
      });
    }
  };

  useEffect(() => {
    fetchHealth();
    // Poll health status every 30 seconds
    const interval = setInterval(fetchHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  const getStatusBadge = (status: string, label: string, icon: React.ReactNode) => {
    const isOk = status === 'Connected' || status === 'Healthy' || status === 'Ready' || status.includes('Available') || status === 'Running (Mock Demo Mode)';
    
    return (
      <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
        isOk 
          ? 'bg-status-success/5 text-status-success border-status-success/20' 
          : 'bg-status-error/5 text-status-error border-status-error/20'
      }`}>
        {icon}
        <span className="hidden sm:inline">{label}:</span>
        <span>{isOk ? 'Active' : 'Offline'}</span>
      </div>
    );
  };

  return (
    <header className="flex items-center justify-between h-20 px-6 bg-white border-b border-border-subtle md:px-10">
      <div className="flex items-center gap-4">
        {/* Empty left space for mobile logo toggle */}
        <div className="w-10 md:hidden" />
        <h2 className="text-lg font-bold text-txt-primary tracking-tight hidden sm:block">Representative Portal</h2>
      </div>

      <div className="flex items-center gap-3">
        {health ? (
          <>
            {/* Database Status */}
            {getStatusBadge(
              health.database.status, 
              `DB (${health.database.url_type === 'sqlite' ? 'SQLite' : 'Postgres'})`, 
              <Database className="w-3.5 h-3.5" />
            )}

            {/* LangGraph Status */}
            {getStatusBadge(
              health.langgraph.status, 
              'LangGraph', 
              <Brain className="w-3.5 h-3.5" />
            )}

            {/* LLM Status */}
            {getStatusBadge(
              health.llm.status, 
              'Groq LLM', 
              <Sparkles className="w-3.5 h-3.5" />
            )}
          </>
        ) : (
          <div className="flex items-center gap-2 text-xs font-semibold text-txt-muted animate-pulse">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Checking system connections...
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
