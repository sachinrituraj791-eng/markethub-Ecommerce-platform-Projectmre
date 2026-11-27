import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Product, ProductCategory } from '../../types';
import { ProductCard } from './ProductCard';
import { api, ProductListResponse } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  SlidersHorizontal,
  RefreshCw,
  Zap,
  ShieldCheck,
  Truck,
  RotateCcw,
  Search,
  Tag,
  X
} from 'lucide-react';
import { getProductBrand, getAllUniqueBrands } from '../../utils/brandHelper';
import { PriceRangeFilter, PREDEFINED_PRICE_TIERS } from './PriceRangeFilter';
import { SortDropdown } from './SortDropdown';
import { useComparison } from '../../context/ComparisonContext';
import { Scale } from 'lucide-react';

interface StorefrontProps {
  searchQuery: string;
  onSelectProduct: (product: Product) => void;
  refreshKey?: number;
}

const CATEGORIES: ProductCategory[] = [
  'All',
  'Electronics',
  'Home',
  'Fashion',
  'Books',
  'Sports',
  'Beauty',
  'Accessories',
];

export const Storefront: React.FC<StorefrontProps> = ({ searchQuery, onSelectProduct, refreshKey }) => {
  const { user } = useAuth();
  const { compareCount, openCompareModal } = useComparison();
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All');
  const [minPrice, setMinPrice] = useState<number | ''>('');
  const [maxPrice, setMaxPrice] = useState<number | ''>('');
  const [appliedMinPrice, setAppliedMinPrice] = useState<number | ''>('');
  const [appliedMaxPrice, setAppliedMaxPrice] = useState<number | ''>('');
  const [sortBy, setSortBy] = useState<string>('price_asc');
  const [appliedSortBy, setAppliedSortBy] = useState<string>('price_asc');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Brand Filtering State
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [brandSearch, setBrandSearch] = useState<string>('');
  const [categoryCatalog, setCategoryCatalog] = useState<Product[]>([]);

  const [products, setProducts] = useState<Product[]>([]);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Fetch full category catalog once per category to compute comprehensive brand facets
  useEffect(() => {
    let active = true;
    const loadCatalogForBrands = async () => {
      try {
        const res: ProductListResponse = await api.getProducts({
          category: selectedCategory,
          limit: 100,
        });
        if (active && res.products) {
          setCategoryCatalog(res.products);
        }
      } catch (err) {
        console.error('Failed to load category catalog:', err);
      }
    };
    loadCatalogForBrands();
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  // Compute all available brands and counts for current category
  const availableBrands = useMemo(() => {
    return getAllUniqueBrands(categoryCatalog, selectedCategory);
  }, [categoryCatalog, selectedCategory]);

  // Filtered brand list based on brand search input
  const displayedBrands = useMemo(() => {
    if (!brandSearch.trim()) return availableBrands;
    const term = brandSearch.toLowerCase().trim();
    return availableBrands.filter((b) => b.brand.toLowerCase().includes(term));
  }, [availableBrands, brandSearch]);

  const handleToggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
    setCurrentPage(1);
  };

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res: ProductListResponse = await api.getProducts({
        q: searchQuery,
        category: selectedCategory,
        min: appliedMinPrice,
        max: appliedMaxPrice,
        sort: appliedSortBy,
        page: 1, // Fetch comprehensive set for client faceted brand filtering
        limit: 200,
      });

      let items = res.products || [];

      // Filter by In-Stock
      if (inStockOnly) {
        items = items.filter((p) => p.stock > 0);
      }

      // Filter by Minimum Rating
      if (minRating > 0) {
        items = items.filter((p) => p.rating >= minRating);
      }

      // Filter by Selected Brands
      if (selectedBrands.length > 0) {
        items = items.filter((p) => selectedBrands.includes(getProductBrand(p)));
      }

      const totalMatching = items.length;
      const pageSize = 12;
      const pages = Math.ceil(totalMatching / pageSize) || 1;
      const clampedPage = Math.min(currentPage, pages);
      const start = (clampedPage - 1) * pageSize;
      const paginatedItems = items.slice(start, start + pageSize);

      setProducts(paginatedItems);
      setTotalPages(pages);
      setTotalCount(totalMatching);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setIsLoading(false);
    }
  }, [
    searchQuery,
    selectedCategory,
    appliedMinPrice,
    appliedMaxPrice,
    appliedSortBy,
    currentPage,
    inStockOnly,
    minRating,
    selectedBrands,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, refreshKey]);

  const handleApplyFilters = () => {
    setAppliedMinPrice(minPrice);
    setAppliedMaxPrice(maxPrice);
    setAppliedSortBy(sortBy);
    setCurrentPage(1);
  };

  const handleApplyPresetPrice = (min: number | '', max: number | '') => {
    setMinPrice(min);
    setMaxPrice(max);
    setAppliedMinPrice(min);
    setAppliedMaxPrice(max);
    setCurrentPage(1);
  };

  const handleResetPriceOnly = () => {
    setMinPrice('');
    setMaxPrice('');
    setAppliedMinPrice('');
    setAppliedMaxPrice('');
    setCurrentPage(1);
  };

  const handleInstantSortChange = (newSort: string) => {
    setSortBy(newSort);
    setAppliedSortBy(newSort);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    setAppliedMinPrice('');
    setAppliedMaxPrice('');
    setSortBy('price_asc');
    setAppliedSortBy('price_asc');
    setInStockOnly(false);
    setMinRating(0);
    setSelectedBrands([]);
    setBrandSearch('');
    setCurrentPage(1);
  };

  const hasAnyActiveFilter =
    appliedMinPrice !== '' ||
    appliedMaxPrice !== '' ||
    minRating > 0 ||
    inStockOnly ||
    selectedBrands.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Hero Headline Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Hello, {user ? user.name : 'Shopper'}!
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Explore 185+ curated products with Amazon & Flipkart API verified catalog across Sports, Books, Fashion & Electronics.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-semibold rounded-lg border border-emerald-200 dark:border-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            100% Genuine Products
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-semibold rounded-lg border border-blue-200 dark:border-blue-800">
            <Truck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Free Delivery over ₹1,500
          </span>
        </div>
      </div>

      {/* Category Pill Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-3 no-scrollbar">
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedBrands([]);
                setCurrentPage(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                isActive
                  ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Predefined Price Category Quick Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8 no-scrollbar text-xs">
        <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide shrink-0">
          Cost:
        </span>
        {PREDEFINED_PRICE_TIERS.map((tier) => {
          const isSelected =
            (appliedMinPrice === '' ? '' : Number(appliedMinPrice)) === (tier.min === '' ? '' : Number(tier.min)) &&
            (appliedMaxPrice === '' ? '' : Number(appliedMaxPrice)) === (tier.max === '' ? '' : Number(tier.max));
          return (
            <button
              key={tier.id}
              onClick={() => handleApplyPresetPrice(tier.min, tier.max)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer border ${
                isSelected
                  ? 'bg-amber-500 border-amber-600 text-slate-950 font-bold shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              {tier.label}
            </button>
          );
        })}
        {(appliedMinPrice !== '' || appliedMaxPrice !== '') && (
          <button
            onClick={handleResetPriceOnly}
            className="text-[11px] text-amber-600 dark:text-amber-400 font-bold hover:underline shrink-0 ml-1 cursor-pointer"
          >
            Clear Price
          </button>
        )}
      </div>

      {/* Main Content Layout: Left Filter Sidebar + Right Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        
        {/* Left Filter Sidebar */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs sticky top-28 transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-amber-500" />
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Filters</h3>
            </div>
            {hasAnyActiveFilter && (
              <button
                onClick={handleResetFilters}
                className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-bold cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-4">
            
            {/* BRAND FILTER SECTION (ब्रांड फ़िल्टर) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-amber-500" />
                  <span>Brand</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    ({availableBrands.length})
                  </span>
                </label>
                {selectedBrands.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedBrands([])}
                    className="text-[10px] text-amber-600 dark:text-amber-400 hover:underline font-bold cursor-pointer"
                  >
                    Clear ({selectedBrands.length})
                  </button>
                )}
              </div>

              {/* Brand Search Input if catalog has multiple brands */}
              {availableBrands.length > 4 && (
                <div className="relative mb-2">
                  <input
                    type="text"
                    placeholder="Search brand name..."
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg pl-7 pr-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-hidden focus:border-amber-500"
                  />
                  <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                </div>
              )}

              {/* Brands Checkboxes list */}
              <div className="max-h-48 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                {displayedBrands.length === 0 ? (
                  <p className="text-[11px] text-slate-400 py-2 text-center">No brands found</p>
                ) : (
                  displayedBrands.map(({ brand, count }) => {
                    const isChecked = selectedBrands.includes(brand);
                    return (
                      <label
                        key={brand}
                        className={`flex items-center justify-between px-2 py-1 rounded-lg text-xs transition cursor-pointer select-none ${
                          isChecked
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 font-bold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleBrand(brand)}
                            className="rounded text-amber-500 focus:ring-amber-400 w-3.5 h-3.5 cursor-pointer"
                          />
                          <span className="truncate">{brand}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono ml-2">
                          {count}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* DYNAMIC PRICE RANGE FILTER COMPONENT (Dual Range Slider, Dynamic Summary, Presets & Precision Inputs) */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <PriceRangeFilter
                minPrice={minPrice}
                maxPrice={maxPrice}
                appliedMinPrice={appliedMinPrice}
                appliedMaxPrice={appliedMaxPrice}
                onMinPriceChange={setMinPrice}
                onMaxPriceChange={setMaxPrice}
                onApplyPreset={handleApplyPresetPrice}
                onApplyFilters={handleApplyFilters}
                onResetPrice={handleResetPriceOnly}
                totalCatalogCount={categoryCatalog.length}
                filteredCatalogCount={totalCount}
              />
            </div>

            {/* Sort by dropdown */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Sort by
              </label>
              <SortDropdown
                currentSort={appliedSortBy}
                onSortChange={handleInstantSortChange}
                showLabel={false}
                className="w-full"
              />
            </div>

            {/* In stock only toggle */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="rounded text-amber-500 focus:ring-amber-400 w-4 h-4 cursor-pointer"
                />
                <span>In-stock only</span>
              </label>
            </div>

            {/* Minimum Rating */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Rating
              </label>
              <div className="flex gap-1.5">
                {[0, 4, 4.5].map((r) => (
                  <button
                    key={r}
                    onClick={() => setMinRating(r)}
                    className={`flex-1 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                      minRating === r
                        ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-800 font-bold'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    {r === 0 ? 'All' : `${r}★+`}
                  </button>
                ))}
              </div>
            </div>

            {/* Apply Button */}
            <button
              onClick={handleApplyFilters}
              className="w-full mt-2 bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-600 text-white dark:text-slate-950 font-bold py-2.5 px-4 rounded-lg text-sm transition shadow-xs cursor-pointer"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Right Main Area: Products Grid */}
        <div className="lg:col-span-3">
          
          {/* Top Products Grid Toolbar: Results Count & Sort Dropdown */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  {searchQuery ? `Results for "${searchQuery}"` : selectedCategory !== 'All' ? `${selectedCategory} Products` : 'All Products'}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  ({totalCount} items)
                </span>
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                Showing {products.length > 0 ? (currentPage - 1) * 12 + 1 : 0}–{Math.min(currentPage * 12, totalCount)} of {totalCount} verified products
              </p>
            </div>

            {/* Actions: Compare & Sort */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              {compareCount > 0 && (
                <button
                  type="button"
                  onClick={openCompareModal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 transition cursor-pointer shadow-2xs"
                  title="Open side-by-side product comparison"
                >
                  <Scale className="w-3.5 h-3.5" />
                  <span>Compare ({compareCount}/3)</span>
                </button>
              )}

              <SortDropdown
                currentSort={appliedSortBy}
                onSortChange={handleInstantSortChange}
              />
            </div>
          </div>
          
          {/* Active Filters Row (Price, Brands, Rating, Stock) */}
          {(selectedBrands.length > 0 || appliedMinPrice !== '' || appliedMaxPrice !== '' || minRating > 0 || inStockOnly) && (
            <div className="flex items-center gap-2 flex-wrap mb-4 pb-2 border-b border-slate-200 dark:border-slate-800 text-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                Active Filters:
              </span>

              {/* Price Filter Chip */}
              {(appliedMinPrice !== '' || appliedMaxPrice !== '') && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 font-bold border border-amber-300 dark:border-amber-800 shadow-2xs text-[11px]">
                  <span>
                    Price: {appliedMinPrice !== '' ? `₹${Number(appliedMinPrice).toLocaleString('en-IN')}` : '₹0'}
                    {' – '}
                    {appliedMaxPrice !== '' ? `₹${Number(appliedMaxPrice).toLocaleString('en-IN')}` : '₹1,50,000+'}
                  </span>
                  <button
                    type="button"
                    onClick={handleResetPriceOnly}
                    className="p-0.5 hover:bg-amber-200 dark:hover:bg-amber-800 rounded-full cursor-pointer transition"
                    title="Remove price filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Brand Filter Chips */}
              {selectedBrands.map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold border border-slate-300 dark:border-slate-700 shadow-2xs text-[11px]"
                >
                  <span>Brand: {b}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleBrand(b)}
                    className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full cursor-pointer transition"
                    title={`Remove ${b}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {/* Rating Filter Chip */}
              {minRating > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold border border-slate-300 dark:border-slate-700 shadow-2xs text-[11px]">
                  <span>{minRating}★ & above</span>
                  <button
                    type="button"
                    onClick={() => setMinRating(0)}
                    className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full cursor-pointer transition"
                    title="Remove rating filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* In-stock Filter Chip */}
              {inStockOnly && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold border border-slate-300 dark:border-slate-700 shadow-2xs text-[11px]">
                  <span>In-stock Only</span>
                  <button
                    type="button"
                    onClick={() => setInStockOnly(false)}
                    className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full cursor-pointer transition"
                    title="Remove in-stock filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[11px] text-amber-600 dark:text-amber-400 hover:underline font-bold cursor-pointer ml-1"
              >
                Clear all filters
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((idx) => (
                <div key={idx} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 animate-pulse">
                  <div className="w-full aspect-4/3 rounded-lg bg-slate-200 dark:bg-slate-800 mb-3.5"></div>
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2 mb-4"></div>
                  <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/3 mb-4"></div>
                  <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded w-full"></div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center">
              <p className="text-base font-bold text-slate-800 dark:text-slate-200">No products found</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                No items match your selected brand, category, or price filters. Try adjusting your search criteria.
              </p>
              <button
                onClick={handleResetFilters}
                className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-lg transition cursor-pointer"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <>
              {/* Product Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    onSelect={onSelectProduct}
                  />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-1.5">
                  <button
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                  >
                    Prev
                  </button>

                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((pg) => {
                    const isCurrent = currentPage === pg;
                    return (
                      <button
                        key={pg}
                        onClick={() => setCurrentPage(pg)}
                        className={`w-8 h-8 rounded-lg text-xs font-bold transition cursor-pointer ${
                          isCurrent
                            ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950'
                            : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {pg}
                      </button>
                    );
                  })}

                  <button
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}

        </div>

      </div>

    </div>
  );
};
