import React from 'react';
import { CheckCircle2, Info, Mail, AlertCircle, X } from 'lucide-react';
import { useCampusFind } from '../context/CampusFindContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useCampusFind();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-full max-w-sm pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const iconMap = {
          email: <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
          success: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />,
          info: <Info className="w-4 h-4 text-[#1B365D] shrink-0 mt-0.5" />,
          error: <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />,
        };

        const borderMap = {
          email: 'border-amber-200 bg-white',
          success: 'border-emerald-200 bg-white',
          info: 'border-slate-200 bg-white',
          error: 'border-red-200 bg-white',
        };

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-lg border p-3.5 shadow-lg shadow-slate-900/10 flex items-start gap-3 transition-all duration-150 ${borderMap[toast.variant]}`}
          >
            {iconMap[toast.variant]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 leading-snug">
                {toast.title}
              </p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {toast.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
