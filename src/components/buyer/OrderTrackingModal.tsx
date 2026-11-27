import React, { useState } from 'react';
import { Order, OrderStatus } from '../../types';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { useNotification } from '../../context/NotificationContext';
import {
  CheckCircle2,
  Clock,
  Truck,
  Package,
  XCircle,
  X,
  AlertCircle,
  ShieldCheck,
  MapPin,
  Phone,
  Copy,
  Check,
  ExternalLink,
  RotateCcw,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  Zap,
  ArrowRight
} from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';

interface OrderTrackingModalProps {
  order: Order | null;
  onClose: () => void;
  onOrderUpdated?: (order: Order) => void;
}

const TIMELINE_STEPS: { status: OrderStatus; label: string; sub: string; icon: any }[] = [
  { status: 'placed', label: 'Order Placed', sub: 'Received & Logged', icon: Clock },
  { status: 'confirmed', label: 'Payment Confirmed', sub: 'Verified via Gateway', icon: CheckCircle2 },
  { status: 'packed', label: 'Packed at Hub', sub: 'QC Checked & Bagged', icon: Package },
  { status: 'shipped', label: 'In Transit', sub: 'BlueDart Express', icon: Truck },
  { status: 'out_for_delivery', label: 'Out for Delivery', sub: 'With Delivery Executive', icon: Truck },
  { status: 'delivered', label: 'Delivered', sub: 'Doorstep Drop', icon: CheckCircle2 },
];

const ORDER_FLOW_SEQUENCE: { status: OrderStatus; label: string; note: string }[] = [
  { status: 'placed', label: 'Placed', note: 'Order placed & payment verified' },
  { status: 'confirmed', label: 'Confirmed', note: 'Order confirmed and inventory locked' },
  { status: 'packed', label: 'Packed', note: 'Items QC inspected and packed at Bangalore Hub' },
  { status: 'shipped', label: 'Shipped', note: 'Dispatched via BlueDart Express Air (Hub: BLR-04)' },
  { status: 'out_for_delivery', label: 'Out for Delivery', note: 'Package assigned to delivery courier (Ramesh, +91 98765 43210)' },
  { status: 'delivered', label: 'Delivered', note: 'Package delivered safely to customer doorstep' },
];

const CANCELLATION_REASONS = [
  'Expected delivery date is taking too long',
  'Found a better price / discount elsewhere',
  'Ordered wrong item or quantity by mistake',
  'Need to change shipping address or contact info',
  'Changed my mind / No longer needed',
  'Payment or billing discrepancy',
];

export const OrderTrackingModal: React.FC<OrderTrackingModalProps> = ({
  order,
  onClose,
  onOrderUpdated,
}) => {
  const { showToast } = useToast();
  const { notifyOrderStatusUpdate, refreshNotifications } = useNotification();
  const [currentOrder, setCurrentOrder] = useState<Order | null>(order);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>(CANCELLATION_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>('');
  const [copiedTracking, setCopiedTracking] = useState(false);

  if (!currentOrder) return null;

  const currentStepIndex = TIMELINE_STEPS.findIndex((s) => s.status === currentOrder.status);
  const isCancelled = currentOrder.status === 'cancelled';
  const isDelivered = currentOrder.status === 'delivered';
  const canCancel = ['placed', 'confirmed', 'packed'].includes(currentOrder.status);

  // Next status for live dispatch simulation
  const nextStepIndex = currentStepIndex + 1;
  const nextStepObj = !isCancelled && nextStepIndex < ORDER_FLOW_SEQUENCE.length ? ORDER_FLOW_SEQUENCE[nextStepIndex] : null;

  const trackingAwb = currentOrder.trackingNumber || `BD${currentOrder.id.replace(/\D/g, '') || '902841'}IN`;
  const courierPartner = currentOrder.carrierName || 'BlueDart Express Air';
  const deliverySlot = currentOrder.deliverySlot || '2:00 PM – 6:00 PM';

  const handleCopyAwb = () => {
    try {
      navigator.clipboard.writeText(trackingAwb);
      setCopiedTracking(true);
      showToast('AWB Tracking number copied!', 'success');
      setTimeout(() => setCopiedTracking(false), 2000);
    } catch {
      showToast(`Tracking Number: ${trackingAwb}`, 'info');
    }
  };

  const handleAdvanceStatus = async () => {
    if (!nextStepObj) return;
    setIsUpdating(true);
    try {
      const updated = await api.updateOrderStatus(
        currentOrder.id,
        nextStepObj.status,
        nextStepObj.note
      );
      setCurrentOrder(updated);
      notifyOrderStatusUpdate(currentOrder.id, nextStepObj.status, nextStepObj.note);
      refreshNotifications();
      if (onOrderUpdated) onOrderUpdated(updated);
    } catch (err: any) {
      showToast(err.message || 'Failed to advance status', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmCancel = async () => {
    setIsUpdating(true);
    const finalReason = selectedReason === 'Other' && customReason ? customReason : selectedReason;

    try {
      const updated = await api.updateOrderStatus(
        currentOrder.id,
        'cancelled',
        `Cancelled by buyer: ${finalReason}`
      );
      setCurrentOrder(updated);
      setShowCancelModal(false);
      notifyOrderStatusUpdate(
        currentOrder.id,
        'cancelled',
        `Order cancelled by buyer: ${finalReason}. Refund of ₹${currentOrder.total.toLocaleString('en-IN')} initiated.`
      );
      refreshNotifications();
      if (onOrderUpdated) onOrderUpdated(updated);
    } catch (err: any) {
      showToast(err.message || 'Failed to cancel order', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fade-in text-slate-800 dark:text-slate-100 text-xs">
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 transition-colors max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono font-bold text-slate-900 dark:text-white text-base">
                #{currentOrder.id}
              </span>
              <StatusBadge status={currentOrder.status} size="sm" showDot />
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                ₹{currentOrder.total.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Placed on {new Date(currentOrder.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })} via {currentOrder.paymentMethod.toUpperCase()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          
          {/* 1. DELIVERY ETA & STATUS CARD (कब डिलीवर होगा / नहीं होगा) */}
          <div className={`p-4 rounded-2xl border transition-all ${
            isCancelled
              ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900'
              : isDelivered
              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
              : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 dark:text-slate-400 block mb-0.5">
                  {isCancelled ? 'Delivery Status' : isDelivered ? 'Delivery Completed' : 'Expected Delivery Window'}
                </span>
                
                {isCancelled ? (
                  <div>
                    <h3 className="text-base font-black text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
                      <XCircle className="w-4 h-4" />
                      Shipment Cancelled
                    </h3>
                    <p className="text-xs text-rose-600 dark:text-rose-300 mt-0.5">
                      This order will not be delivered. Return to inventory is complete.
                    </p>
                  </div>
                ) : isDelivered ? (
                  <div>
                    <h3 className="text-base font-black text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Delivered Safely
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Handed over to recipient with signature on {currentOrder.estimatedDelivery}.
                    </p>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      Arriving by {currentOrder.estimatedDelivery}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-medium">
                      Estimated time slot: <strong>{deliverySlot}</strong>
                    </p>
                  </div>
                )}
              </div>

              {/* On-Time Delivery Guarantee Badge */}
              <div className="shrink-0">
                {isCancelled ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 text-[11px] font-bold border border-rose-200 dark:border-rose-800 shadow-2xs">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Refund Processed (₹{currentOrder.total})
                  </span>
                ) : isDelivered ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    7-Day Easy Returns Eligible
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800 shadow-2xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    On-Schedule Express Delivery
                  </span>
                )}
              </div>
            </div>

            {/* Courier & AWB Bar */}
            <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">Carrier:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{courierPartner}</span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="text-slate-500 dark:text-slate-400">AWB:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{trackingAwb}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyAwb}
                className="flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                {copiedTracking ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedTracking ? 'Copied' : 'Copy Tracking ID'}</span>
              </button>
            </div>
          </div>

          {/* 2. CANCELLATION NOTICE IF CANCELLED */}
          {isCancelled && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900 text-xs space-y-2">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Cancellation & Refund Breakdown:</span>
              </div>
              <p className="text-rose-700 dark:text-rose-300">
                Reason: <strong>{currentOrder.cancellationReason || 'Order cancelled by buyer request.'}</strong>
              </p>
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-rose-200/80 dark:border-rose-900 flex justify-between items-center text-[11px]">
                <span className="text-slate-500">Refund Amount:</span>
                <span className="font-black text-emerald-600 dark:text-emerald-400 text-xs">
                  ₹{currentOrder.total.toLocaleString('en-IN')} (Full Refund)
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Refund has been automatically re-credited to your {currentOrder.paymentMethod.toUpperCase()} source account.
              </p>
            </div>
          )}

          {/* 3. VISUAL TRACKING PIPELINE MILESTONES */}
          {!isCancelled && (
            <div>
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    Live Dispatch Pipeline
                  </h4>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live Sync
                  </span>
                </div>

                {nextStepObj && (
                  <button
                    type="button"
                    onClick={handleAdvanceStatus}
                    disabled={isUpdating}
                    className="px-2.5 py-1 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-lg shadow-xs flex items-center gap-1.5 text-[11px] cursor-pointer transition disabled:opacity-50"
                    title={`Click to simulate order moving to ${nextStepObj.label}`}
                  >
                    <Zap className="w-3 h-3 fill-current" />
                    <span>Advance to: {nextStepObj.label}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center">
                {TIMELINE_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const isDone = currentStepIndex >= idx;
                  const isCurrent = currentStepIndex === idx;

                  return (
                    <div
                      key={step.status}
                      className={`p-2.5 rounded-xl border flex flex-col items-center justify-between transition ${
                        isCurrent
                          ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 ring-2 ring-amber-500/30'
                          : isDone
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 opacity-50'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 shadow-2xs ${
                          isDone
                            ? 'bg-emerald-600 text-white font-bold'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className={`text-[10px] font-bold block leading-tight ${
                        isDone ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                      }`}>
                        {step.label}
                      </span>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-0.5 line-clamp-1">
                        {step.sub}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. SHIPMENT ACTIVITY LOG */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
            <h5 className="font-bold text-slate-900 dark:text-white mb-3 flex items-center justify-between">
              <span>Logistics Status History</span>
              <span className="text-[10px] font-mono text-slate-400">Hub: BLR-04</span>
            </h5>
            <div className="space-y-3 relative pl-3 border-l-2 border-slate-200 dark:border-slate-700 ml-1">
              {currentOrder.statusHistory.map((entry, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-[19px] top-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-white dark:ring-slate-900" />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-extrabold text-slate-900 dark:text-white text-[11px] uppercase tracking-wide">
                        {entry.status.replace(/_/g, ' ')}
                      </p>
                      {entry.note && (
                        <p className="text-slate-600 dark:text-slate-300 text-[11px] mt-0.5">
                          {entry.note}
                        </p>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                      {new Date(entry.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5. SHIPPING DESTINATION & ITEMS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Delivery Address */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-amber-500" />
                Delivery Address
              </span>
              <p className="font-bold text-slate-900 dark:text-white text-xs">
                {currentOrder.shippingAddress.fullName}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentOrder.shippingAddress.street}, {currentOrder.shippingAddress.city}, {currentOrder.shippingAddress.state} - {currentOrder.shippingAddress.postalCode}
              </p>
              <p className="text-[10px] text-slate-500 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" />
                Phone: {currentOrder.shippingAddress.phone}
              </p>
            </div>

            {/* Package Contents */}
            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Package className="w-3 h-3 text-amber-500" />
                Package Items ({currentOrder.items.length})
              </span>
              <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                {currentOrder.items.map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-2 truncate">
                      <img src={it.image} alt="" className="w-6 h-6 rounded object-cover bg-slate-100 shrink-0" />
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
                        {it.name} (x{it.quantity})
                      </span>
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white shrink-0">
                      ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 6. BOTTOM ACTION BUTTONS: CANCEL ORDER OPTION (कैंसिल करने का ऑप्शन) */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Need help? Contact support 24x7</span>
            </div>

            {canCancel && (
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                disabled={isUpdating}
                className="px-4 py-2 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-xl font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel This Order</span>
              </button>
            )}
          </div>

        </div>

        {/* CANCELLATION REASON CONFIRMATION MODAL */}
        {showCancelModal && (
          <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-5 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-rose-600">
                  <XCircle className="w-5 h-5" />
                  <h3 className="font-black text-slate-900 dark:text-white text-sm">
                    Cancel Order #{currentOrder.id}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <p className="text-xs text-slate-600 dark:text-slate-300 font-bold mb-2">
                  Please select a reason for cancellation:
                </p>
                <div className="space-y-1.5">
                  {CANCELLATION_REASONS.map((reason) => (
                    <label
                      key={reason}
                      className={`flex items-center gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition ${
                        selectedReason === reason
                          ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/30 text-slate-900 dark:text-white font-semibold'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancel_reason"
                        checked={selectedReason === reason}
                        onChange={() => setSelectedReason(reason)}
                        className="text-amber-500 cursor-pointer"
                      />
                      <span>{reason}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Refund Notice Box */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                  <span>Refund Amount:</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    ₹{currentOrder.total.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500">
                  Full 100% refund will be reversed immediately back to your {currentOrder.paymentMethod.toUpperCase()} payment mode.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition"
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  disabled={isUpdating}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isUpdating ? 'Cancelling...' : 'Confirm & Cancel Order'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
