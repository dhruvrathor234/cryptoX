import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useExchange } from '../context/ExchangeContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useExchange();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto rounded-lg border border-slate-200 dark:border-[#1E293B] bg-white dark:bg-[#0F1624] shadow-xl p-3.5 flex items-start gap-3"
        >
          {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#10B981] mt-0.5 shrink-0" />}
          {t.type === 'error' && <AlertCircle className="w-4 h-4 text-[#F43F5E] mt-0.5 shrink-0" />}
          {t.type === 'info' && <Info className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />}
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-[#E2E8F0]">{t.title}</div>
            {t.message && <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">{t.message}</div>}
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-[#E2E8F0]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
