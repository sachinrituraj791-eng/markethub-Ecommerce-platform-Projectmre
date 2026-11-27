import React from 'react';
import { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useComparison } from '../../context/ComparisonContext';
import { Heart, Star, ShoppingCart, Check, Scale } from 'lucide-react';
import { getProductBrand } from '../../utils/brandHelper';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useComparison();

  const isFavorited = isInWishlist(product.id);
  const isCompared = isInCompare(product.id);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 4;
  const brandName = getProductBrand(product);

  const handleCartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) {
      toggleWishlist(product);
    } else {
      addToCart(product, 1);
    }
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <div
      onClick={() => onSelect(product)}
      className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md transition duration-200 p-4 flex flex-col justify-between cursor-pointer relative"
    >
      {/* Top Image Container */}
      <div className="relative w-full aspect-4/3 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3.5 flex items-center justify-center">
        {product.images && product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            loading="lazy"
          />
        ) : (
          <div className="text-slate-400 text-xs font-medium">Product image</div>
        )}

        {/* Wishlist Heart Button */}
        <button
          onClick={handleWishlistClick}
          className={`absolute top-2.5 right-2.5 p-1.5 rounded-full backdrop-blur-xs transition cursor-pointer ${
            isFavorited
              ? 'bg-rose-50 dark:bg-rose-950/80 text-rose-500 shadow-xs'
              : 'bg-white/80 dark:bg-slate-900/80 text-slate-400 hover:text-rose-500 hover:bg-white dark:hover:bg-slate-900'
          }`}
          title={isFavorited ? 'Remove from Wishlist' : 'Add to Wishlist'}
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-500' : ''}`} />
        </button>

        {/* Discount Badge */}
        {product.discount > 0 && (
          <span className="absolute top-2.5 left-2.5 bg-amber-500 text-slate-950 font-bold text-[10px] px-2 py-0.5 rounded-md shadow-xs">
            {product.discount}% OFF
          </span>
        )}
      </div>

      {/* Product Details */}
      <div className="flex-1 flex flex-col">
        <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-0.5">
          {brandName}
        </span>
        {/* Title */}
        <h3 className="font-bold text-slate-900 dark:text-white text-base line-clamp-1 group-hover:text-amber-500 transition">
          {product.name}
        </h3>

        {/* Seller & Rating */}
        <div className="flex items-center justify-between gap-1 text-xs mt-1">
          <span className="text-slate-500 dark:text-slate-400 truncate max-w-[125px] text-[11px]">
            {product.sellerName}
          </span>
          <div
            className="flex items-center gap-1 shrink-0"
            title={`Average rating: ${Number(product.rating || 0).toFixed(1)} out of 5 (${product.reviewsCount || 0} customer reviews)`}
          >
            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-300 font-bold text-[11px]">
              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span>{Number(product.rating || 0).toFixed(1)}</span>
            </div>
            <span className="text-slate-400 dark:text-slate-500 text-[10px]">
              ({product.reviewsCount || 0})
            </span>
          </div>
        </div>

        {/* Amazon & Flipkart API Catalog Badges */}
        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
          {product.specifications?.['Amazon ASIN'] && (
            <span className="text-[9px] font-black uppercase tracking-wider bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-800/80">
              ✓ Prime
            </span>
          )}
          {product.specifications?.['Flipkart FSN'] && (
            <span className="text-[9px] font-black uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 px-1.5 py-0.5 rounded border border-blue-200 dark:border-blue-800/80">
              ⚡ F-Assured
            </span>
          )}
        </div>

        {/* Price */}
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="text-xl font-extrabold text-slate-900 dark:text-white">
            ₹{product.price.toLocaleString('en-IN')}
          </span>
          {product.originalPrice > product.price && (
            <span className="text-xs text-slate-400 line-through">
              ₹{product.originalPrice.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        {/* Stock status & Compare checkbox row */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div>
            {isOutOfStock ? (
              <span className="inline-block text-[11px] font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-900 px-2 py-0.5 rounded-md">
                Out of stock
              </span>
            ) : isLowStock ? (
              <span className="inline-block text-[11px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-900 px-2 py-0.5 rounded-md">
                Only {product.stock} left
              </span>
            ) : (
              <span className="inline-block text-[11px] font-semibold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-900 px-2 py-0.5 rounded-md">
                In stock: {product.stock}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(product);
            }}
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold border transition cursor-pointer ${
              isCompared
                ? 'bg-amber-500/15 border-amber-500 text-amber-900 dark:text-amber-200 shadow-2xs'
                : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-amber-400 hover:text-amber-600'
            }`}
            title={isCompared ? 'Remove from comparison' : 'Add to side-by-side comparison (up to 3)'}
          >
            <div
              className={`w-3.5 h-3.5 rounded flex items-center justify-center border transition ${
                isCompared
                  ? 'bg-amber-500 border-amber-600 text-slate-950'
                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
              }`}
            >
              {isCompared && <Check className="w-2.5 h-2.5 stroke-[3]" />}
            </div>
            <span>Compare</span>
          </button>
        </div>
      </div>

      {/* Action Button */}
      <div className="mt-4">
        {isOutOfStock ? (
          <button
            onClick={handleCartClick}
            className="w-full border border-slate-300 dark:border-slate-700 hover:border-slate-400 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 py-2.5 px-4 rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            Add to wishlist
          </button>
        ) : (
          <button
            onClick={handleCartClick}
            className="w-full bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 py-2.5 px-4 rounded-lg text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Add to cart</span>
          </button>
        )}
      </div>
    </div>
  );
};
