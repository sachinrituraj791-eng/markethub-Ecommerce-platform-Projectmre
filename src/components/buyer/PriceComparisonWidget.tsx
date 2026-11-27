import React, { useState, useEffect } from 'react';
import { Product, PriceComparisonResponse, CompetitorStore } from '../../types';
import { api } from '../../services/api';
import {
  Sparkles,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  TrendingDown,
  ShieldCheck,
  Building2,
  ArrowUpRight,
  AlertTriangle,
  BadgePercent,
  Check,
  ShoppingBag,
  Zap,
} from 'lucide-react';

interface PriceComparisonWidgetProps {
  product: Product;
}

export const PriceComparisonWidget: React.FC<PriceComparisonWidgetProps> = ({ product }) => {
  const [comparison, setComparison] = useState<PriceComparisonResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());

  const fetchComparison = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.compareProductPrice(product);
      setComparison(data);
      setLastRefreshed(new Date());
    } catch (err: any) {
      console.error('Failed to load price comparison:', err);
      setError('Could not connect to live market comparison service.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (product) {
      fetchComparison();
    }
  }, [product.id, product.price]);

  // Brand color and logo helper for Indian marketplaces
  const getStoreStyles = (platform: string) => {
    const p = platform.toLowerCase();
    if (p.includes('amazon')) {
      return {
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        text: 'text-amber-900',
        badgeBg: 'bg-slate-900 text-amber-400',
        badgeText: 'Prime',
        logoText: 'Amazon.in',
      };
    }
    if (p.includes('flipkart')) {
      return {
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/30',
        text: 'text-blue-900',
        badgeBg: 'bg-blue-600 text-white',
        badgeText: 'F-Assured',
        logoText: 'Flipkart Plus',
      };
    }
    if (p.includes('croma')) {
      return {
        bg: 'bg-teal-500/10',
        border: 'border-teal-500/30',
        text: 'text-teal-900',
        badgeBg: 'bg-teal-700 text-white',
        badgeText: 'Tata Croma',
        logoText: 'Croma Retail',
      };
    }
    if (p.includes('myntra')) {
      return {
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/30',
        text: 'text-rose-900',
        badgeBg: 'bg-rose-600 text-white',
        badgeText: '100% Genuine',
        logoText: 'Myntra Fashion',
      };
    }
    if (p.includes('reliance')) {
      return {
        bg: 'bg-red-500/10',
        border: 'border-red-500/30',
        text: 'text-red-900',
        badgeBg: 'bg-red-700 text-white',
        badgeText: 'Reliance Digital',
        logoText: 'Reliance',
      };
    }
    return {
      bg: 'bg-slate-50',
      border: 'border-slate-200',
      text: 'text-slate-800',
      badgeBg: 'bg-slate-800 text-white',
      badgeText: 'Verified Store',
      logoText: platform,
    };
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-linear-to-b from-slate-50/70 to-white p-5 shadow-xs transition-all">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-black text-slate-900">Live Price Comparison</h4>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-900 bg-amber-100/90 px-2 py-0.5 rounded-full border border-amber-300">
                <Zap className="w-2.5 h-2.5 fill-amber-600 text-amber-600" />
                Gemini AI Intelligence
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Live market benchmark against Amazon India, Flipkart, and leading stores
            </p>
          </div>
        </div>

        <button
          onClick={fetchComparison}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition shadow-2xs hover:border-slate-300 disabled:opacity-55 cursor-pointer"
          title="Refresh live prices via Gemini API"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-600' : 'text-slate-500'}`} />
          <span>{isLoading ? 'Scanning...' : 'Refresh'}</span>
        </button>
      </div>

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="py-6 space-y-4 animate-pulse">
          <div className="h-14 bg-amber-100/50 rounded-xl border border-amber-200/60" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-slate-100 rounded-xl border border-slate-200" />
            ))}
          </div>
          <div className="h-16 bg-slate-100 rounded-xl" />
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div className="py-4 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-rose-600 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200">
            <AlertTriangle className="w-4 h-4" />
            <span>{error}</span>
          </div>
          <div className="mt-2">
            <button
              onClick={fetchComparison}
              className="text-xs text-amber-600 font-bold hover:underline cursor-pointer"
            >
              Click to retry
            </button>
          </div>
        </div>
      )}

      {/* Comparison Loaded State */}
      {!isLoading && comparison && (
        <div className="pt-4 space-y-4">
          
          {/* MarketHub Advantage Callout Banner */}
          <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200/80 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Check className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-emerald-950 uppercase tracking-wide">
                    MarketHub Best Value Guarantee
                  </span>
                  <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-200/70 px-2 py-0.5 rounded-full">
                    Verified
                  </span>
                </div>
                <p className="text-xs text-emerald-900 font-medium mt-0.5">
                  {comparison.isMarketHubLowest
                    ? `You save up to ₹${comparison.maxSavings.toLocaleString('en-IN')} on MarketHub vs other major retail stores.`
                    : `Highly competitive pricing with instant doorstep delivery and 7-day returns.`}
                </p>
              </div>
            </div>

            <div className="text-right sm:border-l sm:border-emerald-200/80 sm:pl-4 flex sm:flex-col items-center sm:items-end justify-between">
              <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider">Our Price</span>
              <span className="text-lg font-black text-slate-900">
                ₹{comparison.currentMarketHubPrice.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Competitor Retailer Store Cards */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                Price Comparison Across Retailers
              </span>
              <span className="text-[11px] text-slate-400">
                Prices in INR • Incl. taxes
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {comparison.stores.map((store, idx) => {
                const styles = getStoreStyles(store.platform);
                const isMarketHubCheaper = store.differenceAmount > 0;
                const isExactMatch = store.differenceAmount === 0;

                return (
                  <div
                    key={idx}
                    className="group relative rounded-xl border border-slate-200/90 bg-white p-3.5 hover:border-amber-400/80 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Platform header */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <span className="text-xs font-black text-slate-900 block truncate max-w-[120px]">
                            {store.platform}
                          </span>
                          <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                            ★ {store.rating.toFixed(1)} rating
                          </span>
                        </div>
                        {store.dealBadge && (
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-wider ${styles.badgeBg}`}
                          >
                            {store.dealBadge}
                          </span>
                        )}
                      </div>

                      {/* Store Price & Diff */}
                      <div className="mt-2.5">
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-black text-slate-900">
                            ₹{store.price.toLocaleString('en-IN')}
                          </span>
                          {store.originalPrice > store.price && (
                            <span className="text-[11px] text-slate-400 line-through">
                              ₹{store.originalPrice.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>

                        {/* Price Difference Indicator */}
                        <div className="mt-1">
                          {isMarketHubCheaper ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              <span>+₹{store.differenceAmount.toLocaleString('en-IN')}</span>
                              <span className="opacity-75">({store.differencePercent}% higher)</span>
                            </span>
                          ) : isExactMatch ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                              Price Matched
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                              -₹{Math.abs(store.differenceAmount).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Delivery text */}
                      <div className="mt-2.5 pt-2 border-t border-slate-100 text-[10px] text-slate-500 truncate">
                        {store.deliveryText}
                      </div>
                    </div>

                    {/* External Link Button */}
                    <div className="mt-3 pt-2">
                      <a
                        href={store.url || `https://www.google.com/search?q=${encodeURIComponent(product.name)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 text-[11px] font-bold transition border border-slate-200/80 group-hover:border-slate-300"
                      >
                        <span>Check on {store.platform.split(' ')[0]}</span>
                        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-slate-600" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Gemini AI Deal Analysis & Recommendation Box */}
          <div className="bg-amber-50/60 border border-amber-200/70 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0 mt-0.5 font-bold">
                <Sparkles className="w-4 h-4 text-amber-700" />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h5 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    Gemini AI Shopping Verdict
                  </h5>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                      <TrendingDown className="w-3 h-3 text-emerald-600" />
                      Trend: {comparison.priceTrend || 'Dropping'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Checked {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-700 mt-1.5 leading-relaxed font-medium">
                  {comparison.dealVerdict}
                </p>

                {comparison.recommendation && (
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-900 bg-amber-100/70 px-2.5 py-1 rounded-lg border border-amber-200/60 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>{comparison.recommendation}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};
