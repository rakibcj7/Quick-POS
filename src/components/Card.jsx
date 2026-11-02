import React from 'react';

export default function Card({ children, className = '', onClick, ...props }) {
  const isClickable = Boolean(onClick);
  const clickableClasses = isClickable
    ? 'cursor-pointer hover:shadow-md active:scale-[0.99] transition-all'
    : '';

  return (
    <div
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick(e);
              }
            }
          : undefined
      }
      className={`card ${clickableClasses} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
