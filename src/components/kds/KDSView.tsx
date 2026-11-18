import React from 'react';
import { Clock, CheckCircle2, AlertTriangle, Flame, ShieldAlert, Check } from 'lucide-react';
import { KDSTicket } from '../../kds/types';
import { MenuItem } from '../../menu/menu-service';

interface KDSViewProps {
  tickets: KDSTicket[];
  menuItems: MenuItem[];
  items86: Record<string, boolean>;
  onBumpTicket: (orderId: string) => void;
  onToggleItem86: (menuItemId: string, is86: boolean) => void;
}

export const KDSView: React.FC<KDSViewProps> = ({
  tickets,
  menuItems,
  items86,
  onBumpTicket,
  onToggleItem86,
}) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-cave-700/60 pb-5">
        <div>
          <h2 className="text-2xl font-bold font-display tracking-wide text-cave-100 flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-torch animate-pulse"></span>
            Chef Kitchen Display System (KDS)
          </h2>
          <p className="text-sm text-cave-400 mt-1">
            Real-time live kitchen tickets with SLA prep timers, station routing, and one-tap bump bar.
          </p>
        </div>

        {/* Urgent tickets counter */}
        <div className="flex items-center gap-3 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-cave-850 border border-cave-700 text-cave-200">
            Active Tickets: <strong className="text-torch">{tickets.length}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-cave-850 border border-cave-700 text-cave-200">
            SLA Warning: <strong className="text-amber-400">&gt;10 mins</strong>
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-cave-850 border border-cave-700 text-cave-200">
            Critical Red: <strong className="text-magma">&gt;20 mins</strong>
          </span>
        </div>
      </div>

      {/* Item 86 Emergency Quick Out-of-Stock Strip */}
      <div className="p-3.5 bg-cave-900/90 rounded-xl border border-cave-700/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-cave-300 font-medium">
          <ShieldAlert className="w-4 h-4 text-magma" />
          <span>Kitchen "Item 86" Out-of-Stock Toggle (Removes from Customer QR menu):</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {menuItems.map((dish) => {
            const is86 = items86[dish.id];
            return (
              <button
                key={dish.id}
                onClick={() => onToggleItem86(dish.id, !is86)}
                className={`px-2.5 py-1 rounded text-xs font-semibold border transition ${
                  is86
                    ? 'bg-magma/20 border-magma text-magma hover:bg-magma/30'
                    : 'bg-cave-800 border-cave-700 text-cave-300 hover:text-cave-100 hover:bg-cave-700'
                }`}
              >
                {dish.name} {is86 ? '(86: OUT)' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ticket Cards Stream */}
      {tickets.length === 0 ? (
        <div className="py-24 text-center border-2 border-dashed border-cave-700/60 rounded-2xl bg-cave-900/30">
          <CheckCircle2 className="w-12 h-12 text-emerald-500/60 mx-auto mb-3" />
          <h3 className="font-display font-bold text-lg text-cave-200">Hearth is Clear!</h3>
          <p className="text-sm text-cave-400">All orders are prepped and served. Incoming orders will chime here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tickets.map((ticket) => {
            const isRed = ticket.urgency === 'critical_red';
            const isAmber = ticket.urgency === 'warning_amber';

            return (
              <div
                key={ticket.orderId}
                className={`rounded-2xl border flex flex-col justify-between overflow-hidden shadow-2xl transition duration-200 ${
                  isRed
                    ? 'bg-cave-900 border-magma/80 ring-2 ring-magma/20'
                    : isAmber
                    ? 'bg-cave-900 border-amber-500/80 ring-2 ring-amber-500/20'
                    : 'bg-cave-900 border-cave-700'
                }`}
              >
                {/* Ticket Header */}
                <div
                  className={`p-4 border-b flex items-center justify-between ${
                    isRed
                      ? 'bg-magma/15 border-magma/30'
                      : isAmber
                      ? 'bg-amber-500/15 border-amber-500/30'
                      : 'bg-cave-850/70 border-cave-700/60'
                  }`}
                >
                  <div>
                    <span className="font-display font-bold text-lg text-cave-100 flex items-center gap-2">
                      {ticket.tableNumber ? `Table 0${ticket.tableNumber}` : 'Takeaway Token'}
                    </span>
                    <p className="text-xs text-cave-400 font-mono">Ticket #{ticket.orderNumber}</p>
                  </div>

                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-cave-950/80 border border-cave-700">
                    <Clock className={`w-3.5 h-3.5 ${isRed ? 'text-magma' : isAmber ? 'text-amber-400' : 'text-emerald-400'}`} />
                    <span className={isRed ? 'text-magma' : isAmber ? 'text-amber-400' : 'text-emerald-400'}>
                      {isRed ? '20m+ CRITICAL' : isAmber ? '12m WARN' : 'NEW'}
                    </span>
                  </div>
                </div>

                {/* Ticket Items List */}
                <div className="p-4 space-y-3 flex-1 overflow-y-auto max-h-[40vh]">
                  {ticket.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-cave-850/60 rounded-xl border border-cave-700/40 flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-torch/20 text-torch font-bold text-xs flex items-center justify-center shrink-0">
                            {item.quantity}×
                          </span>
                          <span className="font-semibold text-sm text-cave-100">{item.menuItemName}</span>
                        </div>
                        {item.notes && (
                          <p className="text-xs font-medium text-amber-400 mt-1 pl-8 flex items-center gap-1">
                            <Flame className="w-3 h-3" /> {item.notes}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bump Bar Action */}
                <div className="p-4 border-t border-cave-700/60 bg-cave-950/40">
                  <button
                    onClick={() => onBumpTicket(ticket.orderId)}
                    className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-sm text-white shadow-moss-glow transition flex items-center justify-center gap-2 min-h-[48px]"
                  >
                    <Check className="w-5 h-5" /> BUMP: ALL ITEMS READY
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
