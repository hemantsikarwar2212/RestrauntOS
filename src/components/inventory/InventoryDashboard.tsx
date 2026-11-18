import React, { useState } from 'react';
import { Package, AlertCircle, ShieldAlert, Plus, Trash2, BookOpen, Search, ArrowDownRight } from 'lucide-react';
import { InventoryItem } from '../../inventory/types';
import { MenuItem } from '../../menu/menu-service';

interface InventoryDashboardProps {
  inventory: InventoryItem[];
  menuItems: MenuItem[];
  onRestock: (id: string, quantity: number, notes?: string) => void;
  onLogWastage: (id: string, quantity: number, reason: string) => void;
}

export const InventoryDashboard: React.FC<InventoryDashboardProps> = ({
  inventory,
  menuItems,
  onRestock,
  onLogWastage,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [search, setSearch] = useState<string>('');
  const [activeDishBOM, setActiveDishBOM] = useState<MenuItem | null>(null);

  // Quick Restock & Spoilage Modal State
  const [restockItem, setRestockItem] = useState<InventoryItem | null>(null);
  const [restockQty, setRestockQty] = useState<number>(5);

  const [wastageItem, setWastageItem] = useState<InventoryItem | null>(null);
  const [wastageQty, setWastageQty] = useState<number>(1);
  const [wastageReason, setWastageReason] = useState<string>('Perished / Expired shelf life');

  const categories = ['All', 'veggies', 'fruits', 'dairy', 'cooking_oils', 'spices', 'dry_goods'];

  const filteredInventory = inventory.filter((item) => {
    const matchesCat = selectedCat === 'All' || item.category === selectedCat;
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const lowStockCount = inventory.filter((i) => i.currentStock <= i.minThreshold).length;
  const totalValue = inventory.reduce((acc, i) => acc + i.currentStock * i.costPerUnit, 0);

  const handleConfirmRestock = () => {
    if (!restockItem || restockQty <= 0) return;
    onRestock(restockItem.id, restockQty, 'Manager Quick Restock');
    setRestockItem(null);
  };

  const handleConfirmWastage = () => {
    if (!wastageItem || wastageQty <= 0) return;
    onLogWastage(wastageItem.id, wastageQty, wastageReason);
    setWastageItem(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-cave-700/60 pb-5">
        <div>
          <h2 className="text-2xl font-bold font-display tracking-wide text-cave-100 flex items-center gap-3">
            <Package className="w-6 h-6 text-torch" />
            Master Inventory & Recipe BOM
          </h2>
          <p className="text-sm text-cave-400 mt-1">
            Raw produce tracking (veggies, fruits, dairy, oils, spices) with automated BOM deductions and shelf-life alerts.
          </p>
        </div>

        {/* Quick KPI Stat Badges */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="bg-cave-900 border border-cave-700 px-3.5 py-2 rounded-xl">
            <span className="text-cave-400 block text-[11px]">Total Stock Value</span>
            <span className="font-bold text-sm text-torch font-mono">₹{totalValue.toLocaleString('en-IN')}</span>
          </div>
          <div className="bg-cave-900 border border-cave-700 px-3.5 py-2 rounded-xl">
            <span className="text-cave-400 block text-[11px]">Low Stock Warnings</span>
            <span className={`font-bold text-sm ${lowStockCount > 0 ? 'text-magma' : 'text-emerald-400'}`}>
              {lowStockCount} items
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-cave-900/60 p-3 rounded-xl border border-cave-700/60">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize whitespace-nowrap transition ${
                selectedCat === cat
                  ? 'bg-torch text-cave-950 shadow-torch-glow'
                  : 'bg-cave-850 text-cave-300 hover:bg-cave-800 border border-cave-700'
              }`}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-cave-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search raw ingredients..."
            className="w-full bg-cave-850 border border-cave-700 text-xs text-cave-100 pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:border-torch"
          />
        </div>
      </div>

      {/* Inventory Items Table */}
      <div className="bg-cave-900/80 rounded-2xl border border-cave-700/80 overflow-hidden shadow-cave-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cave-950/80 text-cave-400 font-semibold border-b border-cave-700/60">
              <tr>
                <th className="py-3 px-4">Raw Ingredient</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Current Stock</th>
                <th className="py-3 px-4">Min Alert Threshold</th>
                <th className="py-3 px-4">Hygiene / Expiry</th>
                <th className="py-3 px-4">Unit Cost (₹)</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cave-700/40 text-cave-200">
              {filteredInventory.map((item) => {
                const isLow = item.currentStock <= item.minThreshold;
                return (
                  <tr key={item.id} className="hover:bg-cave-850/60 transition">
                    <td className="py-3.5 px-4 font-semibold text-cave-100 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-torch/70"></span>
                      {item.name}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium uppercase bg-cave-800 text-cave-300 border border-cave-700">
                        {item.category.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`font-bold font-mono text-sm ${isLow ? 'text-magma' : 'text-emerald-400'}`}>
                        {item.currentStock.toFixed(2)} {item.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-cave-400">
                      {item.minThreshold.toFixed(2)} {item.unit}
                    </td>
                    <td className="py-3.5 px-4">
                      {item.isPerishable ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          {item.defaultShelfLifeDays || 5}d FIFO Shelf-Life
                        </span>
                      ) : (
                        <span className="text-cave-400 text-[11px]">Non-Perishable</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-cave-300">
                      ₹{item.costPerUnit.toFixed(2)} / {item.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => {
                          setRestockItem(item);
                          setRestockQty(5);
                        }}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-cave-800 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 transition"
                      >
                        + Restock
                      </button>
                      <button
                        onClick={() => {
                          setWastageItem(item);
                          setWastageQty(1);
                        }}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-cave-800 hover:bg-magma/20 text-magma border border-magma/30 transition"
                      >
                        Log Waste
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recipe BOM Formula Inspector Section */}
      <div className="bg-cave-900/80 rounded-2xl border border-cave-700/80 p-5 shadow-cave-card">
        <h3 className="font-display font-bold text-lg text-cave-100 flex items-center gap-2 mb-3">
          <BookOpen className="w-5 h-5 text-torch" />
          Recipe Bill of Materials (BOM) Formula Viewer
        </h3>
        <p className="text-xs text-cave-400 mb-4">
          Click a dish to inspect exact raw ingredient portioning, yield loss allowances, and theoretical food cost percentages.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {menuItems.map((dish) => (
            <button
              key={dish.id}
              onClick={() => setActiveDishBOM(dish)}
              className={`p-3 rounded-xl border text-left transition ${
                activeDishBOM?.id === dish.id
                  ? 'bg-torch/15 border-torch text-cave-100 ring-2 ring-torch/20'
                  : 'bg-cave-850 border-cave-700 text-cave-300 hover:border-cave-600'
              }`}
            >
              <h4 className="font-semibold text-xs text-cave-100">{dish.name}</h4>
              <p className="text-[11px] text-torch font-mono mt-1">₹{dish.sellingPrice}</p>
              <p className="text-[10px] text-cave-400 mt-1">{dish.recipeBOM.length} raw ingredients</p>
            </button>
          ))}
        </div>

        {activeDishBOM && (
          <div className="mt-5 p-4 bg-cave-950 rounded-xl border border-cave-700 font-mono text-xs space-y-2">
            <h4 className="font-display font-bold text-sm text-torch mb-2">
              Formula Breakdown: {activeDishBOM.name} (Selling Price: ₹{activeDishBOM.sellingPrice})
            </h4>
            <div className="divide-y divide-cave-800">
              {activeDishBOM.recipeBOM.map((bom, idx) => {
                const ing = inventory.find((i) => i.id === bom.ingredientId);
                return (
                  <div key={idx} className="py-2 flex justify-between text-cave-300">
                    <span>• {ing?.name || bom.ingredientId}</span>
                    <span className="text-emerald-400">
                      {bom.baseQuantity} {ing?.unit || 'kg'} (Yield Loss: {((bom.yieldLossFactor || 0) * 100).toFixed(0)}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Restock Modal */}
      {restockItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cave-950/80 backdrop-blur-sm">
          <div className="bg-cave-900 border border-cave-700 p-5 rounded-2xl w-full max-w-sm space-y-4">
            <h3 className="font-bold text-base text-cave-100">Restock: {restockItem.name}</h3>
            <div>
              <label className="block text-xs text-cave-400 mb-1">Quantity to Add ({restockItem.unit}):</label>
              <input
                type="number"
                value={restockQty}
                onChange={(e) => setRestockQty(parseFloat(e.target.value) || 0)}
                className="w-full bg-cave-950 border border-cave-700 rounded-lg p-2.5 text-base font-bold text-emerald-400"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setRestockItem(null)}
                className="flex-1 py-2 text-xs font-semibold rounded-lg bg-cave-800 text-cave-300"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRestock}
                className="flex-1 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Confirm Restock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wastage Modal */}
      {wastageItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-cave-950/80 backdrop-blur-sm">
          <div className="bg-cave-900 border border-cave-700 p-5 rounded-2xl w-full max-w-sm space-y-4">
            <h3 className="font-bold text-base text-cave-100">Log Wastage: {wastageItem.name}</h3>
            <div>
              <label className="block text-xs text-cave-400 mb-1">Wasted Quantity ({wastageItem.unit}):</label>
              <input
                type="number"
                value={wastageQty}
                onChange={(e) => setWastageQty(parseFloat(e.target.value) || 0)}
                className="w-full bg-cave-950 border border-cave-700 rounded-lg p-2.5 text-base font-bold text-magma"
              />
            </div>
            <div>
              <label className="block text-xs text-cave-400 mb-1">Reason for Spoilage:</label>
              <input
                type="text"
                value={wastageReason}
                onChange={(e) => setWastageReason(e.target.value)}
                className="w-full bg-cave-950 border border-cave-700 rounded-lg p-2.5 text-xs text-cave-100"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setWastageItem(null)}
                className="flex-1 py-2 text-xs font-semibold rounded-lg bg-cave-800 text-cave-300"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmWastage}
                className="flex-1 py-2 text-xs font-semibold rounded-lg bg-magma hover:bg-red-600 text-white font-bold"
              >
                Log Loss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
