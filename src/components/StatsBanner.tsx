import { Flame, Beef, DollarSign, Clock, TrendingUp } from "lucide-react";
import { CustomerOrder, MeatDishId, DishDetails } from "../types";
import { DISHES_METADATA } from "../data";
import { motion } from "motion/react";

interface StatsBannerProps {
  orders: CustomerOrder[];
  dishes?: Record<string, DishDetails>;
}

export default function StatsBanner({ orders, dishes = DISHES_METADATA }: StatsBannerProps) {
  // Compute metrics
  const totalOrdersCount = orders.length;
  
  // Calculate total weight in kg
  let totalKg = 0;
  orders.forEach((order) => {
    order.items.forEach((item) => {
      const weightStr = item.weight.split(" ")[0] || "0.50";
      totalKg += parseFloat(weightStr);
    });
  });

  // Calculate total revenue
  const totalRevenue = orders.reduce((sum, order) => sum + order.totalPrice, 0);

  // Find most frequent dish
  const dishCounts: Record<string, number> = {};
  orders.forEach((order) => {
    order.items.forEach((item) => {
      dishCounts[item.dishId] = (dishCounts[item.dishId] || 0) + 1;
    });
  });

  let popularDishName = "None";
  let maxCount = 0;
  Object.entries(dishCounts).forEach(([dishId, count]) => {
    if (count > maxCount) {
      maxCount = count;
      const metadata = dishes[dishId];
      if (metadata) {
        popularDishName = metadata.nameEn;
      }
    }
  });

  const cards = [
    {
      id: "stat-orders",
      title: "Today's Orders",
      value: totalOrdersCount,
      sub: "Active & completed",
      icon: Clock,
      color: "from-amber-500 to-amber-600",
      bg: "bg-amber-50"
    },
    {
      id: "stat-meat",
      title: "Meat Prep Volume",
      value: `${totalKg.toFixed(2)} Kg`,
      sub: "Carved fresh from butchery",
      icon: Beef,
      color: "from-sigared-600 to-sigared-700",
      bg: "bg-red-50"
    },
    {
      id: "stat-sales",
      title: "Gross Tallies",
      value: `${totalRevenue.toLocaleString()} ETB`,
      sub: "Siga sales cashflow",
      icon: DollarSign,
      color: "from-emerald-600 to-emerald-700",
      bg: "bg-emerald-50"
    },
    {
      id: "stat-popular",
      title: "Popular Choice",
      value: popularDishName === "None" ? "Shekla Tibs" : popularDishName,
      sub: `Top seller (${maxCount || 2} orders)`,
      icon: TrendingUp,
      color: "from-clay-600 to-clay-700",
      bg: "bg-orange-50"
    }
  ];

  return (
    <div id="stats-container" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.div
            id={card.id}
            key={card.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.05 }}
            className="p-5 rounded-2xl border-4 border-[#1A1A1A] bg-white shadow-[4px_4px_0px_#1A1A1A] flex items-center justify-between hover:shadow-[6px_6px_0px_#1A1A1A] hover:translate-x-[-2px] hover:translate-y-[-2px] transition-all duration-200"
          >
            <div>
              <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">{card.title}</p>
              <h4 className="text-2xl sm:text-3xl font-black text-[#1A1A1A] mt-1 font-mono tracking-tight">{card.value}</h4>
              <p className="text-[10px] font-bold text-neutral-500 uppercase mt-0.5">{card.sub}</p>
            </div>
            <div className={`p-3 rounded-lg border-2 border-[#1A1A1A] ${card.bg} text-[#1A1A1A] flex items-center justify-center shadow-[1px_1px_0px_#1A1A1A]`}>
              <Icon className="w-6 h-6 stroke-[3]" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
