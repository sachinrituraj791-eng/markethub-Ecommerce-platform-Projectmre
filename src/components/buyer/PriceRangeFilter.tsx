import React, { useMemo } from 'react';
import { IndianRupee, Sparkles, Check, RotateCcw, TrendingDown, Tag, Sliders } from 'lucide-react';

export interface PricePreset {
  id: string;
  label: string;
  min: number | '';
  max: number | '';
  tag?: string;
}

export const PREDEFINED_PRICE_TIERS: PricePreset[] = [
  { id: 'all', label: 'All Prices', min: '', max: '' },
  { id: 'under_1k', label: 'Under ₹1,000', min: 0, max: 1000, tag: 'Budget' },
  { id: '1k_5k', label: '₹1,000 - ₹5,000', min: 1000, max: 5000, tag: 'Popular' },
  { id: '5k_15k', label: '₹5,000 - ₹15,000', min: 5000, max: 15000, tag: 'Mid-Range' },
  { id: '15k_50k', label: '₹15,000 - ₹50,000', min: 15000, max: 50000, tag: 'Premium' },
  { id: 'above_50k', label: 'Over ₹50,000', min: 50000, max: '', tag: 'Flagship' },
];

export const SLIDER_MAX = 150000;
export const SLIDER_STEP = 500;

interface PriceRangeFilterProps {
  minPrice: number | '';
  maxPrice: number | '';
  appliedMinPrice: number | '';
  appliedMaxPrice: number | '';
  onMinPriceChange: (val: number | '') => void;
  onMaxPriceChange: (val: number | '') => void;
  onApplyPreset: (min: number | '', max: number | '') => void;
  onApplyFilters?: () => void;
  onResetPrice?: () => void;
  totalCatalogCount?: number;
  filteredCatalogCount?: number;
}

export const PriceRangeFilter: React.FC<PriceRangeFilterProps> = ({
  minPrice,
  maxPrice,
  appliedMinPrice,
  appliedMaxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  onApplyPreset,
  onApplyFilters,
  onResetPrice,
  totalCatalogCount,
  filteredCatalogCount,
}) => {
  // Numeric values bounded for slider display
  const sliderMin = typeof minPrice === 'number' ? Math.max(0, Math.min(minPrice, SLIDER_MAX)) : 0;
  const sliderMax = typeof maxPrice === 'number' ? Math.max(sliderMin, Math.min(maxPrice, SLIDER_MAX)) : SLIDER_MAX;

  // Track percentage for fill bar
  const minPercent = useMemo(() => {
    return Math.round((sliderMin / SLIDER_MAX) * 100);
  }, [sliderMin]);

  const maxPercent = useMemo(() => {
    return Math.round((sliderMax / SLIDER_MAX) * 100);
  }, [sliderMax]);

  // Check which preset is currently selected/active
  const activePresetId = useMemo(() => {
    const currentMin = appliedMinPrice === '' ? '' : Number(appliedMinPrice);
    const currentMax = appliedMaxPrice === '' ? '' : Number(appliedMaxPrice);

    for (const preset of PREDEFINED_PRICE_TIERS) {
      const pMin = preset.min === '' ? '' : Number(preset.min);
      const pMax = preset.max === '' ? '' : Number(preset.max);

      if (currentMin === pMin && currentMax === pMax) {
        return preset.id;
      }
    }
    return null;
  }, [appliedMinPrice, appliedMaxPrice]);

  const handleSliderMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.min(Number(e.target.value), sliderMax - SLIDER_STEP);
    onMinPriceChange(value <= 0 ? '' : value);
  };

  const handleSliderMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(Number(e.target.value), sliderMin + SLIDER_STEP);
    onMaxPriceChange(value >= SLIDER_MAX ? '' : value);
  };

  const hasActivePriceFilter = appliedMinPrice !== '' || appliedMaxPrice !== '';
  const isPendingChange =
    (minPrice === '' ? '' : Number(minPrice)) !== (appliedMinPrice === '' ? '' : Number(appliedMinPrice)) ||
    (maxPrice === '' ? '' : Number(maxPrice)) !== (appliedMaxPrice === '' ? '' : Number(appliedMaxPrice));

  return (
    <div className="space-y-4">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <IndianRupee className="w-3.5 h-3.5 text-amber-500" />
          <span>Price & Budget Range</span>
        </label>
        {hasActivePriceFilter && onResetPrice && (
          <button
            type="button"
            onClick={onResetPrice}
            className="text-[10px] text-amber-600 dark:text-amber-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Reset Price</span>
          </button>
        )}
      </div>

      {/* Active Range Summary Pill */}
      <div className="bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/80 rounded-xl p-2.5 flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
            Selected Range
          </span>
          <div className="text-sm font-black text-slate-900 dark:text-white font-mono mt-0.5">
            ₹{sliderMin.toLocaleString('en-IN')}
            <span className="text-slate-400 font-normal mx-1">–</span>
            {sliderMax >= SLIDER_MAX ? '₹1,50,000+' : `₹${sliderMax.toLocaleString('en-IN')}`}
          </div>
        </div>

        {hasActivePriceFilter && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-400/40 px-2 py-0.5 rounded-full">
            Active
          </span>
        )}
      </div>

      {/* Dual Interactive Range Slider */}
      <div className="pt-1">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-2">
          <span className="flex items-center gap-1">
            <Sliders className="w-3 h-3 text-amber-500" />
            <span>Interactive Slider:</span>
          </span>
          <span className="text-[10px] text-slate-400 dark:text-slate-500">
            Drag handles to adjust
          </span>
        </div>

        {/* Dual Range Track Container */}
        <div className="relative w-full h-7 flex items-center px-1">
          {/* Base Gray Track */}
          <div className="absolute left-0 w-full h-2 bg-slate-200 dark:bg-slate-700/80 rounded-full"></div>

          {/* Active Highlight Fill Track */}
          <div
            className="absolute h-2 bg-linear-to-r from-amber-400 to-amber-500 rounded-full transition-all"
            style={{
              left: `${minPercent}%`,
              width: `${Math.max(0, maxPercent - minPercent)}%`,
            }}
          ></div>

          {/* Min Handle Range Input */}
          <input
            type="range"
            min={0}
            max={SLIDER_MAX}
            step={SLIDER_STEP}
            value={sliderMin}
            onChange={handleSliderMinChange}
            aria-label="Minimum price range slider"
            className="absolute left-0 w-full h-2 bg-transparent appearance-none pointer-events-none cursor-pointer z-20 
              [&::-webkit-slider-thumb]:pointer-events-auto 
              [&::-webkit-slider-thumb]:appearance-none 
              [&::-webkit-slider-thumb]:w-4.5 
              [&::-webkit-slider-thumb]:h-4.5 
              [&::-webkit-slider-thumb]:rounded-full 
              [&::-webkit-slider-thumb]:bg-amber-500 
              [&::-webkit-slider-thumb]:border-2 
              [&::-webkit-slider-thumb]:border-white 
              [&::-webkit-slider-thumb]:shadow-md 
              [&::-webkit-slider-thumb]:transition-transform 
              [&::-webkit-slider-thumb]:hover:scale-125
              [&::-webkit-slider-thumb]:cursor-grab
              [&::-webkit-slider-thumb]:active:cursor-grabbing
              [&::-moz-range-thumb]:pointer-events-auto 
              [&::-moz-range-thumb]:w-4.5 
              [&::-moz-range-thumb]:h-4.5 
              [&::-moz-range-thumb]:rounded-full 
              [&::-moz-range-thumb]:bg-amber-500 
              [&::-moz-range-thumb]:border-2 
              [&::-moz-range-thumb]:border-white 
              [&::-moz-range-thumb]:shadow-md
              [&::-moz-range-thumb]:cursor-grab
              [&::-moz-range-thumb]:active:cursor-grabbing"
          />

          {/* Max Handle Range Input */}
          <input
            type="range"
            min={0}
            max={SLIDER_MAX}
            step={SLIDER_STEP}
            value={sliderMax}
            onChange={handleSliderMaxChange}
            aria-label="Maximum price range slider"
            className="absolute left-0 w-full h-2 bg-transparent appearance-none pointer-events-none cursor-pointer z-20 
              [&::-webkit-slider-thumb]:pointer-events-auto 
              [&::-webkit-slider-thumb]:appearance-none 
              [&::-webkit-slider-thumb]:w-4.5 
              [&::-webkit-slider-thumb]:h-4.5 
              [&::-webkit-slider-thumb]:rounded-full 
              [&::-webkit-slider-thumb]:bg-amber-500 
              [&::-webkit-slider-thumb]:border-2 
              [&::-webkit-slider-thumb]:border-white 
              [&::-webkit-slider-thumb]:shadow-md 
              [&::-webkit-slider-thumb]:transition-transform 
              [&::-webkit-slider-thumb]:hover:scale-125
              [&::-webkit-slider-thumb]:cursor-grab
              [&::-webkit-slider-thumb]:active:cursor-grabbing
              [&::-moz-range-thumb]:pointer-events-auto 
              [&::-moz-range-thumb]:w-4.5 
              [&::-moz-range-thumb]:h-4.5 
              [&::-moz-range-thumb]:rounded-full 
              [&::-moz-range-thumb]:bg-amber-500 
              [&::-moz-range-thumb]:border-2 
              [&::-moz-range-thumb]:border-white 
              [&::-moz-range-thumb]:shadow-md
              [&::-moz-range-thumb]:cursor-grab
              [&::-moz-range-thumb]:active:cursor-grabbing"
          />
        </div>

        {/* Min / Max Tick Labels */}
        <div className="flex justify-between items-center text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-1">
          <span>₹0</span>
          <span>₹25k</span>
          <span>₹75k</span>
          <span>₹1.5L+</span>
        </div>
      </div>

      {/* Manual Numeric Inputs for Precision Budget Entry */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <div>
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
            Min Price (₹)
          </span>
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">₹</span>
            <input
              type="number"
              placeholder="0"
              value={minPrice}
              min={0}
              max={SLIDER_MAX}
              step={100}
              onChange={(e) => onMinPriceChange(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-6 pr-2 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-amber-500 font-mono focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>

        <div>
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">
            Max Price (₹)
          </span>
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">₹</span>
            <input
              type="number"
              placeholder="No limit"
              value={maxPrice}
              min={0}
              max={SLIDER_MAX}
              step={100}
              onChange={(e) => onMaxPriceChange(e.target.value === '' ? '' : Math.max(0, Number(e.target.value)))}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-6 pr-2 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-hidden focus:border-amber-500 font-mono focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Predefined Popular Budget Presets Grid */}
      <div className="space-y-1.5 pt-1">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span className="flex items-center gap-1">
            <Tag className="w-3 h-3 text-amber-500" />
            <span>Popular Budget Tiers:</span>
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PREDEFINED_PRICE_TIERS.map((tier) => {
            const isSelected = activePresetId === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onApplyPreset(tier.min, tier.max)}
                className={`flex flex-col items-start p-2 rounded-lg text-left transition cursor-pointer border text-xs ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-500 text-amber-950 dark:text-amber-200 font-bold shadow-2xs'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="truncate text-[11px] font-bold">{tier.label}</span>
                  {isSelected && <Check className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />}
                </div>
                {tier.tag && (
                  <span className="text-[9px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5">
                    {tier.tag}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Apply Filter Action Button */}
      {onApplyFilters && (
        <button
          type="button"
          onClick={onApplyFilters}
          className={`w-full font-bold py-2.5 px-3 rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-2 cursor-pointer ${
            isPendingChange
              ? 'bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 animate-pulse'
              : 'bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-slate-950'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isPendingChange ? 'Apply Filter Changes' : 'Apply Price Range'}</span>
        </button>
      )}
    </div>
  );
};
