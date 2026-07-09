import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { addToast } from '../redux/uiSlice';
import { apiService } from '../services/api';
import { addInteractionToHistory } from '../redux/historySlice';
import { 
  User, 
  Hospital, 
  Tag, 
  Calendar, 
  FileText, 
  Check, 
  Edit2, 
  Smile, 
  ShieldAlert,
  ClipboardList
} from 'lucide-react';

interface InteractionCardProps {
  initialData: any;
  onSaveSuccess?: () => void;
  onCancel?: () => void;
}

export const InteractionCard: React.FC<InteractionCardProps> = ({ 
  initialData, 
  onSaveSuccess, 
  onCancel 
}) => {
  const dispatch = useDispatch();
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Local form state
  const [formData, setFormData] = useState({
    doctor_name: '',
    hospital: '',
    specialization: '',
    interaction_date: new Date().toISOString().split('T')[0],
    interaction_type: 'In-person',
    products: [] as string[],
    productsRaw: '',
    summary: '',
    notes: '',
    outcome: '',
    sentiment: 'Neutral',
    follow_up_date: '',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        doctor_name: initialData.doctor_name || '',
        hospital: initialData.hospital || '',
        specialization: initialData.specialization || 'General Medicine',
        interaction_date: initialData.interaction_date || new Date().toISOString().split('T')[0],
        interaction_type: initialData.interaction_type || 'In-person',
        products: initialData.products || [],
        productsRaw: Array.isArray(initialData.products) ? initialData.products.join(', ') : '',
        summary: initialData.summary || '',
        notes: initialData.notes || '',
        outcome: initialData.outcome || '',
        sentiment: initialData.sentiment || 'Neutral',
        follow_up_date: initialData.follow_up_date || '',
      });
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleProductsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      productsRaw: value,
      products: value.split(',').map((p) => p.trim()).filter(Boolean),
    }));
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment.toLowerCase()) {
      case 'positive':
        return 'bg-status-success/10 text-status-success border-status-success/20';
      case 'negative':
        return 'bg-status-error/10 text-status-error border-status-error/20';
      default:
        return 'bg-brand-light text-brand-primary border-brand-primary/20';
    }
  };

  const handleSave = async () => {
    // Validate
    if (!formData.doctor_name || !formData.hospital || !formData.summary || !formData.outcome) {
      dispatch(addToast({ type: 'error', message: 'Please fill in all required fields (Doctor, Hospital, Summary, Outcome).' }));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        doctor_name: formData.doctor_name,
        hospital: formData.hospital,
        specialization: formData.specialization,
        interaction_date: formData.interaction_date,
        interaction_type: formData.interaction_type,
        products: formData.products,
        summary: formData.summary,
        notes: formData.notes || `AI Conversation notes for ${formData.doctor_name}`,
        outcome: formData.outcome,
        sentiment: formData.sentiment,
        follow_up_date: formData.follow_up_date || null,
      };

      const result = await apiService.createInteraction(payload);
      dispatch(addInteractionToHistory(result));
      dispatch(addToast({ type: 'success', message: `Interaction with ${formData.doctor_name} logged successfully!` }));
      setIsEditing(false);
      if (onSaveSuccess) onSaveSuccess();
    } catch (error: any) {
      dispatch(addToast({ 
        type: 'error', 
        message: error.response?.data?.detail || 'Failed to save interaction. Check database connection.' 
      }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-border-subtle rounded-card shadow-soft p-6 transition-all hover:shadow-md max-w-2xl mx-auto">
      <div className="flex items-center justify-between border-b border-border-subtle pb-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-brand-light text-brand-primary rounded-xl">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-txt-primary">AI Extracted Summary</h3>
            <p className="text-xs text-txt-muted">Verify the parameters before saving.</p>
          </div>
        </div>

        <div className="flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-button text-xs font-semibold text-status-error border border-status-error/20 hover:bg-status-error/5 transition-colors cursor-pointer"
            >
              Discard
            </button>
          )}
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-button text-xs font-semibold text-txt-secondary border border-border-subtle hover:bg-bg-secondary hover:text-txt-primary transition-colors cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" />
              Edit
            </button>
          ) : (
            <button
              onClick={() => setIsEditing(false)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-button text-xs font-semibold text-txt-secondary border border-border-subtle hover:bg-bg-secondary hover:text-txt-primary transition-colors cursor-pointer"
            >
              Cancel
            </button>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-button text-xs font-semibold text-white bg-brand-primary hover:bg-brand-hover disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving ? (
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )}
            Save Log
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Doctor Name */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <User className="w-3.5 h-3.5 text-brand-primary" />
            Doctor Name *
          </label>
          {isEditing ? (
            <input
              type="text"
              name="doctor_name"
              value={formData.doctor_name}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            />
          ) : (
            <p className="text-sm font-semibold text-txt-primary py-1.5 px-2 bg-bg-main rounded-lg">
              {formData.doctor_name || 'N/A'}
            </p>
          )}
        </div>

        {/* Hospital */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <Hospital className="w-3.5 h-3.5 text-brand-primary" />
            Hospital / Clinic *
          </label>
          {isEditing ? (
            <input
              type="text"
              name="hospital"
              value={formData.hospital}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            />
          ) : (
            <p className="text-sm font-semibold text-txt-primary py-1.5 px-2 bg-bg-main rounded-lg">
              {formData.hospital || 'N/A'}
            </p>
          )}
        </div>

        {/* Specialization */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <ShieldAlert className="w-3.5 h-3.5 text-brand-primary" />
            Specialization
          </label>
          {isEditing ? (
            <input
              type="text"
              name="specialization"
              value={formData.specialization}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            />
          ) : (
            <p className="text-sm font-semibold text-txt-primary py-1.5 px-2 bg-bg-main rounded-lg">
              {formData.specialization || 'General Medicine'}
            </p>
          )}
        </div>

        {/* Interaction Type */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <Tag className="w-3.5 h-3.5 text-brand-primary" />
            Meeting Type
          </label>
          {isEditing ? (
            <select
              name="interaction_type"
              value={formData.interaction_type}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            >
              <option value="In-person">In-person</option>
              <option value="Virtual">Virtual</option>
              <option value="Phone">Phone</option>
              <option value="Email">Email</option>
            </select>
          ) : (
            <p className="text-sm font-semibold text-txt-primary py-1.5 px-2 bg-bg-main rounded-lg">
              {formData.interaction_type}
            </p>
          )}
        </div>

        {/* Products Discussed */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <Tag className="w-3.5 h-3.5 text-brand-primary" />
            Products Discussed (comma separated)
          </label>
          {isEditing ? (
            <input
              type="text"
              name="productsRaw"
              value={formData.productsRaw}
              onChange={handleProductsChange}
              placeholder="e.g. Lipitor, Metformin"
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            />
          ) : (
            <div className="flex flex-wrap gap-1 py-1.5">
              {formData.products.length > 0 ? (
                formData.products.map((p, i) => (
                  <span key={i} className="text-xs font-bold bg-brand-light text-brand-primary px-2.5 py-1 rounded-full border border-brand-primary/10">
                    {p}
                  </span>
                ))
              ) : (
                <p className="text-sm font-semibold text-txt-muted py-1.5 px-2 bg-bg-main rounded-lg w-full">None</p>
              )}
            </div>
          )}
        </div>

        {/* Sentiment */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <Smile className="w-3.5 h-3.5 text-brand-primary" />
            Sentiment
          </label>
          {isEditing ? (
            <select
              name="sentiment"
              value={formData.sentiment}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            >
              <option value="Positive">Positive</option>
              <option value="Neutral">Neutral</option>
              <option value="Negative">Negative</option>
            </select>
          ) : (
            <span className={`inline-block text-xs font-bold px-3 py-1 rounded-full border ${getSentimentColor(formData.sentiment)}`}>
              {formData.sentiment}
            </span>
          )}
        </div>

        {/* Follow-up Date */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <Calendar className="w-3.5 h-3.5 text-brand-primary" />
            Next Follow-up Date
          </label>
          {isEditing ? (
            <input
              type="date"
              name="follow_up_date"
              value={formData.follow_up_date || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            />
          ) : (
            <p className="text-sm font-semibold text-txt-primary py-1.5 px-2 bg-bg-main rounded-lg">
              {formData.follow_up_date || 'No follow-up scheduled'}
            </p>
          )}
        </div>
        
        {/* Interaction Date */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <Calendar className="w-3.5 h-3.5 text-brand-primary" />
            Interaction Date
          </label>
          {isEditing ? (
            <input
              type="date"
              name="interaction_date"
              value={formData.interaction_date}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            />
          ) : (
            <p className="text-sm font-semibold text-txt-primary py-1.5 px-2 bg-bg-main rounded-lg">
              {formData.interaction_date}
            </p>
          )}
        </div>

        {/* Summary (Full Width) */}
        <div className="md:col-span-2">
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <FileText className="w-3.5 h-3.5 text-brand-primary" />
            Summary *
          </label>
          {isEditing ? (
            <textarea
              name="summary"
              rows={3}
              value={formData.summary}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            />
          ) : (
            <p className="text-sm font-semibold text-txt-primary py-2 px-3 bg-bg-main rounded-lg whitespace-pre-line leading-relaxed">
              {formData.summary || 'N/A'}
            </p>
          )}
        </div>

        {/* Outcome (Full Width) */}
        <div className="md:col-span-2">
          <label className="flex items-center gap-1.5 text-xs font-bold text-txt-muted mb-2">
            <FileText className="w-3.5 h-3.5 text-brand-primary" />
            Outcome *
          </label>
          {isEditing ? (
            <textarea
              name="outcome"
              rows={2}
              value={formData.outcome}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-input border border-border-subtle focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm bg-white text-txt-primary"
            />
          ) : (
            <p className="text-sm font-semibold text-txt-primary py-2 px-3 bg-bg-main rounded-lg whitespace-pre-line leading-relaxed">
              {formData.outcome || 'N/A'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default InteractionCard;
