// lib/db.js - DATABASE CONNECTION + HELPER FUNCTIONS
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// ═══════════════════════════════════════════════════════════
// DATABASE CONNECTION (MongoDB Atlas Free Tier)
// ═══════════════════════════════════════════════════════════
const MONGODB_URI = process.env.MONGODB_URI;
const JWT_SECRET = process.env.JWT_SECRET || 'gully26-secret-key-change-in-production';

if (!MONGODB_URI) {
  throw new Error('❌ Please define MONGODB_URI in .env.local');
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      console.log('✅ MongoDB Connected:', mongoose.connection.host);
      return mongoose;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

// ═══════════════════════════════════════════════════════════
// AUTH UTILITIES
// ═══════════════════════════════════════════════════════════

// Hash password
export async function hashPassword(password) {
  return await bcrypt.hash(password, 12);
}

// Compare password
export async function verifyPassword(password, hashedPassword) {
  return await bcrypt.compare(password, hashedPassword);
}

// Generate JWT token
export function generateToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

// Verify JWT token
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// ═══════════════════════════════════════════════════════════
// ORDER NUMBER GENERATOR
// ═══════════════════════════════════════════════════════════
export function generateOrderNumber() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `GUL26-${year}${month}${day}-${random}`;
}

// ═══════════════════════════════════════════════════════════
// SLUG GENERATOR
// ═══════════════════════════════════════════════════════════
export function generateSlug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// ═══════════════════════════════════════════════════════════
// CLOUDINARY UTILITIES
// ═══════════════════════════════════════════════════════════
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Upload image to Cloudinary
export async function uploadToCloudinary(file, folder = 'gully26') {
  try {
    const result = await cloudinary.uploader.upload(file, {
      folder: folder,
      transformation: [
        { width: 1200, height: 1500, crop: 'limit' },
        { quality: 'auto', fetch_format: 'auto' }
      ]
    });
    
    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height
    };
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    throw new Error('Image upload failed');
  }
}

// Delete image from Cloudinary
export async function deleteFromCloudinary(publicId) {
  try {
    await cloudinary.uploader.destroy(publicId);
    return true;
  } catch (error) {
    console.error('Cloudinary delete error:', error);
    return false;
  }
}

// ═══════════════════════════════════════════════════════════
// STOCK MANAGEMENT
// ═══════════════════════════════════════════════════════════

// Update product total stock (sum of all variants)
export async function updateProductStock(productId) {
  const { Product } = await import('./models');
  const product = await Product.findById(productId);
  
  if (!product) return;
  
  const totalStock = product.variants.reduce((sum, variant) => sum + (variant.stock || 0), 0);
  product.totalStock = totalStock;
  await product.save();
  
  return totalStock;
}

// Reserve stock (during checkout)
export async function reserveStock(items) {
  const { Product } = await import('./models');
  
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) throw new Error(`Product ${item.product} not found`);
    
    const variant = product.variants.find(
      v => v.size === item.variant.size && v.color === item.variant.color
    );
    
    if (!variant || variant.stock < item.quantity) {
      throw new Error(`Insufficient stock for ${product.name}`);
    }
    
    variant.stock -= item.quantity;
    await product.save();
    await updateProductStock(product._id);
  }
}

// Release stock (if payment fails)
export async function releaseStock(items) {
  const { Product } = await import('./models');
  
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) continue;
    
    const variant = product.variants.find(
      v => v.size === item.variant.size && v.color === item.variant.color
    );
    
    if (variant) {
      variant.stock += item.quantity;
      await product.save();
      await updateProductStock(product._id);
    }
  }
}

// ═══════════════════════════════════════════════════════════
// SEARCH UTILITIES (FUZZY SEARCH)
// ═══════════════════════════════════════════════════════════

// Simple fuzzy search implementation
export function fuzzyMatch(text, query) {
  const pattern = query.toLowerCase().split('').join('.*');
  const regex = new RegExp(pattern);
  return regex.test(text.toLowerCase());
}

// Search products with fuzzy matching
export async function searchProducts(query, filters = {}) {
  const { Product } = await import('./models');
  
  let searchQuery = {};
  
  // Text search (MongoDB text index)
  if (query) {
    searchQuery.$text = { $search: query };
  }
  
  // Category filter
  if (filters.category) {
    searchQuery.category = filters.category;
  }
  
  // Price range filter
  if (filters.minPrice || filters.maxPrice) {
    searchQuery.price = {};
    if (filters.minPrice) searchQuery.price.$gte = filters.minPrice;
    if (filters.maxPrice) searchQuery.price.$lte = filters.maxPrice;
  }
  
  // Stock filter
  if (filters.inStock) {
    searchQuery.totalStock = { $gt: 0 };
  }
  
  // Active products only
  searchQuery.status = 'active';
  
  const products = await Product.find(searchQuery)
    .populate('category')
    .sort(filters.sort || { createdAt: -1 })
    .limit(filters.limit || 50);
  
  return products;
}

// ═══════════════════════════════════════════════════════════
// SIMILAR PRODUCTS ALGORITHM
// ═══════════════════════════════════════════════════════════
export async function getSimilarProducts(productId, limit = 4) {
  const { Product } = await import('./models');
  
  const product = await Product.findById(productId);
  if (!product) return [];
  
  const priceRange = product.price * 0.3; // ±30% price range
  
  const similar = await Product.find({
    _id: { $ne: productId },
    category: product.category,
    price: {
      $gte: product.price - priceRange,
      $lte: product.price + priceRange
    },
    status: 'active',
    totalStock: { $gt: 0 }
  })
  .limit(limit)
  .populate('category');
  
  return similar;
}

// ═══════════════════════════════════════════════════════════
// ANALYTICS HELPERS
// ═══════════════════════════════════════════════════════════

export async function getAdminAnalytics(period = 'week') {
  const { Order, Product, User } = await import('./models');
  
  const now = new Date();
  let startDate;
  
  switch(period) {
    case 'today':
      startDate = new Date(now.setHours(0, 0, 0, 0));
      break;
    case 'week':
      startDate = new Date(now.setDate(now.getDate() - 7));
      break;
    case 'month':
      startDate = new Date(now.setMonth(now.getMonth() - 1));
      break;
    default:
      startDate = new Date(now.setDate(now.getDate() - 7));
  }
  
  // Total revenue
  const orders = await Order.find({
    createdAt: { $gte: startDate },
    paymentStatus: 'paid'
  });
  
  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const totalOrders = orders.length;
  
  // Top products
  const topProducts = await Product.find({ status: 'active' })
    .sort({ salesCount: -1 })
    .limit(10)
    .select('name salesCount price images');
  
  // Total users
  const totalUsers = await User.countDocuments();
  const newUsers = await User.countDocuments({ createdAt: { $gte: startDate } });
  
  return {
    totalRevenue,
    totalOrders,
    averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
    topProducts,
    totalUsers,
    newUsers
  };
}

// ═══════════════════════════════════════════════════════════
// RAZORPAY UTILITIES
// ═══════════════════════════════════════════════════════════
import Razorpay from 'razorpay';
import crypto from 'crypto';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export async function createRazorpayOrder(amount, orderId) {
  try {
    const options = {
      amount: amount * 100, // Convert to paise
      currency: 'INR',
      receipt: orderId,
      payment_capture: 1
    };
    
    const razorpayOrder = await razorpay.orders.create(options);
    return razorpayOrder;
  } catch (error) {
    console.error('Razorpay order creation error:', error);
    throw new Error('Payment initialization failed');
  }
}

export function verifyRazorpaySignature(orderId, paymentId, signature) {
  const text = orderId + '|' + paymentId;
  const generatedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(text)
    .digest('hex');
  
  return generatedSignature === signature;
}

// ═══════════════════════════════════════════════════════════
// EXPORT ALL UTILITIES
// ═══════════════════════════════════════════════════════════
export default {
  connectDB,
  hashPassword,
  verifyPassword,
  generateToken,
  verifyToken,
  generateOrderNumber,
  generateSlug,
  uploadToCloudinary,
  deleteFromCloudinary,
  updateProductStock,
  reserveStock,
  releaseStock,
  fuzzyMatch,
  searchProducts,
  getSimilarProducts,
  getAdminAnalytics,
  createRazorpayOrder,
  verifyRazorpaySignature
};