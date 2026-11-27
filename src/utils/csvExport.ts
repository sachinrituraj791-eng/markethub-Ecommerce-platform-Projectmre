import { Order, OrderStatus } from '../types';

export interface ExportFilterOptions {
  statusFilter?: string; // 'all' | 'pending' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled'
  dateRange?: string; // 'all' | '7d' | '14d' | '30d' | 'this_month'
  format?: 'itemized' | 'summary';
}

export interface ExportResult {
  filename: string;
  orderCount: number;
  itemsCount: number;
  totalRevenue: number;
}

/**
 * Escapes a cell value for CSV format:
 * - Sanitizes CSV formula injection attempts (=, +, -, @)
 * - Escapes existing double quotes
 * - Wraps in double quotes
 */
function escapeCsvValue(val: unknown): string {
  if (val === null || val === undefined) {
    return '""';
  }
  let str = String(val).trim();

  // Prevent formula injection in Excel / Google Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Filters orders based on seller ID and optional status/date filters
 */
export function filterOrdersForExport(
  orders: Order[],
  sellerId: string,
  options?: ExportFilterOptions
): { filteredOrders: Order[]; totalVendorItemsCount: number; totalRevenue: number } {
  const status = options?.statusFilter || 'all';
  const dateRange = options?.dateRange || 'all';

  const now = new Date();
  let minDate: Date | null = null;

  if (dateRange === '7d') {
    minDate = new Date();
    minDate.setDate(now.getDate() - 7);
  } else if (dateRange === '14d') {
    minDate = new Date();
    minDate.setDate(now.getDate() - 14);
  } else if (dateRange === '30d') {
    minDate = new Date();
    minDate.setDate(now.getDate() - 30);
  } else if (dateRange === 'this_month') {
    minDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  const filteredOrders = orders.filter((order) => {
    // Only orders containing items from this seller
    const sellerItems = order.items.filter((item) => item.sellerId === sellerId);
    if (sellerItems.length === 0) return false;

    // Status filter
    if (status !== 'all') {
      if (status === 'pending') {
        if (!['placed', 'confirmed', 'packed'].includes(order.status)) return false;
      } else if (status === 'shipped') {
        if (!['shipped', 'out_for_delivery'].includes(order.status)) return false;
      } else if (order.status !== status) {
        return false;
      }
    }

    // Date range filter
    if (minDate) {
      const orderDate = new Date(order.createdAt);
      if (orderDate < minDate) return false;
    }

    return true;
  });

  let totalVendorItemsCount = 0;
  let totalRevenue = 0;

  filteredOrders.forEach((o) => {
    const sellerItems = o.items.filter((item) => item.sellerId === sellerId);
    sellerItems.forEach((it) => {
      totalVendorItemsCount += it.quantity;
      totalRevenue += it.price * it.quantity;
    });
  });

  return { filteredOrders, totalVendorItemsCount, totalRevenue };
}

/**
 * Converts seller orders to a CSV string.
 * Supports 'itemized' (line-by-line for fulfillment) or 'summary' (one row per order).
 */
export function generateOrdersCSV(
  orders: Order[],
  sellerId: string,
  options?: ExportFilterOptions
): string {
  const format = options?.format || 'itemized';
  const { filteredOrders } = filterOrdersForExport(orders, sellerId, options);

  if (format === 'itemized') {
    const headers = [
      'Order ID',
      'Order Date',
      'Status',
      'Buyer Name',
      'Buyer Email',
      'Buyer Phone',
      'Shipping Street',
      'Shipping City',
      'Shipping State',
      'Postal Code',
      'Payment Method',
      'Product ID',
      'Product Name',
      'Quantity',
      'Unit Price (INR)',
      'Line Total (INR)',
      'Seller Order Subtotal (INR)',
      'Estimated Delivery',
    ];

    const rows: string[] = [headers.map(escapeCsvValue).join(',')];

    filteredOrders.forEach((order) => {
      const sellerItems = order.items.filter((it) => it.sellerId === sellerId);
      const sellerOrderSubtotal = sellerItems.reduce((acc, it) => acc + it.price * it.quantity, 0);

      const formattedDate = order.createdAt
        ? new Date(order.createdAt).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'N/A';

      sellerItems.forEach((item) => {
        const lineTotal = item.price * item.quantity;
        const row = [
          order.id,
          formattedDate,
          order.status.toUpperCase(),
          order.buyerName || 'Customer',
          order.buyerEmail || 'N/A',
          order.shippingAddress?.phone || 'N/A',
          order.shippingAddress?.street || 'N/A',
          order.shippingAddress?.city || 'N/A',
          order.shippingAddress?.state || 'N/A',
          order.shippingAddress?.postalCode || 'N/A',
          order.paymentMethod?.toUpperCase() || 'PREPAID',
          item.productId,
          item.name,
          item.quantity,
          item.price,
          lineTotal,
          sellerOrderSubtotal,
          order.estimatedDelivery || 'N/A',
        ];
        rows.push(row.map(escapeCsvValue).join(','));
      });
    });

    return rows.join('\r\n');
  }

  // Summary format
  const headers = [
    'Order ID',
    'Order Date',
    'Status',
    'Buyer Name',
    'Buyer Email',
    'Buyer Phone',
    'Destination City',
    'Destination State',
    'PIN Code',
    'Payment Method',
    'Ordered Items Summary',
    'Total Units Sold',
    'Seller Revenue (INR)',
    'Estimated Delivery',
  ];

  const rows: string[] = [headers.map(escapeCsvValue).join(',')];

  filteredOrders.forEach((order) => {
    const sellerItems = order.items.filter((it) => it.sellerId === sellerId);
    const sellerOrderSubtotal = sellerItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
    const totalUnits = sellerItems.reduce((acc, it) => acc + it.quantity, 0);
    const itemsSummary = sellerItems.map((it) => `${it.name} (x${it.quantity})`).join('; ');

    const formattedDate = order.createdAt
      ? new Date(order.createdAt).toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : 'N/A';

    const row = [
      order.id,
      formattedDate,
      order.status.toUpperCase(),
      order.buyerName || 'Customer',
      order.buyerEmail || 'N/A',
      order.shippingAddress?.phone || 'N/A',
      order.shippingAddress?.city || 'N/A',
      order.shippingAddress?.state || 'N/A',
      order.shippingAddress?.postalCode || 'N/A',
      order.paymentMethod?.toUpperCase() || 'PREPAID',
      itemsSummary,
      totalUnits,
      sellerOrderSubtotal,
      order.estimatedDelivery || 'N/A',
    ];
    rows.push(row.map(escapeCsvValue).join(','));
  });

  return rows.join('\r\n');
}

/**
 * Triggers a browser download of the generated CSV file.
 * Automatically adds the UTF-8 Byte Order Mark (BOM) so Excel and spreadsheet apps
 * properly render Indian currency symbols, accents, and characters.
 */
export function downloadOrdersCSV(
  orders: Order[],
  sellerId: string,
  options?: ExportFilterOptions & { customFilename?: string }
): ExportResult {
  const { filteredOrders, totalVendorItemsCount, totalRevenue } = filterOrdersForExport(
    orders,
    sellerId,
    options
  );

  const csvContent = generateOrdersCSV(orders, sellerId, options);

  // Prepend UTF-8 BOM (\uFEFF)
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const timestamp = new Date().toISOString().split('T')[0];
  const filename =
    options?.customFilename ||
    `orders_export_${sellerId}_${options?.statusFilter || 'all'}_${timestamp}.csv`;

  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    filename,
    orderCount: filteredOrders.length,
    itemsCount: totalVendorItemsCount,
    totalRevenue,
  };
}
