import React from 'react';
import { LayoutGrid, UtensilsCrossed, Package, Smartphone, Flame, AlertCircle } from 'lucide-react';

export type ActiveView = 'pos' | 'kds' | 'inventory' | 'customer_qr';

interface NavigationProps {
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  kdsCount: number;
  lowStockCount: number;
  billRequestedCount: number;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeView,
  onViewChange,
  kdsCount,
  lowStockCount,
  billRequestedCount,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-cave-900/90 backdrop-blur-md border-b border-cave-700/80 px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-torch-dark to-torch flex items-center justify-center text-cave-950 font-bold shadow-torch-glow">
            <Flame className="w-5 h-5 fill-cave-950 text-cave-950" />
          </div>
          <div>
            <h1 className="font-display font-bold text-base tracking-wide text-cave-100">
              CAVERN HEARTH OS
            </h1>
            <p className="text-[11px] text-cave-400 font-mono">Restaurant Management & Billing SaaS</p>
          </div>
        </div>

        {/* View Switcher Tabs */}
        <nav className="flex items-center gap-1.5 bg-cave-950 p-1.5 rounded-xl border border-cave-700/70 overflow-x-auto max-w-full">
          <button
            onClick={() => onViewChange('pos')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition whitespace-nowrap ${
              activeView === 'pos'
                ? 'bg-torch text-cave-950 shadow-torch-glow'
                : 'text-cave-300 hover:text-cave-100 hover:bg-cave-850'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>POS Cashier Floor</span>
            {billRequestedCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-amber-500 text-cave-950 text-[10px] font-bold flex items-center justify-center animate-bounce">
                {billRequestedCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onViewChange('kds')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition whitespace-nowrap ${
              activeView === 'kds'
                ? 'bg-torch text-cave-950 shadow-torch-glow'
                : 'text-cave-300 hover:text-cave-100 hover:bg-cave-850'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Chef KDS</span>
            {kdsCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-cave-800 text-torch text-[10px] font-bold flex items-center justify-center border border-cave-700">
                {kdsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onViewChange('inventory')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition whitespace-nowrap ${
              activeView === 'inventory'
                ? 'bg-torch text-cave-950 shadow-torch-glow'
                : 'text-cave-300 hover:text-cave-100 hover:bg-cave-850'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Inventory & BOM</span>
            {lowStockCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-magma text-white text-[10px] font-bold flex items-center justify-center">
                {lowStockCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onViewChange('customer_qr')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 transition whitespace-nowrap ${
              activeView === 'customer_qr'
                ? 'bg-torch text-cave-950 shadow-torch-glow'
                : 'text-cave-300 hover:text-cave-100 hover:bg-cave-850'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Customer QR Menu</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
