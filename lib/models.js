// lib/models.js - ALL DATABASE MODELS (MONGOOSE)
import mongoose from 'mongoose';

const { Schema, models, model } = mongoose;

// ═══════════════════════════════════════════════════════════
// 1. ADMIN SCHEMA (SINGLE ADMIN ONLY)
// ═══════════════════════════════════════════════════════════
const AdminSchema = new Schema({
  email: { type: String, required: true, unique: true, default: 'admin@gully26.in' },
  password: { type: String, required: true }, // bcrypt hashed
  name: { type: String, default: 'Gully Admin' },
  role: { type: String, default: 'SUPER_ADMIN' },
  createdAt: { type: Date, default: Date.now }
});

// ═══════════════════════════════════════════════════════════
// 2. USER SCHEMA
// ═══════════════════════════════════════════════════════════
const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // bcrypt hashed
  phone: { type: String },
  addresses: [{
    label: String, // 'Home', 'Work'
    fullName: String,
    phone: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String,
    isDefault: { type: Boolean, default: false }
  }],
  wishlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// ═══════════════════════════════════════════════════════════
// 3. CATEGORY SCHEMA
// ═══════════════════════════════════════════════════════════
const CategorySchema = new Schema({
  name: { type: String, required: true, unique: true }, // 'Street', 'Fusion'
  slug: { type: String, required: true, unique: true },
  description: String,
  image: String,
  isActive: { type: Boolean, default: true }
});

// ═══════════════════════════════════════════════════════════
// 4. PRODUCT SCHEMA (WITH VARIANTS)
// ═══════════════════════════════════════════════════════════
const ProductSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  shortDesc: String,
  price: { type: Number, required: true },
  compareAtPrice: Number, // Original price for discount display
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  images: [{ 
    url: String, 
    publicId: String, // Cloudinary public_id for deletion
    alt: String 
  }],
  
  // Variants (Size/Color combinations)
  variants: [{
    size: { type: String, enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'FREE'] },
    color: { type: String }, // 'Black', 'Yellow', 'Blue'
    colorHex: String, // '#000000'
    sku: { type: String, unique: true, sparse: true },
    stock: { type: Number, default: 0 },
    price: Number, // Optional: variant-specific price
    image: String // Optional: variant-specific image
  }],
  
  // Total stock (sum of all variant stocks)
  totalStock: { type: Number, default: 0 },
  
  // SEO & Metadata
  tags: [String], // ['streetwear', 'bomber', 'neon']
  handle: String, // '@bandra_fit'
  
  // Status
  status: { type: String, enum: ['draft', 'active', 'archived'], default: 'active' },
  isFeatured: { type: Boolean, default: false },
  
  // Stats
  viewCount: { type: Number, default: 0 },
  salesCount: { type: Number, default: 0 },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  reviewCount: { type: Number, default: 0 },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Index for search
ProductSchema.index({ name: 'text', description: 'text', tags: 'text' });

// ═══════════════════════════════════════════════════════════
// 5. CART SCHEMA (PERSISTENT)
// ═══════════════════════════════════════════════════════════
const CartSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [{
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    variant: {
      size: String,
      color: String,
      sku: String
    },
    quantity: { type: Number, default: 1, min: 1 },
    price: Number, // Price at time of adding to cart
    addedAt: { type: Date, default: Date.now }
  }],
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// ═══════════════════════════════════════════════════════════
// 6. ORDER SCHEMA
// ═══════════════════════════════════════════════════════════
const OrderSchema = new Schema({
  orderNumber: { type: String, required: true, unique: true }, // GUL26-20260115-XXXX
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  
  items: [{
    product: { type: Schema.Types.ObjectId, ref: 'Product' },
    productSnapshot: { // Store snapshot in case product is deleted
      name: String,
      image: String,
      price: Number
    },
    variant: {
      size: String,
      color: String,
      sku: String
    },
    quantity: Number,
    price: Number,
    subtotal: Number
  }],
  
  // Pricing
  subtotal: { type: Number, required: true },
  shipping: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },
  
  // Shipping Address
  shippingAddress: {
    fullName: String,
    phone: String,
    addressLine1: String,
    addressLine2: String,
    city: String,
    state: String,
    pincode: String
  },
  
  // Payment
  paymentMethod: { 
    type: String, 
    enum: ['razorpay', 'upi', 'cod'], 
    required: true 
  },
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'paid', 'failed', 'refunded'], 
    default: 'pending' 
  },
  razorpayOrderId: String,
  razorpayPaymentId: String,
  razorpaySignature: String,
  
  // Order Status
  status: { 
    type: String, 
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'], 
    default: 'pending' 
  },
  
  // Status Timeline
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    note: String
  }],
  
  // Tracking
  trackingNumber: String,
  courierName: String,
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  deliveredAt: Date,
  cancelledAt: Date
}, { timestamps: true });

// ═══════════════════════════════════════════════════════════
// 7. REVIEW SCHEMA
// ═══════════════════════════════════════════════════════════
const ReviewSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: Schema.Types.ObjectId, ref: 'Order' }, // Verified purchase
  
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: String,
  comment: { type: String, required: true },
  images: [String], // Cloudinary URLs
  
  isVerifiedPurchase: { type: Boolean, default: false },
  isApproved: { type: Boolean, default: false }, // Admin moderation
  
  helpful: { type: Number, default: 0 }, // Upvotes
  
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Prevent multiple reviews per user per product
ReviewSchema.index({ product: 1, user: 1 }, { unique: true });

// ═══════════════════════════════════════════════════════════
// 8. Q&A SCHEMA (Product Questions)
// ═══════════════════════════════════════════════════════════
const QASchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  
  question: { type: String, required: true },
  answer: String,
  answeredBy: { type: Schema.Types.ObjectId, ref: 'Admin' },
  answeredAt: Date,
  
  isPublished: { type: Boolean, default: false },
  
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// ═══════════════════════════════════════════════════════════
// 9. NOTIFICATION SCHEMA
// ═══════════════════════════════════════════════════════════
const NotificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    enum: ['order_confirmed', 'order_shipped', 'order_delivered', 'stock_alert', 'review_reply'], 
    required: true 
  },
  title: String,
  message: String,
  link: String,
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// ═══════════════════════════════════════════════════════════
// 10. STOCK ALERT SCHEMA (Back-in-Stock Notifications)
// ═══════════════════════════════════════════════════════════
const StockAlertSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variant: {
    size: String,
    color: String
  },
  email: { type: String, required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  isNotified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// ═══════════════════════════════════════════════════════════
// EXPORT ALL MODELS
// ═══════════════════════════════════════════════════════════
export const Admin = models.Admin || model('Admin', AdminSchema);
export const User = models.User || model('User', UserSchema);
export const Category = models.Category || model('Category', CategorySchema);
export const Product = models.Product || model('Product', ProductSchema);
export const Cart = models.Cart || model('Cart', CartSchema);
export const Order = models.Order || model('Order', OrderSchema);
export const Review = models.Review || model('Review', ReviewSchema);
export const QA = models.QA || model('QA', QASchema);
export const Notification = models.Notification || model('Notification', NotificationSchema);
export const StockAlert = models.StockAlert || model('StockAlert', StockAlertSchema);