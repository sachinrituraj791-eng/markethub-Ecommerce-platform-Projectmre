import React, { useState } from 'react';
import { useCart } from '../../context/CartContext';
import { ShoppingBag, X, Trash2, Bookmark, ArrowRight, Tag, ShieldCheck } from 'lucide-react';

interface CartDrawerProps {
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onProceedToCheckout }) => {
  const {
    items,
    updateQuantity,
    removeFromCart,
    saveForLater,
    moveToCart,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    couponCode,
    applyCoupon,
    removeCoupon,
    isCartOpen,
    setIsCartOpen,
  } = useCart();

  const [inputCoupon, setInputCoupon] = useState('');

  if (!isCartOpen) return null;

  const activeItems = items.filter((i) => !i.savedForLater);
  const savedItems = items.filter((i) => i.savedForLater);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputCoupon.trim()) {
      if (applyCoupon(inputCoupon)) {
        setInputCoupon('');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs flex justify-end animate-fade-in">
      <div className="relative w-full max-w-md bg-white shadow-2xl h-full flex flex-col justify-between">
        
        {/* Drawer Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-500" />
            <h2 className="font-extrabold text-slate-900 text-base">
              Shopping Cart ({activeItems.reduce((acc, i) => acc + i.quantity, 0)})
            </h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          
          {activeItems.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400 mb-3">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="font-bold text-slate-800 text-sm">Your cart is empty</p>
              <p className="text-xs text-slate-500 mt-1">
                Explore our catalog to add products from verified sellers.
              </p>
              <button
                onClick={() => setIsCartOpen(false)}
                className="mt-4 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-lg transition cursor-pointer"
              >
                Start Browsing
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeItems.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="p-3 bg-white rounded-xl border border-slate-200 flex gap-3 shadow-2xs items-start"
                >
                  <img
                    src={product.images[0]}
                    alt={product.name}
                    className="w-18 h-18 rounded-lg object-cover bg-slate-100 border border-slate-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 truncate">
                      {product.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Sold by {product.sellerName}
                    </p>

                    <div className="flex items-center justify-between mt-2">
                      <span className="font-black text-sm text-slate-900">
                        ₹{(product.price * quantity).toLocaleString('en-IN')}
                      </span>

                      {/* Quantity Controls */}
                      <div className="flex items-center border border-slate-300 rounded-md">
                        <button
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100 cursor-pointer font-bold"
                        >
                          -
                        </button>
                        <span className="px-2 text-xs font-bold text-slate-900 min-w-5 text-center">
                          {quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          disabled={quantity >= product.stock}
                          className="px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mt-2 text-[10px]">
                      <button
                        onClick={() => saveForLater(product.id)}
                        className="text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer font-medium"
                      >
                        <Bookmark className="w-3 h-3" />
                        <span>Save for later</span>
                      </button>
                      <button
                        onClick={() => removeFromCart(product.id)}
                        className="text-rose-500 hover:text-rose-700 flex items-center gap-1 cursor-pointer font-medium"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Coupon Code Section */}
          {activeItems.length > 0 && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              {couponCode ? (
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Coupon '{couponCode}' applied</span>
                  </div>
                  <button
                    onClick={removeCoupon}
                    className="text-rose-600 text-xs font-semibold hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={inputCoupon}
                    onChange={(e) => setInputCoupon(e.target.value)}
                    placeholder="Enter coupon (e.g. MARKETHUB20)"
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 uppercase placeholder:normal-case focus:outline-hidden focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    Apply
                  </button>
                </form>
              )}
              <p className="text-[10px] text-slate-400 mt-1.5">
                Tip: Use <span className="font-mono text-slate-700 font-bold">MARKETHUB20</span> for 20% off or <span className="font-mono text-slate-700 font-bold">WELCOME10</span>
              </p>
            </div>
          )}

          {/* Saved for Later Items */}
          {savedItems.length > 0 && (
            <div className="pt-4 border-t border-slate-200">
              <h3 className="font-bold text-xs text-slate-800 mb-2">
                Saved for Later ({savedItems.length})
              </h3>
              <div className="space-y-2">
                {savedItems.map(({ product }) => (
                  <div
                    key={product.id}
                    className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src={product.images[0]}
                        alt=""
                        className="w-10 h-10 rounded-md object-cover"
                      />
                      <div className="truncate">
                        <p className="font-bold text-slate-900 truncate max-w-[150px]">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-slate-500">₹{product.price}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => moveToCart(product.id)}
                      className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold rounded-md transition cursor-pointer"
                    >
                      Move to Cart
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Drawer Footer & Total Summary */}
        {activeItems.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-medium text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Coupon Discount</span>
                  <span>-₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>
                  {shipping === 0 ? (
                    <span className="text-emerald-600 font-bold">FREE</span>
                  ) : (
                    `₹${shipping}`
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Estimated GST (5%)</span>
                <span>₹{tax.toLocaleString('en-IN')}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-slate-900">
                <span>Total Amount</span>
                <span className="text-base text-amber-600 font-black">₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              onClick={() => {
                setIsCartOpen(false);
                onProceedToCheckout();
              }}
              className="w-full bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black py-3 px-4 rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Safe & Secure Encrypted Checkout</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
