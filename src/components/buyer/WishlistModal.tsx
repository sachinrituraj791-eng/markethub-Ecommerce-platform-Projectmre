import React from 'react';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { Heart, X, Trash2, ShoppingCart } from 'lucide-react';
import { Product } from '../../types';

interface WishlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (p: Product) => void;
}

export const WishlistModal: React.FC<WishlistModalProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
}) => {
  const { wishlist, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (!isOpen) return null;

  const handleMoveToCart = (product: Product) => {
    if (addToCart(product, 1)) {
      removeFromWishlist(product.id);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="relative bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden border border-slate-200 max-h-[85vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
            <h2 className="font-extrabold text-slate-900 text-base">
              My Saved Wishlist ({wishlist.length})
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wishlist Items List */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {wishlist.length === 0 ? (
            <div className="py-16 text-center">
              <Heart className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-slate-800 text-sm">Wishlist is empty</p>
              <p className="text-xs text-slate-500 mt-1">Tap the heart on any product to save it here.</p>
            </div>
          ) : (
            wishlist.map((p) => (
              <div
                key={p.id}
                className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs shadow-2xs hover:border-slate-300 transition"
              >
                <div
                  onClick={() => {
                    onClose();
                    onSelectProduct(p);
                  }}
                  className="flex items-center gap-3 cursor-pointer min-w-0"
                >
                  <img
                    src={p.images[0]}
                    alt=""
                    className="w-14 h-14 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                  <div className="truncate">
                    <p className="font-bold text-slate-900 truncate max-w-[200px] hover:text-amber-600 transition">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-slate-500">Sold by {p.sellerName}</p>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="font-black text-slate-900">₹{p.price.toLocaleString('en-IN')}</span>
                      {p.discount > 0 && (
                        <span className="text-[10px] text-emerald-600 font-bold">
                          {p.discount}% OFF
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleMoveToCart(p)}
                    disabled={p.stock <= 0}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Move to Cart</span>
                  </button>
                  <button
                    onClick={() => removeFromWishlist(p.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
};
