import React, { useState } from 'react';
import { X, Search, Plus, Minus, Flame, Utensils, ShoppingBag } from 'lucide-react';
import { MenuItem } from '../../menu/menu-service';
import { POSOrderItem } from '../../pos/types';

interface OrderPunchModalProps {
  tableNumber: number;
  menuItems: MenuItem[];
  categories: string[];
  onClose: () => void;
  onSubmitOrder: (tableNumber: number, items: POSOrderItem[]) => void;
}

export const OrderPunchModal: React.FC<OrderPunchModalProps> = ({
  tableNumber,
  menuItems,
  categories,
  onClose,
  onSubmitOrder,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<Record<string, { item: MenuItem; quantity: number }>>({});

  const filteredItems = menuItems.filter((dish) => {
    const matchesCat = selectedCategory === 'All' || dish.category === selectedCategory;
    const matchesSearch =
      dish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (dish.description && dish.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const addToCart = (dish: MenuItem) => {
    setCart((prev) => {
      const current = prev[dish.id]?.quantity || 0;
      return {
        ...prev,
        [dish.id]: { item: dish, quantity: current + 1 },
      };
    });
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
  const gst = subtotal * 0.05;
  const total = subtotal + gst;

  const handleConfirm = () => {
    if (cartList.length === 0) return;
    const items: POSOrderItem[] = cartList.map((c) => ({
      menuItemId: c.item.id,
      menuItemName: c.item.name,
      quantity: c.quantity,
      unitPrice: c.item.sellingPrice,
    }));
    onSubmitOrder(tableNumber, items);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-cave-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-5xl h-[90vh] bg-cave-900 border border-cave-700/80 rounded-2xl shadow-2xl flex flex-col md:flex-row overflow-hidden">
        
        {/* Left: Dish Selector */}
        <div className="flex-1 flex flex-col border-r border-cave-700/60 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-cave-700/60 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-torch/20 text-torch flex items-center justify-center font-bold text-sm">
                T{tableNumber}
              </span>
              <div>
                <h3 className="font-display font-bold text-lg text-cave-100">
                  Punch Order for Table {tableNumber < 10 ? `0${tableNumber}` : tableNumber}
                </h3>
                <p className="text-xs text-cave-400">Select dishes from the Cavern kitchen catalog</p>
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative w-48 sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-cave-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes (e.g. paneer)..."
                className="w-full bg-cave-850 border border-cave-700 text-xs text-cave-100 pl-9 pr-3 py-2 rounded-lg focus:outline-none focus:border-torch transition"
              />
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 p-3 border-b border-cave-700/40 overflow-x-auto bg-cave-950/50">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-torch text-cave-950 shadow-torch-glow'
                    : 'bg-cave-850 text-cave-300 hover:bg-cave-800 border border-cave-700/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Menu Items Grid */}
          <div className="flex-1 p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredItems.map((dish) => {
              const qty = cart[dish.id]?.quantity || 0;
              return (
                <div
                  key={dish.id}
                  onClick={() => addToCart(dish)}
                  className="p-3.5 bg-cave-850/80 hover:bg-cave-850 border border-cave-700/70 hover:border-cave-600 rounded-xl transition cursor-pointer flex flex-col justify-between group shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h4 className="font-semibold text-sm text-cave-100 group-hover:text-torch transition">
                        {dish.name}
                      </h4>
                      <span className="w-3.5 h-3.5 border border-emerald-500 rounded-sm flex items-center justify-center p-0.5 shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      </span>
                    </div>
                    {dish.description && (
                      <p className="text-xs text-cave-400 line-clamp-2 mb-2 leading-relaxed">
                        {dish.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-cave-700/40">
                    <span className="font-bold text-sm text-cave-100">
                      ₹{dish.sellingPrice.toFixed(2)}
                    </span>

                    {qty > 0 ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-2 bg-cave-900 border border-cave-700 px-2 py-1 rounded-lg text-xs"
                      >
                        <button
                          onClick={() => removeFromCart(dish.id)}
                          className="hover:text-magma transition p-0.5"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-bold text-torch px-1">{qty}</span>
                        <button
                          onClick={() => addToCart(dish)}
                          className="hover:text-emerald-400 transition p-0.5"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button className="px-2.5 py-1 text-xs font-semibold rounded bg-cave-800 hover:bg-torch hover:text-cave-950 text-cave-200 transition">
                        + Add
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Ticket Sidebar */}
        <div className="w-full md:w-80 bg-cave-950/70 flex flex-col justify-between p-4 overflow-hidden">
          <div>
            <div className="flex items-center justify-between border-b border-cave-700/60 pb-3 mb-3">
              <span className="font-display font-bold text-base text-cave-100 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-torch" /> Table {tableNumber} Ticket
              </span>
              <button
                onClick={onClose}
                className="p-1 text-cave-400 hover:text-cave-100 rounded-lg hover:bg-cave-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart List */}
            <div className="max-h-[45vh] md:max-h-[50vh] overflow-y-auto space-y-2.5 pr-1">
              {cartList.length === 0 ? (
                <div className="py-12 text-center text-cave-400 text-xs">
                  No dishes added yet.<br />Click items on the left to add.
                </div>
              ) : (
                cartList.map(({ item, quantity }) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs p-2.5 bg-cave-850/60 rounded-lg border border-cave-700/40"
                  >
                    <div className="flex-1 pr-2">
                      <p className="font-semibold text-cave-200">{item.name}</p>
                      <p className="text-cave-400 font-mono">
                        ₹{item.sellingPrice} × {quantity} = ₹{(item.sellingPrice * quantity).toFixed(2)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 bg-cave-900 border border-cave-700 px-1.5 py-0.5 rounded">
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="hover:text-magma p-0.5"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-bold text-torch px-1">{quantity}</span>
                      <button onClick={() => addToCart(item)} className="hover:text-emerald-400 p-0.5">
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Totals & Submit */}
          <div className="border-t border-cave-700/60 pt-4 space-y-2 mt-4">
            <div className="flex justify-between text-xs text-cave-400">
              <span>Items Subtotal</span>
              <span className="font-mono text-cave-200">₹{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-cave-400">
              <span>Restaurant GST (5%)</span>
              <span className="font-mono text-cave-200">₹{gst.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-cave-100 pt-2 border-t border-cave-700/40">
              <span>Total Bill</span>
              <span className="font-mono text-torch">₹{total.toFixed(2)}</span>
            </div>

            <button
              onClick={handleConfirm}
              disabled={cartList.length === 0}
              className="w-full py-3 mt-3 rounded-xl bg-torch hover:bg-torch-hover disabled:opacity-40 disabled:cursor-not-allowed font-bold text-sm text-cave-950 shadow-torch-glow transition flex items-center justify-center gap-2"
            >
              <Utensils className="w-4 h-4" /> Fire Order to Kitchen (KDS)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
