import React, { useState } from 'react';
import { X, QrCode, Banknote, CreditCard, Printer, Check, Copy } from 'lucide-react';
import { UPIGenerator } from '../../pos/upi-generator';
import { CounterPayment } from '../../pos/counter-payment';

interface SettlementModalProps {
  tableNumber: number;
  order: any;
  onClose: () => void;
  onConfirmSettlement: (tableNumber: number, payment: {
    paymentMode: 'cash' | 'upi_qr' | 'card' | 'split';
    amountPaid: number;
    paymentReference?: string;
  }) => void;
}

export const SettlementModal: React.FC<SettlementModalProps> = ({
  tableNumber,
  order,
  onClose,
  onConfirmSettlement,
}) => {
  const [activeTab, setActiveTab] = useState<'upi_qr' | 'cash' | 'card'>('upi_qr');
  const [cashTendered, setCashTendered] = useState<number>(0);
  const [upiUtr, setUpiUtr] = useState<string>('');
  const [cardAuth, setCardAuth] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const subtotal = order.subtotal || 0;
  const gst = subtotal * 0.05;
  const grandTotal = Math.round((subtotal + gst) * 100) / 100;

  // Generate dynamic UPI intent
  const upiIntentUri = UPIGenerator.generateIntentString({
    payeeVpa: 'cavernhearth@okaxis',
    payeeName: 'Cavern Hearth Restaurant',
    invoiceNumber: `INV-${order.orderNumber}`,
    amount: grandTotal,
    note: `Table ${tableNumber} Feast Settlement`,
  });

  // Generate QR Code URL via free standard SVG/PNG endpoint
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
    upiIntentUri
  )}&bgcolor=121418&color=F59E0B&margin=1`;

  const changeResult =
    cashTendered >= grandTotal
      ? CounterPayment.calculateCashChange(grandTotal, cashTendered)
      : null;

  const handleCopyUPI = () => {
    navigator.clipboard.writeText(upiIntentUri);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSettle = () => {
    if (activeTab === 'cash' && cashTendered < grandTotal) return;
    if (activeTab === 'upi_qr' && upiUtr.trim().length === 0) return;

    onConfirmSettlement(tableNumber, {
      paymentMode: activeTab,
      amountPaid: grandTotal,
      paymentReference: activeTab === 'upi_qr' ? upiUtr : activeTab === 'card' ? cardAuth : undefined,
    });
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-cave-950/85 backdrop-blur-md">
      <div className="relative w-full max-w-3xl bg-cave-900 border border-cave-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Header */}
        <div className="p-4 border-b border-cave-700/60 flex items-center justify-between bg-cave-950/60">
          <div>
            <h3 className="font-display font-bold text-lg text-cave-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-torch"></span>
              Settle & Print Table {tableNumber} Bill
            </h3>
            <p className="text-xs text-cave-400">Order #{order.orderNumber} • Cavern Hearth POS Counter</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-cave-400 hover:text-cave-100 rounded-lg hover:bg-cave-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Left Column: Bill Summary & Receipt Layout */}
          <div className="p-4 bg-cave-950 rounded-xl border border-cave-700/60 font-mono text-xs space-y-3">
            <div className="text-center pb-3 border-b border-dashed border-cave-700">
              <h4 className="font-display font-bold text-base text-cave-100">CAVERN HEARTH & GRILL</h4>
              <p className="text-cave-400 text-[11px]">Subterranean Luxury Dining</p>
              <p className="text-cave-400 text-[10px]">GSTIN: 27AABCC1234F1Z9</p>
            </div>

            <div className="flex justify-between text-cave-300">
              <span>Table: T-0{tableNumber}</span>
              <span>Invoice: #{order.orderNumber}</span>
            </div>

            <div className="py-2 border-y border-dashed border-cave-700 space-y-1.5">
              {order.items?.map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between text-cave-200">
                  <span className="truncate max-w-[150px]">{item.menuItemName} x{item.quantity}</span>
                  <span>₹{(item.unitPrice * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1 pt-1 text-cave-300">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-cave-400">
                <span>GST (5%)</span>
                <span>₹{gst.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-torch pt-1 border-t border-cave-700">
                <span>TOTAL DUE</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              onClick={handlePrintReceipt}
              className="w-full py-2 rounded-lg bg-cave-850 hover:bg-cave-800 text-cave-200 border border-cave-700 transition flex items-center justify-center gap-1.5 text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" /> Print 80mm Receipt
            </button>
          </div>

          {/* Right Column: Tender Options */}
          <div className="space-y-4">
            {/* Tender Navigation Tabs */}
            <div className="grid grid-cols-3 gap-2 bg-cave-950 p-1 rounded-xl border border-cave-700">
              <button
                onClick={() => setActiveTab('upi_qr')}
                className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'upi_qr'
                    ? 'bg-torch text-cave-950 shadow-torch-glow'
                    : 'text-cave-300 hover:text-cave-100'
                }`}
              >
                <QrCode className="w-3.5 h-3.5" /> UPI QR
              </button>
              <button
                onClick={() => {
                  setActiveTab('cash');
                  if (cashTendered === 0) setCashTendered(grandTotal);
                }}
                className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'cash'
                    ? 'bg-torch text-cave-950 shadow-torch-glow'
                    : 'text-cave-300 hover:text-cave-100'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" /> Cash
              </button>
              <button
                onClick={() => setActiveTab('card')}
                className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'card'
                    ? 'bg-torch text-cave-950 shadow-torch-glow'
                    : 'text-cave-300 hover:text-cave-100'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" /> Card
              </button>
            </div>

            {/* Tab 1: Dynamic UPI QR */}
            {activeTab === 'upi_qr' && (
              <div className="p-4 bg-cave-950/60 rounded-xl border border-cave-700/60 text-center space-y-3">
                <p className="text-xs text-cave-300 font-medium">Scan with GPay, PhonePe, Paytm, BHIM</p>
                <div className="inline-block p-2 bg-cave-900 border border-cave-700 rounded-xl shadow-inner">
                  <img src={qrCodeUrl} alt="Dynamic UPI QR" className="w-40 h-40 mx-auto rounded-lg" />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-xs text-torch font-mono font-bold">₹{grandTotal.toFixed(2)} locked</span>
                  <button
                    onClick={handleCopyUPI}
                    className="p-1 text-cave-400 hover:text-cave-100 rounded"
                    title="Copy UPI string"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-cave-400 text-left mb-1">
                    Bank UTR / Transaction ID (from soundbox or customer screen):
                  </label>
                  <input
                    type="text"
                    value={upiUtr}
                    onChange={(e) => setUpiUtr(e.target.value)}
                    placeholder="Enter 12-digit UTR (e.g. 429104928192)"
                    className="w-full bg-cave-900 border border-cave-700 rounded-lg px-3 py-2 text-xs font-mono text-cave-100 focus:outline-none focus:border-torch"
                  />
                </div>
              </div>
            )}

            {/* Tab 2: Cash & Change Calculator */}
            {activeTab === 'cash' && (
              <div className="p-4 bg-cave-950/60 rounded-xl border border-cave-700/60 space-y-3">
                <div>
                  <label className="block text-xs text-cave-400 mb-1">Cash Tendered by Customer (₹):</label>
                  <input
                    type="number"
                    value={cashTendered || ''}
                    onChange={(e) => setCashTendered(parseFloat(e.target.value) || 0)}
                    className="w-full bg-cave-900 border border-cave-700 rounded-lg px-3 py-2 text-base font-bold text-torch focus:outline-none focus:border-torch"
                  />
                </div>

                {/* Quick Note Presets */}
                <div className="grid grid-cols-4 gap-2">
                  {[grandTotal, 500, 1000, 2000].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setCashTendered(preset)}
                      className="py-1.5 text-xs font-semibold rounded bg-cave-850 hover:bg-cave-800 border border-cave-700 text-cave-200"
                    >
                      {preset === grandTotal ? 'Exact' : `₹${preset}`}
                    </button>
                  ))}
                </div>

                {/* Change Calculation Box */}
                {changeResult && (
                  <div className="p-3 bg-cave-900 rounded-lg border border-cave-700 text-center">
                    <span className="text-[11px] text-cave-400">CHANGE TO RETURN:</span>
                    <p className="font-mono font-bold text-xl text-emerald-400">
                      ₹{changeResult.changeToReturn.toFixed(2)}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Card POS Swipe */}
            {activeTab === 'card' && (
              <div className="p-4 bg-cave-950/60 rounded-xl border border-cave-700/60 space-y-3">
                <p className="text-xs text-cave-300">Swipe or tap card on your EDC bank terminal.</p>
                <div>
                  <label className="block text-xs text-cave-400 mb-1">Terminal Auth Code / Approval Ref:</label>
                  <input
                    type="text"
                    value={cardAuth}
                    onChange={(e) => setCardAuth(e.target.value)}
                    placeholder="e.g. AUTH-9281"
                    className="w-full bg-cave-900 border border-cave-700 rounded-lg px-3 py-2 text-xs font-mono text-cave-100 focus:outline-none focus:border-torch"
                  />
                </div>
              </div>
            )}

            {/* Settlement Confirm Button */}
            <button
              onClick={handleSettle}
              disabled={
                (activeTab === 'cash' && cashTendered < grandTotal) ||
                (activeTab === 'upi_qr' && upiUtr.trim().length === 0)
              }
              className="w-full py-3 rounded-xl bg-torch hover:bg-torch-hover disabled:opacity-40 font-bold text-sm text-cave-950 shadow-torch-glow transition flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" /> Confirm & Vacate Table {tableNumber}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
