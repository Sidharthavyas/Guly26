// app/admin/page.js - ADMIN DASHBOARD (SINGLE ADMIN, THEME-MATCHED)
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Package, ShoppingCart, Users, Settings, LogOut, Plus, Edit2, Trash2, Upload, X, Search, Filter, Eye, TrendingUp, DollarSign, ShoppingBag, Star, ChevronDown, Check, AlertCircle, Image as ImageIcon, Save
} from 'lucide-react';
import dynamic from 'next/dynamic';

// Quill Editor (client-side only)
const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });
import 'react-quill/dist/quill.snow.css';

/* --- THEME CONSTANTS (EXACT MATCH) --- */
const THEME = {
  bg: '#FFD700',
  text: '#111111',
  accentBlue: '#0033CC',
  accentRed: '#FF0033',
  white: '#FFFFFF',
  border: '#000000'
};

const cn = (...classes) => classes.filter(Boolean).join(' ');
const formatPrice = (price) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

// Toast System
const toast = {
  success: (msg) => window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'success', message: msg } })),
  error: (msg) => window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'error', message: msg } })),
  info: (msg) => window.dispatchEvent(new CustomEvent('toast', { detail: { type: 'info', message: msg } }))
};

/* --- COMPONENTS --- */

// Admin Button (Funky Style)
const AdminButton = ({ children, onClick, variant = 'black', className, disabled, icon: Icon }) => {
  const bg = variant === 'blue' ? THEME.accentBlue : variant === 'red' ? THEME.accentRed : variant === 'yellow' ? THEME.bg : THEME.text;
  const textColor = variant === 'yellow' ? THEME.text : THEME.white;
  
  return (
    <motion.button whileHover={{ scale: disabled ? 1 : 1.05 }} whileTap={{ scale: disabled ? 1 : 0.95 }} onClick={onClick} disabled={disabled} className={cn("px-6 py-3 font-black uppercase tracking-wider border-2 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 justify-center", className)} style={{ backgroundColor: bg, color: textColor }}>
      {Icon && <Icon size={18} />}
      {children}
    </motion.button>
  );
};

// Toast Container
const ToastContainer = () => {
  const [toasts, setToasts] = useState([]);
  useEffect(() => {
    const handleToast = (e) => {
      const id = Date.now();
      setToasts(prev => [...prev, { id, ...e.detail }]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
    };
    window.addEventListener('toast', handleToast);
    return () => window.removeEventListener('toast', handleToast);
  }, []);

  return (
    <div className="fixed top-6 right-6 z-[9999] space-y-3">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div key={t.id} initial={{ opacity: 0, x: 100 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 100 }} className={cn("px-6 py-4 rounded-none border-2 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)] font-bold flex items-center gap-3 min-w-[300px]", t.type === 'success' ? 'bg-green-400' : t.type === 'error' ? 'bg-red-400' : 'bg-blue-400')}>
            {t.type === 'success' && <Check size={20} />}
            {t.type === 'error' && <AlertCircle size={20} />}
            <span>{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// Sidebar
const Sidebar = ({ activeTab, setActiveTab, onLogout }) => {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'reviews', label: 'Reviews', icon: Star },
  ];

  return (
    <div className="w-72 bg-black text-white border-r-4 border-yellow-400 flex flex-col">
      <div className="p-8 border-b-4 border-yellow-400">
        <h1 className="text-4xl font-black uppercase tracking-tighter">Gully<span className="text-yellow-400">.</span>Admin</h1>
        <p className="text-xs font-mono opacity-60 mt-2">SUPER_ADMIN_PANEL</p>
      </div>
      
      <nav className="flex-1 p-4 space-y-2">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={cn("w-full px-6 py-4 rounded-none font-black uppercase text-sm flex items-center gap-3 transition-all border-2", activeTab === tab.id ? 'bg-yellow-400 text-black border-yellow-400 shadow-[4px_4px_0px_rgba(255,215,0,0.5)]' : 'bg-transparent text-white border-transparent hover:border-yellow-400')}>
            <tab.icon size={20} />
            {tab.label}
          </button>
        ))}
      </nav>
      
      <div className="p-4 border-t-4 border-yellow-400">
        <AdminButton onClick={onLogout} variant="red" className="w-full" icon={LogOut}>
          Logout
        </AdminButton>
      </div>
    </div>
  );
};

// Dashboard Tab
const DashboardTab = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch('/api/admin/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAnalytics(data.analytics);
      }
    } catch (error) {
      toast.error('Failed to fetch analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-12 text-center font-black text-2xl">Loading...</div>;

  return (
    <div className="p-12 space-y-8">
      <div>
        <h2 className="text-5xl font-black uppercase tracking-tighter mb-2">Dashboard</h2>
        <p className="font-mono text-sm opacity-60">REAL-TIME METRICS & INSIGHTS</p>
      </div>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-blue-400 border-2 border-black shadow-[6px_6px_0px_rgba(0,0,0,1)] p-6">
          <div className="flex items-center justify-between mb-4">
            <DollarSign size={32} className="text-black" />
            <TrendingUp size={24} className="text-green-600" />
          </div>
          <p className="text-sm font-bold uppercase opacity-80">Total Revenue</p>
          <p className="text-3xl font-black">{formatPrice(analytics?.totalRevenue || 0)}</p>
        </div>
        
        <div className="bg-green-400 border-2 border-black shadow-[6px_6px_0px_rgba(0,0,0,1)] p-6">
          <div className="flex items-center justify-between mb-4">
            <ShoppingCart size={32} className="text-black" />
          </div>
          <p className="text-sm font-bold uppercase opacity-80">Total Orders</p>
          <p className="text-3xl font-black">{analytics?.totalOrders || 0}</p>
        </div>
        
        <div className="bg-purple-400 border-2 border-black shadow-[6px_6px_0px_rgba(0,0,0,1)] p-6">
          <div className="flex items-center justify-between mb-4">
            <Users size={32} className="text-black" />
          </div>
          <p className="text-sm font-bold uppercase opacity-80">Total Users</p>
          <p className="text-3xl font-black">{analytics?.totalUsers || 0}</p>
          <p className="text-xs font-bold mt-2">+{analytics?.newUsers || 0} this week</p>
        </div>
        
        <div className="bg-yellow-400 border-2 border-black shadow-[6px_6px_0px_rgba(0,0,0,1)] p-6">
          <div className="flex items-center justify-between mb-4">
            <Package size={32} className="text-black" />
          </div>
          <p className="text-sm font-bold uppercase opacity-80">Avg Order Value</p>
          <p className="text-3xl font-black">{formatPrice(analytics?.averageOrderValue || 0)}</p>
        </div>
      </div>
      
      {/* Top Products */}
      <div className="bg-white border-2 border-black shadow-[8px_8px_0px_rgba(0,0,0,1)] p-8">
        <h3 className="text-2xl font-black uppercase mb-6">Top 10 Products</h3>
        <div className="space-y-4">
          {analytics?.topProducts?.map((product, idx) => (
            <div key={product._id} className="flex items-center gap-4 p-4 bg-gray-100 border-2 border-black">
              <span className="text-2xl font-black text-gray-400">#{idx + 1}</span>
              <img src={product.images?.[0]?.url} alt={product.name} className="w-16 h-16 object-cover border-2 border-black" />
              <div className="flex-1">
                <h4 className="font-black uppercase">{product.name}</h4>
                <p className="text-sm font-mono opacity-60">{product.salesCount} sales</p>
              </div>
              <span className="font-black text-xl">{formatPrice(product.price)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Products Tab
const ProductsTab = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

// FIND AND REPLACE THESE FUNCTIONS IN app/admin/page.js

const fetchProducts = async () => {
  try {
    const res = await fetch('/api/user/products'); // ← CHANGED (or use /api/admin/products)
    const data = await res.json();
    if (data.success) setProducts(data.products);
  } catch (error) {
    toast.error('Failed to fetch products');
  }
};

const fetchCategories = async () => {
  try {
    const res = await fetch('/api/user/categories'); // ← CHANGED
    const data = await res.json();
    if (data.success) setCategories(data.categories);
  } catch (error) {
    console.error('Failed to fetch categories');
  }
};

  const deleteProduct = async (id) => {
    if (!confirm('Delete this product?')) return;
    
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`/api/admin/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Product deleted');
        fetchProducts();
      }
    } catch (error) {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="p-12 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-5xl font-black uppercase tracking-tighter mb-2">Products</h2>
          <p className="font-mono text-sm opacity-60">{products.length} TOTAL PRODUCTS</p>
        </div>
        <AdminButton onClick={() => { setEditProduct(null); setShowModal(true); }} variant="black" icon={Plus}>
          Add Product
        </AdminButton>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map(product => (
          <div key={product._id} className="bg-white border-2 border-black shadow-[6px_6px_0px_rgba(0,0,0,1)] overflow-hidden">
            <div className="relative h-64 bg-gray-100">
              <img src={product.images?.[0]?.url} alt={product.name} className="w-full h-full object-cover" />
              {product.totalStock === 0 && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <span className="text-white font-black text-xl uppercase">OUT OF STOCK</span>
                </div>
              )}
            </div>
            <div className="p-4 space-y-3">
              <div>
                <h3 className="font-black uppercase text-lg">{product.name}</h3>
                <p className="text-sm font-mono opacity-60">{product.category?.name}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-black text-xl">{formatPrice(product.price)}</span>
                <span className="text-sm font-bold">Stock: {product.totalStock}</span>
              </div>
              <div className="flex gap-2">
                <AdminButton onClick={() => { setEditProduct(product); setShowModal(true); }} variant="yellow" className="flex-1 text-xs py-2" icon={Edit2}>
                  Edit
                </AdminButton>
                <AdminButton onClick={() => deleteProduct(product._id)} variant="red" className="flex-1 text-xs py-2" icon={Trash2}>
                  Delete
                </AdminButton>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {/* Product Modal */}
      {showModal && (
        <ProductModal product={editProduct} categories={categories} onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); fetchProducts(); }} />
      )}
    </div>
  );
};

// Product Modal (Add/Edit)
const ProductModal = ({ product, categories, onClose, onSuccess }) => {
  const [formData, setFormData] = useState(product || {
    name: '',
    description: '',
    shortDesc: '',
    price: '',
    category: '',
    images: [],
    variants: [{ size: 'M', color: 'Black', stock: 10 }],
    tags: '',
    handle: '',
    status: 'active'
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    setUploading(true);
    
    try {
      const token = localStorage.getItem('adminToken');
      const uploadedImages = [];
      
      for (const file of files) {
        const formData = new FormData();
        formData.append('image', file);
        
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
        
        const data = await res.json();
        if (data.success) {
          uploadedImages.push(data.image);
        }
      }
      
      setFormData(prev => ({
        ...prev,
        images: [...(prev.images || []), ...uploadedImages]
      }));
      
      toast.success(`${uploadedImages.length} image(s) uploaded`);
    } catch (error) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const addVariant = () => {
    setFormData(prev => ({
      ...prev,
      variants: [...prev.variants, { size: 'M', color: 'Black', stock: 10 }]
    }));
  };

  const updateVariant = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      variants: prev.variants.map((v, i) => i === index ? { ...v, [field]: value } : v)
    }));
  };

  const removeVariant = (index) => {
    setFormData(prev => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const token = localStorage.getItem('adminToken');
      const url = product ? `/api/admin/products/${product._id}` : '/api/admin/products';
      const method = product ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      if (data.success) {
        toast.success(product ? 'Product updated' : 'Product created');
        onSuccess();
      } else {
        toast.error(data.error || 'Save failed');
      }
    } catch (error) {
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={onClose}>
      <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="w-full max-w-4xl bg-yellow-400 border-4 border-black shadow-[20px_20px_0px_rgba(0,0,0,0.3)] max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="p-6 bg-black text-white flex justify-between items-center border-b-4 border-yellow-400">
          <h2 className="text-3xl font-black uppercase">{product ? 'Edit Product' : 'Add Product'}</h2>
          <button onClick={onClose} className="hover:rotate-90 transition-transform"><X size={32} /></button>
        </div>
        
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 bg-white">
          {/* Images */}
          <div>
            <label className="block font-black uppercase text-sm mb-3">Images</label>
            <div className="grid grid-cols-4 gap-4 mb-4">
              {formData.images?.map((img, idx) => (
                <div key={idx} className="relative aspect-square border-2 border-black">
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => removeImage(idx)} className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <input ref={fileInputRef} type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" />
            <AdminButton type="button" onClick={() => fileInputRef.current?.click()} variant="yellow" disabled={uploading} icon={ImageIcon}>
              {uploading ? 'Uploading...' : 'Upload Images'}
            </AdminButton>
          </div>
          
          {/* Name */}
          <div>
            <label className="block font-black uppercase text-sm mb-2">Product Name</label>
            <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-yellow-400" placeholder="Bandra Bomber" />
          </div>
          
          {/* Category */}
          <div>
            <label className="block font-black uppercase text-sm mb-2">Category</label>
            <select required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-yellow-400">
              <option value="">Select Category</option>
              {categories.map(cat => (
                <option key={cat._id} value={cat._id}>{cat.name}</option>
              ))}
            </select>
          </div>
          
          {/* Price */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-black uppercase text-sm mb-2">Price (₹)</label>
              <input type="number" required value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-yellow-400" placeholder="3499" />
            </div>
            <div>
              <label className="block font-black uppercase text-sm mb-2">Handle</label>
              <input type="text" value={formData.handle} onChange={e => setFormData({...formData, handle: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-yellow-400" placeholder="@bandra_fit" />
            </div>
          </div>
          
          {/* Description */}
          <div>
            <label className="block font-black uppercase text-sm mb-2">Description</label>
            <ReactQuill value={formData.description} onChange={(value) => setFormData({...formData, description: value})} className="bg-white border-2 border-black" />
          </div>
          
          {/* Variants */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <label className="block font-black uppercase text-sm">Variants</label>
              <AdminButton type="button" onClick={addVariant} variant="yellow" className="text-xs py-1" icon={Plus}>
                Add Variant
              </AdminButton>
            </div>
            <div className="space-y-3">
              {formData.variants?.map((variant, idx) => (
                <div key={idx} className="grid grid-cols-4 gap-3 p-4 border-2 border-black bg-gray-50">
                  <input type="text" value={variant.size} onChange={e => updateVariant(idx, 'size', e.target.value)} placeholder="Size" className="px-3 py-2 border-2 border-black font-bold" />
                  <input type="text" value={variant.color} onChange={e => updateVariant(idx, 'color', e.target.value)} placeholder="Color" className="px-3 py-2 border-2 border-black font-bold" />
                  <input type="number" value={variant.stock} onChange={e => updateVariant(idx, 'stock', e.target.value)} placeholder="Stock" className="px-3 py-2 border-2 border-black font-bold" />
                  <button type="button" onClick={() => removeVariant(idx)} className="bg-red-500 text-white font-black border-2 border-black">
                    <Trash2 size={16} className="mx-auto" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          
          {/* Status */}
          <div>
            <label className="block font-black uppercase text-sm mb-2">Status</label>
            <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold">
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </form>
        
        <div className="p-6 bg-black border-t-4 border-yellow-400 flex gap-4">
          <AdminButton type="button" onClick={onClose} variant="red" className="flex-1">
            Cancel
          </AdminButton>
          <AdminButton onClick={handleSubmit} variant="yellow" className="flex-1" disabled={saving} icon={Save}>
            {saving ? 'Saving...' : 'Save Product'}
          </AdminButton>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Orders Tab
const OrdersTab = () => {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchOrders();
  }, [filter]);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`/api/admin/orders?status=${filter}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setOrders(data.orders);
    } catch (error) {
      toast.error('Failed to fetch orders');
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Order status updated');
        fetchOrders();
      }
    } catch (error) {
      toast.error('Update failed');
    }
  };

  const statusColors = {
    pending: 'bg-yellow-400',
    confirmed: 'bg-blue-400',
    processing: 'bg-purple-400',
    shipped: 'bg-orange-400',
    delivered: 'bg-green-400',
    cancelled: 'bg-red-400'
  };

  return (
    <div className="p-12 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-5xl font-black uppercase tracking-tighter mb-2">Orders</h2>
          <p className="font-mono text-sm opacity-60">{orders.length} ORDERS</p>
        </div>
        <div className="flex gap-2">
          {['all', 'pending', 'processing', 'shipped', 'delivered'].map(status => (
            <button key={status} onClick={() => setFilter(status)} className={cn("px-4 py-2 font-bold uppercase text-sm border-2 border-black", filter === status ? 'bg-black text-white' : 'bg-white hover:bg-gray-100')}>
              {status}
            </button>
          ))}
        </div>
      </div>
      
      <div className="space-y-4">
        {orders.map(order => (
          <div key={order._id} className="bg-white border-2 border-black shadow-[6px_6px_0px_rgba(0,0,0,1)] p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-black text-xl uppercase">{order.orderNumber}</h3>
                <p className="text-sm font-mono opacity-60">{new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
              </div>
              <div className="text-right">
                <span className="font-black text-2xl">{formatPrice(order.total)}</span>
                <p className="text-xs font-bold mt-1">{order.paymentMethod.toUpperCase()}</p>
              </div>
            </div>
            
            <div className="flex gap-4 mb-4">
              <span className={cn("px-4 py-2 border-2 border-black font-black uppercase text-sm", statusColors[order.status])}>{order.status}</span>
              <span className={cn("px-4 py-2 border-2 border-black font-black uppercase text-sm", order.paymentStatus === 'paid' ? 'bg-green-200' : 'bg-yellow-200')}>{order.paymentStatus}</span>
            </div>
            
            <div className="mb-4">
              <p className="font-bold text-sm mb-1">SHIP TO:</p>
              <p className="text-sm">{order.shippingAddress.fullName} • {order.shippingAddress.phone}</p>
              <p className="text-sm opacity-60">{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}</p>
            </div>
            
            <div className="flex gap-2">
              {['confirmed', 'processing', 'shipped', 'delivered'].map(status => (
                <AdminButton key={status} onClick={() => updateOrderStatus(order._id, status)} variant={order.status === status ? 'black' : 'yellow'} className="text-xs py-2" disabled={order.status === status || order.status === 'cancelled'}>
                  {status}
                </AdminButton>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Users Tab
const UsersTab = () => {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setUsers(data.users);
    } catch (error) {
      toast.error('Failed to fetch users');
    }
  };

  return (
    <div className="p-12 space-y-8">
      <div>
        <h2 className="text-5xl font-black uppercase tracking-tighter mb-2">Users</h2>
        <p className="font-mono text-sm opacity-60">{users.length} TOTAL USERS</p>
      </div>
      
      <div className="bg-white border-2 border-black shadow-[8px_8px_0px_rgba(0,0,0,1)]">
        <table className="w-full">
          <thead className="bg-black text-white">
            <tr>
              <th className="px-6 py-4 text-left font-black uppercase">Name</th>
              <th className="px-6 py-4 text-left font-black uppercase">Email</th>
              <th className="px-6 py-4 text-left font-black uppercase">Joined</th>
              <th className="px-6 py-4 text-left font-black uppercase">Orders</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user, idx) => (
              <tr key={user._id} className={cn("border-b-2 border-black", idx % 2 === 0 ? 'bg-gray-50' : 'bg-white')}>
                <td className="px-6 py-4 font-bold">{user.name}</td>
                <td className="px-6 py-4 font-mono text-sm">{user.email}</td>
                <td className="px-6 py-4 text-sm">{new Date(user.createdAt).toLocaleDateString('en-IN')}</td>
                <td className="px-6 py-4 font-black">{user.orderCount || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Reviews Tab
const ReviewsTab = () => {
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch('/api/admin/reviews', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setReviews(data.reviews);
    } catch (error) {
      toast.error('Failed to fetch reviews');
    }
  };

  const toggleApproval = async (reviewId, isApproved) => {
    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isApproved: !isApproved })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(isApproved ? 'Review hidden' : 'Review approved');
        fetchReviews();
      }
    } catch (error) {
      toast.error('Update failed');
    }
  };

  return (
    <div className="p-12 space-y-8">
      <div>
        <h2 className="text-5xl font-black uppercase tracking-tighter mb-2">Reviews</h2>
        <p className="font-mono text-sm opacity-60">{reviews.length} TOTAL REVIEWS</p>
      </div>
      
      <div className="space-y-4">
        {reviews.map(review => (
          <div key={review._id} className="bg-white border-2 border-black shadow-[6px_6px_0px_rgba(0,0,0,1)] p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-black uppercase">{review.product?.name}</h3>
                <p className="text-sm font-mono opacity-60">by {review.user?.name} • {new Date(review.createdAt).toLocaleDateString('en-IN')}</p>
              </div>
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={16} className={i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
                ))}
              </div>
            </div>
            
            {review.title && <h4 className="font-bold mb-2">{review.title}</h4>}
            <p className="mb-4 opacity-80">{review.comment}</p>
            
            <div className="flex gap-2">
              <AdminButton onClick={() => toggleApproval(review._id, review.isApproved)} variant={review.isApproved ? 'red' : 'yellow'} className="text-xs py-2">
                {review.isApproved ? 'Hide' : 'Approve'}
              </AdminButton>
              {review.isVerifiedPurchase && (
                <span className="px-3 py-2 bg-green-200 border-2 border-black font-bold text-xs uppercase">Verified Purchase</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* --- MAIN ADMIN APP --- */
export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });

  useEffect(() => {
    checkAdminAuth();
  }, []);

  const checkAdminAuth = async () => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      try {
        const res = await fetch('/api/admin/me', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error('Admin auth check failed');
      }
    }
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm)
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('adminToken', data.token);
        setIsAuthenticated(true);
        toast.success('Welcome back, Admin!');
      } else {
        toast.error(data.error || 'Invalid credentials');
      }
    } catch (error) {
      toast.error('Login failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    setIsAuthenticated(false);
    toast.info('Logged out');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-yellow-400 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl font-black uppercase animate-pulse">Loading...</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-yellow-400 flex items-center justify-center p-4">
        <ToastContainer />
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full max-w-md bg-black border-4 border-black shadow-[20px_20px_0px_rgba(0,0,0,0.3)] overflow-hidden">
          <div className="p-8 bg-yellow-400 border-b-4 border-black">
            <h1 className="text-4xl font-black uppercase tracking-tighter">Gully<span className="text-blue-600">.</span>Admin</h1>
            <p className="text-xs font-mono opacity-60 mt-2">SUPER_ADMIN_ACCESS_ONLY</p>
          </div>
          
          <form onSubmit={handleLogin} className="p-8 space-y-6 bg-white">
            <div>
              <label className="block font-black uppercase text-sm mb-2">Admin Email</label>
              <input type="email" required value={loginForm.email} onChange={e => setLoginForm({...loginForm, email: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-yellow-400" placeholder="admin@gully26.in" />
            </div>
            
            <div>
              <label className="block font-black uppercase text-sm mb-2">Password</label>
              <input type="password" required value={loginForm.password} onChange={e => setLoginForm({...loginForm, password: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-yellow-400" placeholder="••••••••" />
            </div>
            
            <AdminButton type="submit" variant="black" className="w-full">
              Login to Dashboard
            </AdminButton>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-yellow-400 flex">
      <ToastContainer />
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} />
      
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'dashboard' && <DashboardTab />}
        {activeTab === 'products' && <ProductsTab />}
        {activeTab === 'orders' && <OrdersTab />}
        {activeTab === 'users' && <UsersTab />}
        {activeTab === 'reviews' && <ReviewsTab />}
      </div>
    </div>
  );
}