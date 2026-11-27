import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { UserRole } from '../../types';
import { X, Lock, Mail, Shield, Store, ShoppingBag, Eye, EyeOff, UserPlus, LogIn, CheckCircle2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
}) => {
  const { login, register, switchRole } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('buyer');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialMode);
      // Pre-fill with default buyer email if empty for fast demo test
      if (!email) {
        setEmail('rahul.buyer@example.com');
      }
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      showToast('Please enter a valid email address', 'warning');
      return;
    }

    if (!cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      showToast('Please enter a valid email format (e.g. user@domain.com)', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      if (activeTab === 'register') {
        if (!name.trim()) {
          showToast('Please enter your full name', 'warning');
          return;
        }
        const ok = await register(name.trim(), cleanEmail, role, phone.trim());
        if (ok) {
          showToast(`Account successfully created for ${cleanEmail}!`, 'success');
          onClose();
        }
      } else {
        const ok = await login(cleanEmail);
        if (ok) {
          showToast(`Logged in successfully as ${cleanEmail}`, 'success');
          onClose();
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Authentication failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectDemoUser = async (demoEmail: string, targetRole: UserRole) => {
    setEmail(demoEmail);
    setIsSubmitting(true);
    try {
      const ok = await login(demoEmail);
      if (ok) {
        showToast(`Logged in as ${targetRole.toUpperCase()} (${demoEmail})`, 'success');
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in text-xs">
      <div className="relative bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center font-bold">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                {activeTab === 'login' ? 'Sign In with Email' : 'Create New Account'}
              </h3>
              <p className="text-[11px] text-slate-500">
                MarketHub Secure User Authentication
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg cursor-pointer transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 bg-slate-100/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('login')}
            className={`flex-1 py-2 text-center font-bold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'login'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-3.5 h-3.5 text-amber-500" />
            <span>Sign In</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className={`flex-1 py-2 text-center font-bold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'register'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5 text-blue-500" />
            <span>Create Account</span>
          </button>
        </div>

        <div className="p-5 space-y-4">
          
          {/* Quick 1-Click Demo Accounts */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-[11px] text-slate-700">
                Quick Demo Accounts (Click to Fill & Login):
              </span>
            </div>
            <div className="space-y-1.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSelectDemoUser('rahul.buyer@example.com', 'buyer')}
                className="w-full flex items-center justify-between p-2 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-blue-100 text-blue-700">
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-xs">Buyer Persona (Rahul)</p>
                    <p className="text-[11px] text-slate-500 font-mono">rahul.buyer@example.com</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-blue-600 group-hover:underline">Login →</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSelectDemoUser('rajesh@audiohub.in', 'seller')}
                className="w-full flex items-center justify-between p-2 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-emerald-100 text-emerald-700">
                    <Store className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-xs">Seller Center (Rajesh)</p>
                    <p className="text-[11px] text-slate-500 font-mono">rajesh@audiohub.in</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-emerald-600 group-hover:underline">Login →</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSelectDemoUser('sachinrituraj791@gmail.com', 'admin')}
                className="w-full flex items-center justify-between p-2 rounded-lg bg-white hover:bg-purple-50 border border-slate-200 hover:border-purple-300 text-left transition cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-purple-100 text-purple-700">
                    <Shield className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 text-xs">Admin Moderator</p>
                    <p className="text-[11px] text-slate-500 font-mono">sachinrituraj791@gmail.com</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-purple-600 group-hover:underline">Login →</span>
              </button>
            </div>
          </div>

          <div className="relative my-2 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <span className="relative bg-white px-2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              {activeTab === 'login' ? 'Or Enter Any Email' : 'Account Details'}
            </span>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {activeTab === 'register' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-amber-500 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-amber-500"
                />
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-amber-500 rounded-lg pl-9 pr-3 py-2.5 text-xs text-slate-900 font-mono focus:outline-hidden focus:ring-1 focus:ring-amber-500"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {activeTab === 'login' ? 'Enter any registered email or demo account email.' : 'Used for order notifications, tracking, and account recovery.'}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700">Password</label>
                {activeTab === 'login' && (
                  <span className="text-[10px] text-slate-400 font-medium">(Optional for demo testing)</span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-50 focus:bg-white border border-slate-300 focus:border-amber-500 rounded-lg pl-9 pr-9 py-2.5 text-xs text-slate-900 focus:outline-hidden focus:ring-1 focus:ring-amber-500"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 text-slate-400 hover:text-slate-600 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {activeTab === 'register' && (
              <>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Select Account Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('buyer')}
                      className={`p-2 rounded-lg border text-center transition cursor-pointer flex flex-col items-center gap-1 ${
                        role === 'buyer'
                          ? 'bg-blue-50 border-blue-400 text-blue-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4 text-blue-600" />
                      <span className="text-[11px]">Buyer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('seller')}
                      className={`p-2 rounded-lg border text-center transition cursor-pointer flex flex-col items-center gap-1 ${
                        role === 'seller'
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Store className="w-4 h-4 text-emerald-600" />
                      <span className="text-[11px]">Seller</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('admin')}
                      className={`p-2 rounded-lg border text-center transition cursor-pointer flex flex-col items-center gap-1 ${
                        role === 'admin'
                          ? 'bg-purple-50 border-purple-400 text-purple-900 font-bold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Shield className="w-4 h-4 text-purple-600" />
                      <span className="text-[11px]">Admin</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Phone Number (Optional)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-50 focus:bg-white border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:outline-hidden"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-xl text-xs transition cursor-pointer shadow-md disabled:opacity-50 flex items-center justify-center gap-2 mt-4"
            >
              {isSubmitting ? (
                <span>Authenticating with Email...</span>
              ) : activeTab === 'register' ? (
                <>
                  <UserPlus className="w-4 h-4 text-amber-400" />
                  <span>Register & Sign In with Email</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-amber-400" />
                  <span>Sign In with Email</span>
                </>
              )}
            </button>
          </form>

          {/* Toggle Register / Login */}
          <div className="text-center pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'login' ? 'register' : 'login')}
              className="text-amber-600 hover:text-amber-700 font-bold text-xs cursor-pointer hover:underline"
            >
              {activeTab === 'register'
                ? 'Already have an account? Sign in here'
                : 'Need a new account? Create an account here'}
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
