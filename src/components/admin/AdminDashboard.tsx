import React, { useState, useEffect, useCallback } from 'react';
import { User, Product, Order, OrderStatus, UserRole, UserStatus } from '../../types';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useNotification } from '../../context/NotificationContext';
import {
  ShieldCheck, Users, Package, ShoppingBag, DollarSign, Clock, AlertTriangle,
  CheckCircle, XCircle, Search, RefreshCw, Trash2, Edit, ChevronDown, Activity,
  Sliders, UserX, UserCheck, Eye
} from 'lucide-react';
import { StatusBadge } from '../ui/StatusBadge';

export const AdminDashboard: React.FC = () => {
  const { users, updateUserStatus, updateUserRole, deleteUser, refreshUsers } = useAuth();
  const { showToast } = useToast();
  const { notifyOrderStatusUpdate, refreshNotifications } = useNotification();

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'products' | 'orders' | 'activity'>('overview');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Search & Filter filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState('');
  const [productStatusFilter, setProductStatusFilter] = useState<string>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');

  const loadAdminData = useCallback(async () => {
    setIsLoading(true);
    try {
      await refreshUsers();
      const prodRes = await api.getProducts({ limit: 100, status: '' });
      setProducts(prodRes.products || []);
      const orderRes = await api.getOrders();
      setOrders(orderRes || []);
    } catch (e) {
      console.error('Failed to load admin data:', e);
    } finally {
      setIsLoading(false);
    }
  }, [refreshUsers]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  // KPIs
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const totalBuyers = users.filter((u) => u.role === 'buyer').length;
  const totalSellers = users.filter((u) => u.role === 'seller').length;
  const pendingApprovals = products.filter((p) => p.status === 'pending');
  const lowStockProducts = products.filter((p) => p.stock > 0 && p.stock <= 5);

  const handleApproveProduct = async (p: Product) => {
    try {
      await api.updateProduct(p.id, { status: 'approved' });
      showToast(`Product "${p.name}" has been approved!`, 'success');
      loadAdminData();
    } catch (err: any) {
      showToast(err.message || 'Failed to approve', 'error');
    }
  };

  const handleRejectProduct = async (p: Product) => {
    try {
      await api.updateProduct(p.id, { status: 'rejected' });
      showToast(`Product "${p.name}" rejected.`, 'info');
      loadAdminData();
    } catch (err: any) {
      showToast(err.message || 'Failed to reject', 'error');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}" from the catalogue?`)) return;
    try {
      await api.deleteProduct(id);
      showToast(`Product "${name}" deleted`, 'info');
      loadAdminData();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const note = `Admin updated status to ${status.toUpperCase()}`;
      await api.updateOrderStatus(orderId, status, note);
      notifyOrderStatusUpdate(orderId, status, note);
      refreshNotifications();
      loadAdminData();
    } catch (err: any) {
      showToast(err.message || 'Failed to update order', 'error');
    }
  };

  // Filtered views
  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(productSearch.toLowerCase()) || p.sellerName.toLowerCase().includes(productSearch.toLowerCase());
    const matchesStatus = productStatusFilter === 'all' || p.status === productStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredOrders = orders.filter((o) => {
    return orderStatusFilter === 'all' || o.status === orderStatusFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-xs uppercase tracking-wider text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
              Platform Administration
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">Master Authority Mode</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            MarketHub Admin Governance
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Full authority over user accounts, vendor catalogues, order integrity, and system health.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadAdminData}
            className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 transition cursor-pointer"
            title="Refresh All Records"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5 my-6">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500">Platform GMV</p>
          <p className="text-xl font-black text-slate-900 mt-1">₹{totalRevenue.toLocaleString('en-IN')}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">Real-time GMV</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500">Total Users</p>
          <p className="text-xl font-black text-slate-900 mt-1">{users.length}</p>
          <span className="text-[10px] text-slate-500 font-medium">{totalBuyers} buyers • {totalSellers} sellers</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500">Total Orders</p>
          <p className="text-xl font-black text-slate-900 mt-1">{orders.length}</p>
          <span className="text-[10px] text-purple-600 font-semibold">All vendors</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500">Live Products</p>
          <p className="text-xl font-black text-slate-900 mt-1">{products.length}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">Active in store</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500">Pending Approvals</p>
          <p className="text-xl font-black text-amber-600 mt-1">{pendingApprovals.length}</p>
          <span className="text-[10px] text-amber-700 font-semibold">Needs review</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <p className="text-[11px] font-bold text-slate-500">Low Stock Items</p>
          <p className="text-xl font-black text-rose-600 mt-1">{lowStockProducts.length}</p>
          <span className="text-[10px] text-rose-600 font-semibold">&le; 5 units</span>
        </div>
      </div>

      {/* Admin Tab Navigation */}
      <div className="flex border-b border-slate-200 gap-6 mb-6">
        {[
          { id: 'overview', label: 'Platform Overview' },
          { id: 'users', label: `Users & Roles (${users.length})` },
          { id: 'products', label: `Product Approvals (${pendingApprovals.length} pending)` },
          { id: 'orders', label: `All Orders (${orders.length})` },
          { id: 'activity', label: 'Platform Activity Audit' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 text-xs font-bold transition border-b-2 cursor-pointer ${
              activeTab === tab.id
                ? 'border-purple-600 text-purple-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          
          {/* Pending Approval Banner if any */}
          {pendingApprovals.length > 0 && (
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-amber-900">
                    {pendingApprovals.length} product listing{pendingApprovals.length > 1 ? 's' : ''} awaiting moderation
                  </p>
                  <p className="text-[11px] text-amber-700">
                    Sellers have submitted products that require your verification before going public.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('products')}
                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-lg transition cursor-pointer"
              >
                Review Listings
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Category Performance Summary */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs text-xs">
              <h3 className="font-extrabold text-slate-900 text-sm mb-4">
                Category Distribution
              </h3>
              <div className="space-y-3">
                {['Electronics', 'Home', 'Fashion', 'Books', 'Sports'].map((cat) => {
                  const catCount = products.filter((p) => p.category === cat).length;
                  const pct = Math.round((catCount / Math.max(1, products.length)) * 100);
                  return (
                    <div key={cat}>
                      <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                        <span>{cat}</span>
                        <span>{catCount} products ({pct}%)</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-purple-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Vendor Marketplace Leaderboard */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs text-xs">
              <h3 className="font-extrabold text-slate-900 text-sm mb-4">
                Vendor Performance
              </h3>
              <div className="space-y-3">
                {[
                  { name: 'AudioHub Electronics', sales: '₹84,200', count: 6, status: 'Verified Gold' },
                  { name: 'StrideCo Athletics', sales: '₹62,400', count: 5, status: 'Verified Gold' },
                  { name: 'HomeNest Lifestyle', sales: '₹41,900', count: 4, status: 'Verified Silver' },
                  { name: 'PageTurner Books', sales: '₹22,100', count: 3, status: 'Verified Silver' },
                ].map((v) => (
                  <div key={v.name} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-bold text-slate-900">{v.name}</p>
                      <p className="text-[10px] text-slate-400">{v.count} active catalogue items</p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-slate-900">{v.sales}</p>
                      <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded">
                        {v.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 2: USERS MANAGEMENT TABLE */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs text-xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-3 justify-between items-center">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search by name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800"
              />
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800"
              >
                <option value="all">All Roles</option>
                <option value="buyer">Buyers</option>
                <option value="seller">Sellers</option>
                <option value="admin">Admins</option>
              </select>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Showing {filteredUsers.length} users
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Member Since</th>
                  <th className="py-3 px-4 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                          alt=""
                          className="w-8 h-8 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{u.name}</p>
                          <p className="text-[10px] text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={u.role}
                        onChange={(e) => updateUserRole(u.id, e.target.value as UserRole)}
                        className="bg-white border border-slate-200 rounded px-2 py-0.5 font-bold uppercase text-[10px]"
                      >
                        <option value="buyer">BUYER</option>
                        <option value="seller">SELLER</option>
                        <option value="admin">ADMIN</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                        u.status === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{u.phone || 'N/A'}</td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {u.status === 'active' ? (
                          <button
                            onClick={() => updateUserStatus(u.id, 'suspended')}
                            className="px-2 py-1 text-red-600 hover:bg-red-50 rounded text-[11px] font-bold cursor-pointer"
                            title="Suspend user account"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            onClick={() => updateUserStatus(u.id, 'active')}
                            className="px-2 py-1 text-emerald-600 hover:bg-emerald-50 rounded text-[11px] font-bold cursor-pointer"
                            title="Reactivate user account"
                          >
                            Activate
                          </button>
                        )}
                        <button
                          onClick={() => deleteUser(u.id)}
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded cursor-pointer"
                          title="Delete user"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* TAB 3: PRODUCT APPROVALS & MODERATION */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs text-xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-3 justify-between items-center">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search products or vendors..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800"
              />
              <select
                value={productStatusFilter}
                onChange={(e) => setProductStatusFilter(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-800"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending Approvals</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Showing {filteredProducts.length} products
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Item</th>
                  <th className="py-3 px-4">Vendor</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Moderator Decisions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <img src={p.images[0]} alt="" className="w-10 h-10 rounded-lg object-cover bg-slate-100" />
                        <div>
                          <p className="font-bold text-slate-900">{p.name}</p>
                          <p className="text-[10px] text-slate-400">Stock: {p.stock} units</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{p.sellerName}</td>
                    <td className="py-3 px-4 text-slate-600">{p.category}</td>
                    <td className="py-3 px-4 font-black text-slate-900">₹{p.price.toLocaleString('en-IN')}</td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                        p.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        p.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {p.status !== 'approved' && (
                          <button
                            onClick={() => handleApproveProduct(p)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-md text-[11px] cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {p.status !== 'rejected' && (
                          <button
                            onClick={() => handleRejectProduct(p)}
                            className="px-2.5 py-1 border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold rounded-md text-[11px] cursor-pointer"
                          >
                            Reject
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* TAB 4: ORDERS GOVERNANCE */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs text-xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xs text-slate-800">Platform Orders</span>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="placed">Placed</option>
                <option value="confirmed">Confirmed</option>
                <option value="packed">Packed</option>
                <option value="shipped">Shipped</option>
                <option value="out_for_delivery">Out for Delivery</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Total {filteredOrders.length} orders
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredOrders.map((o) => (
              <div key={o.id} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/60 transition">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 text-sm">#{o.id}</span>
                    <span className="text-slate-400">•</span>
                    <span className="font-semibold text-slate-800">{o.buyerName}</span>
                    <span className="text-slate-400 text-[11px]">({o.paymentMethod.toUpperCase()})</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {o.items.length} items • Shipping to {o.shippingAddress.city}, {o.shippingAddress.state}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-black text-sm text-slate-900">₹{o.total.toLocaleString('en-IN')}</p>
                    <span className="text-[10px] text-slate-400">{new Date(o.createdAt).toLocaleDateString()}</span>
                  </div>

                  <StatusBadge status={o.status} size="sm" showDot />

                  <select
                    value={o.status}
                    onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value as OrderStatus)}
                    className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 cursor-pointer hover:border-slate-400"
                  >
                    <option value="placed">Placed</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="packed">Packed</option>
                    <option value="shipped">Shipped</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT & SYSTEM ACTIVITY */}
      {activeTab === 'activity' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs text-xs space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-purple-600" />
            <span>Platform Activity Stream & Governance Log</span>
          </h3>

          <div className="space-y-3 font-mono text-[11px]">
            {[
              { time: '11:42:01', role: 'ADMIN', text: 'Catalog audit completed. 17 items verified.' },
              { time: '11:38:15', role: 'SELLER', text: 'AudioHub updated stock levels for Wireless Headphones.' },
              { time: '11:30:22', role: 'SYSTEM', text: 'ACID Transaction committed for order ORD-88291.' },
              { time: '11:15:00', role: 'BUYER', text: 'Rahul Sharma placed order for Running Shoes.' },
              { time: '10:55:12', role: 'SECURITY', text: 'RoleAuthorizationFilter passed request to /api/products.' },
            ].map((ev, idx) => (
              <div key={idx} className="p-2.5 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">[{ev.time}]</span>
                  <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 font-bold text-[10px]">
                    {ev.role}
                  </span>
                  <span className="text-slate-700">{ev.text}</span>
                </div>
                <span className="text-emerald-600 font-bold text-[10px]">OK</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
