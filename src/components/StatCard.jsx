import React from 'react';

export default function StatCard({
  label,
  value,
  icon: Icon,
  color = 'text-primary-600',
  trend,
  className = '',
}) {
  return (
    <div className={`stat-card ${className}`.trim()}>
      <div className="flex items-center gap-1.5 text-sm text-gray-500">
        {Icon && <Icon className="w-4 h-4 text-gray-400 flex-shrink-0" aria-hidden="true" />}
        <span className="font-medium truncate">{label}</span>
      </div>
      <div className={`text-xl sm:text-2xl font-bold tracking-tight break-words ${color}`}>
        {value}
      </div>
      {trend && (
        <p className="text-xs text-gray-500 font-normal mt-0.5">{trend}</p>
      )}
    </div>
  );
}
