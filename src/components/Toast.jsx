import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const TOAST_STYLES = {
  success: {
    container: 'bg-green-50 text-green-900 border-green-200',
    icon: CheckCircle2,
    iconColor: 'text-green-600',
  },
  error: {
    container: 'bg-red-50 text-primary-900 border-red-200',
    icon: AlertCircle,
    iconColor: 'text-primary-600',
  },
  info: {
    container: 'bg-blue-50 text-blue-900 border-blue-200',
    icon: Info,
    iconColor: 'text-blue-600',
  },
  warning: {
    container: 'bg-yellow-50 text-yellow-900 border-yellow-200',
    icon: AlertTriangle,
    iconColor: 'text-yellow-600',
  },
};

export default function Toast() {
  const { toasts = [], removeToast } = useApp() || {};

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4 flex flex-col gap-2 pointer-events-none"
      role="region"
      aria-label="Notifications"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        const Icon = style.icon;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl px-4 py-3 shadow-lg border flex items-center justify-between gap-3 text-sm font-medium transition-all animate-in slide-in-from-top-3 fade-in duration-200 ${style.container}`}
            role="alert"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon
                className={`w-4 h-4 flex-shrink-0 ${style.iconColor}`}
                aria-hidden="true"
              />
              <span className="truncate leading-snug">{toast.message}</span>
            </div>

            {removeToast && (
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="p-1 -mr-1 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-black/5 transition-colors flex-shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
