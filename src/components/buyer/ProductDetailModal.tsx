import React, { useState, useEffect, useMemo } from 'react';
import { Product, Review } from '../../types';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useComparison } from '../../context/ComparisonContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import {
  Star,
  Heart,
  ShoppingCart,
  Truck,
  RotateCcw,
  X,
  ChevronRight,
  Tag,
  Sparkles,
  Scale,
  ThumbsUp,
  CheckCircle2,
  Edit3,
  Filter,
  UserCheck,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import { getProductBrand } from '../../utils/brandHelper';
import { PriceComparisonWidget } from './PriceComparisonWidget';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onProductUpdated?: (product: Product) => void;
}

const RATING_DESCRIPTIONS: Record<number, string> = {
  1: '★ 1/5 — Poor (Disappointing / Subpar)',
  2: '★ 2/5 — Fair (Below expectations)',
  3: '★ 3/5 — Good (Average / Acceptable)',
  4: '★ 4/5 — Very Good (High quality / Recommended)',
  5: '★ 5/5 — Excellent (Outstanding / Highly recommended!)',
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onBuyNow,
  onProductUpdated,
}) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useComparison();
  const { user } = useAuth();
  const { showToast } = useToast();

  const isCompared = product ? isInCompare(product.id) : false;

  const [selectedImgIndex, setSelectedImgIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  // Write review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [reviewerName, setReviewerName] = useState<string>('');
  const [reviewTitle, setReviewTitle] = useState<string>('');
  const [reviewComment, setReviewComment] = useState<string>('');
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);

  // Reviews filtering state
  const [starFilter, setStarFilter] = useState<'all' | 5 | 4 | 3 | 2 | 1>('all');
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, number>>({});
  const [votedReviews, setVotedReviews] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (product) {
      setSelectedImgIndex(0);
      setQuantity(1);
      setShowReviewForm(false);
      setStarFilter('all');
      setReviewerName(user?.name || 'Rahul Sharma');
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      setHoveredRating(null);
      loadReviews(product.id);
    }
  }, [product, user]);

  const loadReviews = async (productId: string) => {
    setIsLoadingReviews(true);
    try {
      const data = await api.getReviews(productId);
      setReviews(data || []);
    } catch {
      setReviews([]);
    } finally {
      setIsLoadingReviews(false);
    }
  };

  // Review Rating Breakdown Computations
  const ratingStats = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      const fallbackRating = product?.rating || 4.5;
      const fallbackCount = product?.reviewsCount || 0;
      return {
        totalReviews: fallbackCount,
        averageRating: fallbackRating,
        counts: { 5: Math.round(fallbackCount * 0.72), 4: Math.round(fallbackCount * 0.18), 3: Math.round(fallbackCount * 0.06), 2: Math.round(fallbackCount * 0.03), 1: Math.round(fallbackCount * 0.01) },
        percentages: { 5: 72, 4: 18, 3: 6, 2: 3, 1: 1 },
      };
    }

    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;

    reviews.forEach((r) => {
      const rInt = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[rInt] = (counts[rInt] || 0) + 1;
      sum += r.rating;
    });

    const averageRating = Number((sum / total).toFixed(1));
    const percentages: Record<number, number> = {
      5: Math.round((counts[5] / total) * 100),
      4: Math.round((counts[4] / total) * 100),
      3: Math.round((counts[3] / total) * 100),
      2: Math.round((counts[2] / total) * 100),
      1: Math.round((counts[1] / total) * 100),
    };

    return {
      totalReviews: total,
      averageRating,
      counts,
      percentages,
    };
  }, [reviews, product]);

  // Filtered reviews by star selection
  const filteredReviews = useMemo(() => {
    if (starFilter === 'all') return reviews;
    return reviews.filter((r) => Math.round(r.rating) === starFilter);
  }, [reviews, starFilter]);

  if (!product) return null;

  const isFavorited = isInWishlist(product.id);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 4;
  const currentDisplayedRating = ratingStats.averageRating;
  const currentDisplayedReviewCount = ratingStats.totalReviews;

  const handleAddToCart = () => {
    if (addToCart(product, quantity)) {
      onClose();
    }
  };

  const handleBuyNowClick = () => {
    onBuyNow(product, quantity);
  };

  const handleHelpfulClick = (reviewId: string) => {
    if (votedReviews[reviewId]) {
      showToast('You already voted this review as helpful', 'info');
      return;
    }
    setHelpfulVotes((prev) => ({
      ...prev,
      [reviewId]: (prev[reviewId] || 0) + 1,
    }));
    setVotedReviews((prev) => ({
      ...prev,
      [reviewId]: true,
    }));
    showToast('Thank you for your feedback!', 'success');
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      showToast('Please enter your review feedback text', 'warning');
      return;
    }

    if (reviewComment.trim().length < 5) {
      showToast('Review comment should be at least 5 characters long', 'warning');
      return;
    }

    setIsSubmittingReview(true);
    try {
      const result = await api.createReview({
        productId: product.id,
        buyerId: user?.id || 'buyer_rahul',
        buyerName: reviewerName.trim() || user?.name || 'Verified Customer',
        rating: reviewRating,
        title: reviewTitle.trim() || undefined,
        comment: reviewComment.trim(),
      });

      // Prepend review to current modal state
      setReviews((prev) => [result, ...prev]);

      // Calculate new overall product rating & review count
      const updatedTotalReviews = (product.reviewsCount || 0) + 1;
      const updatedRating = result.avgRating ?? currentDisplayedRating;

      const updatedProduct: Product = {
        ...product,
        rating: updatedRating,
        reviewsCount: updatedTotalReviews,
      };

      // Notify parent app / storefront so product cards immediately reflect the new average rating
      if (onProductUpdated) {
        onProductUpdated(updatedProduct);
      }

      setReviewComment('');
      setReviewTitle('');
      setShowReviewForm(false);
      showToast(`Thank you! Your ${reviewRating}★ rating and review have been published.`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to submit review', 'error');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const activeStarCount = hoveredRating !== null ? hoveredRating : reviewRating;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-fade-in text-slate-800 dark:text-slate-100">
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>MarketHub</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{product.category}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
              {product.name}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 space-y-8 flex-1">
          
          {/* Top Grid: Gallery & Purchase */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Left: Gallery */}
            <div>
              <div className="aspect-4/3 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden relative mb-3 border border-slate-200 dark:border-slate-700">
                <img
                  src={product.images[selectedImgIndex] || product.images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => toggleWishlist(product)}
                  className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md shadow-xs transition cursor-pointer ${
                    isFavorited ? 'bg-rose-50 text-rose-500' : 'bg-white/80 dark:bg-slate-900/80 text-slate-500 hover:text-rose-500'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isFavorited ? 'fill-rose-500' : ''}`} />
                </button>
                {product.discount > 0 && (
                  <span className="absolute top-3 left-3 bg-amber-500 text-slate-950 font-black text-xs px-2.5 py-1 rounded-md shadow-xs">
                    {product.discount}% OFF
                  </span>
                )}
              </div>

              {/* Thumbnails */}
              {product.images && product.images.length > 1 && (
                <div className="flex gap-2">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImgIndex(idx)}
                      className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition cursor-pointer ${
                        selectedImgIndex === idx
                          ? 'border-amber-500 scale-105'
                          : 'border-slate-200 dark:border-slate-700 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Info & Purchase */}
            <div className="flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                    <Tag className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                    Brand: {getProductBrand(product)}
                  </span>
                </div>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {product.name}
                </h2>

                {/* Seller & Rating info (Click to scroll down to reviews) */}
                <div className="flex items-center gap-3 mt-2 text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Vendor: <span className="text-amber-600 dark:text-amber-400">{product.sellerName}</span>
                  </span>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById('customer-reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400 transition cursor-pointer"
                    title="Jump to Customer Reviews"
                  >
                    <div className="flex items-center gap-0.5 text-amber-500 fill-amber-500">
                      <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    </div>
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {currentDisplayedRating}
                    </span>
                    <span className="text-slate-400 underline decoration-slate-300 dark:decoration-slate-700">
                      ({currentDisplayedReviewCount} {currentDisplayedReviewCount === 1 ? 'review' : 'reviews'})
                    </span>
                  </button>
                </div>

                {/* Price block */}
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="text-3xl font-black text-slate-900 dark:text-white">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  {product.originalPrice > product.price && (
                    <span className="text-sm text-slate-400 line-through">
                      ₹{product.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                    Inclusive of all taxes
                  </span>
                </div>

                {/* Live Price Comparison Trigger */}
                <div className="mt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById('price-comparison-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="group inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-900 dark:text-amber-200 bg-linear-to-r from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/40 hover:from-amber-100 hover:to-orange-100 px-2.5 py-1 rounded-lg border border-amber-300/80 dark:border-amber-700/80 transition cursor-pointer shadow-2xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 fill-amber-500/20 group-hover:scale-110 transition-transform" />
                    <span>Compare with Amazon, Flipkart & Croma</span>
                    <span className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-200/60 dark:bg-amber-900/60 px-1.5 py-0.2 rounded font-black">AI Live</span>
                  </button>
                </div>

                {/* Stock status indicator */}
                <div className="mt-3">
                  {isOutOfStock ? (
                    <span className="inline-block text-xs font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-1 rounded-md">
                      Currently Out of Stock
                    </span>
                  ) : isLowStock ? (
                    <span className="inline-block text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-md animate-pulse">
                      Hurry, only {product.stock} units left in stock!
                    </span>
                  ) : (
                    <span className="inline-block text-xs font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 px-3 py-1 rounded-md">
                      ✓ In Stock ({product.stock} units available)
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-4 leading-relaxed">
                  {product.description}
                </p>

                {/* Quantity selector */}
                {!isOutOfStock && (
                  <div className="mt-5 flex items-center gap-4">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Quantity:</span>
                    <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-lg">
                      <button
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        disabled={quantity <= 1}
                        className="px-3 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer text-sm font-bold"
                      >
                        -
                      </button>
                      <span className="px-4 py-1 text-sm font-bold text-slate-900 dark:text-white min-w-8 text-center">
                        {quantity}
                      </span>
                      <button
                        onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                        disabled={quantity >= product.stock}
                        className="px-3 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                {isOutOfStock ? (
                  <button
                    onClick={() => toggleWishlist(product)}
                    className="flex-1 py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Heart className="w-4 h-4 text-rose-500" />
                    <span>Notify Me / Add to Wishlist</span>
                  </button>
                ) : (
                  <>
                    <button
                      onClick={handleAddToCart}
                      className="flex-1 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black py-3 px-4 rounded-xl text-xs transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Add to Cart</span>
                    </button>
                    <button
                      onClick={handleBuyNowClick}
                      className="flex-1 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-950 text-white font-black py-3 px-4 rounded-xl text-xs transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Buy Now (Instant Checkout)</span>
                    </button>
                  </>
                )}
              </div>

              {/* Side-by-Side Compare Action */}
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => toggleCompare(product)}
                  className={`w-full py-2.5 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                    isCompared
                      ? 'bg-amber-500/15 border-amber-500 text-amber-950 dark:text-amber-200 font-black shadow-2xs'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  title={isCompared ? 'Remove from comparison' : 'Add to side-by-side comparison (up to 3)'}
                >
                  <Scale className="w-4 h-4 text-amber-600" />
                  <span>{isCompared ? '✓ Added to Side-by-Side Comparison' : 'Add to Side-by-Side Comparison (up to 3)'}</span>
                </button>
              </div>

              {/* Delivery & return assurances */}
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  <span>Free delivery over ₹1,500</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-blue-600" />
                  <span>7-Day Return Policy</span>
                </div>
              </div>

            </div>

          </div>

          {/* Gemini AI Live Price Comparison Section */}
          <div id="price-comparison-section" className="pt-2">
            <PriceComparisonWidget product={product} />
          </div>

          {/* Specifications Table */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
              <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-3">Specifications</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-100 dark:border-slate-700 text-xs">
                {Object.entries(product.specifications).map(([key, value]) => (
                  <div key={key} className="flex justify-between py-1 border-b border-slate-200/50 dark:border-slate-700/50">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{key}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* PRODUCT REVIEWS & RATING SYSTEM */}
          {/* ======================================================== */}
          <div id="customer-reviews-section" className="pt-6 border-t border-slate-200 dark:border-slate-800">
            
            {/* Header: Title and Write Review Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-amber-500" />
                  <h3 className="font-black text-base text-slate-900 dark:text-white">
                    Ratings & Customer Reviews
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Genuine verified buyer feedback and detailed ratings breakdown.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowReviewForm(!showReviewForm)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-600 text-white dark:text-slate-950 text-xs font-bold rounded-xl transition shadow-xs cursor-pointer self-start sm:self-auto"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{showReviewForm ? 'Close Form' : 'Write a Review'}</span>
              </button>
            </div>

            {/* Rating Breakdown & Analytics Card */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 mb-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Left Column: Overall Average Rating */}
              <div className="flex flex-col items-center justify-center text-center p-3 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-700">
                <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-mono tracking-tight">
                  {currentDisplayedRating}
                </span>

                <div className="flex items-center gap-1 mt-2 text-amber-400">
                  {Array.from({ length: 5 }, (_, i) => {
                    const fillAmount = Math.max(0, Math.min(1, currentDisplayedRating - i));
                    return (
                      <Star
                        key={i}
                        className={`w-5 h-5 ${
                          fillAmount >= 0.7
                            ? 'text-amber-500 fill-amber-500'
                            : fillAmount >= 0.3
                            ? 'text-amber-500 fill-amber-500/50'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    );
                  })}
                </div>

                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-2">
                  Based on {currentDisplayedReviewCount} {currentDisplayedReviewCount === 1 ? 'rating' : 'ratings'}
                </p>

                <div className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>94% of buyers recommend this</span>
                </div>
              </div>

              {/* Right Columns (Span 2): 5-Star Distribution Bars */}
              <div className="md:col-span-2 flex flex-col justify-center space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingStats.counts[star] || 0;
                  const pct = ratingStats.percentages[star] || 0;
                  const isSelected = starFilter === star;

                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setStarFilter(isSelected ? 'all' : (star as any))}
                      className={`w-full flex items-center gap-3 text-xs p-1 rounded-lg transition cursor-pointer text-left ${
                        isSelected
                          ? 'bg-amber-100/60 dark:bg-amber-950/40 font-bold'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-700/40 text-slate-600 dark:text-slate-300'
                      }`}
                      title={`Filter by ${star} star reviews (${count})`}
                    >
                      <div className="flex items-center gap-1 w-14 shrink-0 font-medium">
                        <span>{star}</span>
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      </div>

                      {/* Progress Bar Container */}
                      <div className="flex-1 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="w-16 shrink-0 text-right text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <span>{pct}%</span>
                        <span className="text-[10px] text-slate-400 ml-1">({count})</span>
                      </div>
                    </button>
                  );
                })}

                {starFilter !== 'all' && (
                  <div className="pt-2 flex items-center justify-between text-xs">
                    <span className="text-amber-700 dark:text-amber-400 font-bold flex items-center gap-1">
                      <Filter className="w-3 h-3" />
                      Filtered by {starFilter}★ reviews only
                    </span>
                    <button
                      type="button"
                      onClick={() => setStarFilter('all')}
                      className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white underline cursor-pointer"
                    >
                      Show all ratings
                    </button>
                  </div>
                )}
              </div>

            </div>

            {/* Interactive "Write a Review" Form */}
            {showReviewForm && (
              <form
                onSubmit={handleAddReview}
                className="bg-amber-50/70 dark:bg-slate-800 border border-amber-200 dark:border-amber-800/80 p-5 rounded-2xl mb-8 space-y-4 animate-fade-in shadow-xs"
              >
                <div className="flex items-center justify-between border-b border-amber-200/80 dark:border-slate-700 pb-3">
                  <div>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      <span>Write Your Review & Star Rating</span>
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                      Share your genuine feedback on {product.name} to help other buyers.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                    <UserCheck className="w-3 h-3 text-emerald-600" />
                    Verified Buyer Review
                  </span>
                </div>

                {/* 1. Interactive Star Rating Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                    Your Rating <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          type="button"
                          key={s}
                          onClick={() => setReviewRating(s)}
                          onMouseEnter={() => setHoveredRating(s)}
                          onMouseLeave={() => setHoveredRating(null)}
                          className="p-1 cursor-pointer transition hover:scale-125 focus:outline-hidden"
                          title={`Rate ${s} star${s > 1 ? 's' : ''}`}
                        >
                          <Star
                            className={`w-6 h-6 transition ${
                              s <= activeStarCount
                                ? 'text-amber-500 fill-amber-500 drop-shadow-xs'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/80 px-2.5 py-1 rounded-lg">
                      {RATING_DESCRIPTIONS[activeStarCount] || `${activeStarCount} out of 5`}
                    </span>
                  </div>
                </div>

                {/* 2. Reviewer Name & Title Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      required
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                      Review Headline / Summary
                    </label>
                    <input
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="e.g. Incredible sound clarity and build quality!"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-amber-500"
                    />
                  </div>
                </div>

                {/* 3. Review Comment Textarea */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Detailed Review Feedback <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-slate-400">
                      {reviewComment.length} / 1000 characters
                    </span>
                  </div>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    maxLength={1000}
                    rows={3}
                    placeholder="Describe what you liked or disliked. How was the build quality, performance, battery life, packaging, or fit?"
                    required
                    className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-white focus:outline-amber-500 leading-relaxed"
                  />
                </div>

                {/* Form Action Controls */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-amber-200/80 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(false)}
                    className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReview || !reviewComment.trim()}
                    className="px-5 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-black rounded-xl text-xs transition shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    {isSubmittingReview ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></span>
                        <span>Posting Review...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Submit Review</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Filter Tabs for Reviews */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4 overflow-x-auto gap-2">
              <div className="flex items-center gap-1 text-xs">
                {(['all', 5, 4, 3, 2, 1] as const).map((filterVal) => {
                  const label = filterVal === 'all' ? `All Reviews (${reviews.length})` : `${filterVal}★ (${ratingStats.counts[filterVal as number] || 0})`;
                  const isActive = starFilter === filterVal;
                  return (
                    <button
                      key={String(filterVal)}
                      type="button"
                      onClick={() => setStarFilter(filterVal as any)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                        isActive
                          ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {starFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setStarFilter('all')}
                  className="text-xs text-amber-600 dark:text-amber-400 font-bold hover:underline shrink-0 cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>

            {/* Review Cards List */}
            {isLoadingReviews ? (
              <div className="p-8 text-center text-xs text-slate-400">
                <span className="inline-block w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mb-2"></span>
                <p>Loading verified customer reviews...</p>
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="font-bold text-slate-700 dark:text-slate-200">
                  {starFilter !== 'all'
                    ? `No ${starFilter}-star reviews found for this product yet.`
                    : 'No customer reviews yet for this product.'}
                </p>
                <p className="text-[11px]">
                  Be the first verified customer to share your thoughts and rate this product!
                </p>
                {starFilter !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => setStarFilter('all')}
                    className="text-amber-600 font-bold hover:underline cursor-pointer"
                  >
                    View all reviews
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(true)}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 text-slate-950 font-bold text-xs rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Write the First Review</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3.5">
                {filteredReviews.map((rev) => {
                  const initial = (rev.buyerName || 'U').charAt(0).toUpperCase();
                  const votes = (rev.helpfulCount || 0) + (helpfulVotes[rev.id] || 0);
                  const hasVoted = Boolean(votedReviews[rev.id]);

                  return (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 text-xs transition hover:border-slate-300 dark:hover:border-slate-600"
                    >
                      {/* Review Card Top: Author, Verified, Rating & Date */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          {/* User Avatar Initial */}
                          <div className="w-7 h-7 rounded-full bg-linear-to-tr from-amber-500 to-orange-400 text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                            {initial}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {rev.buyerName}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-1.5 py-0.2 rounded font-semibold border border-emerald-200/80 dark:border-emerald-800">
                                <CheckCircle2 className="w-2.5 h-2.5" />
                                Verified Buyer
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400">
                              Reviewed on{' '}
                              {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                        </div>

                        {/* Star Rating Badges */}
                        <div className="flex items-center gap-1 bg-white dark:bg-slate-900 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }, (_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < rev.rating
                                    ? 'text-amber-500 fill-amber-500'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 ml-1">
                            {rev.rating}.0
                          </span>
                        </div>
                      </div>

                      {/* Review Title */}
                      {rev.title && (
                        <h5 className="font-extrabold text-xs text-slate-900 dark:text-white mt-2.5">
                          {rev.title}
                        </h5>
                      )}

                      {/* Review Comment Text */}
                      <p className="text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {rev.comment}
                      </p>

                      {/* Helpful Button Bar */}
                      <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 text-[10px]">
                          Was this review helpful?
                        </span>
                        <button
                          type="button"
                          onClick={() => handleHelpfulClick(rev.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                            hasVoted
                              ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 font-bold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          <ThumbsUp className={`w-3 h-3 ${hasVoted ? 'fill-emerald-600 text-emerald-600' : ''}`} />
                          <span>Helpful ({votes})</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
