import React, { useState, useEffect, useCallback } from 'react';
import { Product, Order, OrderStatus, ProductCategory } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useNotification } from '../../context/NotificationContext';
import {
  Package, DollarSign, ShoppingCart, AlertTriangle, Plus, Edit, Trash2,
  CheckCircle, Truck, RefreshCw, Box, TrendingUp, BarChart3, User, X,
  Download, FileSpreadsheet, Search, Filter, LayoutDashboard
} from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';
import { SellerAnalytics } from './SellerAnalytics';
import { SellerVisualDashboard } from './SellerVisualDashboard';
import { RealTimeSalesOverviewChart } from './RealTimeSalesOverviewChart';
import { ExportOrdersModal } from './ExportOrdersModal';
import { downloadOrdersCSV } from '../../utils/csvExport';

export const SellerDashboard: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { notifyOrderStatusUpdate, refreshNotifications } = useNotification();

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'analytics' | 'inventory' | 'profile'>('overview');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Export orders modal state
  const [showExportModal, setShowExportModal] = useState<boolean>(false);

  // Orders tab filter and search states
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderSearchTerm, setOrderSearchTerm] = useState<string>('');

  // Modal states for Add/Edit product
  const [showProductModal, setShowProductModal] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<ProductCategory>('Electronics');
  const [formPrice, setFormPrice] = useState<number>(1499);
  const [formOriginalPrice, setFormOriginalPrice] = useState<number>(2499);
  const [formStock, setFormStock] = useState<number>(20);
  const [formDescription, setFormDescription] = useState('');
  const [formImage, setFormImage] = useState('');

  // Seller profile form
  const [businessName, setBusinessName] = useState(user?.businessName || 'AudioHub Electronics');
  const [businessBio, setBusinessBio] = useState(user?.businessBio || 'Top quality acoustics and peripherals');

  const currentSellerId = user?.id || 'seller_audiohub';

  const loadSellerData = useCallback(async () => {
    setIsLoading(true);
    try {
      const prodRes = await api.getProducts({ sellerId: currentSellerId, limit: 50 });
      setProducts(prodRes.products || []);

      const orderRes = await api.getOrders({ sellerId: currentSellerId });
      setOrders(orderRes || []);
    } catch (err) {
      console.error('Failed to load seller dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentSellerId]);

  useEffect(() => {
    loadSellerData();
  }, [loadSellerData]);

  // KPIs
  const totalRevenue = orders.reduce((acc, o) => {
    const sellerItems = o.items.filter((i) => i.sellerId === currentSellerId);
    return acc + sellerItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
  }, 0);

  const totalUnitsSold = orders.reduce((acc, o) => {
    const sellerItems = o.items.filter((i) => i.sellerId === currentSellerId);
    return acc + sellerItems.reduce((sum, it) => sum + it.quantity, 0);
  }, 0);

  const pendingOrders = orders.filter((o) => ['placed', 'confirmed', 'packed'].includes(o.status));
  const shippedOrders = orders.filter((o) => ['shipped', 'out_for_delivery'].includes(o.status));
  const deliveredOrders = orders.filter((o) => o.status === 'delivered');
  const cancelledOrders = orders.filter((o) => ['cancelled', 'returned'].includes(o.status));
  const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= 5);
  const outOfStockProducts = products.filter((p) => p.stock === 0);

  // Filtered orders for Order Processing tab
  const filteredOrders = orders.filter((o) => {
    // Status filter
    if (orderStatusFilter !== 'all') {
      if (orderStatusFilter === 'pending') {
        if (!['placed', 'confirmed', 'packed'].includes(o.status)) return false;
      } else if (orderStatusFilter === 'shipped') {
        if (!['shipped', 'out_for_delivery'].includes(o.status)) return false;
      } else if (o.status !== orderStatusFilter) {
        return false;
      }
    }
    // Search filter
    if (orderSearchTerm.trim()) {
      const q = orderSearchTerm.toLowerCase();
      const matchId = o.id.toLowerCase().includes(q);
      const matchBuyer = o.buyerName.toLowerCase().includes(q) || o.buyerEmail.toLowerCase().includes(q);
      const matchItem = o.items.some((it) => it.name.toLowerCase().includes(q));
      if (!matchId && !matchBuyer && !matchItem) return false;
    }
    return true;
  });

  const handleQuickExportOrders = () => {
    try {
      const result = downloadOrdersCSV(orders, currentSellerId, {
        statusFilter: orderStatusFilter !== 'all' ? orderStatusFilter : undefined,
        format: 'itemized',
      });
      showToast(
        `Exported ${result.orderCount} order(s) (${result.itemsCount} items, ₹${result.totalRevenue.toLocaleString('en-IN')}) as CSV`,
        'success'
      );
    } catch (err) {
      console.error('Failed to export CSV:', err);
      showToast('Failed to export orders as CSV.', 'error');
    }
  };

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCategory('Electronics');
    setFormPrice(999);
    setFormOriginalPrice(1499);
    setFormStock(25);
    setFormDescription('High quality product curated by verified vendor.');
    setFormImage('https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80');
    setShowProductModal(true);
  };

  const handleOpenEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormCategory(p.category);
    setFormPrice(p.price);
    setFormOriginalPrice(p.originalPrice);
    setFormStock(p.stock);
    setFormDescription(p.description);
    setFormImage(p.images[0] || '');
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || formPrice <= 0) {
      showToast('Please check product title and price', 'warning');
      return;
    }

    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, {
          name: formName,
          category: formCategory,
          price: Number(formPrice),
          originalPrice: Number(formOriginalPrice),
          stock: Number(formStock),
          description: formDescription,
          images: [formImage || editingProduct.images[0]],
        });
        showToast(`Product "${formName}" updated successfully`, 'success');
      } else {
        await api.createProduct({
          sellerId: currentSellerId,
          sellerName: user?.businessName || user?.name || 'AudioHub',
          name: formName,
          category: formCategory,
          price: Number(formPrice),
          originalPrice: Number(formOriginalPrice),
          stock: Number(formStock),
          description: formDescription,
          images: [formImage || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80'],
          status: 'approved',
        });
        showToast(`Product "${formName}" created and published!`, 'success');
      }
      setShowProductModal(false);
      loadSellerData();
    } catch (err: any) {
      showToast(err.message || 'Error saving product', 'error');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await api.deleteProduct(id);
      showToast(`Product "${name}" deleted`, 'info');
      loadSellerData();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete product', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const note = `Updated by vendor ${user?.businessName || user?.name}`;
      await api.updateOrderStatus(orderId, nextStatus, note);
      notifyOrderStatusUpdate(orderId, nextStatus, `Vendor marked Order #${orderId} as ${nextStatus.toUpperCase()}`);
      refreshNotifications();
      loadSellerData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update order status', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await api.updateUser(user.id, {
        businessName,
        businessBio,
      });
      showToast('Seller store profile updated', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update profile', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      
      {/* Seller Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-xs uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              Vendor Portal
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">
              ID: {currentSellerId}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {user?.businessName || 'AudioHub Electronics'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage your catalogue, real-time inventory, customer orders, and sales performance.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-2xs cursor-pointer border ${
              activeTab === 'overview'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-bold'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
            }`}
            title="View Real-Time Sales & Revenue Overview Chart"
          >
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Sales Trends</span>
          </button>
          <button
            onClick={() => setShowExportModal(true)}
            className="border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
            title="Export orders history as CSV"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">Export Orders</span>
          </button>
          <button
            onClick={loadSellerData}
            className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 transition cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenAddModal}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5 my-6">
        <div
          onClick={() => setActiveTab('overview')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs cursor-pointer hover:border-emerald-300 transition"
          title="Click to view sales chart"
        >
          <p className="text-[11px] font-bold text-slate-500">Total Revenue</p>
          <p className="text-xl font-black text-slate-900 mt-1">₹{totalRevenue.toLocaleString('en-IN')}</p>
          <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            <span>View sales trends</span>
          </span>
        </div>

        <div
          onClick={() => setActiveTab('overview')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs cursor-pointer hover:border-amber-300 transition"
          title="Click to view order volume"
        >
          <p className="text-[11px] font-bold text-slate-500">Units Sold</p>
          <p className="text-xl font-black text-slate-900 mt-1">{totalUnitsSold}</p>
          <span className="text-[10px] text-slate-500 font-medium">Across all orders</span>
        </div>

        <div
          onClick={() => setActiveTab('orders')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs cursor-pointer hover:border-blue-300 transition"
        >
          <p className="text-[11px] font-bold text-slate-500">Incoming Orders</p>
          <p className="text-xl font-black text-slate-900 mt-1">{orders.length}</p>
          <span className="text-[10px] text-slate-500 font-medium">{pendingOrders.length} to process</span>
        </div>

        <div
          onClick={() => setActiveTab('products')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs cursor-pointer hover:border-slate-300 transition"
        >
          <p className="text-[11px] font-bold text-slate-500">Active Listings</p>
          <p className="text-xl font-black text-slate-900 mt-1">{products.length}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">Live in storefront</span>
        </div>

        <div
          onClick={() => setActiveTab('inventory')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs cursor-pointer hover:border-amber-400 transition"
        >
          <p className="text-[11px] font-bold text-slate-500">Low Stock Alerts</p>
          <p className="text-xl font-black text-amber-600 mt-1">{lowStockProducts.length}</p>
          <span className="text-[10px] text-amber-700 font-semibold">&le; 5 units left</span>
        </div>

        <div
          onClick={() => setActiveTab('inventory')}
          className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs cursor-pointer hover:border-rose-300 transition"
        >
          <p className="text-[11px] font-bold text-slate-500">Out of Stock</p>
          <p className="text-xl font-black text-rose-600 mt-1">{outOfStockProducts.length}</p>
          <span className="text-[10px] text-rose-600 font-semibold">Requires restock</span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 mb-6 overflow-x-auto">
        {[
          { id: 'overview', label: 'Real-Time Sales & Dashboard', icon: LayoutDashboard },
          { id: 'products', label: `My Products (${products.length})`, icon: Package },
          { id: 'orders', label: `Order Processing (${orders.length})`, icon: ShoppingCart },
          { id: 'analytics', label: 'Deep Analytics', icon: BarChart3 },
          { id: 'inventory', label: `Inventory & Stock Alerts (${lowStockProducts.length + outOfStockProducts.length})`, icon: AlertTriangle },
          { id: 'profile', label: 'Vendor Profile', icon: User },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-3 text-xs font-bold transition border-b-2 cursor-pointer shrink-0 flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 0: VISUAL DASHBOARD */}
      {activeTab === 'overview' && (
        <SellerVisualDashboard
          products={products}
          orders={orders}
          sellerId={currentSellerId}
          onRefresh={loadSellerData}
          onNavigateToTab={(tab) => setActiveTab(tab)}
        />
      )}

      {/* TAB 1: PRODUCTS TABLE */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
            <span className="font-extrabold text-xs text-slate-800">
              Product Catalogue
            </span>
            <span className="text-[11px] text-slate-500">
              Showing {products.length} products
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price (₹)</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images[0]}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{p.name}</p>
                          <p className="text-[10px] text-slate-400">ID: {p.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{p.category}</td>
                    <td className="py-3 px-4 font-black text-slate-900">
                      ₹{p.price.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      {p.stock === 0 ? (
                        <span className="text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded text-[10px]">
                          0 (Out of stock)
                        </span>
                      ) : p.stock <= 5 ? (
                        <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded text-[10px]">
                          {p.stock} (Low stock)
                        </span>
                      ) : (
                        <span className="text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded text-[10px]">
                          {p.stock} units
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                        p.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        p.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      ★ {p.rating} ({p.reviewsCount})
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEditModal(p)}
                          className="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ORDER PROCESSING */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3">
            <div>
              <span className="font-extrabold text-xs text-slate-800">
                Incoming Customer Orders
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {pendingOrders.length} pending shipment dispatch • {orders.length} total orders
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowExportModal(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                title="Download customized CSV export"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Orders (CSV)</span>
              </button>
            </div>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="p-3 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            {/* Status Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] pb-1 sm:pb-0">
              {[
                { id: 'all', label: `All (${orders.length})` },
                { id: 'pending', label: `Pending (${pendingOrders.length})` },
                { id: 'shipped', label: `Shipped (${shippedOrders.length})` },
                { id: 'delivered', label: `Delivered (${deliveredOrders.length})` },
                { id: 'cancelled', label: `Cancelled (${cancelledOrders.length})` },
              ].map((chip) => (
                <button
                  key={chip.id}
                  onClick={() => setOrderStatusFilter(chip.id)}
                  className={`px-3 py-1 rounded-full font-bold transition cursor-pointer shrink-0 ${
                    orderStatusFilter === chip.id
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Search Input & Quick Export */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by order #, buyer or item..."
                  value={orderSearchTerm}
                  onChange={(e) => setOrderSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-12 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-emerald-500 text-slate-800"
                />
                {orderSearchTerm && (
                  <button
                    onClick={() => setOrderSearchTerm('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[10px] font-bold"
                  >
                    Clear
                  </button>
                )}
              </div>

              {(orderStatusFilter !== 'all' || orderSearchTerm) && (
                <button
                  onClick={handleQuickExportOrders}
                  className="text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 shrink-0 flex items-center gap-1.5 cursor-pointer transition"
                  title="Export currently filtered orders as CSV"
                >
                  <Download className="w-3 h-3" />
                  <span>Export ({filteredOrders.length})</span>
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredOrders.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-400 space-y-2">
                <p>
                  {orders.length === 0
                    ? 'No orders received for your products yet.'
                    : 'No orders match your filter criteria.'}
                </p>
                {(orderStatusFilter !== 'all' || orderSearchTerm) && (
                  <button
                    onClick={() => {
                      setOrderStatusFilter('all');
                      setOrderSearchTerm('');
                    }}
                    className="text-emerald-600 font-bold hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            ) : (
              filteredOrders.map((o) => {
                const vendorItems = o.items.filter((i) => i.sellerId === currentSellerId);
                const vendorSubtotal = vendorItems.reduce((acc, i) => acc + i.price * i.quantity, 0);

                return (
                  <div key={o.id} className="p-4 space-y-3 hover:bg-slate-50/50 transition text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 text-sm">#{o.id}</span>
                        <span className="text-slate-400">•</span>
                        <span className="font-semibold text-slate-700">Buyer: {o.buyerName}</span>
                        <span className="text-slate-400">({o.buyerEmail})</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.status} size="sm" showDot />
                        <span className="font-black text-sm text-slate-900">
                          ₹{vendorSubtotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {/* Vendor Items in this order */}
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-1.5">
                      {vendorItems.map((it, idx) => (
                        <div key={idx} className="flex justify-between items-center text-[11px]">
                          <span>{it.name} &times; <strong>{it.quantity}</strong></span>
                          <span className="font-semibold text-slate-800">₹{(it.price * it.quantity).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>

                    {/* Delivery Destination */}
                    <p className="text-[11px] text-slate-500">
                      <strong>Deliver to:</strong> {o.shippingAddress.fullName}, {o.shippingAddress.street}, {o.shippingAddress.city} - {o.shippingAddress.postalCode} (Ph: {o.shippingAddress.phone})
                    </p>

                    {/* Vendor Workflow Status Buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-bold text-slate-600">Advance Workflow:</span>
                      {o.status === 'placed' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(o.id, 'confirmed')}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs cursor-pointer"
                        >
                          Confirm Order
                        </button>
                      )}
                      {o.status === 'confirmed' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(o.id, 'packed')}
                          className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs cursor-pointer"
                        >
                          Mark as Packed
                        </button>
                      )}
                      {o.status === 'packed' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(o.id, 'shipped')}
                          className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-xs cursor-pointer"
                        >
                          Mark as Shipped
                        </button>
                      )}
                      {o.status === 'shipped' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(o.id, 'out_for_delivery')}
                          className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs cursor-pointer"
                        >
                          Out for Delivery
                        </button>
                      )}
                      {o.status === 'out_for_delivery' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(o.id, 'delivered')}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs cursor-pointer"
                        >
                          Mark as Delivered
                        </button>
                      )}
                      {o.status === 'delivered' && (
                        <span className="text-emerald-600 font-bold text-[11px] flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> Order Completed
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SELLER ANALYTICS */}
      {activeTab === 'analytics' && (
        <SellerAnalytics
          products={products}
          orders={orders}
          sellerId={currentSellerId}
          onExportOrders={() => setShowExportModal(true)}
        />
      )}

      {/* TAB 4: INVENTORY ALERTS */}
      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Low Stock Warning Card */}
            <div className="bg-white p-5 rounded-xl border border-amber-200 shadow-2xs">
              <div className="flex items-center gap-2 text-amber-700 font-extrabold text-sm mb-3">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <span>Low Stock Warnings (&le; 5 units)</span>
              </div>
              {lowStockProducts.length === 0 ? (
                <p className="text-xs text-slate-400">All products have healthy inventory levels.</p>
              ) : (
                <div className="space-y-2.5">
                  {lowStockProducts.map((p) => (
                    <div key={p.id} className="p-3 bg-amber-50/60 rounded-lg flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{p.name}</p>
                        <p className="text-amber-800 font-semibold">Remaining stock: {p.stock} units</p>
                      </div>
                      <button
                        onClick={() => handleOpenEditModal(p)}
                        className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-md cursor-pointer"
                      >
                        Restock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Out of Stock Card */}
            <div className="bg-white p-5 rounded-xl border border-rose-200 shadow-2xs">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm mb-3">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <span>Out of Stock (0 units)</span>
              </div>
              {outOfStockProducts.length === 0 ? (
                <p className="text-xs text-slate-400">No items are currently out of stock.</p>
              ) : (
                <div className="space-y-2.5">
                  {outOfStockProducts.map((p) => (
                    <div key={p.id} className="p-3 bg-rose-50/60 rounded-lg flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{p.name}</p>
                        <p className="text-rose-800 font-semibold">Customers cannot buy this item</p>
                      </div>
                      <button
                        onClick={() => handleOpenEditModal(p)}
                        className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-md cursor-pointer"
                      >
                        Add Stock
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* TAB 4: VENDOR PROFILE */}
      {activeTab === 'profile' && (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xs max-w-xl">
          <h3 className="font-bold text-slate-900 text-sm mb-4">Vendor Store Settings</h3>
          <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Business Store Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Business Bio & Story</label>
              <textarea
                value={businessBio}
                onChange={(e) => setBusinessBio(e.target.value)}
                rows={3}
                className="w-full bg-white border border-slate-300 rounded-lg p-2 font-medium"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1">Registered Vendor Email</label>
              <input
                type="email"
                value={user?.email || 'seller@audiohub.in'}
                disabled
                className="w-full bg-slate-100 border border-slate-300 rounded-lg p-2 text-slate-500 font-medium cursor-not-allowed"
              />
            </div>
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl cursor-pointer"
            >
              Save Store Profile
            </button>
          </form>
        </div>
      )}

      {/* Product Add / Edit Modal */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900">
                {editingProduct ? `Edit "${editingProduct.name}"` : 'Add New Product'}
              </h3>
              <button
                onClick={() => setShowProductModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Product Title</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Wireless Noise Cancelling Headphones"
                  required
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as any)}
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 cursor-pointer"
                  >
                    {['Electronics', 'Home', 'Fashion', 'Books', 'Sports', 'Beauty', 'Accessories'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    value={formStock}
                    onChange={(e) => setFormStock(Number(e.target.value))}
                    min={0}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    min={1}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Original Price (₹)</label>
                  <input
                    type="number"
                    value={formOriginalPrice}
                    onChange={(e) => setFormOriginalPrice(Number(e.target.value))}
                    min={1}
                    required
                    className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Image URL</label>
                <input
                  type="text"
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 text-[11px]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-slate-800 leading-relaxed"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Export Orders CSV Modal */}
      <ExportOrdersModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        orders={orders}
        sellerId={currentSellerId}
      />

    </div>
  );
};
