import React, { useState, useEffect, useMemo, FormEvent } from "react";
import { Beef, RotateCcw, HelpCircle, History, Search, ShoppingBag, Plus, Sparkles, Filter, Trash2, Clock, CheckSquare, Settings, PlusCircle, Save } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { MeatDishId, PortionWeight, HeatLevel, OrderStatus, CustomerOrder, SelectedItemCustomization, DishDetails } from "./types";
import { DISHES_METADATA, MOCK_ORDERS } from "./data";
import StatsBanner from "./components/StatsBanner";
import DishCard from "./components/DishCard";
import ReceiptView from "./components/ReceiptView";

import { SigaBetDB } from "./lib/db";
import DailyReportDashboard from "./components/DailyReportDashboard";

export default function App() {
  // Current Active Order Number
  const [orderNumber, setOrderNumber] = useState<number>(() => {
    const saved = localStorage.getItem("siga_order_number");
    return saved ? parseInt(saved, 10) : 1;
  });

  // Historic / Real-time Ledger Orders list
  const [orders, setOrders] = useState<CustomerOrder[]>(() => {
    const saved = localStorage.getItem("siga_orders");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error reading orders, falling back directly to mocks", e);
      }
    }
    return MOCK_ORDERS;
  });

  // Dictionary mapping string dish ID onto active customization options
  // If a key is missing, it implies that item is unchecked (not ordered yet).
  const [currentSelections, setCurrentSelections] = useState<Record<string, SelectedItemCustomization>>({} as any);

  // Active Tab: 'order' or 'ledger' or 'settings'
  const [activeTab, setActiveTab] = useState<"order" | "ledger" | "settings">("order");

  // Ledger Sub-Tab: 'list' (Order list & receipt) or 'dashboard' (Offline DB Daily Report)
  const [ledgerSubTab, setLedgerSubTab] = useState<"list" | "dashboard">("list");

  // Restaurant Custom Branding States
  const [restaurantNameEn, setRestaurantNameEn] = useState<string>(() => {
    return localStorage.getItem("siga_restaurant_name_en") || "Kalkidan Butcher Shop & Authentic Tibs House";
  });
  const [restaurantNameAm, setRestaurantNameAm] = useState<string>(() => {
    return localStorage.getItem("siga_restaurant_name_am") || "ቃልኪዳን ሥጋ ቤት";
  });
  const [restaurantShortName, setRestaurantShortName] = useState<string>(() => {
    return localStorage.getItem("siga_restaurant_short_name") || "KALKIDAN BUTCHER & TIBS";
  });

  useEffect(() => {
    localStorage.setItem("siga_restaurant_name_en", restaurantNameEn);
  }, [restaurantNameEn]);

  useEffect(() => {
    localStorage.setItem("siga_restaurant_name_am", restaurantNameAm);
  }, [restaurantNameAm]);

  useEffect(() => {
    localStorage.setItem("siga_restaurant_short_name", restaurantShortName);
  }, [restaurantShortName]);

  // Create dish settings form states
  const [newEn, setNewEn] = useState("");
  const [newAm, setNewAm] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newCategory, setNewCategory] = useState<"Raw" | "Grilled" | "StirFried">("Raw");

  // Dynamic list of dishes/order types
  const [dishes, setDishes] = useState<Record<string, DishDetails>>(() => {
    const saved = localStorage.getItem("siga_dishes");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error loading dishes from localStorage", e);
      }
    }
    return DISHES_METADATA;
  });

  // Search query & status filters for order history
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | OrderStatus>("All");

  // Which order is currently active in the Receipt POS panel
  const [activeReceiptOrderNumber, setActiveReceiptOrderNumber] = useState<number | null>(null);

  // In-app notifications
  const [notification, setNotification] = useState<{ message: string; type: "success" | "info" } | null>(null);

  // Sync state changes to localStorage and offline IndexedDB
  useEffect(() => {
    localStorage.setItem("siga_order_number", orderNumber.toString());
  }, [orderNumber]);

  useEffect(() => {
    localStorage.setItem("siga_orders", JSON.stringify(orders));
    
    // Sync to Offline IndexedDB database
    const db = SigaBetDB.getInstance();
    db.init()
      .then(() => db.saveOrders(orders))
      .catch((err) => console.error("Error backing up orders to IndexedDB offline database:", err));
  }, [orders]);

  // Load orders from offline IndexedDB on initial mount
  useEffect(() => {
    const db = SigaBetDB.getInstance();
    db.init()
      .then(() => db.getAllOrders())
      .then((offlineOrders) => {
        if (offlineOrders && offlineOrders.length > 0) {
          setOrders(offlineOrders);
        } else if (orders.length > 0) {
          // If IndexedDB is empty but we have local storage/mock orders, migrate them
          db.saveOrders(orders);
        }
      })
      .catch((err) => console.error("Error reading offline IndexedDB orders:", err));
  }, []);

  useEffect(() => {
    localStorage.setItem("siga_dishes", JSON.stringify(dishes));
  }, [dishes]);

  // If active receipt is not set, default to the latest order in the list
  useEffect(() => {
    if (activeReceiptOrderNumber === null && orders.length > 0) {
      setActiveReceiptOrderNumber(orders[orders.length - 1].orderNumber);
    }
  }, [orders, activeReceiptOrderNumber]);

  // Auto-set trigger for simple Toast notifications
  const showToast = (message: string, type: "success" | "info" = "success") => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Toggle selection checkbox for each item
  const handleToggleDish = (dishId: string) => {
    setCurrentSelections((prev) => {
      const copy = { ...prev };
      if (dishId in copy) {
        delete copy[dishId]; // Uncheck
      } else {
        // Checked: Initialize with standard gourmet defaults!
        copy[dishId] = {
          dishId,
          weight: PortionWeight.Half, // default 0.5Kg
          heat: HeatLevel.Medium,
          extraInjera: true,
          extraKocho: false,
          customRequests: ""
        };
      }
      return copy;
    });
  };

  const handleUpdateCustomization = (dishId: string, updated: SelectedItemCustomization) => {
    setCurrentSelections((prev) => ({
      ...prev,
      [dishId]: updated
    }));
  };

  // Click handler matching the main 65dp Green button "btnFinishNext" inside the Android XML
  const handleFinishAndNextOrder = () => {
    const selectedItemsList = Object.values(currentSelections) as SelectedItemCustomization[];
    
    if (selectedItemsList.length === 0) {
      showToast("Please select at least one meat item before finishing!", "info");
      return;
    }

    // Calculate total price based on active choices
    let totalPrice = 0;
    selectedItemsList.forEach((item) => {
      const dish = dishes[item.dishId];
      if (!dish) return;

      const numericStr = item.weight.split(" ")[0];
      const weightMultiplier = parseFloat(numericStr) || 0.50;
      let itemBase = dish.pricePerKilo * weightMultiplier;
      if (item.extraKocho) {
        itemBase += 150; // Add price of fresh Enset kocho
      }
      totalPrice += itemBase;
    });

    // Create a new CustomerOrder item
    const newOrder: CustomerOrder = {
      orderId: Date.now() + Math.floor(Math.random() * 100),
      orderNumber: orderNumber,
      timestamp: new Date().toISOString(),
      items: selectedItemsList,
      totalPrice: totalPrice,
      status: OrderStatus.Preparing,
      notes: "Table Service Order / Dine-in"
    };

    // Update orders list & increment current active order state tracking
    setOrders((prev) => [...prev, newOrder]);
    setActiveReceiptOrderNumber(orderNumber); // Focus immediately on the newly created bill!
    
    // Play celebratory notify and clean pad
    showToast(`Order #${orderNumber} submitted to Carver kitchen successfully!`, "success");
    
    setOrderNumber((prev) => prev + 1);
    setCurrentSelections({} as any); // Clear checked states
  };

  const handleVoidSelections = () => {
    setCurrentSelections({} as any);
    showToast("Active order choices cleared.", "info");
  };

  // Update a previous order status in the ledger
  const handleUpdateOrderStatus = (orderId: number, nextStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.orderId === orderId ? { ...ord, status: nextStatus } : ord))
    );
    showToast(`Order status updated to: ${nextStatus.split(" (")[0]}`, "info");
  };

  // Reset order tracking count & history
  const handleResetApplication = () => {
    if (window.confirm("Are you sure you want to reset all order metrics and clear history back to defaults?")) {
      localStorage.removeItem("siga_orders");
      localStorage.removeItem("siga_order_number");
      setOrders(MOCK_ORDERS);
      setOrderNumber(1);
      setCurrentSelections({} as any);
      setActiveReceiptOrderNumber(12);
      showToast("Tibs ledger reset successfully.", "info");
    }
  };

  const handleUpdateDishField = (dishId: string, field: keyof DishDetails, value: any) => {
    setDishes((prev) => ({
      ...prev,
      [dishId]: {
        ...prev[dishId],
        [field]: value
      }
    }));
  };

  const handleDeleteDish = (dishId: string) => {
    if (window.confirm("Are you sure you want to delete this meat type? It will immediately stop showing on active ordering.")) {
      setDishes((prev) => {
        const copy = { ...prev };
        delete copy[dishId];
        return copy;
      });
      showToast("Meat type deleted.", "info");
    }
  };

  const handleResetDishesToDefault = () => {
    if (window.confirm("Are you sure you want to reset Siga menu cuts and prices back to defaults?")) {
      setDishes(DISHES_METADATA);
      showToast("Tibs & Siga menu cards default settings restored.", "info");
    }
  };

  const handleCreateNewSigaType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEn || !newAm || !newPrice) {
      showToast("Please fill in all form fields!", "info");
      return;
    }
    const parsedPrice = parseFloat(newPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      showToast("Please enter a valid price!", "info");
      return;
    }

    const newId = "Custom_" + Date.now();
    const iconName = newCategory === "Raw" ? "beef-raw" : newCategory === "Grilled" ? "flame" : "spice";

    const newDish: DishDetails = {
      id: newId,
      nameEn: newEn,
      nameAm: newAm,
      pricePerKilo: parsedPrice,
      category: newCategory,
      iconName: iconName
    };

    setDishes((prev) => ({
      ...prev,
      [newId]: newDish
    }));

    // Reset fields
    setNewEn("");
    setNewAm("");
    setNewPrice("");
    setNewCategory("Raw");

    showToast(`Successfully created new siga type: ${newEn}!`, "success");
  };

  // Filter & Search computation
  const filteredLedgerOrders = useMemo(() => {
    return [...orders].reverse().filter((ord) => {
      // Status filter
      if (statusFilter !== "All" && ord.status !== statusFilter) return false;

      // Text search
      if (!searchQuery) return true;
      const term = searchQuery.toLowerCase();
      
      const matchId = ord.orderNumber.toString() === term;
      const matchRequests = ord.items.some((it) => it.customRequests.toLowerCase().includes(term));
      const matchItems = ord.items.some((it) => {
        const d = dishes[it.dishId];
        return d?.nameEn.toLowerCase().includes(term) || d?.nameAm.includes(term);
      });

      return matchId || matchRequests || matchItems;
    });
  }, [orders, searchQuery, statusFilter]);

  // Find currently active Receipt details
  const currentReceiptOrder = useMemo(() => {
    return orders.find((o) => o.orderNumber === activeReceiptOrderNumber) || null;
  }, [orders, activeReceiptOrderNumber]);

  return (
    <div id="full-dashboard" className="min-h-screen bg-[#FAFAFA] pb-16 font-sans text-[#1A1A1A]">
      
      {/* Dynamic Toast Notification popup */}
      <AnimatePresence>
        {notification && (
          <motion.div
            id="toast-notification"
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-6 py-4 rounded-xl shadow-[4px_4px_0px_#1A1A1A] border-3 border-[#1A1A1A] text-xs uppercase tracking-wider font-extrabold max-w-sm w-[90%] ${
              notification.type === "success"
                ? "bg-[#2E7D32] text-white"
                : "bg-[#FF5722] text-white"
            }`}
          >
            <Sparkles className="w-5 h-5 shrink-0" />
            <p className="flex-1 text-center font-extrabold leading-tight">{notification.message}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Atmospheric Header Bar */}
      <header id="header-bar" className="bg-white border-b-4 border-[#1A1A1A] sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-12 h-12 bg-[#FF5722] text-white border-3 border-[#1A1A1A] rounded-xl flex items-center justify-center shadow-[3px_3px_0px_#1A1A1A] rotate-3">
              <Beef className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center justify-center md:justify-start gap-2">
                <h1 className="text-2xl font-black font-display tracking-tight text-[#1A1A1A] uppercase">{restaurantNameAm}</h1>
                <span className="bg-[#FF5722] text-white border-2 border-[#1A1A1A] px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase">
                  Inspected Fresh
                </span>
              </div>
              <p className="text-xs text-neutral-500 font-bold uppercase tracking-wider mt-0.5">
                {restaurantNameEn}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* UTC clock */}
            <div className="bg-white border-2 border-[#1A1A1A] px-3.5 py-1.5 rounded-xl text-right shadow-[2px_2px_0px_#1A1A1A]">
              <span className="block text-[9px] text-neutral-400 uppercase tracking-widest font-black">UTC Ledger Clock</span>
              <span className="font-mono text-xs font-black text-[#1A1A1A]">2026-05-24 11:59</span>
            </div>

            {/* Reset helper */}
            <button
              id="reset-state-btn"
              type="button"
              onClick={handleResetApplication}
              className="p-2.5 rounded-xl border-2 border-[#1A1A1A] bg-white text-neutral-600 hover:text-red-600 hover:bg-neutral-50 shadow-[2px_2px_0px_#1A1A1A] cursor-pointer transition-all"
              title="Reset order metrics"
            >
              <RotateCcw className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-6 sm:px-6 lg:px-8">
        
        {/* Real-time stats row */}
        <StatsBanner orders={orders} dishes={dishes} />

        {/* Swiss Brutalist Tab Navigation */}
        <div id="navigation-tabs" className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8 mt-4">
          <button
            id="tab-btn-order"
            type="button"
            onClick={() => setActiveTab("order")}
            className={`py-4 px-4 rounded-2xl border-4 border-[#1A1A1A] font-black uppercase text-sm sm:text-base flex items-center justify-center gap-2 transition-all duration-150 select-none cursor-pointer ${
              activeTab === "order"
                ? "bg-[#FF5722] text-white shadow-[4px_4px_0px_#1A1A1A] translate-x-[-2px] translate-y-[-2px]"
                : "bg-white text-[#1A1A1A] hover:bg-neutral-100 shadow-[2px_2px_0px_#1A1A1A]"
            }`}
          >
            <Beef className={`w-5 h-5 ${activeTab === 'order' ? 'animate-bounce' : ''}`} />
            <span>Create Order (ሥጋ ማዘዣ)</span>
          </button>
          
          <button
            id="tab-btn-ledger"
            type="button"
            onClick={() => {
              setActiveTab("ledger");
              if (activeReceiptOrderNumber === null && orders.length > 0) {
                setActiveReceiptOrderNumber(orders[orders.length - 1].orderNumber);
              }
            }}
            className={`py-4 px-4 rounded-2xl border-4 border-[#1A1A1A] font-black uppercase text-sm sm:text-base flex items-center justify-center gap-2 transition-all duration-150 select-none cursor-pointer ${
              activeTab === "ledger"
                ? "bg-[#FF5722] text-white shadow-[4px_4px_0px_#1A1A1A] translate-x-[-2px] translate-y-[-2px]"
                : "bg-white text-[#1A1A1A] hover:bg-neutral-100 shadow-[2px_2px_0px_#1A1A1A]"
            }`}
          >
            <History className="w-5 h-5" />
            <span>Shift Ledger &amp; POS (መዝገብ)</span>
          </button>

          <button
            id="tab-btn-settings"
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`py-4 px-4 rounded-2xl border-4 border-[#1A1A1A] font-black uppercase text-sm sm:text-base flex items-center justify-center gap-2 transition-all duration-150 select-none cursor-pointer ${
              activeTab === "settings"
                ? "bg-[#FF5722] text-white shadow-[4px_4px_0px_#1A1A1A] translate-x-[-2px] translate-y-[-2px]"
                : "bg-white text-[#1A1A1A] hover:bg-neutral-100 shadow-[2px_2px_0px_#1A1A1A]"
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>Settings Editor (ቅንብሮች)</span>
          </button>
        </div>

        {/* Tab content wrapper */}
        <AnimatePresence mode="wait">
          {activeTab === "order" && (
            <motion.div
              key="order-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-4xl mx-auto"
            >
              <section id="order-pad-section" className="bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[8px_8px_0px_#1A1A1A] p-6 space-y-6 animate-fadeIn">
                
                {/* Active Order Tracker display (Corresponds directly to tvOrderNumber and associated labels) */}
                <div id="tvOrderNumber-wrapper" className="bg-[#fffefe] border-4 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <p className="order-label text-xs sm:text-sm font-black uppercase tracking-widest text-[#FF5722] mb-1">
                      Processing Active State
                    </p>
                    <h1 id="tvOrderNumber" className="order-number-display text-7xl sm:text-[100px] text-[#1A1A1A] font-extrabold tracking-tighter">
                      #{orderNumber.toString().padStart(3, '0')}
                    </h1>
                  </div>

                  {/* Selection Summary Counter status */}
                  <div className="text-right flex flex-col items-center sm:items-end gap-2 shrink-0">
                    <p className="text-sm font-black uppercase tracking-wider text-neutral-400">{restaurantShortName} TABLE 12</p>
                    <span className="bg-[#FF5722] text-white border-2 border-[#1A1A1A] py-1.5 px-4 rounded-xl text-xs font-black tracking-widest uppercase shadow-[2px_2px_0px_#1A1A1A]">
                      {Object.keys(currentSelections).length} Items Checked
                    </span>
                  </div>
                </div>

                {/* Secondary instruction descriptor from original Android XML */}
                <div>
                  <p className="text-xs font-black text-neutral-400 uppercase tracking-widest">
                    Select ordered items (Multiple choices allowed):
                  </p>
                  <p className="text-xs text-neutral-500 font-bold uppercase mt-1">
                    Butcher bar carves premium cuts. Custom select raw beef plates or sizzling clay tibs.
                  </p>
                </div>

                {/* Checkbox item grid */}
                <div id="meat-dishes-selection-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(Object.values(dishes) as DishDetails[]).map((dish) => {
                    const isSelected = dish.id in currentSelections;
                    return (
                      <DishCard
                        key={dish.id}
                        dish={dish}
                        isSelected={isSelected}
                        onToggle={() => handleToggleDish(dish.id)}
                        customization={currentSelections[dish.id] || {
                          dishId: dish.id,
                          weight: PortionWeight.Half,
                          heat: HeatLevel.Medium,
                          extraInjera: true,
                          extraKocho: false,
                          customRequests: ""
                        }}
                        onChangeCustomization={(u) => handleUpdateCustomization(dish.id, u)}
                        checkboxId={`cb-${dish.id}`}
                      />
                    );
                  })}
                </div>

                {/* Combined Footer Actions - Clear and Submit */}
                <div className="pt-2 flex flex-col sm:flex-row gap-4 items-stretch">
                  <button
                    id="btnVoid"
                    type="button"
                    onClick={handleVoidSelections}
                    className="h-[75px] bg-[#E0E0E0] text-[#1A1A1A] border-4 border-[#1A1A1A] font-black uppercase text-xs sm:text-base rounded-2xl px-6 flex items-center justify-center cursor-pointer hover:bg-neutral-300 transition-all select-none shadow-[4px_4px_0px_#1A1A1A] active:translate-y-[4px] active:shadow-none"
                  >
                    Void Selections
                  </button>

                  <button
                    id="btnFinishNext"
                    type="button"
                    onClick={handleFinishAndNextOrder}
                    className="flex-1 h-[75px] bg-[#2E7D32] text-white border-4 border-[#1A1A1A] font-black uppercase text-lg sm:text-xl rounded-2xl flex items-center justify-center gap-3 cursor-pointer select-none shadow-[4px_4px_0px_#1B5E20] hover:bg-[#256628] active:translate-y-[4px] active:shadow-none transition-all"
                  >
                    <span>Finish &amp; Next Order</span>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

              </section>
            </motion.div>
          )}

          {activeTab === "ledger" && (
            <motion.div
              key="ledger-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="w-full space-y-6"
            >
              {/* Ledger Sub-Tab Toggle */}
              <div className="flex bg-neutral-100 p-1.5 border-4 border-[#1A1A1A] rounded-2xl max-w-lg mx-auto shadow-[4px_4px_0px_#1A1A1A] gap-1">
                <button
                  type="button"
                  onClick={() => setLedgerSubTab("list")}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-black uppercase text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    ledgerSubTab === "list"
                      ? "bg-[#1A1A1A] text-white shadow-[2px_2px_0px_#FF5722]"
                      : "text-[#1A1A1A] hover:bg-neutral-200"
                  }`}
                >
                  <History className="w-4 h-4" />
                  <span>POS Ledger (የሽያጭ ዝርዝር)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerSubTab("dashboard")}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-black uppercase text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    ledgerSubTab === "dashboard"
                      ? "bg-[#1A1A1A] text-white shadow-[2px_2px_0px_#FF5722]"
                      : "text-[#1A1A1A] hover:bg-neutral-200"
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-[#FF5722]" />
                  <span>Daily Report & db (ዕለታዊ ሪፖርት)</span>
                </button>
              </div>

              {ledgerSubTab === "dashboard" ? (
                <DailyReportDashboard
                  orders={orders}
                  dishes={dishes}
                  onResetLedger={handleResetApplication}
                  showToast={showToast}
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* LEFT PANEL inside Ledger: History list (occupies col-span-6) */}
                <section id="waiter-control-section" className="lg:col-span-6 bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[6px_6px_0px_#1A1A1A] p-5 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b-2 border-[#1A1A1A]">
                    <History className="w-5 h-5 text-[#FF5722]" />
                    <h3 className="text-base font-black uppercase tracking-wider text-[#1A1A1A]">Order Ledger History</h3>
                  </div>

                  {/* Search & Filter bar for waitstaff */}
                  <div className="space-y-2 text-xs">
                    <div className="relative">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by Order # or Meat name..."
                        className="w-full pl-8 pr-3.5 py-2.5 border-2 border-[#1A1A1A] rounded-lg text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-[#FF5722]"
                      />
                      <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2 stroke-[2.5]" />
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(["All", OrderStatus.Preparing, OrderStatus.Ready, OrderStatus.Completed] as const).map((st) => {
                        const active = statusFilter === st;
                        const label = st === "All" ? "All" : st.split(" (")[0];
                        return (
                          <button
                            id={`btn-filter-${label.replace(/\s+/g, '')}`}
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`px-3 py-1.5 rounded-md border-2 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                              active
                                ? "bg-[#1A1A1A] text-white border-[#1A1A1A] shadow-[2px_2px_0px_#FF5722]"
                               : "bg-white text-[#1A1A1A] border-neutral-300 hover:bg-neutral-50"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* List of Orders */}
                  <div id="orders-ledger-list" className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                    {filteredLedgerOrders.length === 0 ? (
                      <div className="text-center py-8 bg-neutral-50 border-2 border-dashed border-[#1A1A1A] rounded-xl">
                        <p className="text-neutral-500 font-bold uppercase tracking-wider">No matches in current shift.</p>
                      </div>
                    ) : (
                      filteredLedgerOrders.map((ord) => {
                        const isSelectedInView = activeReceiptOrderNumber === ord.orderNumber;
                        
                        // Determine Status color badges
                        let statusBg = "bg-amber-100 text-amber-900 border-amber-400";
                        if (ord.status === OrderStatus.Ready) {
                          statusBg = "bg-blue-100 text-blue-900 border-blue-400";
                        } else if (ord.status === OrderStatus.Completed) {
                          statusBg = "bg-emerald-100 text-emerald-900 border-emerald-400";
                        }

                        return (
                          <div
                            id={`ledger-ticket-${ord.orderNumber}`}
                            key={ord.orderId}
                            onClick={() => setActiveReceiptOrderNumber(ord.orderNumber)}
                            className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer text-xs ${
                              isSelectedInView
                                ? "border-[#FF5722] bg-[#FF5722]/5 shadow-[3px_3px_0px_#1A1A1A]"
                                : "border-[#1A1A1A] bg-white hover:shadow-[3px_3px_0px_#1A1A1A]"
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="font-extrabold text-[#1A1A1A] text-sm font-mono">Order #{ord.orderNumber}</span>
                                <span className="text-[10px] text-neutral-500 font-bold uppercase block mt-0.5">
                                  {new Date(ord.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              
                              <div className="text-right">
                                <span className="font-extrabold text-[#1A1A1A] font-mono text-sm block">{ord.totalPrice} ETB</span>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black border uppercase inline-block mt-1 ${statusBg}`}>
                                  {ord.status.split(" (")[0]}
                                </span>
                              </div>
                            </div>

                            {/* Portion preview */}
                            <p className="text-[10px] text-neutral-600 font-bold uppercase tracking-wide mt-2 font-mono truncate">
                              {ord.items.map((it) => {
                                const dish = dishes[it.dishId];
                                return `${it.weight.split(" ")[0]}kg ${dish?.nameEn || ""}`;
                              }).join(" + ")}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>

                {/* RIGHT PANEL inside Ledger: Receipt interactive POS Ticket printed details (occupies col-span-6) */}
                <section id="receipt-preview-section" className="lg:col-span-6 space-y-4">
                  <div className="text-center mb-2">
                    <span className="text-[10px] font-black text-[#1A1A1A] uppercase tracking-widest block">
                      Interactive Receipt Preview
                    </span>
                    <span className="text-[9px] text-neutral-500 font-semibold block uppercase">
                      (Selected Order #{activeReceiptOrderNumber})
                    </span>
                  </div>
                  
                  {currentReceiptOrder ? (
                    <ReceiptView
                      order={currentReceiptOrder}
                      onUpdateStatus={handleUpdateOrderStatus}
                      dishes={dishes}
                      restaurantNameEn={restaurantNameEn}
                      restaurantNameAm={restaurantNameAm}
                      restaurantShortName={restaurantShortName}
                    />
                  ) : (
                    <div className="text-center py-12 bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[6px_6px_0px_#1A1A1A] text-neutral-400">
                      <HelpCircle className="w-8 h-8 mx-auto stroke-[2.5] mb-2" />
                      <p className="text-xs font-black uppercase tracking-wider text-[#1A1A1A]">No order selected.</p>
                      <p className="text-[10px] font-bold uppercase mt-1">Submit an order or check the ledger list.</p>
                    </div>
                  )}
                </section>

              </div>
              )}
            </motion.div>
          )}

          {activeTab === "settings" && (
            <motion.div
              key="settings-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-4xl mx-auto space-y-8"
            >
              {/* Settings Core Panel */}
              <div id="settings-pannel" className="bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[8px_8px_0px_#1A1A1A] p-6 space-y-6">
                <div>
                  <h3 className="text-xl font-black uppercase tracking-wider text-[#1A1A1A] flex items-center gap-2">
                    <Settings className="w-5 h-5 text-[#FF5722]" />
                    Siga &amp; Tibs Configuration (ቅንብሮች)
                  </h3>
                  <p className="text-xs text-neutral-500 font-bold uppercase mt-1">
                    Manage raw beef cut styles, clay tibs selections, and prices per kilo.
                  </p>
                </div>

                {/* Brand Customization Card */}
                <div className="bg-[#fffefe] border-4 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] rounded-2xl p-6 space-y-4">
                  <h4 className="text-sm font-black uppercase tracking-wider text-[#FF5722] flex items-center gap-1.5 border-b-2 border-dashed border-neutral-200 pb-2">
                    <Sparkles className="w-4 h-4 text-[#FF5722]" />
                    Edit Restaurant Branding (የሬስቶራንት ስም ቅንብር)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-bold uppercase">
                    <div>
                      <label className="block text-neutral-500 mb-1 text-[10px] tracking-wider">English Restaurant Name</label>
                      <input
                        type="text"
                        value={restaurantNameEn}
                        onChange={(e) => setRestaurantNameEn(e.target.value)}
                        placeholder="e.g. Kalkidan Butcher & Tibs House"
                        required
                        className="w-full px-3 py-2.5 border-2 border-[#1A1A1A] rounded-lg text-xs font-sans"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-500 mb-1 text-[10px] tracking-wider">Amharic Restaurant Name</label>
                      <input
                        type="text"
                        value={restaurantNameAm}
                        onChange={(e) => setRestaurantNameAm(e.target.value)}
                        placeholder="e.g. ቃልኪዳን ሥጋ ቤት"
                        required
                        className="w-full px-3 py-2.5 border-2 border-[#1A1A1A] rounded-lg text-xs font-sans"
                      />
                    </div>
                    <div>
                      <label className="block text-neutral-500 mb-1 text-[10px] tracking-wider">Receipt Short Name</label>
                      <input
                        type="text"
                        value={restaurantShortName}
                        onChange={(e) => setRestaurantShortName(e.target.value)}
                        placeholder="e.g. KALKIDAN BUTCHER & TIBS"
                        required
                        className="w-full px-3 py-2.5 border-2 border-[#1A1A1A] rounded-lg text-xs font-sans"
                      />
                    </div>
                  </div>
                </div>

                {/* Grid for New Siga Add Form */}
                <div className="bg-[#fffefe] border-4 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A] rounded-2xl p-6 space-y-4">
                  <h4 className="text-sm font-black uppercase tracking-wider text-[#FF5722] flex items-center gap-1.5 border-b-2 border-dashed border-neutral-200 pb-2">
                    <PlusCircle className="w-4 h-4" />
                    Add New Order Type / Content (አዲስ የስጋ ማውጫ)
                  </h4>

                  <form onSubmit={handleCreateNewSigaType} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-bold uppercase">
                    <div>
                      <label className="block text-neutral-500 mb-1 text-[10px] tracking-wider">English Name</label>
                      <input
                        type="text"
                        value={newEn}
                        onChange={(e) => setNewEn(e.target.value)}
                        placeholder="e.g. Garlic Herb Tibs"
                        required
                        className="w-full px-3 py-2.5 border-2 border-[#1A1A1A] rounded-lg text-xs font-sans"
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-500 mb-1 text-[10px] tracking-wider">Amharic Name</label>
                      <input
                        type="text"
                        value={newAm}
                        onChange={(e) => setNewAm(e.target.value)}
                        placeholder="e.g. ነጭ ሽንኩርት ጥብስ"
                        required
                        className="w-full px-3 py-2.5 border-2 border-[#1A1A1A] rounded-lg text-xs font-sans"
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-500 mb-1 text-[10px] tracking-wider">Price per Kilo (ETB)</label>
                      <input
                        type="number"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder="e.g. 1550"
                        min="1"
                        required
                        className="w-full px-3 py-2.5 border-2 border-[#1A1A1A] rounded-lg text-xs font-sans"
                      />
                    </div>

                    <div>
                      <label className="block text-neutral-500 mb-1 text-[10px] tracking-wider">Category</label>
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as any)}
                        required
                        className="w-full px-3 py-2.5 border-2 border-[#1A1A1A] rounded-lg bg-white text-xs font-sans"
                      >
                        <option value="Raw">Raw (ጥሬ)</option>
                        <option value="Grilled">Grilled (የተጠበሰ)</option>
                        <option value="StirFried">StirFried (በቀይ/ቀላል መጥበሻ)</option>
                      </select>
                    </div>

                    <div className="md:col-span-2 pt-2">
                      <button
                        type="submit"
                        className="w-full bg-[#2E7D32] hover:bg-[#256628] text-white border-2 border-[#1A1A1A] py-3 px-4 rounded-xl font-black uppercase text-xs tracking-wider shadow-[2px_2px_0px_#1B5E20] cursor-pointer"
                      >
                        Create Order Type
                      </button>
                    </div>
                  </form>
                </div>

                {/* Edit Existing Siga List */}
                <div className="space-y-4">
                  <h4 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] border-b-2 border-neutral-200 pb-1">
                    Manage Active Order Types ({Object.keys(dishes).length})
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(Object.values(dishes) as DishDetails[]).map((dish) => (
                      <div key={dish.id} className="bg-white border-2 border-[#1A1A1A] rounded-xl p-4 shadow-[4px_4px_0px_#1A1A1A] flex flex-col justify-between">
                        <div className="space-y-3">
                          <div className="flex justify-between items-center bg-neutral-50 px-2.5 py-1.5 rounded-lg border border-neutral-200">
                            <span className="font-mono text-[9px] text-neutral-400 font-bold uppercase">ID: {dish.id}</span>
                            <span className="bg-[#FF5722] text-white border border-[#1A1A1A] text-[8px] font-black uppercase px-2 py-0.5 rounded">
                              {dish.category}
                            </span>
                          </div>

                          <div className="space-y-2 text-xs font-bold uppercase">
                            <div>
                              <span className="block text-[8px] text-neutral-400 mb-0.5">English Title</span>
                              <input
                                type="text"
                                value={dish.nameEn}
                                onChange={(e) => {
                                  handleUpdateDishField(dish.id, "nameEn", e.target.value);
                                }}
                                className="w-full px-2.5 py-1.5 border-2 border-[#1A1A1A] rounded-md font-sans"
                              />
                            </div>

                            <div>
                              <span className="block text-[8px] text-neutral-400 mb-0.5">Amharic Title</span>
                              <input
                                type="text"
                                value={dish.nameAm}
                                onChange={(e) => {
                                  handleUpdateDishField(dish.id, "nameAm", e.target.value);
                                }}
                                className="w-full px-2.5 py-1.5 border-2 border-[#1A1A1A] rounded-md font-sans"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="block text-[8px] text-neutral-400 mb-0.5">Price (ETB)</span>
                                <input
                                  type="number"
                                  value={dish.pricePerKilo}
                                  onChange={(e) => {
                                    handleUpdateDishField(dish.id, "pricePerKilo", parseInt(e.target.value, 10) || 0);
                                  }}
                                  className="w-full px-2.5 py-1.5 border-2 border-[#1A1A1A] rounded-md font-mono"
                                />
                              </div>

                              <div>
                                <span className="block text-[8px] text-neutral-400 mb-0.5">Category Select</span>
                                <select
                                  value={dish.category}
                                  onChange={(e) => {
                                    handleUpdateDishField(dish.id, "category", e.target.value);
                                  }}
                                  className="w-full px-2 py-1.5 border-2 border-[#1A1A1A] rounded-md bg-white font-sans"
                                >
                                  <option value="Raw">Raw</option>
                                  <option value="Grilled">Grilled</option>
                                  <option value="StirFried">StirFried</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-4 pt-3 border-t border-neutral-100 justify-end">
                          <button
                            type="button"
                            onClick={() => handleDeleteDish(dish.id)}
                            className="bg-red-50 hover:bg-red-100 text-red-600 border border-neutral-200 h-9 px-3 rounded-lg text-[9px] font-black uppercase flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reset configuration fallback */}
                <div className="pt-4 border-t-2 border-[#1A1A1A] flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-bold uppercase text-neutral-500">
                  <p>Restore default Siga &amp; Tibs menu cuts back to initial shop values</p>
                  <button
                    type="button"
                    onClick={handleResetDishesToDefault}
                    className="p-3 bg-[#E0E0E0] hover:bg-neutral-300 text-[#1A1A1A] border-2 border-[#1A1A1A] font-black rounded-xl uppercase shadow-[2px_2px_0px_#1A1A1A] active:translate-y-[2px] active:shadow-none cursor-pointer transition-all shrink-0"
                  >
                    Reset menu cuts
                  </button>
                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </main>

    </div>
  );
}

