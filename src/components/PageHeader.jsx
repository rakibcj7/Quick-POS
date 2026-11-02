import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

export default function PageHeader({ title, subtitle, backTo, action }) {
  return (
    <div className="flex items-center justify-between mb-4 gap-3">
      <div className="flex items-center gap-2 min-w-0">
        {backTo && (
          <Link
            to={backTo}
            className="p-1.5 -ml-1.5 text-gray-700 hover:text-black hover:bg-gray-100 rounded-xl transition-colors flex-shrink-0"
            aria-label="Go back"
          >
            <ChevronLeft className="w-6 h-6" />
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-gray-900 truncate">{title}</h1>
          {subtitle && (
            <p className="text-sm text-gray-500 truncate mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}
