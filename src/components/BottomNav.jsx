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
      className="app-bottom-nav fixed bottom-0 inset-x-0 z-30 border-t border-gray-200 pb-[env(safe-area-inset-bottom)]"
      role="navigation"
      aria-label="Bottom Navigation"
    >
      <div className="bottom-nav-inner">
        {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `bottom-nav-link transition-colors select-none ${isActive ? 'active' : ''}`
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
                <span>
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
