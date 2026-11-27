import React, { useState } from 'react';
import { useComparison } from '../../context/ComparisonContext';
import { useCart } from '../../context/CartContext';
import { Scale, X, ArrowRight, Trash2, ChevronDown, ChevronUp, ShoppingCart, Sparkles } from 'lucide-react';

export const ComparisonTray: React.FC = () => {
  const {
    compareList,
    removeFromCompare,
    clearCompare,
    openCompareModal,
    compareCount,
  } = useComparison();

  const [isMinimized, setIsMinimized] = useState<boolean>(false);

  if (compareCount === 0) return null;

  const maxSlots = 3;
  const emptySlotsCount = maxSlots - compareCount;

  return (
    <aside
      aria-label="Product comparison dock"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-4xl px-4 pointer-events-none"
    >
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden pointer-events-auto transition-all duration-300">
        {/* Header Bar */}
        <div className="px-4 py-2.5 bg-slate-900 text-white dark:bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black">
              <Scale className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white tracking-wide">
                Compare Products
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
                {compareCount} / {maxSlots} Selected
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={clearCompare}
              className="text-[11px] text-slate-400 hover:text-white px-2 py-1 rounded transition flex items-center gap-1 cursor-pointer"
              title="Clear all selected products"
            >
              <Trash2 className="w-3 h-3" />
              <span className="hidden sm:inline">Clear All</span>
            </button>

            <button
              onClick={() => setIsMinimized((prev) => !prev)}
              className="p-1 text-slate-400 hover:text-white rounded transition cursor-pointer"
              title={isMinimized ? 'Expand tray' : 'Minimize tray'}
            >
              {isMinimized ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Tray Body */}
        {!isMinimized && (
          <div className="p-3.5 sm:p-4 flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Selected Products Grid */}
            <div className="grid grid-cols-3 gap-2.5 w-full md:w-auto flex-1">
              {compareList.map((product) => (
                <div
                  key={product.id}
                  className="relative group flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 hover:border-amber-400 transition"
                >
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0 overflow-hidden flex items-center justify-center">
                    {product.images && product.images[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] text-slate-400">Item</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 pr-4">
                    <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                      {product.name}
                    </p>
                    <p className="text-[11px] font-mono font-extrabold text-amber-600 dark:text-amber-400">
                      ₹{product.price.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <button
                    onClick={() => removeFromCompare(product.id)}
                    className="absolute top-1 right-1 p-1 rounded-full text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                    title={`Remove ${product.name} from comparison`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {/* Empty Slots */}
              {Array.from({ length: emptySlotsCount }).map((_, index) => (
                <div
                  key={`empty-${index}`}
                  className="flex flex-col items-center justify-center p-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 text-center min-h-[56px]"
                >
                  <span className="text-[10px] font-semibold">
                    + Add Product {compareCount + index + 1}
                  </span>
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 hidden sm:inline">
                    (Click compare on card)
                  </span>
                </div>
              ))}
            </div>

            {/* Action Button */}
            <div className="w-full md:w-auto shrink-0 flex items-center gap-2">
              <button
                onClick={openCompareModal}
                disabled={compareCount < 2}
                className={`w-full md:w-auto px-5 py-2.5 rounded-xl font-bold text-xs transition shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                  compareCount >= 2
                    ? 'bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed opacity-75'
                }`}
                title={
                  compareCount < 2
                    ? 'Select at least 2 products to compare'
                    : 'Open side-by-side comparison modal'
                }
              >
                <Scale className="w-4 h-4" />
                <span>
                  {compareCount < 2
                    ? 'Select 1 More to Compare'
                    : `Compare ${compareCount} Products Now`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
