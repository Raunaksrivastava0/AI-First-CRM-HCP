import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { addToast } from '../redux/uiSlice';
import { apiService } from '../services/api';
import { 
  Settings as SettingsIcon, 
  Key, 
  Database, 
  Brain, 
  Sparkles, 
  Save, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

export const Settings: React.FC = () => {
  const dispatch = useDispatch();
  const [apiKey, setApiKey] = useState('');
  const [health, setHealth] = useState<any>(null);
  const [loadingHealth, setLoadingHealth] = useState(true);
  const [saving, setSaving] = useState(false);

  // Load API Key from LocalStorage on mount
  useEffect(() => {
    const savedKey = localStorage.getItem('groq_api_key') || '';
    setApiKey(savedKey);
    fetchHealthStatus();
  }, []);

  const fetchHealthStatus = async () => {
    setLoadingHealth(true);
    try {
      const data = await apiService.getHealth();
      setHealth(data);
    } catch (e) {
      console.error(e);
      setHealth({
        database: { status: 'Error', url_type: 'unknown', error: 'Failed to connect to backend server' },
        groq: { configured: false, primary_model: 'N/A', secondary_model: 'N/A' },
        langgraph: { status: 'Offline', implementation: 'Failed to connect' },
        llm: { status: 'Offline' }
      });
    } finally {
      setLoadingHealth(false);
    }
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (apiKey.trim()) {
        localStorage.setItem('groq_api_key', apiKey.trim());
        dispatch(addToast({ type: 'success', message: 'Groq API Key saved successfully to browser cache!' }));
      } else {
        localStorage.removeItem('groq_api_key');
        dispatch(addToast({ type: 'info', message: 'Groq API Key cleared. System will use backend default environment variable.' }));
      }
      fetchHealthStatus(); // Refresh connection check
    } catch (error) {
      dispatch(addToast({ type: 'error', message: 'Failed to save configuration.' }));
    } finally {
      setSaving(false);
    }
  };

  const getStatusIndicator = (status: string, details?: string) => {
    const isOk = status === 'Connected' || status === 'Healthy' || status === 'Ready' || status.includes('Available') || status === 'Running (Mock Demo Mode)';
    return (
      <div className="flex items-start gap-3">
        {isOk ? (
          <CheckCircle2 className="w-5.5 h-5.5 text-status-success mt-0.5" />
        ) : (
          <AlertCircle className="w-5.5 h-5.5 text-status-error mt-0.5" />
        )}
        <div>
          <p className="text-sm font-bold text-txt-primary">
            {isOk ? 'Operational' : 'Configuration Required / Offline'}
          </p>
          {details && <p className="text-xs text-txt-muted mt-0.5">{details}</p>}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">System Settings</h1>
        <p className="text-sm text-txt-muted">Manage API credentials, backend database connections, and model parameters.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column: API Configurations */}
        <div className="md:col-span-2 space-y-6">
          {/* Credentials Card */}
          <div className="bg-white border border-border-subtle rounded-card shadow-soft p-6">
            <div className="flex items-center gap-2 border-b border-border-subtle pb-4 mb-6">
              <Key className="w-5 h-5 text-brand-primary" />
              <h3 className="font-extrabold text-txt-primary">API Credentials</h3>
            </div>

            <form onSubmit={handleSaveApiKey} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Groq API Key (Local Browser Cache Override)
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="gsk_..."
                  className="w-full px-4 py-2.5 bg-white border border-border-subtle rounded-input text-sm text-txt-primary focus:outline-none focus:ring-2 focus:ring-brand-primary font-mono"
                />
                <p className="text-xxs text-txt-muted mt-2 leading-relaxed">
                  Setting this overrides the backend server's default `.env` key. Useful for client-side sandbox deployments or verifying individual billing quotas.
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-button text-xs font-semibold text-white bg-brand-primary hover:bg-brand-hover shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Save Credentials
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Connection Health */}
        <div className="space-y-6">
          <div className="bg-white border border-border-subtle rounded-card shadow-soft p-6">
            <div className="flex items-center justify-between border-b border-border-subtle pb-4 mb-6">
              <div className="flex items-center gap-2">
                <SettingsIcon className="w-5 h-5 text-brand-primary" />
                <h3 className="font-extrabold text-txt-primary">Health Monitor</h3>
              </div>
              <button 
                onClick={fetchHealthStatus}
                disabled={loadingHealth}
                className="text-txt-muted hover:text-brand-primary transition-colors disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loadingHealth ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loadingHealth ? (
              <div className="py-12 text-center text-xs text-txt-muted animate-pulse">
                Diagnosing connections...
              </div>
            ) : health ? (
              <div className="space-y-6">
                {/* Database Connection */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-xxs font-extrabold text-txt-muted uppercase tracking-wider">
                    <Database className="w-3.5 h-3.5" />
                    Database Schema
                  </span>
                  {getStatusIndicator(
                    health.database.status,
                    health.database.status === 'Connected'
                      ? `Successfully connected to ${health.database.url_type === 'sqlite' ? 'SQLite Failover' : 'PostgreSQL Server'}`
                      : health.database.error || 'Connection failed'
                  )}
                </div>

                {/* LangGraph Router */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-xxs font-extrabold text-txt-muted uppercase tracking-wider">
                    <Brain className="w-3.5 h-3.5" />
                    LangGraph Workflow
                  </span>
                  {getStatusIndicator(
                    health.langgraph.status,
                    health.langgraph.implementation
                  )}
                </div>

                {/* LLM Status */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-xxs font-extrabold text-txt-muted uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" />
                    Groq LLM Engine
                  </span>
                  {getStatusIndicator(
                    health.llm.status,
                    health.groq.configured
                      ? `Primary Model: ${health.groq.primary_model}`
                      : 'Running in simulated fallback mode'
                  )}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-status-error font-medium">
                Unable to query backend API status. Verify backend execution.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
