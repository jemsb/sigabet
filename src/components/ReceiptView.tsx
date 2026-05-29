import { Printer, CheckCircle2, Clock, Send, CreditCard, ChevronDown } from "lucide-react";
import { CustomerOrder, OrderStatus, MeatDishId, DishDetails } from "../types";
import { DISHES_METADATA } from "../data";
import { useState } from "react";

interface ReceiptViewProps {
  order: CustomerOrder;
  onUpdateStatus: (orderId: number, nextStatus: OrderStatus) => void;
  dishes?: Record<string, DishDetails>;
  restaurantNameEn?: string;
  restaurantNameAm?: string;
  restaurantShortName?: string;
}

export default function ReceiptView({
  order,
  onUpdateStatus,
  dishes = DISHES_METADATA,
  restaurantNameEn,
  restaurantNameAm,
  restaurantShortName
}: ReceiptViewProps) {
  const [printSuccess, setPrintSuccess] = useState(false);

  const calculateItemPrice = (dishId: string, weightStr: string, extraKocho: boolean): number => {
    const dish = dishes[dishId];
    if (!dish) return 0;
    
    // Extract base weight
    const numericWeightStr = weightStr.split(" ")[0] || "0.50";
    const multiplier = parseFloat(numericWeightStr);
    
    let itemBase = dish.pricePerKilo * multiplier;
    if (extraKocho) {
      itemBase += 150; // Kocho serving addition
    }
    return itemBase;
  };

  const calculateSubtotal = () => {
    return order.items.reduce((sum, item) => {
      return sum + calculateItemPrice(item.dishId, item.weight, item.extraKocho);
    }, 0);
  };

  const handlePrint = () => {
    setPrintSuccess(true);
    setTimeout(() => {
      setPrintSuccess(false);
    }, 2500);
  };

  const subtotal = calculateSubtotal();
  const municipalityTax = Math.round(subtotal * 0.15); // 15% VAT
  const serviceCharge = Math.round(subtotal * 0.05); // 5% Service
  const grandTotal = subtotal + municipalityTax + serviceCharge;

  // Format Date gracefully
  const formattedDate = new Date(order.timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

  return (
    <div id={`receipt-view-${order.orderId}`} className="relative bg-white border-4 border-[#1A1A1A] rounded-2xl shadow-[6px_6px_0px_#1A1A1A] p-6 font-mono text-xs max-w-sm mx-auto overflow-hidden">
      
      {/* Receipts paper cut effect on top */}
      <div className="absolute top-0 inset-x-0 h-2 bg-neutral-100 flex justify-between overflow-hidden gap-1">
        {Array.from({ length: 24 }).map((_, i) => (
          <div key={i} className="w-4 h-4 rounded-full bg-[#FAFAFA] border border-neutral-300 shrink-0 -translate-y-2.5" />
        ))}
      </div>

      <div className="pt-4 text-center">
        <h2 className="text-base font-black tracking-widest text-[#1A1A1A] uppercase">{restaurantNameAm || "ቃልኪዳን ሥጋ ቤት"}</h2>
        <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider mt-0.5">{restaurantShortName || "KALKIDAN BUTCHER & TIBS"}</p>
        <p className="text-[9px] text-neutral-400 font-bold uppercase tracking-wide">Bole Meadow, Addis Ababa, ET</p>
        <p className="text-[9px] text-neutral-400 font-mono">TIN: 40381045463-B9</p>
        
        <div className="my-4 border-y-2 border-dashed border-[#1A1A1A] py-3.5">
          <p className="text-sm font-black text-[#1A1A1A] uppercase tracking-wider">ORDER TICKET: #{order.orderNumber}</p>
          <p className="text-[10px] text-neutral-500 font-bold uppercase mt-1">Ref ID: SE-{order.orderId}</p>
          <p className="text-[9px] text-[#1A1A1A] font-bold mt-1 uppercase tracking-wider">{formattedDate}</p>
        </div>
      </div>

      {/* Ordered Items Breakdown */}
      <div className="space-y-4 my-4">
        <p className="font-black text-[#1A1A1A] tracking-wider text-[10px] uppercase border-b-2 border-[#1A1A1A] pb-1">
          Items Ordered (የታዘዙ ምግቦች)
        </p>
        
        {order.items.length === 0 ? (
          <p className="text-neutral-400 italic text-center py-2">No items in this order.</p>
        ) : (
          order.items.map((item, idx) => {
            const dish = dishes[item.dishId];
            if (!dish) return null;
            const itemCost = calculateItemPrice(item.dishId, item.weight, item.extraKocho);

            return (
              <div id={`receipt-item-${item.dishId}-${idx}`} key={idx} className="space-y-1">
                <div className="flex justify-between font-black text-[#1A1A1A]">
                  <span className="truncate">
                    {idx + 1}. {dish.nameEn}
                  </span>
                  <span>{itemCost} ETB</span>
                </div>
                
                {/* Custom details list */}
                <div className="pl-3 space-y-0.5 text-[10px] text-neutral-500 font-bold font-sans">
                  <p>• Weight: {item.weight} ({dish.nameAm})</p>
                  <p>• Spice: {item.heat}</p>
                  <p>• Extras: {item.extraInjera ? "Injera" : "No Injera"}{item.extraKocho ? ", Authentic Kocho (+150 ETB)" : ""}</p>
                  {item.customRequests && (
                    <p className="text-[#FF5722] font-mono text-[9px] leading-tight bg-orange-50 p-2 rounded-lg border-2 border-orange-200 mt-1">
                      Req: "{item.customRequests}"
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bill Tallies */}
      <div className="border-t-2 border-[#1A1A1A] pt-3 space-y-1.5 font-sans text-neutral-600 font-semibold uppercase tracking-wider text-[10px]">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span className="font-mono">{subtotal} ETB</span>
        </div>
        <div className="flex justify-between">
          <span>Vat Tax (15%)</span>
          <span className="font-mono">{municipalityTax} ETB</span>
        </div>
        <div className="flex justify-between">
          <span>Service Surcharge (5%)</span>
          <span className="font-mono">{serviceCharge} ETB</span>
        </div>
        <div className="flex justify-between text-xs font-black font-mono text-[#1A1A1A] pt-2 border-t border-[#1A1A1A]">
          <span>GRAND TOTAL</span>
          <span className="font-black text-sm">{grandTotal} ETB</span>
        </div>
      </div>

      {/* Footer message */}
      <div className="my-5 text-center text-[9px] text-neutral-500 border-t-2 border-dashed border-neutral-200 pt-3 font-sans font-bold uppercase tracking-wider">
        <p className="font-black text-[#1A1A1A] text-[10px]">ለመጣችሁ ምስጋና እናቀርባለን!</p>
        <p className="mt-1 lowercase leading-tight">Thank you for dining at {restaurantNameEn || "Kalkidan Butcher"}! All raw meat is inspected certified daily.</p>
        <p className="mt-1 font-mono text-[8px] text-neutral-400">POS v4.12 • Cloud Run Node Server</p>
      </div>

      {/* Action triggers */}
      <div className="mt-6 flex flex-col gap-3 font-sans">
        
        {/* Status manager dropdown */}
        <div className="bg-white p-3 rounded-xl border-2 border-[#1A1A1A]">
          <label className="text-[10px] font-black text-neutral-400 block uppercase mb-1">
            Update Ticket Status
          </label>
          <div className="relative">
            <select
              id={`status-dropdown-${order.orderId}`}
              value={order.status}
              onChange={(e) => onUpdateStatus(order.orderId, e.target.value as OrderStatus)}
              className="w-full text-xs font-extrabold bg-white text-[#1A1A1A] uppercase border-2 border-[#1A1A1A] rounded-lg py-1.5 pl-2.5 pr-8 focus:outline-hidden focus:ring-2 focus:ring-[#FF5722] appearance-none cursor-pointer"
            >
              <option value={OrderStatus.Preparing}>{OrderStatus.Preparing}</option>
              <option value={OrderStatus.Ready}>{OrderStatus.Ready}</option>
              <option value={OrderStatus.Completed}>{OrderStatus.Completed}</option>
            </select>
            <ChevronDown className="w-4 h-4 text-[#1A1A1A] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none stroke-[2.5]" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Mock Printer */}
          <button
            id={`btn-print-${order.orderId}`}
            type="button"
            onClick={handlePrint}
            className={`py-3 px-3 rounded-lg border-2 border-[#1A1A1A] text-[10px] font-black uppercase flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-[2px_2px_0px_#1A1A1A] active:translate-y-[2px] active:shadow-none ${
              printSuccess
                ? "bg-emerald-100 text-[#1A1A1A]"
                : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100"
            }`}
          >
            <Printer className="w-3.5 h-3.5 stroke-[2.5]" />
            {printSuccess ? "Sending..." : "Print POS"}
          </button>

          {/* Settle cash / Complete Order */}
          {order.status !== OrderStatus.Completed ? (
            <button
              id={`btn-complete-${order.orderId}`}
              type="button"
              onClick={() => onUpdateStatus(order.orderId, OrderStatus.Completed)}
              className="py-3 px-3 rounded-lg bg-[#2E7D32] text-white border-2 border-[#1A1A1A] hover:bg-[#256628] text-[10px] font-black uppercase flex items-center justify-center gap-1.5 cursor-pointer shadow-[2px_2px_0px_#1B5E20] active:translate-y-[2px] active:shadow-none"
            >
              <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
              Complete
            </button>
          ) : (
            <div className="py-3 px-3 rounded-lg bg-emerald-100 border-2 border-emerald-500 text-emerald-900 text-[10px] font-black uppercase flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 stroke-[2.5]" />
              Settled
            </div>
          )}
        </div>
      </div>

      {/* Serrated cutout on bottom */}
      <div className="absolute bottom-0 inset-x-0 h-2 bg-neutral-100 flex justify-between overflow-hidden gap-1">
        {Array.from({ length: 24 }).map((_, i) => (
          <div key={i} className="w-4 h-4 rounded-full bg-[#FAFAFA] border border-neutral-300 shrink-0 translate-y-2.5" />
        ))}
      </div>
    </div>
  );
}
