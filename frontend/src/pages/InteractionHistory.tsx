import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../redux/store';
import { setInteractions, deleteInteractionFromHistory, updateInteractionInHistory } from '../redux/historySlice';
import { addToast } from '../redux/uiSlice';
import { apiService } from '../services/api';
import { TableSkeleton } from '../components/SkeletonLoader';
import { 
  Search, 
  Hospital as HospIcon, 
  Trash2, 
  Eye, 
  Edit3, 
  X, 
  AlertTriangle,
  FolderOpen,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const InteractionHistory: React.FC = () => {
  const dispatch = useDispatch();
  const interactions = useSelector((state: RootState) => state.history.interactions);
  const [loading, setLoading] = useState(true);
  
  // Local Filter state
  const [searchDoctor, setSearchDoctor] = useState('');
  const [searchHospital, setSearchHospital] = useState('');
  
  // Local Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Selected interactions for modals
  const [viewingInteraction, setViewingInteraction] = useState<any | null>(null);
  const [editingInteraction, setEditingInteraction] = useState<any | null>(null);
  const [deletingInteraction, setDeletingInteraction] = useState<any | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchInteractions = async () => {
    try {
      setLoading(true);
      const data = await apiService.getInteractions();
      dispatch(setInteractions(data));
    } catch (e) {
      console.error('Failed to load history:', e);
      dispatch(addToast({ type: 'error', message: 'Failed to fetch interaction logs. Checking database.' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInteractions();
  }, [dispatch]);

  // Filtering Logic
  const filteredInteractions = interactions.filter((item) => {
    const docMatch = item.doctor_name.toLowerCase().includes(searchDoctor.toLowerCase());
    const hospMatch = item.hospital.toLowerCase().includes(searchHospital.toLowerCase());
    return docMatch && hospMatch;
  });

  // Pagination Calculations
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredInteractions.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredInteractions.length / itemsPerPage);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiService.deleteInteraction(id);
      dispatch(deleteInteractionFromHistory(id));
      dispatch(addToast({ type: 'success', message: 'Interaction record deleted successfully.' }));
      setDeletingInteraction(null);
    } catch (e) {
      dispatch(addToast({ type: 'error', message: 'Failed to delete record.' }));
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInteraction.doctor_name || !editingInteraction.hospital || !editingInteraction.summary) {
      dispatch(addToast({ type: 'error', message: 'Please fill in required fields.' }));
      return;
    }

    setSavingEdit(true);
    try {
      const result = await apiService.updateInteraction(editingInteraction.id, editingInteraction);
      dispatch(updateInteractionInHistory(result));
      dispatch(addToast({ type: 'success', message: 'Interaction updated successfully!' }));
      setEditingInteraction(null);
    } catch (e) {
      dispatch(addToast({ type: 'error', message: 'Failed to save changes.' }));
    } finally {
      setSavingEdit(false);
    }
  };

  const getSentimentStyle = (sentiment: string) => {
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
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold text-txt-primary tracking-tight">Interaction History</h1>
        <p className="text-sm text-txt-muted">Audit and search all previously saved healthcare provider interactions.</p>
      </div>

      {/* Filter and Search Bar Container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-border-subtle p-5 rounded-card shadow-soft">
        <div className="relative">
          <Search className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-txt-muted" />
          <input
            type="text"
            value={searchDoctor}
            onChange={(e) => {
              setSearchDoctor(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Filter by Doctor name..."
            className="w-full pl-10 pr-4 py-3 bg-bg-main border border-border-subtle rounded-input focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm text-txt-primary"
          />
        </div>
        <div className="relative">
          <HospIcon className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-txt-muted" />
          <input
            type="text"
            value={searchHospital}
            onChange={(e) => {
              setSearchHospital(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Filter by Hospital name..."
            className="w-full pl-10 pr-4 py-3 bg-bg-main border border-border-subtle rounded-input focus:outline-none focus:ring-2 focus:ring-brand-primary text-sm text-txt-primary"
          />
        </div>
      </div>

      {/* Table Section */}
      {loading ? (
        <TableSkeleton />
      ) : currentItems.length > 0 ? (
        <div className="bg-white border border-border-subtle rounded-card shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-bg-main border-b border-border-subtle text-xxs font-bold text-txt-muted uppercase tracking-wider">
                  <th className="px-6 py-4">Doctor</th>
                  <th className="px-6 py-4">Hospital / Specialty</th>
                  <th className="px-6 py-4">Date & Type</th>
                  <th className="px-6 py-4 max-w-xs">Summary</th>
                  <th className="px-6 py-4">Sentiment</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-sm">
                {currentItems.map((item) => (
                  <tr key={item.id} className="hover:bg-brand-extra-light/30 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-txt-primary">{item.doctor_name}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-txt-secondary">{item.hospital}</p>
                      <p className="text-xxs text-txt-muted mt-0.5">{item.specialization}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-txt-primary font-semibold">{item.interaction_date}</p>
                      <span className="inline-block text-xxs text-txt-muted font-bold uppercase mt-0.5">{item.interaction_type}</span>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <p className="truncate text-txt-secondary" title={item.summary}>
                        {item.summary}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block text-xxs font-bold px-2 py-0.5 rounded-full border ${getSentimentStyle(item.sentiment)}`}>
                        {item.sentiment}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => setViewingInteraction(item)}
                        className="inline-flex p-2 rounded-lg bg-brand-extra-light text-brand-primary hover:bg-brand-light transition-colors cursor-pointer"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingInteraction({ ...item, productsRaw: (item.products || []).join(', ') })}
                        className="inline-flex p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-colors cursor-pointer"
                        title="Edit details"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingInteraction(item)}
                        className="inline-flex p-2 rounded-lg bg-rose-50 text-status-error hover:bg-rose-100 transition-colors cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border-subtle px-6 py-4 bg-white">
              <span className="text-xs text-txt-muted font-medium">
                Showing page <strong className="text-txt-primary">{currentPage}</strong> of <strong className="text-txt-primary">{totalPages}</strong> ({filteredInteractions.length} logs)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="flex items-center justify-center p-2 rounded-lg border border-border-subtle hover:bg-bg-secondary text-txt-secondary disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4.5 h-4.5" />
                </button>
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="flex items-center justify-center p-2 rounded-lg border border-border-subtle hover:bg-bg-secondary text-txt-secondary disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-border-subtle rounded-card shadow-soft p-12 text-center max-w-lg mx-auto">
          <FolderOpen className="w-12 h-12 text-txt-disabled mx-auto mb-4" />
          <h3 className="text-base font-bold text-txt-primary">No Records Found</h3>
          <p className="text-sm text-txt-muted mt-1.5 leading-relaxed">
            There are no saved interactions matching the search criteria. Try modifying your filters or log a new meeting.
          </p>
        </div>
      )}

      {/* VIEW MODAL */}
      <AnimatePresence>
        {viewingInteraction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-txt-primary/30 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-card border border-border-subtle shadow-lg max-w-2xl w-full max-h-[85vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center p-6 border-b border-border-subtle">
                <h2 className="font-extrabold text-txt-primary text-lg">HCP Meeting Transcript</h2>
                <button onClick={() => setViewingInteraction(null)} className="p-1 rounded-lg hover:bg-bg-secondary text-txt-muted cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-5">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">HCP Name</label>
                    <p className="font-semibold text-txt-primary mt-0.5">{viewingInteraction.doctor_name}</p>
                  </div>
                  <div>
                    <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Hospital</label>
                    <p className="font-semibold text-txt-primary mt-0.5">{viewingInteraction.hospital}</p>
                  </div>
                  <div>
                    <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Specialty</label>
                    <p className="font-semibold text-txt-primary mt-0.5">{viewingInteraction.specialization}</p>
                  </div>
                  <div>
                    <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Meeting Type</label>
                    <p className="font-semibold text-txt-primary mt-0.5">{viewingInteraction.interaction_type}</p>
                  </div>
                  <div>
                    <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Meeting Date</label>
                    <p className="font-semibold text-txt-primary mt-0.5">{viewingInteraction.interaction_date}</p>
                  </div>
                  <div>
                    <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Follow-up Date</label>
                    <p className="font-semibold text-txt-primary mt-0.5">{viewingInteraction.follow_up_date || 'None'}</p>
                  </div>
                </div>

                <div>
                  <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Discussed Products</label>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {viewingInteraction.products?.length > 0 ? (
                      viewingInteraction.products.map((p: string, i: number) => (
                        <span key={i} className="text-xs font-bold bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full border border-brand-primary/10">
                          {p}
                        </span>
                      ))
                    ) : (
                      <p className="text-xs font-medium text-txt-muted">None specified</p>
                    )}
                  </div>
                </div>

                <div className="border-t border-border-subtle pt-4">
                  <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Executive Summary</label>
                  <p className="text-sm text-txt-secondary leading-relaxed mt-1">{viewingInteraction.summary}</p>
                </div>

                <div>
                  <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Objections & Outcomes</label>
                  <p className="text-sm text-txt-secondary leading-relaxed mt-1">{viewingInteraction.outcome}</p>
                </div>

                {viewingInteraction.notes && (
                  <div className="bg-bg-main p-4 rounded-xl border border-border-subtle">
                    <label className="text-xxs font-bold text-txt-muted uppercase tracking-wider">Raw Discussion Log</label>
                    <p className="text-xs text-txt-secondary font-mono leading-relaxed mt-1 whitespace-pre-wrap">{viewingInteraction.notes}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EDIT MODAL */}
      <AnimatePresence>
        {editingInteraction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-txt-primary/30 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-card border border-border-subtle shadow-lg max-w-2xl w-full max-h-[85vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center p-6 border-b border-border-subtle">
                <h2 className="font-extrabold text-txt-primary text-lg">Modify Interaction Record</h2>
                <button onClick={() => setEditingInteraction(null)} className="p-1 rounded-lg hover:bg-bg-secondary text-txt-muted cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleEditSubmit} className="p-6 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-txt-muted uppercase mb-1">Doctor Name</label>
                    <input
                      type="text"
                      value={editingInteraction.doctor_name}
                      onChange={(e) => setEditingInteraction({ ...editingInteraction, doctor_name: e.target.value })}
                      className="w-full px-3 py-2 bg-white text-txt-primary border border-border-subtle rounded-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-txt-muted uppercase mb-1">Hospital</label>
                    <input
                      type="text"
                      value={editingInteraction.hospital}
                      onChange={(e) => setEditingInteraction({ ...editingInteraction, hospital: e.target.value })}
                      className="w-full px-3 py-2 bg-white text-txt-primary border border-border-subtle rounded-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-txt-muted uppercase mb-1">Specialty</label>
                    <input
                      type="text"
                      value={editingInteraction.specialization}
                      onChange={(e) => setEditingInteraction({ ...editingInteraction, specialization: e.target.value })}
                      className="w-full px-3 py-2 bg-white text-txt-primary border border-border-subtle rounded-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-txt-muted uppercase mb-1">Meeting Date</label>
                    <input
                      type="date"
                      value={editingInteraction.interaction_date}
                      onChange={(e) => setEditingInteraction({ ...editingInteraction, interaction_date: e.target.value })}
                      className="w-full px-3 py-2 bg-white text-txt-primary border border-border-subtle rounded-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-txt-muted uppercase mb-1">Products Discussed</label>
                    <input
                      type="text"
                      value={editingInteraction.productsRaw}
                      onChange={(e) => setEditingInteraction({ 
                        ...editingInteraction, 
                        productsRaw: e.target.value,
                        products: e.target.value.split(',').map((p: string) => p.trim()).filter(Boolean)
                      })}
                      className="w-full px-3 py-2 bg-white text-txt-primary border border-border-subtle rounded-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-txt-muted uppercase mb-1">Next Follow-up</label>
                    <input
                      type="date"
                      value={editingInteraction.follow_up_date || ''}
                      onChange={(e) => setEditingInteraction({ ...editingInteraction, follow_up_date: e.target.value || null })}
                      className="w-full px-3 py-2 bg-white text-txt-primary border border-border-subtle rounded-input text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-txt-muted uppercase mb-1">Summary</label>
                  <textarea
                    rows={3}
                    value={editingInteraction.summary}
                    onChange={(e) => setEditingInteraction({ ...editingInteraction, summary: e.target.value })}
                    className="w-full px-3 py-2 bg-white text-txt-primary border border-border-subtle rounded-input text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-txt-muted uppercase mb-1">Objections & Outcomes</label>
                  <textarea
                    rows={2}
                    value={editingInteraction.outcome}
                    onChange={(e) => setEditingInteraction({ ...editingInteraction, outcome: e.target.value })}
                    className="w-full px-3 py-2 bg-white text-txt-primary border border-border-subtle rounded-input text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
                  <button
                    type="button"
                    onClick={() => setEditingInteraction(null)}
                    className="px-4 py-2 border border-border-subtle rounded-button text-sm text-txt-secondary hover:bg-bg-secondary cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="px-5 py-2 bg-brand-primary hover:bg-brand-hover text-white rounded-button text-sm font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION MODAL */}
      <AnimatePresence>
        {deletingInteraction && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-txt-primary/30 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-card border border-border-subtle p-6 max-w-sm w-full text-center shadow-lg"
            >
              <AlertTriangle className="w-12 h-12 text-status-error mx-auto mb-4" />
              <h3 className="text-base font-bold text-txt-primary">Confirm Deletion</h3>
              <p className="text-xs text-txt-muted mt-2 leading-relaxed">
                Are you sure you want to permanently delete the interaction with <strong>{deletingInteraction.doctor_name}</strong>? This action cannot be undone.
              </p>
              <div className="flex gap-2 justify-center mt-6">
                <button
                  onClick={() => setDeletingInteraction(null)}
                  className="px-4 py-2 border border-border-subtle rounded-button text-sm text-txt-secondary hover:bg-bg-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deletingInteraction.id)}
                  className="px-4 py-2 bg-status-error hover:bg-status-error/90 text-white rounded-button text-sm font-semibold cursor-pointer"
                >
                  Delete Log
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InteractionHistory;
