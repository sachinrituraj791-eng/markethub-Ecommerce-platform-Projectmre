import React, { useState, useEffect, useMemo } from 'react';
import { Order } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { normalizeOrderStatus } from '../../utils/orderStatusBadge';
import { StatusBadge } from '../ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  Package, X, ChevronRight, Calendar, Search, RotateCcw,
  Clock, Truck, CheckCircle2, XCircle, SlidersHorizontal, ArrowUpDown,
  ShieldCheck, AlertTriangle
} from 'lucide-react';

interface OrderHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrackOrder: (order: Order) => void;
}

type StatusFilterType = 'all' | 'pending' | 'shipped' | 'delivered' | 'cancelled';

const CANCELLATION_REASONS = [
  'Expected delivery date is taking too long',
  'Found a better price / discount elsewhere',
  'Ordered wrong item or quantity by mistake',
  'Need to change shipping address or contact info',
  'Changed my mind / No longer needed',
];

export const OrderHistoryModal: React.FC<OrderHistoryModalProps> = ({
  isOpen,
  onClose,
  onTrackOrder,
}) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Filters state
  const [selectedStatus, setSelectedStatus] = useState<StatusFilterType>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showDatePicker, setShowDatePicker] = useState<boolean>(false);
  const [datePreset, setDatePreset] = useState<string>('all');

  // Cancellation state
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState<string>(CANCELLATION_REASONS[0]);
  const [isCancelling, setIsCancelling] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      loadOrders();
    }
  }, [isOpen, user?.id]);

  const loadOrders = async () => {
    setIsLoading(true);
    try {
      const data = await api.getOrders({ buyerId: user?.id || 'buyer_rahul' });
      setOrders(data);
    } catch {
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExecuteCancel = async () => {
    if (!orderToCancel) return;
    setIsCancelling(true);
    try {
      await api.updateOrderStatus(orderToCancel.id, 'cancelled', `Cancelled by buyer: ${cancelReason}`);
      showToast(`Order #${orderToCancel.id} has been cancelled. Full refund initiated.`, 'info', 'Order Cancelled');
      setOrderToCancel(null);
      await loadOrders();
    } catch (err: any) {
      showToast(err.message || 'Failed to cancel order', 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  // Status mapping count helper
  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilterType, number> = {
      all: orders.length,
      pending: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };

    orders.forEach((o) => {
      const norm = normalizeOrderStatus(o.status);
      if (norm === 'pending' || norm === 'confirmed' || norm === 'packed') {
        counts.pending += 1;
      } else if (norm === 'shipped' || norm === 'out_for_delivery') {
        counts.shipped += 1;
      } else if (norm === 'delivered') {
        counts.delivered += 1;
      } else if (norm === 'cancelled' || norm === 'returned') {
        counts.cancelled += 1;
      }
    });

    return counts;
  }, [orders]);

  // Apply Quick Date Preset
  const handleSelectPreset = (preset: '30days' | '6months' | 'year' | 'all') => {
    setDatePreset(preset);
    const now = new Date();

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
      return;
    }

    const endStr = now.toISOString().split('T')[0];
    setEndDate(endStr);

    if (preset === '30days') {
      const past = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      setStartDate(past.toISOString().split('T')[0]);
    } else if (preset === '6months') {
      const past = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
      setStartDate(past.toISOString().split('T')[0]);
    } else if (preset === 'year') {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      setStartDate(startOfYear.toISOString().split('T')[0]);
    }
  };

  const handleResetFilters = () => {
    setSelectedStatus('all');
    setStartDate('');
    setEndDate('');
    setDatePreset('all');
    setSearchQuery('');
  };

  // Filter orders according to status, date range, and search
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      // 1. Status Filter
      if (selectedStatus !== 'all') {
        const norm = normalizeOrderStatus(o.status);
        if (selectedStatus === 'pending') {
          if (!['pending', 'confirmed', 'packed'].includes(norm)) return false;
        } else if (selectedStatus === 'shipped') {
          if (!['shipped', 'out_for_delivery'].includes(norm)) return false;
        } else if (selectedStatus === 'delivered') {
          if (norm !== 'delivered') return false;
        } else if (selectedStatus === 'cancelled') {
          if (!['cancelled', 'returned'].includes(norm)) return false;
        }
      }

      // 2. Date Range Filter
      const orderDate = new Date(o.createdAt);
      if (startDate) {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (orderDate < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (orderDate > end) return false;
      }

      // 3. Search Query (order ID, item names, seller)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesId = o.id.toLowerCase().includes(q);
        const matchesItems = o.items.some(
          (it) => it.name.toLowerCase().includes(q) || it.sellerName.toLowerCase().includes(q)
        );
        if (!matchesId && !matchesItems) return false;
      }

      return true;
    });
  }, [orders, selectedStatus, startDate, endDate, searchQuery]);

  const hasActiveFilters = selectedStatus !== 'all' || startDate !== '' || endDate !== '' || searchQuery.trim() !== '';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="relative bg-white rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden border border-slate-200 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 border border-amber-500/20">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-slate-900 text-base leading-tight">
                My Orders & Purchase History
              </h2>
              <p className="text-[11px] text-slate-500">
                Track, filter, and review all previous purchases
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Controls Bar */}
        <div className="px-5 py-3.5 bg-white border-b border-slate-200 space-y-3">
          
          {/* Top Row: Search + Date Toggle */}
          <div className="flex flex-col sm:flex-row gap-2.5 justify-between items-stretch sm:items-center">
            {/* Search Input */}
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search by Order ID, product or vendor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-amber-500 focus:bg-white transition"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Date Range Picker Toggle Button */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDatePicker(!showDatePicker)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  startDate || endDate || showDatePicker
                    ? 'bg-amber-50 text-amber-900 border-amber-300 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  {startDate && endDate
                    ? `${startDate.slice(5)} to ${endDate.slice(5)}`
                    : 'Date Range'}
                </span>
                {(startDate || endDate) && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 ml-0.5" />
                )}
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition flex items-center gap-1 cursor-pointer"
                  title="Reset all filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Date Picker Drawer (expandable) */}
          {showDatePicker && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2.5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-800 text-[11px] flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-500" />
                  Filter by Purchase Date:
                </span>
                {/* Quick Presets */}
                <div className="flex items-center gap-1">
                  {[
                    { id: 'all', label: 'All Time' },
                    { id: '30days', label: 'Last 30 Days' },
                    { id: '6months', label: 'Last 6 Months' },
                    { id: 'year', label: '2026' },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(p.id as any)}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer ${
                        datePreset === p.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Start and End Date Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex items-center gap-2 bg-white p-1.5 rounded-lg border border-slate-300">
                  <span className="text-[10px] font-bold text-slate-500 uppercase min-w-10">From:</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setDatePreset('custom');
                    }}
                    className="w-full text-xs text-slate-800 bg-transparent focus:outline-hidden"
                  />
                </div>
                <div className="flex items-center gap-2 bg-white p-1.5 rounded-lg border border-slate-300">
                  <span className="text-[10px] font-bold text-slate-500 uppercase min-w-10">To:</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setDatePreset('custom');
                    }}
                    className="w-full text-xs text-slate-800 bg-transparent focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Status Filter Chips Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">
              Status:
            </span>

            {/* Chip: All */}
            <button
              onClick={() => setSelectedStatus('all')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                selectedStatus === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              <span>All</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                selectedStatus === 'all' ? 'bg-slate-800 text-slate-200' : 'bg-slate-200 text-slate-600'
              }`}>
                {statusCounts.all}
              </span>
            </button>

            {/* Chip: Pending */}
            <button
              onClick={() => setSelectedStatus('pending')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                selectedStatus === 'pending'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-xs ring-2 ring-amber-300'
                  : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>Pending</span>
              <span className="text-[10px] bg-amber-200/80 px-1.5 py-0.2 rounded-full text-amber-950">
                {statusCounts.pending}
              </span>
            </button>

            {/* Chip: Shipped */}
            <button
              onClick={() => setSelectedStatus('shipped')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                selectedStatus === 'shipped'
                  ? 'bg-blue-600 text-white font-black shadow-xs ring-2 ring-blue-300'
                  : 'bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100'
              }`}
            >
              <Truck className="w-3 h-3" />
              <span>Shipped</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                selectedStatus === 'shipped' ? 'bg-blue-700 text-blue-100' : 'bg-blue-200/80 text-blue-950'
              }`}>
                {statusCounts.shipped}
              </span>
            </button>

            {/* Chip: Delivered */}
            <button
              onClick={() => setSelectedStatus('delivered')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                selectedStatus === 'delivered'
                  ? 'bg-emerald-600 text-white font-black shadow-xs ring-2 ring-emerald-300'
                  : 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>Delivered</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                selectedStatus === 'delivered' ? 'bg-emerald-700 text-emerald-100' : 'bg-emerald-200/80 text-emerald-950'
              }`}>
                {statusCounts.delivered}
              </span>
            </button>

            {/* Chip: Cancelled */}
            <button
              onClick={() => setSelectedStatus('cancelled')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                selectedStatus === 'cancelled'
                  ? 'bg-rose-600 text-white font-black shadow-xs ring-2 ring-rose-300'
                  : 'bg-rose-50 text-rose-900 border border-rose-200 hover:bg-rose-100'
              }`}
            >
              <XCircle className="w-3 h-3" />
              <span>Cancelled</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                selectedStatus === 'cancelled' ? 'bg-rose-700 text-rose-100' : 'bg-rose-200/80 text-rose-950'
              }`}>
                {statusCounts.cancelled}
              </span>
            </button>
          </div>

        </div>

        {/* Results Counter & Active Criteria */}
        {hasActiveFilters && (
          <div className="px-5 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{filteredOrders.length}</strong> of{' '}
              <strong className="text-slate-800">{orders.length}</strong> orders
            </span>
            <button
              onClick={handleResetFilters}
              className="text-amber-700 hover:text-amber-800 font-semibold cursor-pointer underline"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* Orders List */}
        <div className="p-5 overflow-y-auto space-y-3.5 flex-1">
          {isLoading ? (
            <div className="py-16 text-center text-xs text-slate-400">Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-16 text-center">
              <Package className="w-12 h-12 text-slate-300 mx-auto mb-2.5" />
              <p className="font-bold text-slate-800 text-sm">No matching orders found</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {hasActiveFilters
                  ? 'No purchases match your status, date, or search criteria. Try loosening the filter parameters.'
                  : 'When you make a purchase, it will appear here.'}
              </p>
              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="mt-4 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Reset All Filters
                </button>
              )}
            </div>
          ) : (
            filteredOrders.map((o) => (
              <div
                key={o.id}
                className="bg-white rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition shadow-2xs text-xs space-y-3"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 text-sm">#{o.id}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500">
                      {new Date(o.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <StatusBadge status={o.status} size="sm" showDot />
                    <span className="font-black text-sm text-slate-900">
                      ₹{o.total.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                {/* Items preview */}
                <div className="space-y-2">
                  {o.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={it.image}
                          alt=""
                          className="w-10 h-10 rounded-md object-cover bg-slate-100 border border-slate-100 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-slate-900 truncate max-w-[280px] sm:max-w-md">
                            {it.name}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Qty: {it.quantity} • Sold by {it.sellerName}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold text-slate-800">
                        ₹{(it.price * it.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Delivery Information Banner */}
                <div className={`p-2.5 rounded-lg border text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                  o.status === 'cancelled'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : o.status === 'delivered'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50/70 border-amber-200 text-amber-950'
                }`}>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {o.status === 'cancelled' ? (
                      <>
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span className="font-bold">Cancelled:</span>
                        <span>{o.cancellationReason || 'Cancelled by buyer'}</span>
                        <span className="text-slate-400">•</span>
                        <span className="font-bold text-emerald-700">Refund of ₹{o.total.toLocaleString('en-IN')} Processed</span>
                      </>
                    ) : o.status === 'delivered' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-bold">Delivered:</span>
                        <span>Package delivered on {o.estimatedDelivery}</span>
                      </>
                    ) : (
                      <>
                        <Truck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="font-bold">Expected Delivery:</span>
                        <span>{o.estimatedDelivery} (2:00 PM – 6:00 PM)</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-500">Carrier: BlueDart (AWB: BD{o.id.replace(/\D/g, '') || '90284'}IN)</span>
                      </>
                    )}
                  </div>

                  {o.status !== 'cancelled' && (
                    <span className="inline-flex items-center gap-1 font-bold text-[10px] text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      Guaranteed Delivery
                    </span>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {['placed', 'confirmed', 'packed'].includes(o.status) && (
                      <button
                        type="button"
                        onClick={() => setOrderToCancel(o)}
                        className="px-3 py-1.5 border border-rose-300 text-rose-600 hover:bg-rose-50 font-bold text-xs rounded-lg transition cursor-pointer flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel Order</span>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      onClose();
                      onTrackOrder(o);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition cursor-pointer shadow-2xs"
                  >
                    <span>Track & Delivery Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Cancellation Confirmation Modal */}
        {orderToCancel && (
          <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in text-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 border border-slate-200 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-rose-600">
                  <XCircle className="w-5 h-5" />
                  <h3 className="font-black text-slate-900 text-sm">
                    Cancel Order #{orderToCancel.id}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOrderToCancel(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <p className="text-xs text-slate-600 font-bold mb-2">
                  Please select why you want to cancel:
                </p>
                <div className="space-y-1.5">
                  {CANCELLATION_REASONS.map((r) => (
                    <label
                      key={r}
                      className={`flex items-center gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition ${
                        cancelReason === r
                          ? 'border-amber-500 bg-amber-50 text-slate-900 font-semibold'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="history_cancel_reason"
                        checked={cancelReason === r}
                        onChange={() => setCancelReason(r)}
                        className="text-amber-500 cursor-pointer"
                      />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>Refund Amount:</span>
                  <span className="text-emerald-600 font-black">
                    ₹{orderToCancel.total.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500">
                  Full 100% refund will be reversed immediately back to your {orderToCancel.paymentMethod.toUpperCase()} source account.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOrderToCancel(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition"
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  onClick={handleExecuteCancel}
                  disabled={isCancelling}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {isCancelling ? 'Cancelling...' : 'Confirm & Cancel Order'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
