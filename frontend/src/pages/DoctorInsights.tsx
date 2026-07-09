import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apiService } from '../services/api';
import { InsightsSkeleton } from '../components/SkeletonLoader';
import { 
  Search, 
  User, 
  TrendingUp, 
  Activity, 
  MessageSquare, 
  Lightbulb, 
  ChevronRight, 
  HeartHandshake, 
  ThumbsUp, 
  AlertCircle
} from 'lucide-react';
import { motion } from 'framer-motion';

export const DoctorInsights: React.FC = () => {
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [doctorList, setDoctorList] = useState<string[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  
  const [insights, setInsights] = useState<any | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Parse query param
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const docParam = params.get('doctor');
    if (docParam) {
      setSearchTerm(docParam);
      fetchInsights(docParam);
    }
  }, [location]);

  // Load list of doctors from historical interactions
  const loadDoctorList = async () => {
    try {
      setLoadingList(true);
      const data = await apiService.getInteractions();
      const uniqueDocs = Array.from(new Set(data.map((i: any) => i.doctor_name)));
      setDoctorList(uniqueDocs as string[]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadDoctorList();
  }, []);

  const fetchInsights = async (doctorName: string) => {
    if (!doctorName.trim()) return;
    setLoadingInsights(true);
    setErrorMsg(null);
    try {
      const data = await apiService.getDoctorInsights(doctorName);
      setInsights(data);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || `No records could be retrieved for '${doctorName}'.`);
      setInsights(null);
    } finally {
      setLoadingInsights(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchInsights(searchTerm);
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment?.toLowerCase()) {
      case 'positive':
        return <ThumbsUp className="w-5 h-5 text-status-success" />;
      case 'negative':
        return <AlertCircle className="w-5 h-5 text-status-error" />;
      default:
        return <Activity className="w-5 h-5 text-brand-primary" />;
    }
  };

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment?.toLowerCase()) {
      case 'positive':
        return 'bg-status-success/10 text-status-success border-status-success/20';
      case 'negative':
        return 'bg-status-error/10 text-status-error border-status-error/20';
      default:
        return 'bg-brand-light text-brand-primary border-brand-light';
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">HCP Doctor Insights</h1>
        <p className="text-sm text-txt-muted">AI-driven aggregate analytics for individual Healthcare Professionals.</p>
      </div>

      {/* Selector and Search */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Search Box */}
        <div className="bg-white border border-border-subtle p-6 rounded-card shadow-soft md:col-span-1 space-y-5">
          <h3 className="font-bold text-txt-primary text-sm border-b border-border-subtle pb-3">Search HCP</h3>
          
          <form onSubmit={handleSearchSubmit} className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-txt-muted" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Type doctor's name..."
                className="w-full pl-9 pr-4 py-2.5 bg-bg-main border border-border-subtle rounded-input text-xs text-txt-primary focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>
            <button
              type="submit"
              disabled={loadingInsights || !searchTerm.trim()}
              className="w-full py-2.5 bg-brand-primary hover:bg-brand-hover text-white text-xs font-semibold rounded-button transition-colors disabled:opacity-50 cursor-pointer"
            >
              Analyze Profile
            </button>
          </form>

          {/* Quick List */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xxs font-bold text-txt-muted uppercase tracking-wider">HCP Registry</h4>
            {loadingList ? (
              <p className="text-xs text-txt-muted">Loading registry...</p>
            ) : doctorList.length > 0 ? (
              <div className="max-h-[220px] overflow-y-auto pr-1 space-y-1">
                {doctorList.map((doc, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSearchTerm(doc);
                      fetchInsights(doc);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between hover:bg-brand-extra-light/50 transition-colors cursor-pointer ${
                      insights?.doctor_name === doc ? 'bg-brand-extra-light text-brand-primary' : 'text-txt-secondary'
                    }`}
                  >
                    <span className="truncate">{doc}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-txt-muted" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-txt-muted">No doctors found in history.</p>
            )}
          </div>
        </div>

        {/* Right Dashboard Details */}
        <div className="md:col-span-2">
          {loadingInsights ? (
            <InsightsSkeleton />
          ) : errorMsg ? (
            <div className="bg-white border border-border-subtle p-8 rounded-card shadow-soft text-center h-full flex flex-col items-center justify-center">
              <AlertCircle className="w-10 h-10 text-status-error mb-3" />
              <h3 className="font-bold text-txt-primary">Insights Error</h3>
              <p className="text-sm text-txt-muted mt-1 max-w-md mx-auto">{errorMsg}</p>
            </div>
          ) : insights ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6"
            >
              {/* Doctor Header card */}
              <div className="bg-white border border-border-subtle p-6 rounded-card shadow-soft flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-brand-light text-brand-primary rounded-2xl flex items-center justify-center">
                    <User className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-txt-primary">{insights.doctor_name}</h2>
                    <p className="text-xs text-txt-muted">HCP Profile Analytics Dashboard</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-txt-muted uppercase">Overall Sentiment:</span>
                  <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${getSentimentBadge(insights.overall_sentiment)}`}>
                    {getSentimentIcon(insights.overall_sentiment)}
                    {insights.overall_sentiment}
                  </span>
                </div>
              </div>

              {/* Grid block */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Summary Box */}
                <div className="bg-white border border-border-subtle p-6 rounded-card shadow-soft md:col-span-2 space-y-4">
                  <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
                    <MessageSquare className="w-4.5 h-4.5 text-brand-primary" />
                    <h3 className="font-bold text-txt-primary text-sm">Engagement Summary</h3>
                  </div>
                  <p className="text-sm text-txt-secondary leading-relaxed">
                    {insights.summary}
                  </p>
                </div>

                {/* Products Box */}
                <div className="bg-white border border-border-subtle p-6 rounded-card shadow-soft space-y-4">
                  <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
                    <TrendingUp className="w-4.5 h-4.5 text-brand-primary" />
                    <h3 className="font-bold text-txt-primary text-sm">Top Products</h3>
                  </div>
                  <div className="flex flex-col gap-2">
                    {insights.frequently_discussed_products?.length > 0 ? (
                      insights.frequently_discussed_products.map((p: string, i: number) => (
                        <div key={i} className="flex items-center justify-between text-xs font-bold bg-bg-main border border-border-subtle px-3 py-2 rounded-lg text-txt-secondary">
                          <span className="truncate">{p}</span>
                          <span className="text-xxs text-brand-primary uppercase">Discussed</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-txt-muted">No products discussed yet.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Recommended Action Items */}
              <div className="bg-brand-extra-light border border-brand-light p-6 rounded-card shadow-soft space-y-3">
                <div className="flex items-center gap-2 text-brand-primary">
                  <Lightbulb className="w-5 h-5" />
                  <h3 className="font-bold text-sm">Next Recommended Clinical Action</h3>
                </div>
                <p className="text-sm font-medium text-txt-primary leading-relaxed pl-7">
                  {insights.next_recommended_action}
                </p>
              </div>

              {/* Objections & Timeline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Objections */}
                <div className="bg-white border border-border-subtle p-6 rounded-card shadow-soft space-y-4">
                  <h3 className="font-bold text-txt-primary text-sm border-b border-border-subtle pb-3">Key Feedback & Objections</h3>
                  <ul className="space-y-3">
                    {insights.common_objections?.map((obj: string, i: number) => (
                      <li key={i} className="text-xs text-txt-secondary leading-relaxed flex items-start gap-2 bg-bg-main p-3 rounded-lg border border-border-subtle">
                        <span className="font-bold text-brand-primary mt-0.5">•</span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Timeline */}
                <div className="bg-white border border-border-subtle p-6 rounded-card shadow-soft space-y-4">
                  <h3 className="font-bold text-txt-primary text-sm border-b border-border-subtle pb-3">Interaction Timeline</h3>
                  <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                    {insights.sentiment_trend?.map((item: any, i: number) => (
                      <div key={i} className="flex justify-between items-center text-xs p-2.5 rounded-lg border border-border-subtle bg-bg-main">
                        <span className="font-bold text-txt-primary">{item.date}</span>
                        <span className={`text-xxs font-extrabold px-2 py-0.5 rounded-full border ${getSentimentBadge(item.sentiment)}`}>
                          {item.sentiment}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="bg-white border border-border-subtle p-12 rounded-card shadow-soft text-center h-64 flex flex-col items-center justify-center">
              <HeartHandshake className="w-12 h-12 text-txt-disabled mb-3" />
              <h3 className="font-bold text-txt-primary">HCP Profile Analytics</h3>
              <p className="text-sm text-txt-muted mt-1.5 max-w-sm">
                Select an HCP from the registry or type their name to analyze product history and AI objections reports.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorInsights;
