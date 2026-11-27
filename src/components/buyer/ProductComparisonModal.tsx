import React, { useMemo } from 'react';
import { useComparison } from '../../context/ComparisonContext';
import { useCart } from '../../context/CartContext';
import { Product } from '../../types';
import {
  X,
  Scale,
  Star,
  Check,
  ShoppingCart,
  ShieldCheck,
  Truck,
  Sparkles,
  ArrowUpRight,
  TrendingDown,
  Trash2,
} from 'lucide-react';
import { getProductBrand } from '../../utils/brandHelper';

interface ProductComparisonModalProps {
  onSelectProduct?: (product: Product) => void;
}

export const ProductComparisonModal: React.FC<ProductComparisonModalProps> = ({
  onSelectProduct,
}) => {
  const {
    compareList,
    removeFromCompare,
    clearCompare,
    isCompareModalOpen,
    setIsCompareModalOpen,
  } = useComparison();

  const { addToCart } = useCart();

  // Find lowest price and highest rating
  const lowestPrice = useMemo(() => {
    if (compareList.length === 0) return 0;
    return Math.min(...compareList.map((p) => p.price));
  }, [compareList]);

  const highestRating = useMemo(() => {
    if (compareList.length === 0) return 0;
    return Math.max(...compareList.map((p) => p.rating));
  }, [compareList]);

  const highestDiscount = useMemo(() => {
    if (compareList.length === 0) return 0;
    return Math.max(...compareList.map((p) => p.discount || 0));
  }, [compareList]);

  // Aggregate all unique specification keys across all compared products
  const allSpecKeys = useMemo(() => {
    const keysSet = new Set<string>();
    compareList.forEach((p) => {
      if (p.specifications) {
        Object.keys(p.specifications).forEach((k) => keysSet.add(k));
      }
    });
    return Array.from(keysSet);
  }, [compareList]);

  if (!isCompareModalOpen || compareList.length === 0) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="comparison-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
    >
      <div className="relative w-full max-w-6xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-xs">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="comparison-modal-title" className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  Side-by-Side Product Comparison
                </h2>
                <span className="text-[10px] font-bold bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 px-2 py-0.5 rounded-full">
                  {compareList.length} Products
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Compare prices, customer ratings, verified specs, and warranty side-by-side
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={clearCompare}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear List</span>
            </button>

            <button
              onClick={() => setIsCompareModalOpen(false)}
              className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Close comparison modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Comparison Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

          {/* Smart Comparison Highlights Banner */}
          <div className="rounded-xl p-4 bg-linear-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  MarketHub Comparison Summary
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                  {compareList.find((p) => p.price === lowestPrice)?.name} is the most affordable at{' '}
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    ₹{lowestPrice.toLocaleString('en-IN')}
                  </span>
                  . {compareList.find((p) => p.rating === highestRating)?.name} holds the highest customer review score (
                  {highestRating}★).
                </p>
              </div>
            </div>
          </div>

          {/* Side-by-Side Product Grid Table */}
          <div className="overflow-x-auto pb-2">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr>
                  <th className="w-1/4 p-3 text-left text-xs font-black uppercase text-slate-400 dark:text-slate-500 tracking-wider align-top border-b border-slate-200 dark:border-slate-800">
                    Product
                  </th>
                  {compareList.map((product) => {
                    const isLowest = product.price === lowestPrice;
                    const isHighestRated = product.rating === highestRating;
                    const isMaxDiscount = product.discount === highestDiscount && product.discount > 0;
                    const brand = getProductBrand(product);

                    return (
                      <th
                        key={product.id}
                        className="w-1/3 sm:w-1/4 p-3 text-left align-top border-b border-slate-200 dark:border-slate-800"
                      >
                        <div className="flex flex-col h-full justify-between">
                          <div className="relative">
                            {/* Product Thumbnail */}
                            <div
                              onClick={() => {
                                if (onSelectProduct) {
                                  setIsCompareModalOpen(false);
                                  onSelectProduct(product);
                                }
                              }}
                              className="w-full aspect-4/3 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3 border border-slate-200 dark:border-slate-700/80 cursor-pointer group"
                            >
                              {product.images && product.images[0] ? (
                                <img
                                  src={product.images[0]}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                                  No image
                                </div>
                              )}
                            </div>

                            {/* Remove button */}
                            <button
                              onClick={() => removeFromCompare(product.id)}
                              className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-400 hover:text-rose-500 shadow-xs transition cursor-pointer"
                              title="Remove from comparison"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>

                            {/* Brand & Title */}
                            <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 block mb-0.5">
                              {brand}
                            </span>
                            <h3
                              onClick={() => {
                                if (onSelectProduct) {
                                  setIsCompareModalOpen(false);
                                  onSelectProduct(product);
                                }
                              }}
                              className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-2 hover:text-amber-500 transition cursor-pointer"
                            >
                              {product.name}
                            </h3>
                          </div>

                          {/* Highlighting Badges */}
                          <div className="flex flex-wrap gap-1 mt-2 mb-3">
                            {isLowest && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded-md border border-emerald-300 dark:border-emerald-800">
                                <TrendingDown className="w-2.5 h-2.5" />
                                Lowest Price
                              </span>
                            )}
                            {isHighestRated && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/80 px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-800">
                                <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                                Top Rated
                              </span>
                            )}
                            {isMaxDiscount && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-rose-800 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/80 px-2 py-0.5 rounded-md border border-rose-300 dark:border-rose-800">
                                {product.discount}% Off
                              </span>
                            )}
                          </div>

                          {/* Quick Purchase Buttons */}
                          <div className="space-y-1.5 mt-2">
                            <button
                              onClick={() => addToCart(product, 1)}
                              disabled={product.stock <= 0}
                              className="w-full bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold py-2 px-3 rounded-lg text-xs transition shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>{product.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}</span>
                            </button>

                            {onSelectProduct && (
                              <button
                                onClick={() => {
                                  setIsCompareModalOpen(false);
                                  onSelectProduct(product);
                                }}
                                className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold py-1.5 px-3 rounded-lg text-[11px] transition flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <span>Full Details</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                
                {/* Selling Price */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-3 font-bold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/40">
                    Selling Price
                  </td>
                  {compareList.map((product) => (
                    <td key={product.id} className="p-3">
                      <span className="text-base font-black text-slate-900 dark:text-white">
                        ₹{product.price.toLocaleString('en-IN')}
                      </span>
                      {product.originalPrice > product.price && (
                        <div className="text-[11px] text-slate-400 line-through">
                          MRP ₹{product.originalPrice.toLocaleString('en-IN')}
                        </div>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Rating & Reviews */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-3 font-bold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/40">
                    Rating & Reviews
                  </td>
                  {compareList.map((product) => (
                    <td key={product.id} className="p-3">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                        <span>{product.rating}</span>
                        <span className="text-slate-400 font-normal">
                          ({product.reviewsCount} reviews)
                        </span>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Stock & Availability */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-3 font-bold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/40">
                    Availability
                  </td>
                  {compareList.map((product) => (
                    <td key={product.id} className="p-3">
                      {product.stock <= 0 ? (
                        <span className="text-rose-600 dark:text-rose-400 font-bold">
                          Out of Stock
                        </span>
                      ) : product.stock <= 4 ? (
                        <span className="text-amber-600 dark:text-amber-400 font-bold">
                          Only {product.stock} units left
                        </span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          In Stock ({product.stock} units)
                        </span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Category & Seller */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-3 font-bold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/40">
                    Category & Seller
                  </td>
                  {compareList.map((product) => (
                    <td key={product.id} className="p-3 text-slate-700 dark:text-slate-300">
                      <div>
                        <span className="font-semibold">{product.category}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Sold by {product.sellerName}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Shipping & Delivery Guarantee */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-3 font-bold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/40">
                    Shipping & Returns
                  </td>
                  {compareList.map((product) => (
                    <td key={product.id} className="p-3 text-slate-700 dark:text-slate-300 space-y-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        <Truck className="w-3.5 h-3.5" />
                        <span>Free delivery over ₹1,500</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>7-Day Return Policy</span>
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Section Header: Key Specifications */}
                {allSpecKeys.length > 0 && (
                  <tr className="bg-slate-100/70 dark:bg-slate-800/70">
                    <td
                      colSpan={compareList.length + 1}
                      className="p-2.5 px-3 font-black text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200"
                    >
                      Technical & Feature Specifications
                    </td>
                  </tr>
                )}

                {/* Dynamic Spec Rows */}
                {allSpecKeys.map((key) => {
                  const values = compareList.map((p) => p.specifications?.[key] || '—');
                  const hasDifference = new Set(values).size > 1;

                  return (
                    <tr
                      key={key}
                      className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 ${
                        hasDifference ? 'bg-amber-50/30 dark:bg-amber-950/10' : ''
                      }`}
                    >
                      <td className="p-3 font-semibold text-slate-600 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/40">
                        {key}
                      </td>
                      {compareList.map((product) => {
                        const val = product.specifications?.[key];
                        return (
                          <td key={product.id} className="p-3 font-medium text-slate-800 dark:text-slate-200">
                            {val ? (
                              <span className={hasDifference ? 'font-bold text-slate-900 dark:text-white' : ''}>
                                {val}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}

                {/* Description Preview */}
                <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="p-3 font-bold text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/40 align-top">
                    Description
                  </td>
                  {compareList.map((product) => (
                    <td key={product.id} className="p-3 text-[11px] text-slate-600 dark:text-slate-400 align-top leading-relaxed">
                      {product.description}
                    </td>
                  ))}
                </tr>

              </tbody>
            </table>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Tip: You can compare up to 3 products at any time.
          </div>
          <button
            onClick={() => setIsCompareModalOpen(false)}
            className="px-4 py-2 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 text-white dark:text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
