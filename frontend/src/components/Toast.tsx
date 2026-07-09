import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../redux/store';
import { removeToast } from '../redux/uiSlice';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, AlertCircle, Info, X, AlertTriangle } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const toasts = useSelector((state: RootState) => state.ui.toasts);
  const dispatch = useDispatch();

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-status-success" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-status-error" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-status-warning" />;
      default:
        return <Info className="w-5 h-5 text-status-info" />;
    }
  };

  const getBorderColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'border-status-success/20 bg-status-success/5';
      case 'error':
        return 'border-status-error/20 bg-status-error/5';
      case 'warning':
        return 'border-status-warning/20 bg-status-warning/5';
      default:
        return 'border-status-info/20 bg-status-info/5';
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-md w-full pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border backdrop-blur-md shadow-lg ${getBorderColor(toast.type)}`}
          >
            <div className="mt-0.5">{getIcon(toast.type)}</div>
            <div className="flex-1 text-sm font-medium text-txt-primary">
              {toast.message}
            </div>
            <button
              onClick={() => dispatch(removeToast(toast.id))}
              className="text-txt-muted hover:text-txt-primary transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default ToastContainer;
