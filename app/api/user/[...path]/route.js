// app/api/user/[...path]/route.js - ALL USER API ROUTES IN ONE FILE
import { NextResponse } from 'next/server';
import { connectDB, hashPassword, verifyPassword, generateToken, verifyToken, getSimilarProducts } from '@/lib/db';
import { User, Product, Category, Cart, Order, Review, Notification } from '@/lib/models';

// ═══════════════════════════════════════════════════════════
// ROUTER - Routes requests to correct handler
// ═══════════════════════════════════════════════════════════
function getRoute(path, method) {
  const route = path.join('/');
  return `${method}:${route}`;
}

// ═══════════════════════════════════════════════════════════
// GET HANDLER
// ═══════════════════════════════════════════════════════════
export async function GET(request, { params }) {
  const route = getRoute(params.path, 'GET');
  
  try {
    await connectDB();

    switch (route) {
      // GET /api/user/products
      case 'GET:products':
        return await getProducts(request);
      
      // GET /api/user/categories
      case 'GET:categories':
        return await getCategories();
      
      // GET /api/user/auth/me
      case 'GET:auth/me':
        return await getMe(request);
      
      // GET /api/user/cart
      case 'GET:cart':
        return await getCart(request);
      
      // GET /api/user/wishlist
      case 'GET:wishlist':
        return await getWishlist(request);

      default:
        return NextResponse.json({ success: false, error: 'Route not found' }, { status: 404 });
    }
  } catch (error) {
    console.error(`${route} error:`, error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ═══════════════════════════════════════════════════════════
// POST HANDLER
// ═══════════════════════════════════════════════════════════
export async function POST(request, { params }) {
  const route = getRoute(params.path, 'POST');
  
  try {
    await connectDB();

    switch (route) {
      // POST /api/user/auth/signup
      case 'POST:auth/signup':
        return await signup(request);
      
      // POST /api/user/auth/login
      case 'POST:auth/login':
        return await login(request);
      
      // POST /api/user/cart
      case 'POST:cart':
        return await addToCart(request);
      
      // POST /api/user/wishlist
      case 'POST:wishlist':
        return await toggleWishlist(request);
      
      // POST /api/user/checkout
      case 'POST:checkout':
        return await checkout(request);
      
      // POST /api/user/checkout/verify
      case 'POST:checkout/verify':
        return await verifyPayment(request);

      default:
        return NextResponse.json({ success: false, error: 'Route not found' }, { status: 404 });
    }
  } catch (error) {
    console.error(`${route} error:`, error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ═══════════════════════════════════════════════════════════
// DELETE HANDLER
// ═══════════════════════════════════════════════════════════
export async function DELETE(request, { params }) {
  const route = getRoute(params.path, 'DELETE');
  
  try {
    await connectDB();

    // DELETE /api/user/cart/[itemId]
    if (params.path[0] === 'cart' && params.path[1]) {
      return await removeFromCart(request, params.path[1]);
    }

    return NextResponse.json({ success: false, error: 'Route not found' }, { status: 404 });
  } catch (error) {
    console.error(`${route} error:`, error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ═══════════════════════════════════════════════════════════
// ROUTE HANDLERS
// ═══════════════════════════════════════════════════════════

// GET /api/user/products
async function getProducts(request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const search = searchParams.get('search');
  const minPrice = searchParams.get('minPrice');
  const maxPrice = searchParams.get('maxPrice');
  const inStock = searchParams.get('inStock') === 'true';
  const sort = searchParams.get('sort') || '-createdAt';
  const limit = parseInt(searchParams.get('limit') || '50');

  let query = { status: 'active' };

  if (category && category !== 'All') {
    const cat = await Category.findOne({ name: category });
    if (cat) query.category = cat._id;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { tags: { $in: [new RegExp(search, 'i')] } }
    ];
  }

  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = parseFloat(minPrice);
    if (maxPrice) query.price.$lte = parseFloat(maxPrice);
  }

  if (inStock) query.totalStock = { $gt: 0 };

  const sortMap = {
    'price-asc': 'price',
    'price-desc': '-price',
    'newest': '-createdAt',
    'popular': '-salesCount'
  };
  const sortBy = sortMap[sort] || '-createdAt';

  const products = await Product.find(query)
    .populate('category', 'name slug')
    .sort(sortBy)
    .limit(limit)
    .lean();

  return NextResponse.json({ success: true, products });
}

// GET /api/user/categories
async function getCategories() {
  const categories = await Category.find({ isActive: true }).sort('name').lean();
  return NextResponse.json({ success: true, categories });
}

// POST /api/user/auth/signup
async function signup(request) {
  const { name, email, password } = await request.json();

  if (!name || !email || !password) {
    return NextResponse.json({ success: false, error: 'All fields required' }, { status: 400 });
  }

  if (password.length < 6) {
    return NextResponse.json({ success: false, error: 'Password must be 6+ characters' }, { status: 400 });
  }

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return NextResponse.json({ success: false, error: 'Email already registered' }, { status: 400 });
  }

  const hashedPassword = await hashPassword(password);
  const user = await User.create({ name, email: email.toLowerCase(), password: hashedPassword });

  const token = generateToken({ id: user._id, email: user.email, role: 'USER' });

  return NextResponse.json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email }
  });
}

// POST /api/user/auth/login
async function login(request) {
  const { email, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json({ success: false, error: 'Email and password required' }, { status: 400 });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
  }

  const isValid = await verifyPassword(password, user.password);
  if (!isValid) {
    return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
  }

  const token = generateToken({ id: user._id, email: user.email, role: 'USER' });

  return NextResponse.json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email }
  });
}

// GET /api/user/auth/me
async function getMe(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'USER') {
    return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
  }

  const user = await User.findById(payload.id).select('-password').lean();
  if (!user) {
    return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, user });
}

// GET /api/user/cart
async function getCart(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
  }

  let cart = await Cart.findOne({ user: payload.id })
    .populate({
      path: 'items.product',
      select: 'name slug price images totalStock category variants',
      populate: { path: 'category', select: 'name' }
    })
    .lean();

  if (!cart) {
    cart = await Cart.create({ user: payload.id, items: [] });
  }

  cart.items = cart.items.filter(item => item.product !== null);

  return NextResponse.json({ success: true, cart });
}

// POST /api/user/cart
async function addToCart(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
  }

  const { productId, variant, quantity = 1 } = await request.json();

  if (!productId) {
    return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
  }

  const product = await Product.findById(productId);
  if (!product) {
    return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
  }

  if (variant && product.variants?.length > 0) {
    const productVariant = product.variants.find(
      v => v.size === variant.size && v.color === variant.color
    );
    
    if (!productVariant || productVariant.stock < quantity) {
      return NextResponse.json({ success: false, error: 'Insufficient stock' }, { status: 400 });
    }
  } else if (product.totalStock < quantity) {
    return NextResponse.json({ success: false, error: 'Insufficient stock' }, { status: 400 });
  }

  let cart = await Cart.findOne({ user: payload.id });
  if (!cart) {
    cart = await Cart.create({ user: payload.id, items: [] });
  }

  const existingItemIndex = cart.items.findIndex(item => 
    item.product.toString() === productId &&
    JSON.stringify(item.variant) === JSON.stringify(variant)
  );

  if (existingItemIndex > -1) {
    cart.items[existingItemIndex].quantity += quantity;
  } else {
    cart.items.push({
      product: productId,
      variant: variant || {},
      quantity,
      price: variant?.price || product.price
    });
  }

  await cart.save();

  cart = await Cart.findById(cart._id)
    .populate({
      path: 'items.product',
      select: 'name slug price images totalStock category variants',
      populate: { path: 'category', select: 'name' }
    });

  return NextResponse.json({ success: true, cart });
}

// DELETE /api/user/cart/[itemId]
async function removeFromCart(request, itemId) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
  }

  let cart = await Cart.findOne({ user: payload.id });
  if (!cart) {
    return NextResponse.json({ success: false, error: 'Cart not found' }, { status: 404 });
  }

  cart.items = cart.items.filter(item => item._id.toString() !== itemId);
  await cart.save();

  cart = await Cart.findById(cart._id)
    .populate({
      path: 'items.product',
      select: 'name slug price images totalStock category variants',
      populate: { path: 'category', select: 'name' }
    });

  return NextResponse.json({ success: true, cart });
}

// GET /api/user/wishlist
async function getWishlist(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
  }

  const user = await User.findById(payload.id)
    .populate({
      path: 'wishlist',
      select: 'name slug price images totalStock category',
      populate: { path: 'category', select: 'name' }
    })
    .lean();

  return NextResponse.json({ success: true, wishlist: user.wishlist || [] });
}

// POST /api/user/wishlist
async function toggleWishlist(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
  }

  const { productId } = await request.json();

  if (!productId) {
    return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });
  }

  const user = await User.findById(payload.id);
  const index = user.wishlist.indexOf(productId);
  let added = false;

  if (index > -1) {
    user.wishlist.splice(index, 1);
  } else {
    user.wishlist.push(productId);
    added = true;
  }

  await user.save();

  return NextResponse.json({ success: true, added, wishlist: user.wishlist });
}

// POST /api/user/checkout
async function checkout(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
  }

  const { shippingAddress, paymentMethod } = await request.json();

  if (!shippingAddress || !paymentMethod) {
    return NextResponse.json({ success: false, error: 'Shipping address and payment method required' }, { status: 400 });
  }

  const cart = await Cart.findOne({ user: payload.id }).populate('items.product');

  if (!cart || cart.items.length === 0) {
    return NextResponse.json({ success: false, error: 'Cart is empty' }, { status: 400 });
  }

  const orderItems = [];
  let subtotal = 0;

  for (const item of cart.items) {
    if (!item.product) continue;

    const product = item.product;
    const itemSubtotal = item.price * item.quantity;
    subtotal += itemSubtotal;

    orderItems.push({
      product: product._id,
      productSnapshot: { name: product.name, image: product.images[0]?.url, price: item.price },
      variant: item.variant,
      quantity: item.quantity,
      price: item.price,
      subtotal: itemSubtotal
    });
  }

  const shipping = subtotal > 2000 ? 0 : 100;
  const tax = Math.round(subtotal * 0.18);
  const total = subtotal + shipping + tax;

  const { generateOrderNumber } = await import('@/lib/db');
  const orderNumber = generateOrderNumber();

  const order = await Order.create({
    orderNumber,
    user: payload.id,
    items: orderItems,
    subtotal,
    shipping,
    tax,
    total,
    shippingAddress,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
    status: 'pending',
    statusHistory: [{ status: 'pending', timestamp: new Date(), note: 'Order created' }]
  });

  cart.items = [];
  await cart.save();

  if (paymentMethod === 'razorpay' || paymentMethod === 'upi') {
    const { createRazorpayOrder } = await import('@/lib/db');
    const razorpayOrder = await createRazorpayOrder(total, orderNumber);
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    return NextResponse.json({
      success: true,
      order,
      razorpayOrder: { id: razorpayOrder.id, amount: razorpayOrder.amount, currency: razorpayOrder.currency },
      razorpayKey: process.env.RAZORPAY_KEY_ID
    });
  }

  return NextResponse.json({ success: true, order });
}

// POST /api/user/checkout/verify
async function verifyPayment(request) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = await request.json();

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !orderId) {
    return NextResponse.json({ success: false, error: 'Missing payment data' }, { status: 400 });
  }

  const { verifyRazorpaySignature } = await import('@/lib/db');
  const isValid = verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);

  if (!isValid) {
    return NextResponse.json({ success: false, error: 'Invalid signature' }, { status: 400 });
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
  }

  order.razorpayPaymentId = razorpay_payment_id;
  order.razorpaySignature = razorpay_signature;
  order.paymentStatus = 'paid';
  order.status = 'confirmed';
  order.statusHistory.push({ status: 'confirmed', timestamp: new Date(), note: 'Payment verified' });

  await order.save();

  await Notification.create({
    user: order.user,
    type: 'order_confirmed',
    title: 'Order Confirmed',
    message: `Your order ${order.orderNumber} has been confirmed.`,
    link: `/orders/${order._id}`
  });

  return NextResponse.json({ success: true, order });
}