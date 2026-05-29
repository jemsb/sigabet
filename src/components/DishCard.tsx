import React from "react";
import { Check } from "lucide-react";
import { DishDetails, SelectedItemCustomization, PortionWeight, HeatLevel } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface DishCardProps {
  dish: DishDetails;
  isSelected: boolean;
  onToggle: () => void;
  customization: SelectedItemCustomization;
  onChangeCustomization: (custom: SelectedItemCustomization) => void;
  checkboxId: string; // matches cbTire, cbTibisInat, etc.
}

export default function DishCard({
  dish,
  isSelected,
  onToggle,
  customization,
  onChangeCustomization,
  checkboxId
}: DishCardProps) {
  // Compute price based on weight
  const getWeightMultiplier = (weight: PortionWeight): number => {
    if (weight === PortionWeight.Quarter) return 0.25;
    if (weight === PortionWeight.Half) return 0.50;
    if (weight === PortionWeight.ThreeQuarters) return 0.75;
    if (weight === PortionWeight.Full) return 1.00;
    return 0.50; // default
  };

  const multiplier = getWeightMultiplier(customization.weight);
  const calculatedPrice = dish.pricePerKilo * multiplier;

  const handleWeightChange = (weight: PortionWeight) => {
    onChangeCustomization({ ...customization, weight });
  };

  const handleHeatChange = (heat: HeatLevel) => {
    onChangeCustomization({ ...customization, heat });
  };

  const toggleExtraInjera = () => {
    onChangeCustomization({ ...customization, extraInjera: !customization.extraInjera });
  };

  const toggleExtraKocho = () => {
    onChangeCustomization({ ...customization, extraKocho: !customization.extraKocho });
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChangeCustomization({ ...customization, customRequests: e.target.value });
  };

  // Get illustrative emoji or styling based on category
  const getHeaderBadge = () => {
    if (dish.category === "Raw") {
      return (
        <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-red-100 text-red-800 border border-red-200">
          Raw Delicacy • ጥሬ
        </span>
      );
    }
    if (dish.id === "Shekla") {
      return (
        <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-amber-100 text-amber-800 border border-amber-200">
          Claypot Sizzler • ሸክላ
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase rounded-full bg-orange-100 text-orange-800 border border-orange-200">
        Flame Grilled • ጥብስ
      </span>
    );
  };

  return (
    <div
      id={`card-${dish.id}`}
      className={`rounded-2xl border-4 border-[#1A1A1A] transition-all duration-200 overflow-hidden ${
        isSelected
          ? "bg-[#1A1A1A] text-white shadow-[6px_6px_0px_#1A1A1A] scale-[1.01]"
          : "bg-white text-[#1A1A1A] hover:shadow-[4px_4px_0px_#1A1A1A] hover:translate-x-[-2px] hover:translate-y-[-2px]"
      }`}
    >
      {/* Tap/Click Area */}
      <div
        id={`header-click-${dish.id}`}
        onClick={onToggle}
        className="p-5 flex items-center justify-between cursor-pointer select-none gap-4"
      >
        <div className="flex items-center gap-5">
          {/* Custom Checkbox mimicking Bold Typography style */}
          <div className="flex items-center justify-center shrink-0">
            <input
              type="checkbox"
              id={checkboxId}
              checked={isSelected}
              onChange={(e) => {
                e.stopPropagation();
                onToggle();
              }}
              className="sr-only"
            />
            <div
              id={`checkbox-visual-${dish.id}`}
              className={`w-12 h-12 rounded-xl border-3 flex items-center justify-center transition-all duration-250 ${
                isSelected
                  ? "bg-[#FF5722] border-[#FF5722] text-white"
                  : "border-current text-[#1A1A1A] bg-white hover:text-[#FF5722]"
              }`}
            >
              <Check className={`w-6 h-6 stroke-[4] transition-transform duration-200 ${isSelected ? "scale-100" : "scale-0"}`} />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2 flex-wrap">
              <h3 className="text-xl sm:text-2xl font-black">{dish.nameAm}</h3>
              <span className={`text-xs uppercase tracking-wider font-bold ${isSelected ? "text-neutral-400" : "text-neutral-500"}`}>
                {dish.nameEn}
              </span>
            </div>
            <p className={`text-xs mt-1 font-medium ${isSelected ? "text-neutral-400" : "text-neutral-500"}`}>{dish.culturalNote}</p>
            <p className={`text-xs sm:text-sm font-normal mt-2 leading-tight ${isSelected ? "text-neutral-300" : "text-neutral-600"}`}>
              {dish.description}
            </p>
          </div>
        </div>

        {/* Pricing tag */}
        <div className="text-right shrink-0 flex flex-col items-end pl-2">
          {getHeaderBadge()}
          <span className="text-xl sm:text-2xl font-black font-mono mt-2 tracking-tight">
            {calculatedPrice} ETB
          </span>
          <span className={`text-[10px] uppercase font-bold tracking-widest mt-0.5 ${isSelected ? "text-[#FF5722]" : "text-neutral-500"}`}>
            {customization.weight} BASE
          </span>
        </div>
      </div>

      {/* Expandable Customization Panel */}
      <AnimatePresence initial={false}>
        {isSelected && (
          <motion.div
            id={`customization-panel-${dish.id}`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="border-t-3 border-[#1A1A1A] bg-[#262626] text-white"
          >
            <div className="p-5 space-y-4 text-xs font-sans">
              {/* Weight Selector */}
              <div>
                <span className="font-bold text-[#FF5722] uppercase tracking-wider text-[11px] block mb-2">
                  Select Weight Cut (ሥጋ መጠን)
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {Object.values(PortionWeight).map((w) => {
                    const weightMult = w === PortionWeight.Quarter ? 0.25 : w === PortionWeight.Half ? 0.50 : w === PortionWeight.ThreeQuarters ? 0.75 : 1.0;
                    const weightPrice = dish.pricePerKilo * weightMult;
                    const active = customization.weight === w;
                    return (
                      <button
                        id={`btn-${dish.id}-weight-${w.replace(/\s+/g, '')}`}
                        key={w}
                        type="button"
                        onClick={() => handleWeightChange(w)}
                        className={`py-2 px-1 rounded-lg border-2 text-center transition-all cursor-pointer ${
                          active
                            ? "bg-[#FF5722] text-white border-[#FF5722] shadow-[2px_2px_0px_#000]"
                            : "bg-white text-[#1A1A1A] border-[#1A1A1A] hover:bg-neutral-100"
                        }`}
                      >
                        <span className="block font-black font-mono text-sm">{w.split(" ")[0]}</span>
                        <span className="block text-[10px] font-bold mt-0.5">{weightPrice} ETB</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Heat Spice Level */}
              <div>
                <span className="font-bold text-[#FF5722] uppercase tracking-wider text-[11px] block mb-2">
                  Awaze & Mitmita Spicy Level (ሚጥሚጣና አዋዜ ምርጫ)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {Object.values(HeatLevel).map((hl) => {
                    const active = customization.heat === hl;
                    return (
                      <button
                        id={`btn-${dish.id}-heat-${hl.split(" ")[0]}`}
                        key={hl}
                        type="button"
                        onClick={() => handleHeatChange(hl)}
                        className={`py-2.5 px-2 rounded-lg border-2 text-center font-bold tracking-tight transition-all cursor-pointer ${
                          active
                            ? "bg-[#FF5722] text-white border-[#FF5722] shadow-[2px_2px_0px_#000]"
                            : "bg-white text-[#1A1A1A] border-[#1A1A1A] hover:bg-neutral-100"
                        }`}
                      >
                        {hl}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accompanying Breads and Sides */}
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <span className="font-bold text-neutral-400 uppercase tracking-widest text-[10px] block mb-2">
                    Injera Flatbread (እንጀራ)
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer p-2.5 bg-[#1A1A1A] rounded-lg border-2 border-neutral-700 select-none">
                    <input
                      type="checkbox"
                      checked={customization.extraInjera}
                      onChange={toggleExtraInjera}
                      className="rounded text-[#FF5722]"
                    />
                    <span className="text-white font-bold text-[11px]">Included standard</span>
                  </label>
                </div>
                <div>
                  <span className="font-bold text-neutral-400 uppercase tracking-widest text-[10px] block mb-2">
                    Traditional Kocho (ቆጮ)
                  </span>
                  <label className="flex items-center gap-2 cursor-pointer p-2.5 bg-[#1A1A1A] rounded-lg border-2 border-neutral-700 select-none">
                    <input
                      type="checkbox"
                      checked={customization.extraKocho}
                      onChange={toggleExtraKocho}
                      className="rounded text-[#FF5722]"
                    />
                    <span className="text-white font-bold text-[11px]">+150 ETB (Enset bread)</span>
                  </label>
                </div>
              </div>

              {/* Custom culinary notes */}
              <div>
                <span className="font-bold text-neutral-400 uppercase tracking-widest text-[10px] block mb-2">
                  Special Carver Notes (ለምሳሌ: ቅልጥምና መቅጫ፣ መካከለኛ የበሰለ፣ ወዘተ)
                </span>
                <textarea
                  id={`textarea-${dish.id}`}
                  value={customization.customRequests}
                  onChange={handleNotesChange}
                  placeholder="e.g. Include fatty cut pieces, extra senafich mustard sauce..."
                  className="w-full text-xs p-3 bg-white text-[#1A1A1A] border-2 border-[#1A1A1A] font-medium rounded-lg focus:outline-hidden focus:ring-2 focus:ring-[#FF5722] placeholder-neutral-500"
                  rows={2}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
