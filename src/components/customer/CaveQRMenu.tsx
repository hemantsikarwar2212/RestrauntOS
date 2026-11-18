import React, { useState } from 'react';
import { Flame, ShoppingBag, Utensils, QrCode, Clock, Check, Plus, Minus, ArrowRight } from 'lucide-react';
import { MenuItem } from '../../menu/menu-service';
import { POSOrderItem } from '../../pos/types';

interface CaveQRMenuProps {
  menuItems: MenuItem[];
  categories: string[];
  activeTableNumber: number;
  onTableChange: (tableNumber: number) => void;
  onSubmitOrder: (tableNumber: number, items: POSOrderItem[]) => void;
  onRequestPayAtCounter: (tableNumber: number) => void;
  currentTableOrder?: any;
}

export const CaveQRMenu: React.FC<CaveQRMenuProps> = ({
  menuItems,
  categories,
  activeTableNumber,
  onTableChange,
  onSubmitOrder,
  onRequestPayAtCounter,
  currentTableOrder,
}) => {
  const [selectedCat, setSelectedCat] = useState<string>('All');
  const [cart, setCart] = useState<Record<string, { item: MenuItem; quantity: number }>>({});
  const [showCartDrawer, setShowCartDrawer] = useState<boolean>(false);
  const [orderSent, setOrderSent] = useState<boolean>(false);

  const filteredItems = menuItems.filter(
    (dish) => selectedCat === 'All' || dish.category === selectedCat
  );

  const addToCart = (dish: MenuItem) => {
    setCart((prev) => ({
      ...prev,
      [dish.id]: { item: dish, quantity: (prev[dish.id]?.quantity || 0) + 1 },
    }));
  };

  const removeFromCart = (dishId: string) => {
    setCart((prev) => {
      const current = prev[dishId]?.quantity || 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[dishId];
        return next;
      }
      return {
        ...prev,
        [dishId]: { ...prev[dishId], quantity: current - 1 },
      };
    });
  };

  const cartList = Object.values(cart);
  const subtotal = cartList.reduce((acc, c) => acc + c.item.sellingPrice * c.quantity, 0);
  const totalItemCount = cartList.reduce((acc, c) => acc + c.quantity, 0);

  const handlePlaceOrder = () => {
    if (cartList.length === 0) return;
    const items: POSOrderItem[] = cartList.map((c) => ({
      menuItemId: c.item.id,
      menuItemName: c.item.name,
      quantity: c.quantity,
      unitPrice: c.item.sellingPrice,
    }));
    onSubmitOrder(activeTableNumber, items);
    setCart({});
    setShowCartDrawer(false);
    setOrderSent(true);
  };

  return (
    <div className="max-w-md mx-auto min-h-screen bg-cave-950 text-cave-100 flex flex-col justify-between border-x border-cave-800 shadow-2xl relative pb-24">
      {/* Top Banner / Restaurant Identity */}
      <div>
        <div className="relative p-5 pb-6 bg-gradient-to-b from-cave-900 via-cave-900/80 to-transparent border-b border-cave-800/80">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono tracking-widest uppercase text-torch font-semibold flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-torch animate-pulse" />
              Subterranean Dining
            </span>

            {/* Table Switcher Pill */}
            <div className="flex items-center gap-1.5 bg-cave-850 border border-cave-700 px-2.5 py-1 rounded-full text-xs">
              <span className="text-cave-400">Table:</span>
              <select
                value={activeTableNumber}
                onChange={(e) => onTableChange(parseInt(e.target.value))}
                className="bg-transparent text-torch font-bold focus:outline-none cursor-pointer"
              >
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  <option key={num} value={num} className="bg-cave-900 text-cave-100">
                    T-0{num}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <h1 className="text-2xl font-display font-bold tracking-wide text-cave-100">
            CAVERN HEARTH & GRILL
          </h1>
          <p className="text-xs text-cave-400 mt-1">
            Charred over ancient charcoal, seasoned with earthen spices.
          </p>
        </div>

        {/* Live Hearth Prep Tracker (if active order exists) */}
        {currentTableOrder && (
          <div className="m-4 p-4 rounded-xl bg-amber-950/20 border border-amber-500/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-amber-300 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 animate-spin" /> In the Cavern Hearth
              </span>
              <span className="text-[11px] font-mono text-torch font-bold">
                Order #{currentTableOrder.orderNumber}
              </span>
            </div>

            <div className="w-full bg-cave-850 h-1.5 rounded-full overflow-hidden">
              <div className="bg-torch h-full rounded-full w-2/3 animate-pulse"></div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-cave-300">
                Running Bill: <strong>₹{currentTableOrder.subtotal?.toFixed(2)}</strong>
              </span>
              <button
                onClick={() => onRequestPayAtCounter(activeTableNumber)}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-cave-950 font-bold text-xs shadow-torch-glow transition"
              >
                Pay at Counter
              </button>
            </div>
          </div>
        )}

        {/* Category Pills */}
        <div className="flex items-center gap-2 p-3 overflow-x-auto no-scrollbar border-b border-cave-800">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCat(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full whitespace-nowrap transition ${
                selectedCat === cat
                  ? 'bg-torch text-cave-950 shadow-torch-glow'
                  : 'bg-cave-900 text-cave-300 border border-cave-800 hover:border-cave-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Dish Catalog */}
        <div className="p-4 space-y-4">
          {filteredItems.map((dish) => {
            const inCart = cart[dish.id]?.quantity || 0;
            return (
              <div
                key={dish.id}
                className="p-4 rounded-2xl bg-cave-900/80 border border-cave-800/80 flex flex-col justify-between hover:border-cave-700 transition shadow-cave-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <h3 className="font-display font-bold text-base text-cave-100">
                      {dish.name}
                    </h3>
                    <span className="w-4 h-4 border border-emerald-500 rounded-sm flex items-center justify-center p-0.5 shrink-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    </span>
                  </div>

                  <p className="text-xs text-cave-400 leading-relaxed mb-3">
                    {dish.description}
                  </p>

                  {/* Tags */}
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      {dish.spiceLevel.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-cave-800/60">
                  <span className="font-bold text-base font-mono text-torch">
                    ₹{dish.sellingPrice.toFixed(2)}
                  </span>

                  {inCart > 0 ? (
                    <div className="flex items-center gap-2.5 bg-cave-850 border border-cave-700 px-2 py-1 rounded-xl">
                      <button onClick={() => removeFromCart(dish.id)} className="p-1 hover:text-magma">
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-bold text-torch text-xs">{inCart}</span>
                      <button onClick={() => addToCart(dish)} className="p-1 hover:text-emerald-400">
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(dish)}
                      className="px-3.5 py-1.5 rounded-xl bg-cave-850 hover:bg-torch hover:text-cave-950 font-bold text-xs text-cave-200 border border-cave-700 transition"
                    >
                      + Add
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Glowing Cart Bar */}
      {totalItemCount > 0 && (
        <div className="fixed bottom-4 left-0 right-0 max-w-md mx-auto px-4 z-40">
          <button
            onClick={() => setShowCartDrawer(true)}
            className="w-full py-3.5 px-5 rounded-2xl bg-torch hover:bg-torch-hover text-cave-950 font-bold text-sm shadow-torch-glow flex items-center justify-between transition transform active:scale-95"
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-cave-950 text-torch text-xs flex items-center justify-center font-bold">
                {totalItemCount}
              </span>
              <span>View Table {activeTableNumber} Feast</span>
            </div>
            <div className="flex items-center gap-1 font-mono">
              <span>₹{subtotal.toFixed(2)}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Cart Drawer */}
      {showCartDrawer && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-cave-950/80 backdrop-blur-sm">
          <div className="bg-cave-900 border-t border-cave-700 rounded-t-3xl p-5 max-w-md mx-auto w-full space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-cave-800 pb-3">
              <h3 className="font-display font-bold text-lg text-cave-100">
                Table 0{activeTableNumber} Cart
              </h3>
              <button
                onClick={() => setShowCartDrawer(false)}
                className="text-xs text-cave-400 hover:text-cave-200"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              {cartList.map(({ item, quantity }) => (
                <div key={item.id} className="flex justify-between items-center text-xs">
                  <div>
                    <p className="font-semibold text-cave-200">{item.name}</p>
                    <p className="text-cave-400 font-mono">₹{item.sellingPrice} × {quantity}</p>
                  </div>
                  <div className="flex items-center gap-2 bg-cave-850 border border-cave-700 px-2 py-1 rounded-lg">
                    <button onClick={() => removeFromCart(item.id)} className="p-0.5"><Minus className="w-3 h-3" /></button>
                    <span className="font-bold text-torch">{quantity}</span>
                    <button onClick={() => addToCart(item)} className="p-0.5"><Plus className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-cave-800 space-y-1 text-xs">
              <div className="flex justify-between text-cave-400">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-cave-400">
                <span>GST (5%)</span>
                <span>₹{(subtotal * 0.05).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-torch pt-1">
                <span>Total</span>
                <span>₹{(subtotal * 1.05).toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              className="w-full py-3.5 rounded-xl bg-torch hover:bg-torch-hover text-cave-950 font-bold text-sm shadow-torch-glow transition flex items-center justify-center gap-2"
            >
              <Flame className="w-4 h-4" /> Send Order to Kitchen Hearth
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
