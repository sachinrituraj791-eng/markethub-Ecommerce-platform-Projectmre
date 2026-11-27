import React, { useState, useMemo } from 'react';
import { Order } from '../../types';
import { filterOrdersForExport, downloadOrdersCSV, ExportFilterOptions } from '../../utils/csvExport';
import { useToast } from '../../context/ToastContext';
import {
  Download,
  FileSpreadsheet,
  Calendar,
  Filter,
  CheckCircle2,
  X,
  FileText,
  Package,
  DollarSign,
  Layers,
  ArrowDownToLine
} from 'lucide-react';

interface ExportOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  sellerId: string;
}

export const ExportOrdersModal: React.FC<ExportOrdersModalProps> = ({
  isOpen,
  onClose,
  orders,
  sellerId,
}) => {
  const { showToast } = useToast();

  const [dateRange, setDateRange] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [format, setFormat] = useState<'itemized' | 'summary'>('itemized');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Calculate live preview metrics based on chosen filters
  const preview = useMemo(() => {
    return filterOrdersForExport(orders, sellerId, {
      statusFilter,
      dateRange,
      format,
    });
  }, [orders, sellerId, statusFilter, dateRange, format]);

  if (!isOpen) return null;

  const handleExport = (exportFormat = format) => {
    setIsExporting(true);
    try {
      const options: ExportFilterOptions = {
        dateRange,
        statusFilter,
        format: exportFormat,
      };

      const result = downloadOrdersCSV(orders, sellerId, options);

      showToast(
        `Successfully exported ${result.orderCount} order(s) (${result.itemsCount} items, ₹${result.totalRevenue.toLocaleString('en-IN')}) to ${result.filename}`,
        'success'
      );
      onClose();
    } catch (err) {
      console.error('Failed to export orders:', err);
      showToast('An error occurred while generating the CSV file.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleQuickExportAll = () => {
    setIsExporting(true);
    try {
      const result = downloadOrdersCSV(orders, sellerId, {
        dateRange: 'all',
        statusFilter: 'all',
        format: 'itemized',
      });
      showToast(`Exported all ${result.orderCount} orders as itemized CSV!`, 'success');
      onClose();
    } catch (err) {
      console.error('Quick export failed:', err);
      showToast('Failed to export orders.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-800 dark:text-slate-100 transition-colors">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                Export Orders to CSV
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Download your store sales history, dispatch addresses & itemized lines
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-5 text-xs max-h-[75vh] overflow-y-auto">
          
          {/* Quick Metrics Banner */}
          <div className="grid grid-cols-3 gap-2.5 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60">
            <div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider block">
                Orders Selected
              </span>
              <span className="text-base font-black text-slate-900 dark:text-white">
                {preview.filteredOrders.length}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider block">
                Total Units
              </span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                {preview.totalVendorItemsCount}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider block">
                Gross Turnover
              </span>
              <span className="text-base font-black text-slate-900 dark:text-white">
                ₹{preview.totalRevenue.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Filter 1: Date Range */}
          <div>
            <label className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 mb-2">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Timeframe</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {[
                { id: 'all', label: 'All Time' },
                { id: '7d', label: 'Last 7 Days' },
                { id: '14d', label: 'Last 14 Days' },
                { id: '30d', label: 'Last 30 Days' },
                { id: 'this_month', label: 'This Month' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDateRange(opt.id)}
                  className={`py-2 px-2.5 rounded-lg font-bold text-[11px] transition text-center cursor-pointer border ${
                    dateRange === opt.id
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Filter 2: Order Status */}
          <div>
            <label className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 mb-2">
              <Filter className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Order Status</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { id: 'all', label: 'All Statuses' },
                { id: 'pending', label: 'Pending Dispatch' },
                { id: 'shipped', label: 'Shipped / In Transit' },
                { id: 'delivered', label: 'Delivered' },
                { id: 'cancelled', label: 'Cancelled' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`py-2 px-3 rounded-lg font-bold text-[11px] transition text-left cursor-pointer border flex items-center justify-between ${
                    statusFilter === opt.id
                      ? 'bg-slate-900 text-white dark:bg-emerald-600 border-slate-900 dark:border-emerald-600 shadow-xs'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <span>{opt.label}</span>
                  {statusFilter === opt.id && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Format Selection: Itemized vs Summary */}
          <div>
            <label className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 mb-2">
              <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>CSV Structure</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div
                onClick={() => setFormat('itemized')}
                className={`p-3 rounded-xl border cursor-pointer transition ${
                  format === 'itemized'
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                    Itemized Lines (Recommended)
                  </span>
                  <input
                    type="radio"
                    name="csvFormat"
                    checked={format === 'itemized'}
                    onChange={() => setFormat('itemized')}
                    className="accent-emerald-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  One row per product sold. Includes SKU, unit price, quantity, customer delivery address & contact info. Ideal for order packing and shipping dispatch.
                </p>
              </div>

              <div
                onClick={() => setFormat('summary')}
                className={`p-3 rounded-xl border cursor-pointer transition ${
                  format === 'summary'
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20 ring-1 ring-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                    Order Summary
                  </span>
                  <input
                    type="radio"
                    name="csvFormat"
                    checked={format === 'summary'}
                    onChange={() => setFormat('summary')}
                    className="accent-emerald-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  One row per customer order. Aggregates seller revenue, customer information, payment mode, and total item volume. Best for accounting & bookkeeping.
                </p>
              </div>
            </div>
          </div>

          {/* Included Fields preview */}
          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-700/60 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-bold text-slate-700 dark:text-slate-300">Columns included: </span>
            {format === 'itemized'
              ? 'Order ID, Order Date, Status, Buyer Name, Email, Phone, Shipping Street, City, State, Postal Code, Payment Mode, Product ID, Product Name, Quantity, Unit Price (₹), Line Total (₹), Seller Subtotal (₹), Estimated Delivery'
              : 'Order ID, Order Date, Status, Buyer Name, Email, Phone, Destination City, State, PIN, Payment Mode, Items Summary, Total Units, Seller Revenue (₹), Estimated Delivery'}
          </div>

          {preview.filteredOrders.length === 0 && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl text-amber-800 dark:text-amber-300 text-xs text-center font-medium">
              No orders found matching the selected timeframe and status filters. Try choosing "All Time" or "All Statuses".
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleQuickExportAll}
            disabled={isExporting || orders.length === 0}
            className="text-[11px] font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Download complete order history without filters"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span>Quick Export All ({orders.length} orders)</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => handleExport()}
              disabled={isExporting || preview.filteredOrders.length === 0}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold px-5 py-2 rounded-xl text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {isExporting
                  ? 'Generating CSV...'
                  : `Download CSV (${preview.filteredOrders.length})`}
              </span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
