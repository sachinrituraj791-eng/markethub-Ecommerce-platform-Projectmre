import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowDownUp,
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  Clock,
  Sparkles,
  Star,
  ChevronDown,
  Check,
} from 'lucide-react';

export interface SortOption {
  value: string;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  description: string;
}

export const SORT_OPTIONS: SortOption[] = [
  {
    value: 'price_asc',
    label: 'Price: Low to High',
    shortLabel: 'Price: Low to High',
    icon: <ArrowUpNarrowWide className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
    description: 'Cheapest products first',
  },
  {
    value: 'price_desc',
    label: 'Price: High to Low',
    shortLabel: 'Price: High to Low',
    icon: <ArrowDownWideNarrow className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
    description: 'Premium & luxury items first',
  },
  {
    value: 'newest',
    label: 'Newest Arrivals',
    shortLabel: 'Newest',
    icon: <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
    description: 'Freshly added items & latest launches',
  },
  {
    value: 'popularity',
    label: 'Popularity / Best Sellers',
    shortLabel: 'Popular',
    icon: <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
    description: 'Most loved & top trending products',
  },
  {
    value: 'rating_desc',
    label: 'Customer Rating: High to Low',
    shortLabel: 'Top Rated',
    icon: <Star className="w-4 h-4 text-amber-500 fill-amber-500" />,
    description: 'Highest buyer reviews (4.5★+)',
  },
];

interface SortDropdownProps {
  currentSort: string;
  onSortChange: (sortValue: string) => void;
  className?: string;
  showLabel?: boolean;
}

export const SortDropdown: React.FC<SortDropdownProps> = ({
  currentSort,
  onSortChange,
  className = '',
  showLabel = true,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption =
    SORT_OPTIONS.find((opt) => opt.value === currentSort) || SORT_OPTIONS[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (val: string) => {
    onSortChange(val);
    setIsOpen(false);
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <div className="flex items-center gap-2">
        {showLabel && (
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0 hidden sm:inline">
            Sort by:
          </span>
        )}

        {/* Trigger Button */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          className="inline-flex items-center justify-between gap-2 px-3.5 py-2 text-xs font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xs hover:border-amber-400 dark:hover:border-amber-500 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer min-w-[190px]"
        >
          <div className="flex items-center gap-2 truncate">
            {selectedOption.icon}
            <span className="truncate">{selectedOption.label}</span>
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
              isOpen ? 'rotate-180 text-amber-500' : ''
            }`}
          />
        </button>
      </div>

      {/* Popover Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-64 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <ArrowDownUp className="w-3 h-3 text-amber-500" />
              <span>Sort Products</span>
            </span>
            <span>{SORT_OPTIONS.length} options</span>
          </div>

          <div className="py-1">
            {SORT_OPTIONS.map((option) => {
              const isSelected = option.value === currentSort;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSelect(option.value)}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500/10 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200 font-bold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-start gap-2.5 truncate">
                    <span className="mt-0.5 shrink-0">{option.icon}</span>
                    <div className="truncate">
                      <div className="text-xs font-bold truncate leading-tight">
                        {option.label}
                      </div>
                      <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate mt-0.5">
                        {option.description}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 ml-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
