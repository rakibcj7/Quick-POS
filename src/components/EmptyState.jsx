import React from 'react';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`.trim()}
    >
      {Icon && (
        <Icon
          className="w-12 h-12 text-gray-400 mb-3 stroke-[1.5]"
          aria-hidden="true"
        />
      )}
      <h3 className="text-base font-semibold text-gray-800 tracking-tight">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-gray-500 max-w-xs mt-1 leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
