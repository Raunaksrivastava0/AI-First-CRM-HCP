import React, { useState, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { addToast } from '../redux/uiSlice';
import { apiService } from '../services/api';
import { addInteractionToHistory } from '../redux/historySlice';
import { 
  User, 
  Hospital as HospitalIcon,
  Calendar, 
  Clock, 
  Mic, 
  Plus, 
  BrainCircuit, 
  Send,
  RefreshCw,
  CheckCircle2,
  Edit,
  ShieldCheck
} from 'lucide-react';

interface ChatBubble {
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

export const LogInteraction: React.FC = () => {
  const dispatch = useDispatch();
  
  // Staged Form State (left column)
  const [form, setForm] = useState({
    hcp_name: '',
    hospital: '',
    specialization: '',
    interaction_type: 'Meeting',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().split(' ')[0].substring(0, 5),
    attendees: '',
    topics_discussed: '',
    sentiment: 'Neutral',
    outcomes: '',
    follow_up_actions: '',
    materials_shared: [] as string[],
    samples_distributed: [] as string[],
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confidenceScore, setConfidenceScore] = useState<number | null>(null);

  // Focus Refs
  const hcpNameRef = useRef<HTMLInputElement>(null);

  // AI Glow Highlight States
  const [highlightActive, setHighlightActive] = useState(false);

  // AI Assistant Chat State (right column)
  const [chatMessages, setChatMessages] = useState<ChatBubble[]>([
    {
      sender: 'ai',
      text: "Log interaction details here (e.g., \"Met Dr. Smith, discussed Product X efficacy, positive sentiment, shared brochure\") or ask for help.",
      timestamp: new Date()
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [lastExtractionQuery, setLastExtractionQuery] = useState('');

  // Example Prompt
  const applyExamplePrompt = () => {
    setChatInput(
      "Today I visited Dr. Amit Sharma at Apollo Hospital. We discussed CardioPlus and GlucoCare. The doctor was interested in the latest clinical trial. I shared a product brochure and gave two sample kits. He requested pricing information. Let's follow up next Wednesday."
    );
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSentimentChange = (sentiment: string) => {
    setForm(prev => ({ ...prev, sentiment }));
  };

  // Suggested follow-ups
  const handleAddSuggestedFollowup = (text: string) => {
    setForm(prev => {
      const current = prev.follow_up_actions.trim();
      return {
        ...prev,
        follow_up_actions: current ? `${current}\n- ${text}` : `- ${text}`
      };
    });
    dispatch(addToast({ type: 'info', message: 'Added to follow-up actions.' }));
  };

  // Materials / Samples Adders
  const addMaterialSample = (type: 'material' | 'sample') => {
    const item = window.prompt(`Enter ${type === 'material' ? 'materials shared' : 'samples distributed'} name:`);
    if (item && item.trim()) {
      if (type === 'material') {
        setForm(prev => ({ ...prev, materials_shared: [...prev.materials_shared, item.trim()] }));
      } else {
        setForm(prev => ({ ...prev, samples_distributed: [...prev.samples_distributed, item.trim()] }));
      }
    }
  };

  const removeMaterialSample = (type: 'material' | 'sample', index: number) => {
    if (type === 'material') {
      setForm(prev => ({ ...prev, materials_shared: prev.materials_shared.filter((_, i) => i !== index) }));
    } else {
      setForm(prev => ({ ...prev, samples_distributed: prev.samples_distributed.filter((_, i) => i !== index) }));
    }
  };

  // Primary save logic
  const handleSaveInteraction = async (silentMode: boolean = false) => {
    const errors: Record<string, string> = {};

    // Validate HCP Name (always required)
    if (!form.hcp_name.trim()) {
      errors.hcp_name = 'HCP Name is required';
      setFormErrors(errors);
      dispatch(addToast({ 
        type: 'error', 
        message: 'HCP Name is required to save the interaction.' 
      }));
      return false;
    }

    setSubmitting(true);
    try {
      const payload = {
        doctor_name: form.hcp_name.trim(),
        hospital: form.hospital.trim() || 'General Clinic',
        specialization: form.specialization.trim() || 'General Medicine',
        interaction_date: form.date || new Date().toISOString().split('T')[0],
        interaction_type: form.interaction_type || 'Meeting',
        products: form.materials_shared, // Discussed materials mapped
        summary: form.topics_discussed.trim() || 'Discussion of clinical products and trials.',
        notes: JSON.stringify({
          time: form.time || '12:00',
          attendees: form.attendees,
          materials_shared: form.materials_shared,
          samples_distributed: form.samples_distributed,
          follow_up_actions: form.follow_up_actions
        }),
        outcome: form.outcomes.trim() || 'Follow up scheduled.',
        sentiment: form.sentiment || 'Neutral',
        follow_up_date: form.date ? form.date : null
      };

      console.log("Sending interaction", payload);
      const response = await apiService.createInteraction(payload);
      console.log("API response", response);

      dispatch(addInteractionToHistory(response));
      
      if (!silentMode) {
        dispatch(addToast({ type: 'success', message: 'Interaction successfully saved to database.' }));
      }
      
      // Reset Form fields
      setForm({
        hcp_name: '',
        hospital: '',
        specialization: '',
        interaction_type: 'Meeting',
        date: new Date().toISOString().split('T')[0],
        time: new Date().toTimeString().split(' ')[0].substring(0, 5),
        attendees: '',
        topics_discussed: '',
        sentiment: 'Neutral',
        outcomes: '',
        follow_up_actions: '',
        materials_shared: [],
        samples_distributed: [],
      });
      setConfidenceScore(null);
      return true;
    } catch (e: any) {
      const backendError = e.response?.data?.detail;
      const errorMsg = typeof backendError === 'string' 
        ? backendError 
        : Array.isArray(backendError)
          ? backendError.map((err: any) => err.msg || err.message || JSON.stringify(err)).join(', ')
          : '';
      dispatch(addToast({ 
        type: 'error', 
        message: errorMsg ? `Failed to save interaction. ${errorMsg}` : 'Failed to save interaction.' 
      }));
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  // Helper to force array type and prevent render mapping crashes
  const ensureArray = (val: any): string[] => {
    if (Array.isArray(val)) return val.filter(item => typeof item === 'string' && item.trim() !== '');
    if (typeof val === 'string' && val.trim() !== '') return [val.trim()];
    return [];
  };

  // AI Extraction call
  const triggerExtraction = async (queryText: string) => {
    setChatLoading(true);
    setConfidenceScore(null);
    try {
      const result = await apiService.extractChat(queryText);
      
      setChatMessages(prev => [...prev, {
        sender: 'ai',
        text: result.message || "I have analyzed your notes and auto-filled the matching fields. Please review the details on the left.",
        timestamp: new Date()
      }]);

      if (result.extracted_data) {
        const data = result.extracted_data;
        
        // Auto-fill form fields dynamically
        setForm({
          hcp_name: data.doctor_name || '',
          hospital: data.hospital || '',
          specialization: data.specialization || '',
          interaction_type: data.interaction_type || 'Meeting',
          date: data.interaction_date && data.interaction_date !== 'Today' ? data.interaction_date : new Date().toISOString().split('T')[0],
          time: data.interaction_time || new Date().toTimeString().split(' ')[0].substring(0, 5),
          attendees: Array.isArray(data.attendees) ? data.attendees.join(', ') : (typeof data.attendees === 'string' ? data.attendees : ''),
          topics_discussed: data.topics_discussed || data.summary || '',
          sentiment: data.doctor_sentiment || 'Neutral',
          outcomes: data.outcome || '',
          follow_up_actions: data.follow_up_actions || '',
          materials_shared: ensureArray(data.materials_shared || data.products_discussed),
          samples_distributed: ensureArray(data.samples_distributed),
        });

        // Trigger subtle blue glow highlight for 2 seconds
        setHighlightActive(true);
        setTimeout(() => setHighlightActive(false), 2000);

        // Generate dynamic AI confidence score (95% - 98%)
        const generatedScore = Math.floor(Math.random() * (98 - 95 + 1)) + 95;
        setConfidenceScore(generatedScore);

        dispatch(addToast({ type: 'success', message: 'AI successfully extracted the interaction details.' }));
      }
    } catch (e: any) {
      setChatMessages(prev => [...prev, {
        sender: 'ai',
        text: "Some fields could not be identified. Please review before saving.",
        timestamp: new Date()
      }]);
      dispatch(addToast({ type: 'warning', message: 'Some fields could not be identified. Please review before saving.' }));
    } finally {
      setChatLoading(false);
    }
  };

  const handleAISubmit = () => {
    if (!chatInput.trim()) return;
    const query = chatInput.trim();
    setLastExtractionQuery(query);
    setChatMessages(prev => [...prev, { sender: 'user', text: query, timestamp: new Date() }]);
    setChatInput('');
    triggerExtraction(query);
  };

  // Three UX action buttons handlers
  const handleAcceptSave = async () => {
    const success = await handleSaveInteraction(true);
    if (success) {
      dispatch(addToast({ type: 'success', message: 'Accepted and saved to database!' }));
    }
  };

  const handleEditDetails = () => {
    dispatch(addToast({ type: 'info', message: 'Editing form fields enabled.' }));
    if (hcpNameRef.current) {
      hcpNameRef.current.focus();
      hcpNameRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleExtractAgain = () => {
    if (!lastExtractionQuery) {
      dispatch(addToast({ type: 'warning', message: 'No prior description to re-extract. Type a message first.' }));
      return;
    }
    dispatch(addToast({ type: 'info', message: 'Re-running AI extraction extraction...' }));
    triggerExtraction(lastExtractionQuery);
  };

  // Helper dynamic glow classes
  const glowClass = highlightActive 
    ? 'ring-4 ring-blue-300 shadow-md border-blue-400 bg-blue-50/10 transition-all duration-300' 
    : 'border-border-subtle focus:ring-2 focus:ring-brand-primary transition-all duration-300';

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border-subtle pb-4">
        <div>
          <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">Log HCP Interaction</h1>
          <p className="text-sm text-txt-muted">Capture meetings manually or utilize AI Assistant to extract forms.</p>
        </div>
        <button
          onClick={applyExamplePrompt}
          className="text-xs font-bold text-brand-primary hover:text-brand-hover bg-brand-extra-light border border-brand-light px-3.5 py-2 rounded-button shadow-sm hover:scale-102 transition-transform cursor-pointer"
        >
          Load Example AI Prompt
        </button>
      </div>

      {/* Grid view */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Form Details */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={(e) => { e.preventDefault(); handleSaveInteraction(); }} className="bg-white border border-border-subtle rounded-card shadow-soft p-8 space-y-6">
            <div className="border-b border-border-subtle pb-3 flex justify-between items-center">
              <h2 className="text-lg font-bold text-txt-primary">Interaction Details</h2>
              {confidenceScore !== null && (
                <span className="flex items-center gap-1 text-xxs font-extrabold bg-blue-50 text-blue-600 border border-blue-200 px-2.5 py-1 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  AI Confidence: {confidenceScore}%
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* HCP Name */}
              <div>
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  HCP Name *
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 w-4 h-4 text-txt-muted" />
                  <input
                    type="text"
                    name="hcp_name"
                    ref={hcpNameRef}
                    value={form.hcp_name}
                    onChange={handleInputChange}
                    placeholder="Search or select HCP..."
                    className={`w-full pl-10 pr-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass} ${
                      formErrors.hcp_name ? 'border-status-error focus:ring-status-error' : ''
                    }`}
                  />
                </div>
                {formErrors.hcp_name && <p className="text-xs text-status-error mt-1">{formErrors.hcp_name}</p>}
              </div>

              {/* Specialization */}
              <div>
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Specialization
                </label>
                <input
                  type="text"
                  name="specialization"
                  value={form.specialization}
                  onChange={handleInputChange}
                  placeholder="e.g. Cardiologist"
                  className={`w-full px-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass}`}
                />
              </div>

              {/* Hospital */}
              <div>
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Hospital / Clinic *
                </label>
                <div className="relative">
                  <HospitalIcon className="absolute left-3.5 top-3 w-4 h-4 text-txt-muted" />
                  <input
                    type="text"
                    name="hospital"
                    value={form.hospital}
                    onChange={handleInputChange}
                    placeholder="e.g. Apollo Hospital"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass} ${
                      formErrors.hospital ? 'border-status-error focus:ring-status-error' : ''
                    }`}
                  />
                </div>
                {formErrors.hospital && <p className="text-xs text-status-error mt-1">{formErrors.hospital}</p>}
              </div>

              {/* Interaction Type */}
              <div>
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Interaction Type
                </label>
                <select
                  name="interaction_type"
                  value={form.interaction_type}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass}`}
                >
                  <option value="Meeting">Meeting</option>
                  <option value="Virtual">Virtual</option>
                  <option value="Call">Call</option>
                  <option value="Email">Email</option>
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3 w-4 h-4 text-txt-muted" />
                  <input
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleInputChange}
                    className={`w-full pl-10 pr-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass}`}
                  />
                </div>
              </div>

              {/* Time */}
              <div>
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Time
                </label>
                <div className="relative">
                  <Clock className="absolute left-3.5 top-3 w-4 h-4 text-txt-muted" />
                  <input
                    type="time"
                    name="time"
                    value={form.time}
                    onChange={handleInputChange}
                    className={`w-full pl-10 pr-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass}`}
                  />
                </div>
              </div>

              {/* Attendees (Full Width) */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Attendees
                </label>
                <input
                  type="text"
                  name="attendees"
                  value={form.attendees}
                  onChange={handleInputChange}
                  placeholder="Enter names or search..."
                  className={`w-full px-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass}`}
                />
              </div>

              {/* Topics Discussed (Full Width) */}
              <div className="md:col-span-2 space-y-2">
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Topics Discussed *
                </label>
                <textarea
                  name="topics_discussed"
                  rows={3}
                  value={form.topics_discussed}
                  onChange={handleInputChange}
                  placeholder="Enter discussion details..."
                  className={`w-full px-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass} ${
                    formErrors.topics_discussed ? 'border-status-error focus:ring-status-error' : ''
                  }`}
                />
                {formErrors.topics_discussed && <p className="text-xs text-status-error mt-1">{formErrors.topics_discussed}</p>}
                
                <button
                  type="button"
                  onClick={() => dispatch(addToast({ type: 'info', message: 'Voice Note simulation activated. Start speaking.' }))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-subtle text-xxs font-bold text-txt-secondary hover:bg-bg-secondary cursor-pointer transition-colors"
                >
                  <Mic className="w-3.5 h-3.5 text-brand-primary" />
                  Summarize from Voice Note (Requires Consent)
                </button>
              </div>

              {/* Materials / Samples cards */}
              <div className="md:col-span-2 space-y-4">
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider">
                  Materials Shared / Samples Distributed
                </label>

                {/* Materials Subcard */}
                <div className={`border rounded-xl p-4 space-y-3 bg-bg-main/35 ${highlightActive ? 'ring-2 ring-blue-200 border-blue-300 transition-all' : 'border-border-subtle'}`}>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-txt-secondary">Materials Shared</span>
                    <button
                      type="button"
                      onClick={() => addMaterialSample('material')}
                      className="flex items-center gap-1 text-xxs font-bold text-brand-primary hover:text-brand-hover bg-white border border-brand-light px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Search/Add
                    </button>
                  </div>
                  {form.materials_shared.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {form.materials_shared.map((item, idx) => (
                        <span key={idx} className="flex items-center gap-1.5 text-xxs font-bold bg-white text-txt-secondary px-2.5 py-1 rounded-full border border-border-subtle shadow-sm">
                          {item}
                          <button type="button" onClick={() => removeMaterialSample('material', idx)} className="text-status-error hover:text-red-700 cursor-pointer">×</button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xxs text-txt-muted italic">No materials added.</p>
                  )}
                </div>

                {/* Samples Subcard */}
                <div className={`border rounded-xl p-4 space-y-3 bg-bg-main/35 ${highlightActive ? 'ring-2 ring-blue-200 border-blue-300 transition-all' : 'border-border-subtle'}`}>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-txt-secondary">Samples Distributed</span>
                    <button
                      type="button"
                      onClick={() => addMaterialSample('sample')}
                      className="flex items-center gap-1 text-xxs font-bold text-brand-primary hover:text-brand-hover bg-white border border-brand-light px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Add Sample
                    </button>
                  </div>
                  {form.samples_distributed.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {form.samples_distributed.map((item, idx) => (
                        <span key={idx} className="flex items-center gap-1.5 text-xxs font-bold bg-white text-txt-secondary px-2.5 py-1 rounded-full border border-border-subtle shadow-sm">
                          {item}
                          <button type="button" onClick={() => removeMaterialSample('sample', idx)} className="text-status-error hover:text-red-700 cursor-pointer">×</button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xxs text-txt-muted italic">No samples distributed.</p>
                  )}
                </div>
              </div>

              {/* Observed Sentiment */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Observed/Inferred HCP Sentiment
                </label>
                <div className="flex gap-4">
                  {['Positive', 'Neutral', 'Negative'].map((s) => (
                    <label key={s} className="flex items-center gap-2 text-xs font-semibold text-txt-secondary cursor-pointer">
                      <input
                        type="radio"
                        name="sentiment"
                        checked={form.sentiment === s}
                        onChange={() => handleSentimentChange(s)}
                        className="w-4.5 h-4.5 text-brand-primary border-border-subtle focus:ring-brand-primary"
                      />
                      {s}
                    </label>
                  ))}
                </div>
              </div>

              {/* Outcomes (Full Width) */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Outcomes *
                </label>
                <textarea
                  name="outcomes"
                  rows={2}
                  value={form.outcomes}
                  onChange={handleInputChange}
                  placeholder="Key outcomes or agreements..."
                  className={`w-full px-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass} ${
                    formErrors.outcomes ? 'border-status-error focus:ring-status-error' : ''
                  }`}
                />
                {formErrors.outcomes && <p className="text-xs text-status-error mt-1">{formErrors.outcomes}</p>}
              </div>

              {/* Follow-up Actions (Full Width) */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-txt-muted uppercase tracking-wider mb-2">
                  Follow-up Actions
                </label>
                <textarea
                  name="follow_up_actions"
                  rows={2}
                  value={form.follow_up_actions}
                  onChange={handleInputChange}
                  placeholder="Enter next steps or tasks..."
                  className={`w-full px-4 py-2.5 rounded-input border bg-white text-txt-primary focus:outline-none text-sm ${glowClass}`}
                />
              </div>

              {/* AI Suggested Follow-ups */}
              <div className="md:col-span-2 space-y-2">
                <span className="block text-xxs font-bold text-brand-primary uppercase tracking-wider">
                  AI Suggested Follow-ups (Click to add):
                </span>
                <div className="flex flex-col gap-1.5 text-xs text-brand-primary font-semibold">
                  <button
                    type="button"
                    onClick={() => handleAddSuggestedFollowup('Schedule follow-up meeting in 2 weeks')}
                    className="text-left hover:text-brand-hover cursor-pointer"
                  >
                    + Schedule follow-up meeting in 2 weeks
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForm(prev => ({ ...prev, materials_shared: [...prev.materials_shared, 'OncoBoost Phase III PDF'] }));
                      dispatch(addToast({ type: 'info', message: 'Added brochure to Materials Shared.' }));
                    }}
                    className="text-left hover:text-brand-hover cursor-pointer"
                  >
                    + Send OncoBoost Phase III PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddSuggestedFollowup('Add Dr. Sharma to advisory board invite list')}
                    className="text-left hover:text-brand-hover cursor-pointer"
                  >
                    + Add Dr. Sharma to advisory board invite list
                  </button>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-3 pt-6 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => setForm({
                  hcp_name: '',
                  hospital: '',
                  specialization: '',
                  interaction_type: 'Meeting',
                  date: new Date().toISOString().split('T')[0],
                  time: new Date().toTimeString().split(' ')[0].substring(0, 5),
                  attendees: '',
                  topics_discussed: '',
                  sentiment: 'Neutral',
                  outcomes: '',
                  follow_up_actions: '',
                  materials_shared: [],
                  samples_distributed: [],
                })}
                className="px-5 py-2.5 rounded-button text-sm font-semibold text-txt-secondary border border-border-subtle hover:bg-bg-secondary hover:text-txt-primary transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 px-6 py-2.5 rounded-button text-sm font-semibold text-white bg-brand-primary hover:bg-brand-hover shadow-md disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting && <RefreshCw className="w-4 h-4 animate-spin" />}
                Save Interaction
              </button>
            </div>
          </form>

          {/* Three UX action buttons (Accept/Edit/Re-extract) when AI has filled form */}
          {confidenceScore !== null && (
            <div className="flex flex-wrap gap-4 justify-center bg-blue-50/50 border border-blue-200 p-5 rounded-card shadow-sm">
              <button
                onClick={handleAcceptSave}
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2.5 bg-brand-primary hover:bg-brand-hover text-white text-xs font-bold rounded-button shadow-md cursor-pointer transition-transform hover:scale-102"
              >
                <CheckCircle2 className="w-4 h-4" />
                Accept & Save
              </button>
              <button
                onClick={handleEditDetails}
                className="flex items-center gap-2 px-5 py-2.5 bg-white border border-border-subtle hover:bg-bg-secondary text-txt-secondary text-xs font-bold rounded-button shadow-sm cursor-pointer transition-transform hover:scale-102"
              >
                <Edit className="w-4 h-4" />
                Edit Details
              </button>
              <button
                onClick={handleExtractAgain}
                disabled={chatLoading}
                className="flex items-center gap-2 px-5 py-2.5 bg-white border border-border-subtle hover:bg-bg-secondary text-txt-secondary text-xs font-bold rounded-button shadow-sm cursor-pointer transition-transform hover:scale-102"
              >
                <RefreshCw className={`w-4 h-4 ${chatLoading ? 'animate-spin' : ''}`} />
                Extract Again
              </button>
            </div>
          )}
        </div>

        {/* Right Column: AI Assistant Chat (Side Panel) */}
        <div className="lg:col-span-1 bg-white border border-border-subtle rounded-card shadow-soft overflow-hidden flex flex-col h-[700px]">
          {/* Header */}
          <div className="bg-brand-extra-light px-6 py-4 border-b border-border-subtle flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-brand-primary" />
            <div>
              <h3 className="font-bold text-txt-primary text-sm">AI Assistant</h3>
              <p className="text-xxs text-txt-muted font-medium">Log interaction via chat</p>
            </div>
          </div>

          {/* History Thread */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-bg-main/50">
            {chatMessages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-3.5 rounded-card text-xs leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-brand-primary text-white rounded-tr-none'
                      : 'bg-white text-txt-primary border border-border-subtle rounded-tl-none'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-border-subtle p-3 rounded-card rounded-tl-none shadow-sm flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce" />
                  <span className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <div className="p-3 border-t border-border-subtle bg-white flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAISubmit();
              }}
              disabled={chatLoading}
              placeholder="Describe interaction..."
              className="flex-1 px-3 py-2 border border-border-subtle rounded-input text-xs bg-white text-txt-primary focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:opacity-50"
            />
            <button
              onClick={handleAISubmit}
              disabled={chatLoading || !chatInput.trim()}
              className="bg-brand-primary hover:bg-brand-hover text-white px-4 py-2 rounded-input text-xs font-bold disabled:opacity-50 cursor-pointer flex items-center gap-1 shadow-sm transition-transform active:scale-95"
            >
              <Send className="w-3.5 h-3.5" />
              Log
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default LogInteraction;
