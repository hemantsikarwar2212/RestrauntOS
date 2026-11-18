import React, { useState, useEffect, useCallback } from 'react';
import { Navigation, ActiveView } from './components/Navigation';
import { FloorGrid } from './components/pos/FloorGrid';
import { OrderPunchModal } from './components/pos/OrderPunchModal';
import { SettlementModal } from './components/pos/SettlementModal';
import { KDSView } from './components/kds/KDSView';
import { InventoryDashboard } from './components/inventory/InventoryDashboard';
import { CaveQRMenu } from './components/customer/CaveQRMenu';
import { appInstance } from './app-instance';
import { apiClient } from './lib/api-client';
import { POSOrderItem } from './pos/types';

export const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ActiveView>('pos');
  const [tables, setTables] = useState(appInstance.billingService.getAllTables());
  const [tableOrders, setTableOrders] = useState<Record<number, any>>({});
  const [inventory, setInventory] = useState(appInstance.inventoryService.getAllIngredients());
  const [kdsTickets, setKdsTickets] = useState(appInstance.kdsService.getActiveTickets());
  const [items86, setItems86] = useState<Record<string, boolean>>({});
  const [backendOnline, setBackendOnline] = useState<boolean>(true);

  // Modals
  const [punchTableNumber, setPunchTableNumber] = useState<number | null>(null);
  const [settleTableNumber, setSettleTableNumber] = useState<number | null>(null);
  const [customerActiveTable, setCustomerActiveTable] = useState<number>(3);

  const menuItems = appInstance.menuService.getAllItems();
  const categories = appInstance.menuService.getCategories();

  // Sync state from Backend API
  const syncWithBackend = useCallback(async () => {
    try {
      const [fetchedTables, fetchedKds, fetchedInv] = await Promise.all([
        apiClient.getTables().catch(() => null),
        apiClient.getKDSTickets().catch(() => null),
        apiClient.getInventory().catch(() => null),
      ]);

      if (fetchedTables) {
        setTables(fetchedTables);
        setBackendOnline(true);
      }
      if (fetchedKds) setKdsTickets(fetchedKds);
      if (fetchedInv) setInventory(fetchedInv);
    } catch {
      // Fallback to in-process memory instance
      setTables([...appInstance.billingService.getAllTables()]);
      setInventory([...appInstance.inventoryService.getAllIngredients()]);
      setKdsTickets([...appInstance.kdsService.getActiveTickets()]);
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    syncWithBackend();
    const interval = setInterval(syncWithBackend, 3000); // Live poll every 3s
    return () => clearInterval(interval);
  }, [syncWithBackend]);

  // Handle Order Submit (from POS or QR)
  const handleSubmitOrder = async (tableNumber: number, items: POSOrderItem[]) => {
    try {
      try {
        const res = await apiClient.placeOrder(tableNumber, items);
        if (res.order) {
          setTableOrders((prev) => ({ ...prev, [tableNumber]: res.order }));
        }
      } catch {
        const order = await appInstance.billingService.addOrderToTable(tableNumber, items);
        setTableOrders((prev) => ({ ...prev, [tableNumber]: order }));
      }
      setPunchTableNumber(null);
      await syncWithBackend();
    } catch (err) {
      console.error('Order submission failed:', err);
    }
  };

  // Handle Customer requesting "Pay at Counter"
  const handleRequestPayAtCounter = async (tableNumber: number) => {
    try {
      await apiClient.requestBillAtCounter(tableNumber).catch(() => {
        appInstance.billingService.requestBillAtCounter(tableNumber);
      });
      await syncWithBackend();
    } catch (err) {
      console.error('Failed to request bill at counter:', err);
    }
  };

  // Handle Chef Bumping ticket
  const handleBumpTicket = async (orderId: string) => {
    try {
      await apiClient.bumpKDSTicket(orderId).catch(() => {
        appInstance.kdsService.bumpTicket(orderId);
      });
      await syncWithBackend();
    } catch (err) {
      console.error('Failed to bump ticket:', err);
    }
  };

  // Handle Chef toggling Item 86
  const handleToggleItem86 = async (menuItemId: string, is86: boolean) => {
    try {
      await apiClient.toggleItem86(menuItemId, is86).catch(() => {
        appInstance.kdsService.toggleItem86(menuItemId, is86);
      });
      setItems86((prev) => ({ ...prev, [menuItemId]: is86 }));
    } catch (err) {
      console.error('Failed to toggle item 86:', err);
    }
  };

  // Handle Inventory Restock
  const handleRestock = async (id: string, quantity: number, notes?: string) => {
    try {
      await apiClient.restockInventory(id, quantity, notes).catch(() => {
        appInstance.inventoryService.restock(id, quantity, notes);
      });
      await syncWithBackend();
    } catch (err) {
      console.error('Failed to restock:', err);
    }
  };

  // Handle Inventory Wastage
  const handleLogWastage = async (id: string, quantity: number, reason: string) => {
    try {
      await apiClient.logWastage(id, quantity, reason).catch(() => {
        appInstance.inventoryService.logWastage(id, quantity, reason);
      });
      await syncWithBackend();
    } catch (err) {
      console.error('Failed to log wastage:', err);
    }
  };

  // Handle Settle Payment
  const handleConfirmSettlement = async (
    tableNumber: number,
    payment: {
      paymentMode: 'cash' | 'upi_qr' | 'card' | 'split';
      amountPaid: number;
      paymentReference?: string;
    }
  ) => {
    try {
      await apiClient.settlePayment(tableNumber, payment).catch(() => {
        appInstance.billingService.settleTablePayment(tableNumber, {
          ...payment,
          cashierId: 'cashier-01',
        });
      });

      setTableOrders((prev) => {
        const copy = { ...prev };
        delete copy[tableNumber];
        return copy;
      });

      setSettleTableNumber(null);
      await syncWithBackend();
    } catch (err) {
      console.error('Failed to settle payment:', err);
    }
  };

  const lowStockCount = inventory.filter((i) => i.currentStock <= i.minThreshold).length;
  const billRequestedCount = tables.filter((t) => t.status === 'bill_requested').length;

  return (
    <div className="min-h-screen bg-cave-950 text-cave-100 flex flex-col">
      {/* Global Navigation */}
      <Navigation
        activeView={activeView}
        onViewChange={setActiveView}
        kdsCount={kdsTickets.length}
        lowStockCount={lowStockCount}
        billRequestedCount={billRequestedCount}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeView === 'pos' && (
          <FloorGrid
            tables={tables}
            tableOrders={tableOrders}
            onSelectTable={(tableNum) => {
              const order = tableOrders[tableNum];
              if (order) {
                setSettleTableNumber(tableNum);
              } else {
                setPunchTableNumber(tableNum);
              }
            }}
            onOpenNewOrder={(tableNum) => setPunchTableNumber(tableNum)}
            onSettleBill={(tableNum) => setSettleTableNumber(tableNum)}
          />
        )}

        {activeView === 'kds' && (
          <KDSView
            tickets={kdsTickets}
            menuItems={menuItems}
            items86={items86}
            onBumpTicket={handleBumpTicket}
            onToggleItem86={handleToggleItem86}
          />
        )}

        {activeView === 'inventory' && (
          <InventoryDashboard
            inventory={inventory}
            menuItems={menuItems}
            onRestock={handleRestock}
            onLogWastage={handleLogWastage}
          />
        )}

        {activeView === 'customer_qr' && (
          <CaveQRMenu
            menuItems={menuItems}
            categories={categories}
            activeTableNumber={customerActiveTable}
            onTableChange={setCustomerActiveTable}
            onSubmitOrder={handleSubmitOrder}
            onRequestPayAtCounter={handleRequestPayAtCounter}
            currentTableOrder={tableOrders[customerActiveTable]}
          />
        )}
      </main>

      {/* Cashier Order Punch Modal */}
      {punchTableNumber !== null && (
        <OrderPunchModal
          tableNumber={punchTableNumber}
          menuItems={menuItems}
          categories={categories}
          onClose={() => setPunchTableNumber(null)}
          onSubmitOrder={handleSubmitOrder}
        />
      )}

      {/* Cashier Settlement Modal */}
      {settleTableNumber !== null && tableOrders[settleTableNumber] && (
        <SettlementModal
          tableNumber={settleTableNumber}
          order={tableOrders[settleTableNumber]}
          onClose={() => setSettleTableNumber(null)}
          onConfirmSettlement={handleConfirmSettlement}
        />
      )}
    </div>
  );
};
