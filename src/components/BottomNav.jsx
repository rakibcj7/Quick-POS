import React from 'react';
import { NavLink } from 'react-router-dom';
import { House, Receipt, Package, Users, BarChart3 } from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Home', to: '/', icon: House, end: true },
  { label: 'Sales', to: '/sales', icon: Receipt },
  { label: 'Products', to: '/products', icon: Package },
  { label: 'Customers', to: '/customers', icon: Users },
  { label: 'Reports', to: '/reports', icon: BarChart3 },
];

export default function BottomNav() {
  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-gray-200 pb-[env(safe-area-inset-bottom)]"
      role="navigation"
      aria-label="Bottom Navigation"
    >
      <div className="max-w-lg mx-auto flex items-center justify-around h-16 px-1">
        {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 py-1.5 transition-colors select-none ${
                isActive
                  ? 'text-primary-600 font-semibold'
                  : 'text-gray-400 hover:text-gray-600 font-medium'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-6 h-6 transition-transform ${
                    isActive ? 'scale-105 stroke-[2.25]' : 'stroke-2'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[10px] mt-1 leading-tight tracking-tight">
                  {label}
                </span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
