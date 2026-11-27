import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useNotification } from '../../context/NotificationContext';
import { Address, Order, PaymentMethod } from '../../types';
import { api } from '../../services/api';
import { DEMO_ADDRESSES } from '../../data/mockData';
import {
  Check,
  CreditCard,
  QrCode,
  Banknote,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  PackageCheck,
  Truck,
  X,
  Landmark,
  Smartphone,
  Lock,
  Clock,
  Sparkles,
  CheckCircle2,
  Copy,
  Info
} from 'lucide-react';
import { UpiQrPayment } from '../payment/UpiQrPayment';
import { UpiPaymentModal } from '../payment/UpiPaymentModal';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderPlaced: (order: Order) => void;
}

const POPULAR_BANKS = [
  { code: 'HDFC', name: 'HDFC Bank', color: 'bg-blue-900 text-white' },
  { code: 'SBI', name: 'State Bank of India', color: 'bg-sky-600 text-white' },
  { code: 'ICICI', name: 'ICICI Bank', color: 'bg-orange-700 text-white' },
  { code: 'AXIS', name: 'Axis Bank', color: 'bg-rose-900 text-white' },
  { code: 'KOTAK', name: 'Kotak Mahindra', color: 'bg-red-600 text-white' },
  { code: 'PNB', name: 'Punjab National Bank', color: 'bg-amber-800 text-white' },
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onOrderPlaced,
}) => {
  const { items, subtotal, discount, shipping, tax, total, clearCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { notifyOrderStatusUpdate, refreshNotifications } = useNotification();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [addresses, setAddresses] = useState<Address[]>(DEMO_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState<string>(DEMO_ADDRESSES[0].id);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [paymentTxnDetails, setPaymentTxnDetails] = useState<{ upiTxnId?: string; appUsed?: string } | null>(null);

  // New address form state
  const [showAddAddress, setShowAddAddress] = useState<boolean>(false);
  const [newFullName, setNewFullName] = useState<string>(user?.name || '');
  const [newPhone, setNewPhone] = useState<string>(user?.phone || '+91 98765 00000');
  const [newStreet, setNewStreet] = useState<string>('');
  const [newCity, setNewCity] = useState<string>('Bengaluru');
  const [newState, setNewState] = useState<string>('Karnataka');
  const [newPostalCode, setNewPostalCode] = useState<string>('560038');

  // Enhanced UPI states
  const [upiMode, setUpiMode] = useState<'qr' | 'id'>('qr');
  const [upiId, setUpiId] = useState<string>('rahul@okhdfcbank');
  const [isUpiVerified, setIsUpiVerified] = useState<boolean>(true);
  const [qrTimerSeconds, setQrTimerSeconds] = useState<number>(300);
  const [showUpiPaymentModal, setShowUpiPaymentModal] = useState<boolean>(false);

  // Enhanced Card states
  const [cardNumber, setCardNumber] = useState<string>('4532 8920 1142 8821');
  const [cardHolder, setCardHolder] = useState<string>(user?.name || 'Rahul Sharma');
  const [cardExpiry, setCardExpiry] = useState<string>('08/28');
  const [cardCvv, setCardCvv] = useState<string>('742');
  const [saveCard, setSaveCard] = useState<boolean>(true);

  // Net banking states
  const [selectedBank, setSelectedBank] = useState<string>('HDFC');

  // Reset modal flow cleanly whenever checkout opens for a new order
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setConfirmedOrder(null);
      setPaymentTxnDetails(null);
      setShowUpiPaymentModal(false);
      setIsPlacingOrder(false);
    }
  }, [isOpen]);

  // Timer countdown for UPI QR
  useEffect(() => {
    let interval: any;
    if (step === 3 && paymentMethod === 'upi' && upiMode === 'qr') {
      interval = setInterval(() => {
        setQrTimerSeconds((prev) => (prev > 0 ? prev - 1 : 300));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, paymentMethod, upiMode]);

  if (!isOpen) return null;

  const activeItems = items.filter((i) => !i.savedForLater);
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];

  // Helper for Card brand detection
  const getCardBrand = (num: string) => {
    const clean = num.replace(/\s+/g, '');
    if (clean.startsWith('4')) return { name: 'Visa', color: 'text-blue-600 bg-blue-50 border-blue-200' };
    if (/^(5[1-5]|2[2-7])/.test(clean)) return { name: 'Mastercard', color: 'text-orange-600 bg-orange-50 border-orange-200' };
    if (/^(60|65|81|82)/.test(clean)) return { name: 'RuPay', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (/^3[47]/.test(clean)) return { name: 'Amex', color: 'text-sky-700 bg-sky-50 border-sky-200' };
    return { name: 'Card', color: 'text-slate-700 bg-slate-50 border-slate-200' };
  };

  const cardBrand = getCardBrand(cardNumber);

  const handleAddNewAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStreet.trim()) {
      showToast('Please enter full street address', 'warning');
      return;
    }
    const created: Address = {
      id: `addr_${Date.now()}`,
      fullName: newFullName,
      phone: newPhone,
      street: newStreet,
      city: newCity,
      state: newState,
      postalCode: newPostalCode,
      isDefault: false,
    };
    setAddresses((prev) => [...prev, created]);
    setSelectedAddressId(created.id);
    setShowAddAddress(false);
    showToast('Delivery address saved', 'success');
  };

  const handlePlaceOrder = async (extraDetails?: { upiTxnId?: string; paymentMode?: string; appUsed?: string }) => {
    if (activeItems.length === 0) {
      showToast('No active items to checkout', 'warning');
      return;
    }

    if (extraDetails) {
      setPaymentTxnDetails(extraDetails);
    }

    setIsPlacingOrder(true);
    try {
      const orderPayload = {
        buyerId: user?.id || 'buyer_rahul',
        buyerName: user?.name || selectedAddress.fullName,
        buyerEmail: user?.email || 'rahul.buyer@example.com',
        shippingAddress: selectedAddress,
        paymentMethod,
        subtotal,
        shipping,
        tax,
        discount,
        total,
        items: activeItems.map((i) => ({
          productId: i.product.id,
          name: i.product.name,
          price: i.product.price,
          originalPrice: i.product.originalPrice,
          quantity: i.quantity,
          image: i.product.images[0],
          sellerId: i.product.sellerId,
          sellerName: i.product.sellerName,
        })),
      };

      const newOrder = await api.createOrder(orderPayload);
      setConfirmedOrder(newOrder);
      setStep(4);
      clearCart();
      onOrderPlaced(newOrder);

      try {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}

      notifyOrderStatusUpdate(
        newOrder.id,
        'placed',
        `Payment successful via ${paymentMethod.toUpperCase()}! Tracking number: ${newOrder.trackingNumber || 'BD-IN'}`
      );
      refreshNotifications();
    } catch (err: any) {
      showToast(err.message || 'Payment processing failed. Please try again.', 'error');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in text-xs text-slate-800 dark:text-slate-100">
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 transition-colors">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Checkout Process
            </span>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {step === 1 && '1. Delivery Address'}
              {step === 2 && '2. Review Items & Total'}
              {step === 3 && '3. Secure Payment Gateway'}
              {step === 4 && '4. Order Confirmation'}
            </h2>
          </div>
          {step !== 4 && (
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Step Indicator Progress Bar */}
        <div className="bg-slate-100 dark:bg-slate-800 h-1.5 w-full flex">
          <div
            className={`h-full bg-amber-500 transition-all duration-300 ${
              step === 1 ? 'w-1/4' : step === 2 ? 'w-2/4' : step === 3 ? 'w-3/4' : 'w-full'
            }`}
          />
        </div>

        {/* Body Content */}
        <div className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto">
          
          {/* STEP 1: ADDRESS */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  Select Delivery Address
                </h3>
                <button
                  onClick={() => setShowAddAddress(!showAddAddress)}
                  className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  {showAddAddress ? 'Cancel' : '+ Add New Address'}
                </button>
              </div>

              {/* Add New Address Form */}
              {showAddAddress && (
                <form onSubmit={handleAddNewAddress} className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                      <input
                        type="text"
                        value={newFullName}
                        onChange={(e) => setNewFullName(e.target.value)}
                        required
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
                      <input
                        type="text"
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        required
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Street Address / Flat / Building</label>
                    <input
                      type="text"
                      value={newStreet}
                      onChange={(e) => setNewStreet(e.target.value)}
                      placeholder="e.g. 104, Green Glen Layout, Bellandur"
                      required
                      className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">City</label>
                      <input
                        type="text"
                        value={newCity}
                        onChange={(e) => setNewCity(e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">State</label>
                      <input
                        type="text"
                        value={newState}
                        onChange={(e) => setNewState(e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">Pincode</label>
                      <input
                        type="text"
                        value={newPostalCode}
                        onChange={(e) => setNewPostalCode(e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2 rounded-lg cursor-pointer transition shadow-xs"
                  >
                    Save & Use Address
                  </button>
                </form>
              )}

              {/* Address Cards */}
              <div className="space-y-2.5">
                {addresses.map((addr) => {
                  const isSelected = selectedAddressId === addr.id;
                  return (
                    <div
                      key={addr.id}
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`p-3.5 rounded-xl border transition cursor-pointer ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 text-slate-900 dark:text-white shadow-2xs'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs">{addr.fullName}</span>
                          {addr.isDefault && (
                            <span className="text-[10px] bg-slate-200 dark:bg-slate-700 px-1.5 py-0.2 rounded font-semibold">
                              Default
                            </span>
                          )}
                        </div>
                        <input
                          type="radio"
                          name="selected_address"
                          checked={isSelected}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="text-amber-500 cursor-pointer"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Phone: {addr.phone}</p>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  onClick={() => setStep(2)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-xs transition"
                >
                  <span>Continue to Order Review</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: ORDER SUMMARY */}
          {step === 2 && (
            <div className="space-y-4">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                Review Items & Estimated Total
              </h3>

              <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
                {activeItems.map(({ product, quantity }) => (
                  <div key={product.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={product.images[0]} alt="" className="w-12 h-12 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 shrink-0" />
                      <div className="truncate">
                        <p className="font-bold text-slate-900 dark:text-white truncate max-w-[240px]">{product.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Qty: {quantity} • Sold by {product.sellerName}</p>
                      </div>
                    </div>
                    <span className="font-black text-slate-900 dark:text-white shrink-0">
                      ₹{(product.price * quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Discount</span>
                    <span>-₹{discount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>GST (5%)</span>
                  <span>₹{tax.toLocaleString('en-IN')}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between font-black text-sm text-slate-900 dark:text-white">
                  <span>Final Payable Amount</span>
                  <span className="text-amber-600 dark:text-amber-400">₹{total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="pt-3 flex justify-between">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Address</span>
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-xs transition"
                >
                  <span>Select Payment Method</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: ENHANCED PAYMENT OPTIONS */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                  Select Payment Gateway
                </h3>
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" /> 256-Bit SSL Protected
                </span>
              </div>

              {/* 4 Primary Payment Methods Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'upi' as PaymentMethod, label: 'UPI / QR', sub: 'Instant Zero Fee', icon: QrCode },
                  { id: 'card' as PaymentMethod, label: 'Cards', sub: 'Visa, RuPay, MC', icon: CreditCard },
                  { id: 'netbanking' as PaymentMethod, label: 'Net Banking', sub: '50+ Indian Banks', icon: Landmark },
                  { id: 'cod' as PaymentMethod, label: 'Pay on Delivery', sub: 'Cash / Doorstep QR', icon: Banknote },
                ].map((pm) => {
                  const Icon = pm.icon;
                  const isSelected = paymentMethod === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition cursor-pointer ${
                        isSelected
                          ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 font-bold text-amber-950 dark:text-amber-300 ring-2 ring-amber-500/20 shadow-xs'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${isSelected ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
                      <span className="text-xs font-bold leading-none">{pm.label}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">{pm.sub}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dedicated Payment Form Based on Selection */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                
                {/* 1. UPI & QR Code Mode */}
                {paymentMethod === 'upi' && (
                  <div className="space-y-3.5">
                    {/* Toggle: Scan QR vs Enter UPI ID */}
                    <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setUpiMode('qr')}
                        className={`flex-1 py-1.5 rounded-md font-bold text-[11px] transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          upiMode === 'qr'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <QrCode className="w-3.5 h-3.5 text-amber-500" />
                        <span>Scan Dynamic UPI QR</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setUpiMode('id')}
                        className={`flex-1 py-1.5 rounded-md font-bold text-[11px] transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          upiMode === 'id'
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5 text-amber-500" />
                        <span>Enter UPI ID / VPA</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 pb-1">
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Prefer a dedicated scan window?
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowUpiPaymentModal(true)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer shadow-2xs transition"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Open UPI Payment Modal</span>
                      </button>
                    </div>

                    {upiMode === 'qr' ? (
                      <UpiQrPayment
                        amount={total}
                        onPaymentSuccess={(details) => handlePlaceOrder(details)}
                      />
                    ) : (
                      <div className="space-y-2">
                        <label className="block font-bold text-slate-800 dark:text-slate-200">
                          Virtual Payment Address (UPI ID)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => {
                              setUpiId(e.target.value);
                              setIsUpiVerified(true);
                            }}
                            placeholder="username@okhdfcbank"
                            className="flex-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 font-mono text-xs focus:outline-hidden focus:border-amber-500 text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setIsUpiVerified(true);
                              showToast('UPI VPA Verified successfully', 'success');
                            }}
                            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] cursor-pointer flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verify</span>
                          </button>
                        </div>
                        {isUpiVerified && (
                          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                            <Check className="w-3 h-3" /> Verified Account: {user ? user.name : 'Rahul Sharma'} (HDFC Bank)
                          </p>
                        )}
                        {/* Quick Handle Chips */}
                        <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                          <span className="text-[10px] text-slate-400">Quick append:</span>
                          {['@okhdfcbank', '@okaxis', '@ybl', '@paytm', '@upi'].map((h) => (
                            <button
                              key={h}
                              type="button"
                              onClick={() => {
                                const base = upiId.split('@')[0] || 'username';
                                setUpiId(`${base}${h}`);
                                setIsUpiVerified(true);
                              }}
                              className="px-2 py-0.5 bg-white dark:bg-slate-700 hover:bg-slate-100 border border-slate-200 dark:border-slate-600 rounded text-[10px] font-mono cursor-pointer"
                            >
                              {h}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Credit & Debit Card Mode */}
                {paymentMethod === 'card' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        Card Information
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${cardBrand.color}`}>
                        {cardBrand.name} Network
                      </span>
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Card Number</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={cardNumber}
                          maxLength={19}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="4532 8920 1142 8821"
                          className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 font-mono text-xs text-slate-900 dark:text-white pl-8 focus:outline-hidden focus:border-amber-500"
                        />
                        <CreditCard className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Cardholder Name</label>
                        <input
                          type="text"
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value)}
                          className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-amber-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div>
                          <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">Expiry (MM/YY)</label>
                          <input
                            type="text"
                            value={cardExpiry}
                            maxLength={5}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 font-mono text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-amber-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-0.5">CVV</label>
                          <input
                            type="password"
                            value={cardCvv}
                            maxLength={4}
                            onChange={(e) => setCardCvv(e.target.value)}
                            className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 font-mono text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-amber-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <input
                        type="checkbox"
                        id="save_card"
                        checked={saveCard}
                        onChange={(e) => setSaveCard(e.target.checked)}
                        className="rounded text-amber-500 cursor-pointer"
                      />
                      <label htmlFor="save_card" className="cursor-pointer">
                        Save card securely as per RBI tokenization guidelines
                      </label>
                    </div>
                  </div>
                )}

                {/* 3. Net Banking Mode */}
                {paymentMethod === 'netbanking' && (
                  <div className="space-y-3">
                    <p className="font-bold text-slate-800 dark:text-slate-200">
                      Select Your Bank
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {POPULAR_BANKS.map((b) => {
                        const isSelected = selectedBank === b.code;
                        return (
                          <button
                            key={b.code}
                            type="button"
                            onClick={() => setSelectedBank(b.code)}
                            className={`p-2.5 rounded-lg border text-left flex items-center justify-between transition cursor-pointer ${
                              isSelected
                                ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 font-bold text-amber-950 dark:text-amber-200 ring-1 ring-amber-500'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                            }`}
                          >
                            <span className="text-xs truncate">{b.name}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="pt-1">
                      <label className="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">
                        Or select from all other banks:
                      </label>
                      <select
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                        className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg p-2 text-xs text-slate-900 dark:text-white cursor-pointer"
                      >
                        <option value="HDFC">HDFC Bank</option>
                        <option value="SBI">State Bank of India</option>
                        <option value="ICICI">ICICI Bank</option>
                        <option value="AXIS">Axis Bank</option>
                        <option value="KOTAK">Kotak Mahindra Bank</option>
                        <option value="PNB">Punjab National Bank</option>
                        <option value="BOB">Bank of Baroda</option>
                        <option value="CANARA">Canara Bank</option>
                        <option value="UNION">Union Bank of India</option>
                        <option value="INDUSIND">IndusInd Bank</option>
                        <option value="YES">Yes Bank</option>
                        <option value="IDFC">IDFC First Bank</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* 4. Cash on Delivery (COD) Mode */}
                {paymentMethod === 'cod' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                        <Banknote className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">Pay at Doorstep</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Cash or UPI QR upon receiving the shipment
                        </p>
                      </div>
                    </div>

                    <div className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1.5 leading-relaxed text-[11px] text-slate-600 dark:text-slate-300">
                      <p className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Verification Notice:
                      </p>
                      <p>
                        • Please keep exact cash of <strong>₹{total.toLocaleString('en-IN')}</strong> or scan the delivery executive's UPI QR code.
                      </p>
                      <p>
                        • An OTP will be sent to your phone <strong>{selectedAddress.phone}</strong> for delivery verification.
                      </p>
                    </div>
                  </div>
                )}

              </div>

              {/* Security & Buyer Protection Footer */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1 pt-1">
                <span className="flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-500" />
                  PCI-DSS Level 1 Certified
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-blue-500" />
                  100% Purchase Protection
                </span>
              </div>

              {/* Navigation & Confirmation Buttons */}
              <div className="pt-3 flex justify-between items-center border-t border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => setStep(2)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Review</span>
                </button>
                <button
                  onClick={() => {
                    if (paymentMethod === 'upi' && upiMode === 'qr') {
                      setShowUpiPaymentModal(true);
                    } else {
                      handlePlaceOrder();
                    }
                  }}
                  disabled={isPlacingOrder}
                  className="bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50 transition"
                >
                  {isPlacingOrder ? (
                    <span>Processing Payment...</span>
                  ) : (
                    <>
                      <span>
                        {paymentMethod === 'upi' && upiMode === 'qr'
                          ? `Open UPI QR & Pay ₹${total.toLocaleString('en-IN')}`
                          : `Pay ₹${total.toLocaleString('en-IN')} & Confirm`}
                      </span>
                      <Check className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: ORDER CONFIRMED */}
          {step === 4 && confirmedOrder && (
            <div className="text-center py-6 space-y-4 animate-fade-in">
              <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-sm">
                <PackageCheck className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Order Successfully Placed!
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Payment confirmed. Your purchase order has been recorded into the relational database.
                </p>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-left space-y-2 max-w-md mx-auto">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Order Reference:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{confirmedOrder.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Paid Total:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">₹{confirmedOrder.total.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Payment Mode:</span>
                  <span className="font-bold uppercase text-slate-800 dark:text-slate-200">{confirmedOrder.paymentMethod}</span>
                </div>
                {paymentTxnDetails?.upiTxnId && (
                  <div className="flex justify-between items-center bg-emerald-50/70 dark:bg-emerald-950/30 px-2 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
                    <span className="text-emerald-700 dark:text-emerald-300 font-medium text-[11px]">UPI Ref / App:</span>
                    <span className="font-mono font-bold text-emerald-800 dark:text-emerald-200 text-[11px]">
                      {paymentTxnDetails.upiTxnId} ({paymentTxnDetails.appUsed || 'UPI QR'})
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Estimated Delivery:</span>
                  <span className="font-bold text-amber-700 dark:text-amber-400">{confirmedOrder.estimatedDelivery}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-400">
                  <span className="font-bold">Shipping To:</span> {confirmedOrder.shippingAddress.street}, {confirmedOrder.shippingAddress.city}
                </div>
              </div>

              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-600 text-white dark:text-slate-950 font-bold text-xs rounded-xl transition cursor-pointer shadow-xs"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          )}

        </div>

      </div>

      <UpiPaymentModal
        isOpen={showUpiPaymentModal}
        amount={total}
        payerVpa={upiId}
        onClose={() => setShowUpiPaymentModal(false)}
        onPaymentSuccess={(details) => {
          setShowUpiPaymentModal(false);
          handlePlaceOrder(details);
        }}
      />
    </div>
  );
};
