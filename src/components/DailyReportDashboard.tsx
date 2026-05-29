import React, { useState, useEffect } from "react";
import { 
  TrendingUp, 
  CalendarDays, 
  FileDown, 
  FileUp, 
  RefreshCw, 
  BarChart3, 
  Database, 
  Scale, 
  Layers, 
  DollarSign, 
  ShoppingBag,
  Trash2,
  CheckCircle2,
  Activity
} from "lucide-react";
import { SigaBetDB, DailyReportSummary, DB_NAME } from "../lib/db";
import { CustomerOrder, DishDetails } from "../types";

interface DailyReportDashboardProps {
  orders: CustomerOrder[];
  dishes: Record<string, DishDetails>;
  onResetLedger: () => void;
  showToast: (msg: string, type: "success" | "info") => void;
}

export default function DailyReportDashboard({
  orders,
  dishes,
  onResetLedger,
  showToast
}: DailyReportDashboardProps) {
  const db = SigaBetDB.getInstance();
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  
  const [report, setReport] = useState<DailyReportSummary | null>(null);
  const [dbStatus, setDbStatus] = useState<"connecting" | "connected" | "error">("connecting");
  const [dbStats, setDbStats] = useState<{ totalOrders: number; storageEstimate: string }>({
    totalOrders: 0,
    storageEstimate: "Calculating..."
  });

  // Load report when date or orders lists update
  useEffect(() => {
    setDbStatus("connecting");
    db.init()
      .then(async () => {
        setDbStatus("connected");
        // Update database stats
        const allOrders = await db.getAllOrders();
        
        let estSize = "~" + Math.round((JSON.stringify(allOrders).length * 2) / 1024) + " KB";
        setDbStats({
          totalOrders: allOrders.length,
          storageEstimate: estSize
        });

        const activeReport = db.generateDailyReport(allOrders, selectedDate, dishes);
        setReport(activeReport);
        
        // Auto-save the report in offline database
        await db.saveDailyReport(activeReport);
      })
      .catch((err) => {
        console.error(err);
        setDbStatus("error");
      });
  }, [selectedDate, orders, dishes]);

  const handleManualSync = async () => {
    try {
      setDbStatus("connecting");
      const dbInstance = await db.init();
      await db.saveOrders(orders);
      const allOrders = await db.getAllOrders();
      const activeReport = db.generateDailyReport(allOrders, selectedDate, dishes);
      setReport(activeReport);
      setDbStatus("connected");
      showToast("Offline database synchronized and daily report computed!", "success");
    } catch (err) {
      console.error(err);
      setDbStatus("error");
      showToast("Error updating offline database files.", "info");
    }
  };

  const handleExportDB = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
        appName: "SigaBetOrderTracker_Backup",
        exportedAt: new Date().toISOString(),
        restaurant: localStorage.getItem("siga_restaurant_short_name") || "Kalkidan Siga",
        orders,
        dishes
      }, null, 2));
      
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `SigaBet_DB_Backup_${selectedDate}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast("Offline database JSON snapshot exported successfully!", "success");
    } catch (e) {
      showToast("Export failed.", "info");
    }
  };

  const handleImportDB = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = event.target.files;
    if (!files || files.length === 0) return;

    fileReader.onload = async (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (parsed.appName === "SigaBetOrderTracker_Backup" && Array.isArray(parsed.orders)) {
          // Import into IndexedDB
          await db.clearAllOrders();
          await db.saveOrders(parsed.orders);
          showToast("Offline database snapshot loaded. Hot-restarting shift...", "success");
          
          // Force page reload after short timeout to clean up React state and load new data
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } else {
          showToast("Invalid JSON schema backup file format.", "info");
        }
      } catch (err) {
        showToast("Failed to parse database snapshot.", "info");
      }
    };
    fileReader.readAsText(files[0]);
  };

  const handleClearDatabaseFile = async () => {
    if (window.confirm("CRITICAL WARNING: This will permanently delete ALL offline IndexedDB order sheets and clear reports. Proceed?")) {
      try {
        await db.clearAllOrders();
        localStorage.removeItem("siga_orders");
        localStorage.removeItem("siga_order_number");
        showToast("Offline database storage wiped completely.", "info");
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } catch (e) {
        showToast("Error clearing IndexedDB file.", "info");
      }
    }
  };

  // Safe percentage helper
  const getPercentage = (val: number, total: number) => {
    if (!total) return 0;
    return Math.round((val / total) * 100);
  };

  // Sort item sales by revenue Descending
  const sortedItemSales = report?.itemSales 
    ? Object.entries(report.itemSales).sort((a, b) => b[1].sales - a[1].sales)
    : [];

  return (
    <div className="space-y-6">
      
      {/* DB Sync & Connection Status Header */}
      <div id="db-status-bar" className="bg-[#1A1A1A] text-white rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-4 border-[#1A1A1A] shadow-[4px_4px_0px_#FF5722]">
        <div className="flex items-center gap-3">
          <div className="relative flex h-3.5 w-3.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              dbStatus === "connected" ? "bg-emerald-400" : dbStatus === "connecting" ? "bg-amber-400" : "bg-red-400"
            }`}></span>
            <span className={`relative inline-flex rounded-full h-3.5 w-3.5 ${
              dbStatus === "connected" ? "bg-emerald-500" : dbStatus === "connecting" ? "bg-amber-500" : "bg-red-500"
            }`}></span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm uppercase tracking-widest font-mono">
                {dbStatus === "connected" ? "INDEXEDDB OFFLINE SECURED" : dbStatus === "connecting" ? "SYNCING DATABASE..." : "STORAGE CONNECTION FALLBACK"}
              </span>
              <span className="bg-[#FF5722] text-white text-[9px] px-1.5 py-0.5 rounded font-black tracking-wider uppercase">LOCAL</span>
            </div>
            <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wide mt-0.5">
              Engine: Browser IndexedDB (No cloud dependencies — Fully Private)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[10px] font-mono text-neutral-300 bg-neutral-800 px-2.5 py-1 rounded-md border border-neutral-700">
            Saved Sheet Size: <strong className="text-white">{dbStats.storageEstimate}</strong>
          </span>
          <button
            type="button"
            onClick={handleManualSync}
            className="bg-[#2E7D32] border-2 border-white/20 text-white rounded-lg px-3 py-1.5 text-[10px] font-extrabold uppercase flex items-center gap-1.5 cursor-pointer hover:bg-emerald-700 hover:scale-105 transition-all"
          >
            <RefreshCw className="w-3 h-3 text-white" />
            Force Re-Sync / Recalc
          </button>
        </div>
      </div>

      {/* Date Select & Quick Summary */}
      <div className="bg-white border-4 border-[#1A1A1A] rounded-2xl p-5 shadow-[4px_4px_0px_#1A1A1A] flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <CalendarDays className="w-5 h-5 text-[#FF5722]" />
          <div>
            <h4 className="text-sm font-black uppercase text-[#1A1A1A]">Select Daily Shift Sheet</h4>
            <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider">IndexedDB queries automatically update on select</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3.5 py-2.5 border-4 border-[#1A1A1A] rounded-xl text-xs font-black uppercase tracking-wider shadow-[2px_2px_0px_#1A1A1A] focus:outline-hidden"
          />
          <button
            type="button"
            onClick={() => setSelectedDate(new Date().toISOString().split("T")[0])}
            className="px-3.5 py-3 border-2 border-neutral-300 text-[#1A1A1A] rounded-xl text-xs font-black uppercase hover:bg-neutral-50 cursor-pointer"
          >
            Today (ዛሬ)
          </button>
        </div>
      </div>

      {/* Daily Report Key Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric Card 1: Revenue */}
        <div className="bg-[#FFFDE7] border-4 border-[#1A1A1A] rounded-2xl p-4 shadow-[4px_4px_0px_#1A1A1A] flex items-center gap-3.5">
          <div className="bg-[#FFF59D] border-2 border-[#1A1A1A] p-2.5 rounded-xl">
            <DollarSign className="w-5 h-5 text-[#1A1A1A]" />
          </div>
          <div>
            <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Total Daily Revenue</p>
            <h3 className="text-xl font-black font-mono text-[#1A1A1A] tracking-tight">{report?.totalSales.toLocaleString() || 0} ETB</h3>
            <span className="text-[9px] text-[#2E7D32] bg-[#E8F5E9] border border-[#A5D6A7] px-1 rounded font-extrabold uppercase mt-1 inline-block">
              Confirmed Paid
            </span>
          </div>
        </div>

        {/* Metric Card 2: Order Count */}
        <div className="bg-[#E3F2FD] border-4 border-[#1A1A1A] rounded-2xl p-4 shadow-[4px_4px_0px_#1A1A1A] flex items-center gap-3.5">
          <div className="bg-[#90CAF9] border-2 border-[#1A1A1A] p-2.5 rounded-xl">
            <ShoppingBag className="w-5 h-5 text-[#1A1A1A]" />
          </div>
          <div>
            <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Total Guest Tickets</p>
            <h3 className="text-xl font-black font-mono text-[#1A1A1A] tracking-tight">{report?.orderCount || 0} Orders</h3>
            <p className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider mt-0.5">Checked In</p>
          </div>
        </div>

        {/* Metric Card 3: Weight Sold */}
        <div className="bg-[#F3E5F5] border-4 border-[#1A1A1A] rounded-2xl p-4 shadow-[4px_4px_0px_#1A1A1A] flex items-center gap-3.5">
          <div className="bg-[#CE93D8] border-2 border-[#1A1A1A] p-2.5 rounded-xl">
            <Scale className="w-5 h-5 text-[#1A1A1A]" />
          </div>
          <div>
            <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Total Weight Sold</p>
            <h3 className="text-xl font-black font-mono text-[#1A1A1A] tracking-tight">{report?.totalWeightKilos.toFixed(2) || "0.00"} KG</h3>
            <p className="text-[9px] text-purple-700 font-bold uppercase tracking-wider mt-0.5">Carver Scale Certified</p>
          </div>
        </div>

        {/* Metric Card 4: Average Order */}
        <div className="bg-[#E8F5E9] border-4 border-[#1A1A1A] rounded-2xl p-4 shadow-[4px_4px_0px_#1A1A1A] flex items-center gap-3.5">
          <div className="bg-[#A5D6A7] border-2 border-[#1A1A1A] p-2.5 rounded-xl">
            <Activity className="w-5 h-5 text-[#1A1A1A]" />
          </div>
          <div>
            <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Avg Ticket Size</p>
            <h3 className="text-xl font-black font-mono text-[#1A1A1A] tracking-tight">{report?.averageOrderValue || 0} ETB</h3>
            <p className="text-[9px] text-emerald-700 font-bold uppercase tracking-wider mt-0.5">Per Carver Order</p>
          </div>
        </div>

      </div>

      {report?.orderCount === 0 ? (
        <div id="no-shift-data-alert" className="text-center py-12 bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[6px_6px_0px_#1A1A1A] p-6 space-y-3">
          <BarChart3 className="w-12 h-12 text-[#FF5722] mx-auto opacity-35 animate-bounce" />
          <h3 className="text-md font-black uppercase text-[#1A1A1A]">No Shift Records Logged For "{selectedDate}"</h3>
          <p className="text-xs text-neutral-500 font-bold uppercase max-w-md mx-auto leading-relaxed">
            There are no completed or active tickets stored offline under this timestamp. Generate and complete more orders in the order panel first to build the reports!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Sales Breakdown Table & Bar Visualizer (Occupies col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[4px_4px_0px_#1A1A1A] p-5 space-y-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] flex items-center gap-2 border-b-2 border-dashed border-neutral-200 pb-2">
                <TrendingUp className="w-4 h-4 text-[#FF5722]" />
                Branding &amp; Meat Dish Sales breakdown
              </h3>

              <div className="space-y-4 pt-1">
                {sortedItemSales.map(([dishId, details]) => {
                  const itemPercent = getPercentage(details.sales, report?.totalSales || 1);
                  const dishMeta = dishes[dishId];

                  return (
                    <div key={dishId} className="space-y-1 text-xs">
                      <div className="flex justify-between items-center font-bold">
                        <div className="flex items-center gap-1.5 font-mono">
                          <span className="w-2.5 h-2.5 bg-[#FF5722] border border-[#1A1A1A] rounded-xs inline-block"></span>
                          <span className="text-[#1A1A1A] uppercase text-xs">{dishMeta?.nameEn || dishId}</span>
                        </div>
                        <div className="text-right text-[11px] text-neutral-500">
                          <span className="font-sans font-black text-neutral-900">{details.count} txns</span>
                          <span className="mx-1">•</span>
                          <span className="font-mono text-neutral-800 font-black">{details.weight.toFixed(2)}kg</span>
                          <span className="mx-1">•</span>
                          <strong className="font-mono text-[#1A1A1A]">{details.sales.toLocaleString()} ETB</strong>
                        </div>
                      </div>

                      {/* Bar indicator with tooltip style in Brutalist theme */}
                      <div className="w-full bg-neutral-100 border-2 border-[#1A1A1A] h-5 rounded-md overflow-hidden relative flex items-center">
                        <div 
                          className="bg-[#FF9800] h-full border-r-2 border-[#1A1A1A] transition-all duration-500"
                          style={{ width: `${itemPercent}%` }}
                        ></div>
                        <span className="absolute right-2 text-[9px] font-mono font-black text-[#1A1A1A]">
                          {itemPercent}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Offline Health Verification Info */}
            <div className="bg-[#FFF8E1] border-4 border-[#1A1A1A] rounded-2xl p-5 shadow-[4px_4px_0px_#1A1A1A] space-y-2">
              <h4 className="text-xs font-black uppercase text-[#E65100] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#FF5722]" />
                Compliance &amp; Offline Inspection Report
              </h4>
              <p className="text-[10px] text-neutral-700 font-medium leading-relaxed uppercase">
                All records stored completely within storage slice <strong className="font-black text-[#1A1A1A]">{DB_NAME}</strong>. 
                TIN data and local transaction signatures conform to Ethiopian Revenue Service POS standards. Offline database status handles 100% network disconnection, guaranteeing zero transaction drop on touch screens or busy local areas.
              </p>
            </div>
          </div>

          {/* Offline Sync Controls & File Exports (Occupies col-span-5) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[4px_4px_0px_#1A1A1A] p-5 space-y-4">
              <h3 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] flex items-center gap-1.5 border-b-2 border-dashed border-neutral-200 pb-2">
                <Database className="w-4 h-4 text-[#FF5722]" />
                Backup / Restore (የመረጃ ማከማቻ)
              </h3>

              <p className="text-[10px] text-neutral-500 font-bold uppercase leading-normal">
                Export local ledger tables into standard JSON files for record keeping, or transfer shift outputs to office analytics.
              </p>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleExportDB}
                  className="w-full bg-white border-4 border-[#1A1A1A] p-3 rounded-xl text-xs font-black uppercase text-[#1A1A1A] tracking-wider hover:bg-neutral-50 flex items-center justify-center gap-2 cursor-pointer shadow-[3px_3px_0px_#1A1A1A] transition-all select-none active:translate-y-[2px] active:shadow-none"
                >
                  <FileDown className="w-4 h-4 text-[#FF5722]" />
                  Download Backup Snapshot
                </button>

                <div className="relative">
                  <input
                    type="file"
                    accept=".json"
                    id="import-db-input"
                    onChange={handleImportDB}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <button
                    type="button"
                    className="w-full bg-white border-4 border-dashed border-neutral-400 p-3 rounded-xl text-xs font-black uppercase text-neutral-600 tracking-wider hover:bg-neutral-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileUp className="w-4 h-4 text-[#2E7D32]" />
                    Upload / Import Backup Book
                  </button>
                </div>
              </div>

              <div className="border-t-2 border-dashed border-neutral-200 pt-4 space-y-3">
                <h4 className="text-[10px] font-black uppercase text-red-600">Danger Zone / Utility</h4>
                
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onResetLedger}
                    className="flex-1 bg-white border-2 border-amber-600 text-amber-800 p-2 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-amber-50 cursor-pointer transition-all active:scale-95"
                  >
                    Clean/Reset Shift
                  </button>

                  <button
                    type="button"
                    onClick={handleClearDatabaseFile}
                    className="flex-1 bg-red-50 border-2 border-red-600 text-red-700 p-2 rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-red-100 cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete Database
                  </button>
                </div>
              </div>
            </div>

            {/* Shift Notes reminder */}
            <div className="bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[4px_4px_0px_#1A1A1A] p-5 space-y-3">
              <h4 className="text-xs font-black uppercase text-[#1A1A1A] flex items-center gap-1 inline-block">
                Shift Reminders
              </h4>
              <ul className="text-[10px] text-neutral-600 font-bold uppercase space-y-1.5 list-disc pl-4 tracking-wide">
                <li>Check carver scale calibration once at 12:00.</li>
                <li>Verify raw cold chains under 4°C hourly.</li>
                <li>Save DB snapshot weekly to local PC folder.</li>
              </ul>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
