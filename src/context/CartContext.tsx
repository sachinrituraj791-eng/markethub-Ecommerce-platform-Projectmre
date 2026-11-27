import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem } from '../types';
import { useToast } from './ToastContext';

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => boolean;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  saveForLater: (productId: string) => void;
  moveToCart: (productId: string) => void;
  clearCart: () => void;
  couponCode: string;
  discountRate: number;
  applyCoupon: (code: string) => boolean;
  removeCoupon: () => void;
  subtotal: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
  itemCount: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('markethub_cart');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });
  const [couponCode, setCouponCode] = useState<string>('');
  const [discountRate, setDiscountRate] = useState<number>(0);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const { showToast } = useToast();

  useEffect(() => {
    try {
      localStorage.setItem('markethub_cart', JSON.stringify(items));
    } catch {}
  }, [items]);

  const activeItems = items.filter((i) => !i.savedForLater);

  const addToCart = (product: Product, quantity = 1): boolean => {
    if (product.stock <= 0) {
      showToast(`"${product.name}" is currently out of stock.`, 'warning');
      return false;
    }

    const existingIndex = items.findIndex((i) => i.product.id === product.id);

    if (existingIndex > -1) {
      const current = items[existingIndex];
      const newQty = (current.savedForLater ? 0 : current.quantity) + quantity;

      if (newQty > product.stock) {
        showToast(`Cannot add more than ${product.stock} available units in stock.`, 'warning');
        return false;
      }

      setItems((prev) => {
        const next = [...prev];
        next[existingIndex] = {
          ...current,
          quantity: newQty,
          savedForLater: false,
        };
        return next;
      });
    } else {
      if (quantity > product.stock) {
        showToast(`Cannot add more than ${product.stock} available units in stock.`, 'warning');
        return false;
      }
      setItems((prev) => [...prev, { product, quantity, savedForLater: false }]);
    }

    showToast(`Added "${product.name}" to your cart.`, 'success');
    return true;
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.product.id === productId) {
          if (quantity > item.product.stock) {
            showToast(`Maximum available stock is ${item.product.stock}.`, 'warning');
            return { ...item, quantity: item.product.stock };
          }
          return { ...item, quantity };
        }
        return item;
      })
    );
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
    showToast('Item removed from cart', 'info');
  };

  const saveForLater = (productId: string) => {
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, savedForLater: true } : i))
    );
    showToast('Saved item for later', 'info');
  };

  const moveToCart = (productId: string) => {
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, savedForLater: false } : i))
    );
    showToast('Moved item back to active cart', 'success');
  };

  const clearCart = () => {
    setItems([]);
  };

  const applyCoupon = (code: string): boolean => {
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode === 'MARKETHUB20' || cleanCode === 'HACKATHON20') {
      setCouponCode('MARKETHUB20');
      setDiscountRate(0.20);
      showToast('Coupon applied: 20% OFF!', 'success');
      return true;
    } else if (cleanCode === 'WELCOME10') {
      setCouponCode('WELCOME10');
      setDiscountRate(0.10);
      showToast('Coupon applied: 10% OFF!', 'success');
      return true;
    } else {
      showToast('Invalid coupon code. Try MARKETHUB20 or WELCOME10', 'error');
      return false;
    }
  };

  const removeCoupon = () => {
    setCouponCode('');
    setDiscountRate(0);
    showToast('Coupon removed', 'info');
  };

  // Calculations
  const subtotal = activeItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const discount = Math.round(subtotal * discountRate);
  const shipping = subtotal === 0 || subtotal >= 1500 ? 0 : 99;
  const tax = Math.round(subtotal * 0.05); // 5% GST
  const total = Math.max(0, subtotal - discount + shipping + tax);
  const itemCount = activeItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        updateQuantity,
        removeFromCart,
        saveForLater,
        moveToCart,
        clearCart,
        couponCode,
        discountRate,
        applyCoupon,
        removeCoupon,
        subtotal,
        discount,
        shipping,
        tax,
        total,
        itemCount,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
