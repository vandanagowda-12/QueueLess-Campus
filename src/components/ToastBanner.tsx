import React from 'react';
import { Bell, CheckCircle2, AlertTriangle, X, Info } from 'lucide-react';
import { useQueueLess } from '../hooks/useQueueLessStore';

export const ToastBanner: React.FC = () => {
  const { toast, dismissToast } = useQueueLess();
  if (!toast) return null;

  const toneStyles = {
    info: 'bg-slate-900 text-white border-slate-800',
    success: 'bg-emerald-900 text-white border-emerald-800',
    warning: 'bg-amber-900 text-white border-amber-800',
    error: 'bg-red-900 text-white border-red-800',
  }[toast.tone];

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'warning' || toast.tone === 'error'
      ? AlertTriangle
      : toast.title.toLowerCase().includes('token')
      ? Bell
      : Info;

  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-50 animate-enter">
      <div
        className={`rounded-2xl border shadow-lg p-3.5 flex items-start gap-3 ${toneStyles}`}
        role="status"
      >
        <Icon className="w-5 h-5 shrink-0 mt-0.5 text-teal-300" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-snug">{toast.title}</p>
          <p className="text-xs text-white/80 mt-0.5 leading-relaxed">{toast.message}</p>
        </div>
        <button
          type="button"
          onClick={dismissToast}
          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
