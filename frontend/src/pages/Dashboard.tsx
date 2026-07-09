import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import type { RootState } from '../redux/store';
import { setInteractions, setFollowups } from '../redux/historySlice';
import { apiService } from '../services/api';
import { CardSkeleton } from '../components/SkeletonLoader';
import { 
  Users, 
  Clipboard, 
  Clock, 
  AlertCircle, 
  Calendar, 
  ArrowRight,
  BrainCircuit,
  HeartHandshake
} from 'lucide-react';
import { motion } from 'framer-motion';

export const Dashboard: React.FC = () => {
  const dispatch = useDispatch();
  const interactions = useSelector((state: RootState) => state.history.interactions);
  const followups = useSelector((state: RootState) => state.history.followups);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        const [ints, fws] = await Promise.all([
          apiService.getInteractions(),
          apiService.getFollowups(),
        ]);
        dispatch(setInteractions(ints));
        dispatch(setFollowups(fws));
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, [dispatch]);

  // Aggregate stats
  const totalInteractions = interactions.length;
  const uniqueDoctors = new Set(interactions.map(i => i.doctor_name)).size;
  const pendingFollowups = followups.filter(f => f.priority !== 'Critical').length;
  const criticalFollowups = followups.filter(f => f.priority === 'Critical').length;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-txt-primary">Clinical Dashboard</h1>
          <p className="text-sm text-txt-muted">Loading metrics and schedules...</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <CardSkeleton count={4} />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">Clinical Dashboard</h1>
          <p className="text-sm text-txt-muted">Welcome back. Manage your doctor interactions and upcoming activities.</p>
        </div>
        <Link
          to="/log"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-button text-sm font-semibold text-white bg-brand-primary hover:bg-brand-hover shadow-md hover:scale-102 transition-all cursor-pointer"
        >
          <BrainCircuit className="w-4.5 h-4.5" />
          Log New Interaction
        </Link>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Total HCPs */}
        <motion.div
          variants={itemVariants}
          className="bg-white border border-border-subtle rounded-card shadow-soft p-6 flex items-center gap-5 hover:shadow-md transition-shadow"
        >
          <div className="w-14 h-14 rounded-2xl bg-brand-light text-brand-primary flex items-center justify-center">
            <Users className="w-6.5 h-6.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-txt-muted uppercase tracking-wider">Total HCPs</p>
            <h3 className="text-2xl font-bold text-txt-primary mt-1">{uniqueDoctors}</h3>
          </div>
        </motion.div>

        {/* Card 2: Interactions */}
        <motion.div
          variants={itemVariants}
          className="bg-white border border-border-subtle rounded-card shadow-soft p-6 flex items-center gap-5 hover:shadow-md transition-shadow"
        >
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-status-success flex items-center justify-center">
            <Clipboard className="w-6.5 h-6.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-txt-muted uppercase tracking-wider">Interactions</p>
            <h3 className="text-2xl font-bold text-txt-primary mt-1">{totalInteractions}</h3>
          </div>
        </motion.div>

        {/* Card 3: Pending Followups */}
        <motion.div
          variants={itemVariants}
          className="bg-white border border-border-subtle rounded-card shadow-soft p-6 flex items-center gap-5 hover:shadow-md transition-shadow"
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Clock className="w-6.5 h-6.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-txt-muted uppercase tracking-wider">Pending Follow-ups</p>
            <h3 className="text-2xl font-bold text-txt-primary mt-1">{pendingFollowups}</h3>
          </div>
        </motion.div>

        {/* Card 4: Critical Action Items */}
        <motion.div
          variants={itemVariants}
          className="bg-white border border-border-subtle rounded-card shadow-soft p-6 flex items-center gap-5 hover:shadow-md transition-shadow"
        >
          <div className="w-14 h-14 rounded-2xl bg-rose-100 text-status-error flex items-center justify-center">
            <AlertCircle className="w-6.5 h-6.5" />
          </div>
          <div>
            <p className="text-xs font-bold text-txt-muted uppercase tracking-wider">Critical Alerts</p>
            <h3 className="text-2xl font-bold text-txt-primary mt-1">{criticalFollowups}</h3>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Follow-up recommendations */}
        <motion.div
          variants={itemVariants}
          className="lg:col-span-2 bg-white border border-border-subtle rounded-card shadow-soft p-6 flex flex-col"
        >
          <div className="flex items-center justify-between pb-4 border-b border-border-subtle mb-5">
            <div>
              <h3 className="font-bold text-txt-primary text-lg">Follow-up Action Plan</h3>
              <p className="text-xs text-txt-muted">AI-prioritized interactions needing immediate feedback.</p>
            </div>
            <span className="text-xs font-bold bg-brand-light text-brand-primary px-3 py-1 rounded-full">
              {followups.length} Tasks
            </span>
          </div>

          <div className="flex-1 space-y-4 max-h-[400px] overflow-y-auto pr-2">
            {followups.length > 0 ? (
              followups.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-4 p-4 rounded-xl border border-border-subtle hover:bg-bg-secondary/50 transition-colors"
                >
                  <div className={`mt-0.5 px-2.5 py-1 rounded-full text-xxs font-extrabold uppercase border ${
                    item.priority === 'Critical'
                      ? 'bg-rose-100 text-status-error border-rose-200'
                      : item.priority === 'High'
                      ? 'bg-amber-100 text-amber-700 border-amber-200'
                      : 'bg-brand-extra-light text-brand-primary border-brand-light'
                  }`}>
                    {item.priority}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-txt-primary">{item.doctor_name}</h4>
                    <p className="text-xs text-txt-muted mt-0.5">{item.hospital}</p>
                    <p className="text-xs text-txt-secondary mt-1.5 leading-relaxed">{item.reason}</p>
                  </div>
                  <div className="text-right">
                    <span className="flex items-center gap-1 text-xs text-txt-muted font-semibold">
                      <Calendar className="w-3.5 h-3.5" />
                      {item.follow_up_date}
                    </span>
                    <Link
                      to={`/insights?doctor=${encodeURIComponent(item.doctor_name)}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:text-brand-hover mt-3 cursor-pointer"
                    >
                      Insights
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-center">
                <HeartHandshake className="w-10 h-10 text-txt-disabled mb-3" />
                <p className="text-sm font-bold text-txt-secondary">No upcoming follow-ups found.</p>
                <p className="text-xs text-txt-muted mt-1">Excellent! All interactions are currently up-to-date.</p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Right Column: Timeline / Quick Navigation */}
        <motion.div
          variants={itemVariants}
          className="bg-white border border-border-subtle rounded-card shadow-soft p-6 flex flex-col"
        >
          <div className="pb-4 border-b border-border-subtle mb-5">
            <h3 className="font-bold text-txt-primary text-lg">Recent Engagements</h3>
            <p className="text-xs text-txt-muted">Chronological record of recent HCP logs.</p>
          </div>

          <div className="flex-1 space-y-5 max-h-[400px] overflow-y-auto pr-2">
            {interactions.length > 0 ? (
              interactions.slice(0, 5).map((item) => (
                <div key={item.id} className="relative pl-5 border-l-2 border-brand-light last:border-l-0 pb-1">
                  <div className="absolute -left-[6px] top-1 w-2.5 h-2.5 bg-brand-primary rounded-full ring-4 ring-brand-light" />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xxs font-bold text-txt-muted uppercase tracking-wider">{item.interaction_date}</span>
                    <span className={`text-xxs font-bold px-2 py-0.5 rounded-full border ${
                      item.sentiment === 'Positive'
                        ? 'bg-status-success/10 text-status-success border-status-success/20'
                        : 'bg-brand-light text-brand-primary border-brand-light'
                    }`}>
                      {item.sentiment}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-txt-primary mt-1">{item.doctor_name}</h4>
                  <p className="text-xs text-txt-muted mt-0.5">{item.hospital}</p>
                  <p className="text-xs text-txt-secondary mt-1.5 line-clamp-2 leading-relaxed">{item.summary}</p>
                </div>
              ))
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-center">
                <Clipboard className="w-10 h-10 text-txt-disabled mb-3" />
                <p className="text-sm font-bold text-txt-secondary">No recent meetings found.</p>
                <p className="text-xs text-txt-muted mt-1">Start by logging your first interaction.</p>
              </div>
            )}
          </div>
          
          <div className="pt-4 border-t border-border-subtle mt-4 text-center">
            <Link
              to="/history"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:text-brand-hover cursor-pointer"
            >
              View Full History Log
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;
