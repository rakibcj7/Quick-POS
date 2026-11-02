import React from 'react';
import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toasts = [], removeToast } = useApp() || {};

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onClick={() => removeToast && removeToast(toast.id)}
          className="pointer-events-auto bg-black text-white text-xs px-3 py-1.5 rounded-full shadow-lg cursor-pointer animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          Done!
        </div>
      ))}
    </div>
  );
}
