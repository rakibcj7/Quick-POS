import React from 'react';
import { Loader2 } from 'lucide-react';

const SIZE_MAP = {
  sm: 'w-4 h-4',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
};

export default function LoadingSpinner({
  size = 'md',
  className = '',
  label,
}) {
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <div
      className={`flex flex-col items-center justify-center p-4 gap-2 ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      <Loader2
        className={`${sizeClass} text-primary-600 animate-spin`}
        aria-hidden="true"
      />
      {label && (
        <span className="text-xs text-gray-500 font-medium">{label}</span>
      )}
      <span className="sr-only">Loading...</span>
    </div>
  );
}
