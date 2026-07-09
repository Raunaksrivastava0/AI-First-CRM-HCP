import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { addToast } from '../redux/uiSlice';
import { apiService } from '../services/api';
import { 
  Brain, 
  Send, 
  Terminal, 
  User, 
  RefreshCw
} from 'lucide-react';

interface ChatBubble {
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
  toolTriggered?: string;
}

export const AgentChat: React.FC = () => {
  const dispatch = useDispatch();
  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState('');

  useEffect(() => {
    // Generate a unique session ID for this chat log
    setSessionId(Math.random().toString(36).substring(2, 15));
    setMessages([
      {
        sender: 'ai',
        text: "Hello! I am your LangGraph AI Assistant. You can query me using natural language to perform operations on the database.\n\nHere are some things I can do for you:\n• **Search**: \"Search for meetings with Dr. Sharma\"\n• **Log**: \"Today I met Dr. Gupta at City Clinic, discussed oncology drugs, follow-up next Friday.\"\n• **Insights**: \"Show me insights for Dr. Sharma\"\n• **Follow-ups**: \"What follow-up recommendations do you have?\"\n• **Edit**: \"Edit meeting 4 and update follow-up to next Monday.\"",
        timestamp: new Date()
      }
    ]);
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMessage = input.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userMessage, timestamp: new Date() }]);
    setInput('');
    setLoading(true);

    try {
      // Map history for the payload
      const historyPayload = messages.map(m => ({
        sender: m.sender,
        text: m.text
      }));

      // Trigger the LangGraph Agent execution endpoint `/api/agent`
      const result = await apiService.runAgent(userMessage, sessionId, historyPayload);
      
      setMessages(prev => [...prev, {
        sender: 'ai',
        text: result.response,
        timestamp: new Date(),
        toolTriggered: result.tool_triggered || undefined
      }]);
    } catch (e: any) {
      console.error(e);
      setMessages(prev => [...prev, {
        sender: 'ai',
        text: "I encountered a routing error. Please make sure the backend is running and the database tables are created. [Hint: If you haven't set your Groq API Key yet, configure it in the Settings page.]",
        timestamp: new Date()
      }]);
      dispatch(addToast({ type: 'error', message: 'LangGraph workflow call failed.' }));
    } finally {
      setLoading(false);
    }
  };

  const getToolDisplayName = (tool: string) => {
    switch (tool) {
      case 'log_interaction_tool':
        return 'Logged Interaction to database';
      case 'edit_interaction_tool':
        return 'Modified Database Record';
      case 'search_interactions_tool':
        return 'Searched Historical Meetings';
      case 'generate_followups_tool':
        return 'Retrieved Approaching Follow-ups';
      case 'doctor_insights_tool':
        return 'Analyzed Doctor Analytics Profile';
      default:
        return tool;
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">LangGraph AI Assistant</h1>
          <p className="text-sm text-txt-muted">Interact with your CRM using conversational logic routed via StateGraph workflows.</p>
        </div>
        <button
          onClick={() => {
            setSessionId(Math.random().toString(36).substring(2, 15));
            setMessages([
              {
                sender: 'ai',
                text: "Session restarted. How can I assist you with CRM workflows today?",
                timestamp: new Date()
              }
            ]);
          }}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-button text-xs font-semibold border border-border-subtle bg-white text-txt-secondary hover:bg-bg-secondary hover:text-txt-primary transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reset Agent
        </button>
      </div>

      {/* Chat Pane */}
      <div className="bg-white border border-border-subtle rounded-card shadow-soft overflow-hidden flex flex-col h-[550px]">
        {/* Connection status header */}
        <div className="bg-brand-extra-light border-b border-border-subtle px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-brand-primary">
            <Brain className="w-5.5 h-5.5" />
            <span className="text-sm font-bold">Active Agent Session: {sessionId.substring(0, 6)}...</span>
          </div>
          <span className="flex items-center gap-1 text-xxs font-extrabold text-status-success bg-status-success/5 px-2.5 py-1 rounded-full border border-status-success/15 animate-pulse">
            <span className="w-1.5 h-1.5 bg-status-success rounded-full" />
            Graph Listening
          </span>
        </div>

        {/* Bubble drawer */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-bg-main">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
              <div className="flex items-center gap-1.5 mb-1 text-xxs font-extrabold text-txt-muted">
                {msg.sender === 'user' ? (
                  <>
                    <span>You</span>
                    <User className="w-3 h-3" />
                  </>
                ) : (
                  <>
                    <Brain className="w-3.5 h-3.5 text-brand-primary" />
                    <span>Agent Workflow</span>
                  </>
                )}
              </div>
              <div
                className={`max-w-xl p-4 rounded-card text-sm leading-relaxed shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-brand-primary text-white rounded-tr-none'
                    : 'bg-white text-txt-primary border border-border-subtle rounded-tl-none'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>
                
                {/* Visual indicator for LangGraph node tool execution */}
                {msg.toolTriggered && (
                  <div className="mt-3.5 pt-3 border-t border-border-subtle/50 flex items-center gap-2 text-xxs font-bold text-brand-primary bg-brand-extra-light/50 px-2.5 py-1.5 rounded-lg">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Tool Triggered: {getToolDisplayName(msg.toolTriggered)}</span>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-1.5 mb-1 text-xxs font-extrabold text-txt-muted">
                <Brain className="w-3.5 h-3.5 text-brand-primary" />
                <span>Agent Routing...</span>
              </div>
              <div className="bg-white border border-border-subtle p-4 rounded-card rounded-tl-none shadow-sm flex items-center gap-1.5">
                <span className="w-2 h-2 bg-brand-primary rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-brand-primary rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 bg-brand-primary rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          )}
        </div>

        {/* Input box */}
        <div className="p-4 border-t border-border-subtle bg-white flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
            placeholder="Type your workflow command (e.g. 'Show insights for Dr. Sharma')..."
            className="flex-1 px-4 py-3 border border-border-subtle rounded-input text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary bg-white text-txt-primary"
            disabled={loading}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="bg-brand-primary hover:bg-brand-hover text-white p-3 rounded-input disabled:opacity-50 cursor-pointer shadow-md transition-transform active:scale-95"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AgentChat;
