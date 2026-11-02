import React, { useRef } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({
  value = '',
  onChange,
  placeholder = 'Search...',
  onClear,
  className = '',
  ...props
}) {
  const inputRef = useRef(null);

  const handleClear = () => {
    if (onClear) {
      onClear();
    }
    if (onChange) {
      // Pass synthetic event compatible with both event-based and direct handlers
      const syntheticEvent = {
        target: { value: '' },
        currentTarget: { value: '' },
      };
      onChange(syntheticEvent);
    }
    inputRef.current?.focus();
  };

  return (
    <div className={`relative w-full ${className}`.trim()}>
      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
        <Search className="w-4 h-4 stroke-[2]" aria-hidden="true" />
      </div>

      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full pl-10 pr-10 py-2.5 bg-gray-100 border border-transparent rounded-xl text-base sm:text-sm text-black placeholder-gray-400 focus:outline-none focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
        {...props}
      />

      {Boolean(value) && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
          aria-label="Clear search input"
        >
          <span className="w-5 h-5 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors">
            <X className="w-3 h-3 text-gray-600" aria-hidden="true" />
          </span>
        </button>
      )}
    </div>
  );
}
