import React from 'react';
import { Users, Clock, AlertCircle, Receipt, PlusCircle, CheckCircle2 } from 'lucide-react';
import { RestaurantTable } from '../../pos/types';

interface FloorGridProps {
  tables: RestaurantTable[];
  tableOrders: Record<number, any>;
  onSelectTable: (tableNumber: number) => void;
  onOpenNewOrder: (tableNumber: number) => void;
  onSettleBill: (tableNumber: number) => void;
}

export const FloorGrid: React.FC<FloorGridProps> = ({
  tables,
  tableOrders,
  onSelectTable,
  onOpenNewOrder,
  onSettleBill,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-cave-700/60 pb-5">
        <div>
          <h2 className="text-2xl font-bold font-display tracking-wide text-cave-100 flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
            Dining Floor & Tables
          </h2>
          <p className="text-sm text-cave-400 mt-1">
            Real-time occupancy map for 6 Dine-in Cavern Tables. Touch a table to manage orders or settle bills.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs bg-cave-900/80 p-2.5 rounded-lg border border-cave-700">
          <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Vacant
          </span>
          <span className="flex items-center gap-1.5 text-blue-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> Dining
          </span>
          <span className="flex items-center gap-1.5 text-amber-400 font-medium animate-pulse">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Pay at Counter
          </span>
        </div>
      </div>

      {/* 2D Table Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {tables.map((table) => {
          const order = tableOrders[table.tableNumber];
          const isBillRequested = table.status === 'bill_requested';
          const isOccupied = table.status === 'occupied';
          const isVacant = table.status === 'vacant';

          return (
            <div
              key={table.tableNumber}
              onClick={() => onSelectTable(table.tableNumber)}
              className={`relative rounded-xl p-5 border transition-all duration-200 cursor-pointer shadow-cave-card group ${
                isBillRequested
                  ? 'bg-amber-950/20 border-amber-500/80 ring-2 ring-amber-500/30'
                  : isOccupied
                  ? 'bg-cave-850 border-blue-500/40 hover:border-blue-500/70'
                  : 'bg-cave-900/90 border-cave-700/70 hover:border-emerald-500/50 hover:bg-cave-850'
              }`}
            >
              {/* Header: Table Number & Status Pill */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="font-display font-bold text-xl text-cave-100">
                    Table {table.tableNumber < 10 ? `0${table.tableNumber}` : table.tableNumber}
                  </span>
                  <span className="text-xs text-cave-400 flex items-center gap-1 bg-cave-800 px-2 py-0.5 rounded">
                    <Users className="w-3 h-3" /> 4 Seats
                  </span>
                </div>

                {isBillRequested && (
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-500 text-cave-950 flex items-center gap-1 animate-bounce">
                    <AlertCircle className="w-3.5 h-3.5" /> Pay at Counter
                  </span>
                )}
                {isOccupied && !isBillRequested && (
                  <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    Active Dining
                  </span>
                )}
                {isVacant && (
                  <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Vacant
                  </span>
                )}
              </div>

              {/* Body: Order Info or Empty Prompt */}
              {order ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm py-2 border-y border-cave-700/50">
                    <span className="text-cave-400">Order #{order.orderNumber}</span>
                    <span className="font-bold text-lg text-torch">
                      ₹{order.subtotal.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-cave-400">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-cave-400" />
                      {order.items?.length || 0} items ordered
                    </span>
                    <span className="text-cave-400 font-mono">
                      GST (5%): ₹{(order.subtotal * 0.05).toFixed(2)}
                    </span>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="pt-2 flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenNewOrder(table.tableNumber);
                      }}
                      className="flex-1 py-2 px-3 text-xs font-semibold rounded-lg bg-cave-800 hover:bg-cave-700 text-cave-200 border border-cave-700 transition"
                    >
                      + Add Dishes
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSettleBill(table.tableNumber);
                      }}
                      className="flex-1 py-2 px-3 text-xs font-semibold rounded-lg bg-torch hover:bg-torch-hover text-cave-950 transition flex items-center justify-center gap-1 shadow-torch-glow"
                    >
                      <Receipt className="w-3.5 h-3.5" /> Settle Bill
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center">
                  <p className="text-sm text-cave-400 mb-3">Table is ready for seating</p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenNewOrder(table.tableNumber);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Seat & Punch Order
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
