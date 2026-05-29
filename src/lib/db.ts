import { CustomerOrder } from "../types";

export const DB_NAME = "SigaBetOffilneDB";
const DB_VERSION = 1;
const STORE_ORDERS = "orders";
const STORE_REPORTS = "daily_reports";

export interface DailyReportSummary {
  date: string; // YYYY-MM-DD
  totalSales: number;
  orderCount: number;
  totalWeightKilos: number;
  itemSales: Record<string, { count: number; weight: number; sales: number }>;
  paymentReceived: number;
  averageOrderValue: number;
}

export class SigaBetDB {
  private static instance: SigaBetDB;
  private db: IDBDatabase | null = null;

  private constructor() {}

  public static getInstance(): SigaBetDB {
    if (!SigaBetDB.instance) {
      SigaBetDB.instance = new SigaBetDB();
    }
    return SigaBetDB.instance;
  }

  public init(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (this.db) {
        resolve(this.db);
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = (event) => {
        console.error("IndexedDB open error:", event);
        reject("Failed to open offline database.");
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Orders object store
        if (!db.objectStoreNames.contains(STORE_ORDERS)) {
          const orderStore = db.createObjectStore(STORE_ORDERS, { keyPath: "orderId" });
          orderStore.createIndex("timestamp", "timestamp", { unique: false });
          orderStore.createIndex("status", "status", { unique: false });
        }

        // Daily reports object store (indexed by YYYY-MM-DD)
        if (!db.objectStoreNames.contains(STORE_REPORTS)) {
          db.createObjectStore(STORE_REPORTS, { keyPath: "date" });
        }
      };
    });
  }

  private getStore(storeName: string, mode: IDBTransactionMode): Promise<IDBObjectStore> {
    return this.init().then((db) => {
      const transaction = db.transaction(storeName, mode);
      return transaction.objectStore(storeName);
    });
  }

  // --- Orders CRUD ---

  public async saveOrder(order: CustomerOrder): Promise<void> {
    const store = await this.getStore(STORE_ORDERS, "readwrite");
    return new Promise((resolve, reject) => {
      const request = store.put(order);
      request.onsuccess = () => resolve();
      request.onerror = () => reject("Failed to save order offline.");
    });
  }

  public async saveOrders(orders: CustomerOrder[]): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_ORDERS, "readwrite");
      const store = transaction.objectStore(STORE_ORDERS);
      
      orders.forEach((order) => {
        store.put(order);
      });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject("Failed to save orders list offline.");
    });
  }

  public async getAllOrders(): Promise<CustomerOrder[]> {
    const store = await this.getStore(STORE_ORDERS, "readonly");
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        // Sort orders by timestamp ascending (or orderId)
        const sorted = (request.result as CustomerOrder[]).sort((a, b) => {
          return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
        });
        resolve(sorted);
      };
      request.onerror = () => reject("Failed to retrieve offline orders.");
    });
  }

  public async deleteOrder(orderId: number): Promise<void> {
    const store = await this.getStore(STORE_ORDERS, "readwrite");
    return new Promise((resolve, reject) => {
      const request = store.delete(orderId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject("Failed to delete offline order.");
    });
  }

  public async clearAllOrders(): Promise<void> {
    const store = await this.getStore(STORE_ORDERS, "readwrite");
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject("Failed to empty offline database.");
    });
  }

  // --- Reports & Analytics Generation ---

  public generateDailyReport(orders: CustomerOrder[], selectDateYMD: string, dishes: Record<string, any>): DailyReportSummary {
    const dailyOrders = orders.filter((order) => {
      const orderDate = new Date(order.timestamp).toISOString().split("T")[0];
      return orderDate === selectDateYMD;
    });

    let totalSales = 0;
    let totalWeightKilos = 0;
    const itemSales: Record<string, { count: number; weight: number; sales: number }> = {};

    dailyOrders.forEach((order) => {
      totalSales += order.totalPrice;

      order.items.forEach((item) => {
        // Parse weight from "0.25 Kilo" or similar
        const doubleWeight = parseFloat(item.weight.split(" ")[0]) || 0;
        totalWeightKilos += doubleWeight;

        const dishMeta = dishes[item.dishId];
        const basePrice = dishMeta?.pricePerKilo || 0;
        let itemRevenue = basePrice * doubleWeight;
        if (item.extraKocho) itemRevenue += 150; // Extra Kocho standard flat charge

        if (!itemSales[item.dishId]) {
          itemSales[item.dishId] = { count: 0, weight: 0, sales: 0 };
        }

        itemSales[item.dishId].count += 1;
        itemSales[item.dishId].weight += doubleWeight;
        itemSales[item.dishId].sales += itemRevenue;
      });
    });

    return {
      date: selectDateYMD,
      totalSales,
      orderCount: dailyOrders.length,
      totalWeightKilos,
      itemSales,
      paymentReceived: totalSales, // In offline mode, assume paid on shift
      averageOrderValue: dailyOrders.length > 0 ? parseFloat((totalSales / dailyOrders.length).toFixed(1)) : 0
    };
  }

  public async saveDailyReport(report: DailyReportSummary): Promise<void> {
    const store = await this.getStore(STORE_REPORTS, "readwrite");
    return new Promise((resolve, reject) => {
      const request = store.put(report);
      request.onsuccess = () => resolve();
      request.onerror = () => reject("Failed to log daily report.");
    });
  }

  public async getDailyReport(dateYMD: string): Promise<DailyReportSummary | null> {
    const store = await this.getStore(STORE_REPORTS, "readonly");
    return new Promise((resolve, reject) => {
      const request = store.get(dateYMD);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject("Failed to fetch logged daily report.");
    });
  }

  public async getAllReports(): Promise<DailyReportSummary[]> {
    const store = await this.getStore(STORE_REPORTS, "readonly");
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const sorted = (request.result as DailyReportSummary[]).sort((a, b) => b.date.localeCompare(a.date));
        resolve(sorted);
      };
      request.onerror = () => reject("Failed to retrieve logged daily reports.");
    });
  }
}
