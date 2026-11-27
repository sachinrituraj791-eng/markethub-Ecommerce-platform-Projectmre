import React, { useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ComparisonProvider } from './context/ComparisonContext';
import { NotificationProvider } from './context/NotificationContext';
import { RoleSwitcherBar } from './components/layout/RoleSwitcherBar';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Storefront } from './components/buyer/Storefront';
import { ProductDetailModal } from './components/buyer/ProductDetailModal';
import { CartDrawer } from './components/buyer/CartDrawer';
import { CheckoutModal } from './components/buyer/CheckoutModal';
import { OrderTrackingModal } from './components/buyer/OrderTrackingModal';
import { OrderHistoryModal } from './components/buyer/OrderHistoryModal';
import { WishlistModal } from './components/buyer/WishlistModal';
import { ComparisonTray } from './components/buyer/ComparisonTray';
import { ProductComparisonModal } from './components/buyer/ProductComparisonModal';
import { SellerDashboard } from './components/seller/SellerDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AuthModal } from './components/auth/AuthModal';
import { ShoppingChatbot } from './components/chat/ShoppingChatbot';
import { Product, Order } from './types';

const MainApp: React.FC = () => {
  const { role } = useAuth();
  const { addToCart, setIsCartOpen } = useCart();

  // Search state across app
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Drawers state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);
  const [storefrontRefreshKey, setStorefrontRefreshKey] = useState<number>(0);

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    setIsAuthOpen(true);
  };

  const handleBuyNow = (product: Product, quantity: number) => {
    if (addToCart(product, quantity)) {
      setSelectedProduct(null);
      setIsCartOpen(false);
      setIsCheckoutOpen(true);
    }
  };

  const handleOrderPlaced = (order: Order) => {
    setStorefrontRefreshKey((k) => k + 1);
    setTrackingOrder(order);
  };

  const handleProductUpdated = (updatedProduct: Product) => {
    setSelectedProduct(updatedProduct);
    setStorefrontRefreshKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col text-slate-900 dark:text-slate-100 font-sans selection:bg-amber-400 selection:text-slate-950 transition-colors">
      
      {/* 1. Top Persona Switcher Bar */}
      <RoleSwitcherBar />

      {/* 2. Main Navbar matching reference image */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenAuth={handleOpenAuth}
        onOpenOrders={() => setIsOrdersOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
      />

      {/* 3. Role-based view router */}
      <main className="flex-1">
        {role === 'buyer' && (
          <Storefront
            searchQuery={searchQuery}
            onSelectProduct={(p) => setSelectedProduct(p)}
            refreshKey={storefrontRefreshKey}
          />
        )}

        {role === 'seller' && <SellerDashboard />}

        {role === 'admin' && <AdminDashboard />}
      </main>

      {/* 4. Footer */}
      <Footer />

      {/* Modals & Slide-over Drawers */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onBuyNow={handleBuyNow}
        onProductUpdated={handleProductUpdated}
      />

      <CartDrawer
        onProceedToCheckout={() => setIsCheckoutOpen(true)}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderPlaced={handleOrderPlaced}
      />

      <OrderTrackingModal
        order={trackingOrder}
        onClose={() => setTrackingOrder(null)}
      />

      <OrderHistoryModal
        isOpen={isOrdersOpen}
        onClose={() => setIsOrdersOpen(false)}
        onTrackOrder={(o) => setTrackingOrder(o)}
      />

      <WishlistModal
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        initialMode={authMode}
        onClose={() => setIsAuthOpen(false)}
      />

      {/* Floating AI Shopping & Support Chatbot */}
      <ShoppingChatbot />

      {/* Side-by-Side Product Comparison Dock & Modal */}
      <ComparisonTray />
      <ProductComparisonModal onSelectProduct={(p) => setSelectedProduct(p)} />

    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <ComparisonProvider>
                <NotificationProvider>
                  <MainApp />
                </NotificationProvider>
              </ComparisonProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
