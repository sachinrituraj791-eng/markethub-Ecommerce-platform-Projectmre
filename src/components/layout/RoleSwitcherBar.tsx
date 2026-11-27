import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { ShieldCheck, ShoppingBag, Store } from 'lucide-react';

export const RoleSwitcherBar: React.FC = () => {
  const { role, switchRole } = useAuth();

  const personas: { role: UserRole; label: string; name: string; icon: any; color: string }[] = [
    {
      role: 'buyer',
      label: 'Buyer Mode',
      name: 'Rahul Sharma',
      icon: ShoppingBag,
      color: 'bg-blue-600 hover:bg-blue-700 text-white',
    },
    {
      role: 'seller',
      label: 'Seller Center',
      name: 'Rajesh AudioHub',
      icon: Store,
      color: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
    {
      role: 'admin',
      label: 'Admin Panel',
      name: 'Platform Admin',
      icon: ShieldCheck,
      color: 'bg-purple-600 hover:bg-purple-700 text-white',
    },
  ];

  return (
    <div className="bg-slate-900 border-b border-slate-800 text-xs text-slate-300 py-1.5 px-4 sticky top-0 z-40 select-none">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2">
          <span className="font-bold text-amber-400 bg-amber-950/80 border border-amber-800/60 px-2.5 py-0.5 rounded text-[11px] tracking-wide">
            MARKETHUB
          </span>
          <span className="text-slate-400 hidden sm:inline text-[11px]">
            Multi-Vendor E-Commerce Platform
          </span>
        </div>

        {/* Role Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-slate-400 hidden lg:inline">Switch Role:</span>
          <div className="flex items-center bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/60 gap-1">
            {personas.map((p) => {
              const Icon = p.icon;
              const isActive = role === p.role;
              return (
                <button
                  key={p.role}
                  onClick={() => switchRole(p.role)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                    isActive
                      ? `${p.color} shadow-sm font-semibold`
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                  }`}
                  title={`Switch to ${p.label} (${p.name})`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
