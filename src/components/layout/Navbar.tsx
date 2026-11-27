import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useComparison } from '../../context/ComparisonContext';
import { useNotification } from '../../context/NotificationContext';
import { useTheme } from '../../context/ThemeContext';
import { Search, ShoppingCart, Heart, Bell, User as UserIcon, Package, LogOut, Shield, Store, Check, ExternalLink, Mail, UserPlus, Sun, Moon, Scale } from 'lucide-react';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenOrders: () => void;
  onOpenWishlist: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  onSearchChange,
  onOpenAuth,
  onOpenOrders,
  onOpenWishlist,
}) => {
  const { user, role, logout } = useAuth();
  const { itemCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { compareCount, openCompareModal } = useComparison();
  const { notifications, unreadCount, markAsRead, markAllAsRead, isNotificationPanelOpen, setIsNotificationPanelOpen } = useNotification();
  const { theme, toggleTheme } = useTheme();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-7 z-30 shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo matching screenshot */}
          <div className="flex items-center gap-3 shrink-0">
            <a href="#" className="flex items-center gap-1.5 text-2xl font-black tracking-tight text-slate-900 dark:text-white group">
              <span>Market</span>
              <span className="text-amber-500 font-extrabold group-hover:text-amber-600 transition">Hub</span>
            </a>
            {role !== 'buyer' && (
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                role === 'seller' ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' : 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
              }`}>
                {role} mode
              </span>
            )}
          </div>

          {/* Search bar matching screenshot */}
          <div className="flex-1 max-w-2xl mx-2">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search products, sellers, categories"
                className="w-full bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 border border-slate-300 dark:border-slate-700 focus:border-amber-500 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 transition"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Right Navigation Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            
            {/* Dark / Light Mode Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-400 hover:rotate-45 transition-transform" />
              ) : (
                <Moon className="w-5 h-5 text-slate-600 hover:-rotate-12 transition-transform" />
              )}
            </button>
            
            {/* Buyer Wishlist */}
            {role === 'buyer' && (
              <button
                onClick={onOpenWishlist}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                title="Wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            {/* Buyer Product Comparison */}
            {role === 'buyer' && compareCount > 0 && (
              <button
                onClick={openCompareModal}
                className="relative p-2 text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
                title={`Product Comparison (${compareCount}/3 selected)`}
              >
                <Scale className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <span className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                  {compareCount}
                </span>
              </button>
            )}

            {/* Buyer Orders */}
            {role === 'buyer' && (
              <button
                onClick={onOpenOrders}
                className="hidden md:flex items-center gap-1.5 px-3 py-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-sm font-medium transition cursor-pointer"
              >
                <Package className="w-4 h-4 text-slate-500" />
                <span>Orders</span>
              </button>
            )}

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationPanelOpen(!isNotificationPanelOpen)}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification dropdown */}
              {isNotificationPanelOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 z-50 overflow-hidden animate-fade-in">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-amber-500" />
                      <span>Notifications ({unreadCount} new)</span>
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-[11px] text-amber-600 dark:text-amber-400 hover:text-amber-700 font-semibold cursor-pointer transition"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500">
                        No notifications right now.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => markAsRead(n.id)}
                          className={`p-3 text-xs transition cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                            !n.read
                              ? 'bg-amber-50/60 dark:bg-amber-950/25 font-medium'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white leading-tight">
                              {n.title}
                            </span>
                            {!n.read && (
                              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 mt-1 shadow-xs"></span>
                            )}
                          </div>
                          <p className="text-slate-600 dark:text-slate-300 mt-1 text-[11px] leading-relaxed">
                            {n.message}
                          </p>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 block font-mono">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Cart Button matching screenshot: "Cart • 3" with amber/dark styling */}
            {role === 'buyer' && (
              <button
                onClick={() => setIsCartOpen(true)}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 rounded-lg text-sm font-semibold transition shadow-xs cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4 text-amber-400" />
                <span>Cart</span>
                <span className="text-slate-400">•</span>
                <span className="text-amber-400 font-bold">{itemCount}</span>
              </button>
            )}

            {/* High-Clarity Login / Logout & User Account Section */}
            {user ? (
              <div className="flex items-center gap-2">
                {/* Active User Account Button with Avatar, Name & Role */}
                <button
                  type="button"
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 py-1.5 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 transition cursor-pointer select-none text-left"
                  title="Click to view account details and persona settings"
                  aria-expanded={showProfileMenu}
                >
                  <img
                    src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                    alt={user.name}
                    className="w-7 h-7 rounded-full object-cover border border-slate-300 dark:border-slate-600 shrink-0"
                  />
                  <div className="leading-tight hidden sm:block">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[120px]">
                        {user.name}
                      </span>
                      <span className={`text-[9px] uppercase font-black px-1.5 py-0.2 rounded border ${
                        user.role === 'admin'
                          ? 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                          : user.role === 'seller'
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800'
                      }`}>
                        {user.role}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[150px]">
                      {user.email}
                    </p>
                  </div>
                </button>

                {/* Direct Visible High-Contrast One-Click Logout Button */}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setShowProfileMenu(false);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-300 dark:border-rose-800 transition cursor-pointer shadow-2xs active:scale-95"
                  title={`Sign out of account (${user.email})`}
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span>Logout</span>
                </button>

                {/* Account Details & Role Dropdown Menu */}
                {showProfileMenu && (
                  <div className="absolute right-4 top-16 w-72 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-fade-in text-slate-800 dark:text-slate-100">
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50">
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">Signed in as</p>
                      <p className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">{user.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono break-all mt-0.5">{user.email}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          {user.role} mode
                        </span>
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Active Session
                        </span>
                      </div>
                    </div>

                    {role === 'buyer' && (
                      <button
                        type="button"
                        onClick={() => { setShowProfileMenu(false); onOpenOrders(); }}
                        className="w-full text-left px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer transition"
                      >
                        <Package className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span>Order History & Tracking</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        logout();
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5 border-t border-slate-100 dark:border-slate-800 cursor-pointer font-bold transition"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out ({user.email})</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-black px-4 py-2 rounded-xl text-xs shadow-xs transition cursor-pointer"
                  title="Sign in with your email or demo account"
                >
                  <Mail className="w-4 h-4 text-slate-950" />
                  <span>Login / Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="hidden sm:flex items-center gap-1.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs border border-slate-800 dark:border-slate-700 shadow-xs transition cursor-pointer"
                  title="Create a new shopper or seller account"
                >
                  <UserPlus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Register</span>
                </button>
              </div>
            )}

          </div>

        </div>
      </div>
    </header>
  );
};
