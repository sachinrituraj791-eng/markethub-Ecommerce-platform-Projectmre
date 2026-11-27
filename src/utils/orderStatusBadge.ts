import { CheckCircle2, Clock, Package, Truck, XCircle, RotateCcw, AlertCircle, LucideIcon } from 'lucide-react';

export type NormalizedOrderStatus = 
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | 'unknown';

export interface OrderStatusConfig {
  key: NormalizedOrderStatus;
  label: string;
  description: string;
  icon: LucideIcon;
  dotColor: string;
  badgeSubtle: string;
  badgeSolid: string;
  badgeOutline: string;
  pulseDot: boolean;
}

export function normalizeOrderStatus(rawStatus: string | null | undefined): NormalizedOrderStatus {
  if (!rawStatus) return 'unknown';
  const s = rawStatus.trim().toLowerCase().replace(/[\s-]+/g, '_');

  if (s === 'pending' || s === 'placed' || s === 'order_placed' || s === 'awaiting_payment') {
    return 'pending';
  }
  if (s === 'confirmed' || s === 'accepted' || s === 'approved') {
    return 'confirmed';
  }
  if (s === 'packed' || s === 'processing' || s === 'in_progress') {
    return 'packed';
  }
  if (s === 'shipped' || s === 'dispatched' || s === 'in_transit') {
    return 'shipped';
  }
  if (s === 'out_for_delivery') {
    return 'out_for_delivery';
  }
  if (s === 'delivered' || s === 'completed' || s === 'fulfilled') {
    return 'delivered';
  }
  if (s === 'cancelled' || s === 'canceled' || s === 'rejected' || s === 'failed') {
    return 'cancelled';
  }
  if (s === 'returned' || s === 'refunded') {
    return 'returned';
  }

  return 'unknown';
}

export const ORDER_STATUS_REGISTRY: Record<NormalizedOrderStatus, OrderStatusConfig> = {
  pending: {
    key: 'pending',
    label: 'Pending',
    description: 'Order placed, awaiting processing or confirmation',
    icon: Clock,
    dotColor: 'bg-amber-500',
    badgeSubtle: 'bg-amber-50 text-amber-900 border-amber-300/80 shadow-2xs',
    badgeSolid: 'bg-amber-500 text-slate-950 font-black shadow-xs',
    badgeOutline: 'bg-transparent text-amber-800 border-amber-400',
    pulseDot: true,
  },
  confirmed: {
    key: 'confirmed',
    label: 'Confirmed',
    description: 'Seller confirmed order and reserved inventory',
    icon: Package,
    dotColor: 'bg-sky-500',
    badgeSubtle: 'bg-sky-50 text-sky-900 border-sky-300/80 shadow-2xs',
    badgeSolid: 'bg-sky-600 text-white shadow-xs',
    badgeOutline: 'bg-transparent text-sky-700 border-sky-400',
    pulseDot: false,
  },
  packed: {
    key: 'packed',
    label: 'Packed',
    description: 'Item securely packed and queued for courier pickup',
    icon: Package,
    dotColor: 'bg-indigo-500',
    badgeSubtle: 'bg-indigo-50 text-indigo-900 border-indigo-300/80 shadow-2xs',
    badgeSolid: 'bg-indigo-600 text-white shadow-xs',
    badgeOutline: 'bg-transparent text-indigo-700 border-indigo-400',
    pulseDot: false,
  },
  shipped: {
    key: 'shipped',
    label: 'Shipped',
    description: 'Package in active transit with express logistics',
    icon: Truck,
    dotColor: 'bg-blue-600',
    badgeSubtle: 'bg-blue-50 text-blue-900 border-blue-300/80 shadow-2xs',
    badgeSolid: 'bg-blue-600 text-white shadow-xs',
    badgeOutline: 'bg-transparent text-blue-800 border-blue-400',
    pulseDot: true,
  },
  out_for_delivery: {
    key: 'out_for_delivery',
    label: 'Out for Delivery',
    description: 'Courier agent has out for delivery to doorstep',
    icon: Truck,
    dotColor: 'bg-purple-600',
    badgeSubtle: 'bg-purple-50 text-purple-900 border-purple-300/80 shadow-2xs',
    badgeSolid: 'bg-purple-600 text-white shadow-xs',
    badgeOutline: 'bg-transparent text-purple-800 border-purple-400',
    pulseDot: true,
  },
  delivered: {
    key: 'delivered',
    label: 'Delivered',
    description: 'Order successfully delivered to customer',
    icon: CheckCircle2,
    dotColor: 'bg-emerald-500',
    badgeSubtle: 'bg-emerald-50 text-emerald-900 border-emerald-300/80 shadow-2xs',
    badgeSolid: 'bg-emerald-600 text-white shadow-xs',
    badgeOutline: 'bg-transparent text-emerald-800 border-emerald-400',
    pulseDot: false,
  },
  cancelled: {
    key: 'cancelled',
    label: 'Cancelled',
    description: 'Order cancelled, transaction refunded if paid',
    icon: XCircle,
    dotColor: 'bg-rose-500',
    badgeSubtle: 'bg-rose-50 text-rose-900 border-rose-300/80 shadow-2xs',
    badgeSolid: 'bg-rose-600 text-white shadow-xs',
    badgeOutline: 'bg-transparent text-rose-700 border-rose-400',
    pulseDot: false,
  },
  returned: {
    key: 'returned',
    label: 'Returned',
    description: 'Item returned and processed by vendor',
    icon: RotateCcw,
    dotColor: 'bg-slate-500',
    badgeSubtle: 'bg-slate-100 text-slate-900 border-slate-300 shadow-2xs',
    badgeSolid: 'bg-slate-700 text-white shadow-xs',
    badgeOutline: 'bg-transparent text-slate-700 border-slate-400',
    pulseDot: false,
  },
  unknown: {
    key: 'unknown',
    label: 'Unknown',
    description: 'Status unavailable',
    icon: AlertCircle,
    dotColor: 'bg-slate-400',
    badgeSubtle: 'bg-slate-50 text-slate-700 border-slate-200',
    badgeSolid: 'bg-slate-600 text-white',
    badgeOutline: 'bg-transparent text-slate-600 border-slate-300',
    pulseDot: false,
  },
};

/**
 * Returns configuration metadata for any order status string
 */
export function getOrderStatusConfig(status: string | null | undefined): OrderStatusConfig {
  const normalized = normalizeOrderStatus(status);
  return ORDER_STATUS_REGISTRY[normalized];
}

/**
 * CSS Helper Utility: Generates className for mapping order status to color-coded badge
 */
export function getOrderStatusBadgeClass(
  status: string | null | undefined,
  variant: 'subtle' | 'solid' | 'outline' = 'subtle'
): string {
  const config = getOrderStatusConfig(status);
  if (variant === 'solid') return config.badgeSolid;
  if (variant === 'outline') return config.badgeOutline;
  return config.badgeSubtle;
}

/**
 * CSS Helper Utility: Generates color class for order status dot
 */
export function getOrderStatusDotClass(status: string | null | undefined): string {
  const config = getOrderStatusConfig(status);
  return config.dotColor;
}
