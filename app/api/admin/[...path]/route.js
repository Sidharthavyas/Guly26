// app/api/admin/[...path]/route.js - ALL ADMIN API ROUTES IN ONE FILE
import { NextResponse } from 'next/server';
import { connectDB, verifyPassword, generateToken, verifyToken, generateSlug, uploadToCloudinary, deleteFromCloudinary, getAdminAnalytics } from '@/lib/db';
import { Admin, User, Product, Category, Order, Review, Notification } from '@/lib/models';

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
      case 'GET:me':
        return await getAdminMe(request);
      
      case 'GET:analytics':
        return await getAnalytics(request);
      
      case 'GET:products':
        return await getProducts(request);
      
      case 'GET:orders':
        return await getOrders(request);
      
      case 'GET:users':
        return await getUsers(request);
      
      case 'GET:reviews':
        return await getReviews(request);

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
      case 'POST:login':
        return await adminLogin(request);
      
      case 'POST:upload':
        return await uploadImage(request);
      
      case 'POST:products':
        return await createProduct(request);

      default:
        return NextResponse.json({ success: false, error: 'Route not found' }, { status: 404 });
    }
  } catch (error) {
    console.error(`${route} error:`, error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ═══════════════════════════════════════════════════════════
// PUT HANDLER
// ═══════════════════════════════════════════════════════════
export async function PUT(request, { params }) {
  try {
    await connectDB();

    // PUT /api/admin/products/[id]
    if (params.path[0] === 'products' && params.path[1]) {
      return await updateProduct(request, params.path[1]);
    }

    return NextResponse.json({ success: false, error: 'Route not found' }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ═══════════════════════════════════════════════════════════
// DELETE HANDLER
// ═══════════════════════════════════════════════════════════
export async function DELETE(request, { params }) {
  try {
    await connectDB();

    // DELETE /api/admin/products/[id]
    if (params.path[0] === 'products' && params.path[1]) {
      return await deleteProduct(request, params.path[1]);
    }

    return NextResponse.json({ success: false, error: 'Route not found' }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ═══════════════════════════════════════════════════════════
// PATCH HANDLER
// ═══════════════════════════════════════════════════════════
export async function PATCH(request, { params }) {
  try {
    await connectDB();

    // PATCH /api/admin/orders/[id]
    if (params.path[0] === 'orders' && params.path[1]) {
      return await updateOrder(request, params.path[1]);
    }

    // PATCH /api/admin/reviews/[id]
    if (params.path[0] === 'reviews' && params.path[1]) {
      return await updateReview(request, params.path[1]);
    }

    return NextResponse.json({ success: false, error: 'Route not found' }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ═══════════════════════════════════════════════════════════
// ROUTE HANDLERS
// ═══════════════════════════════════════════════════════════

// POST /api/admin/login
async function adminLogin(request) {
  const { email, password } = await request.json();

  if (!email || !password) {
    return NextResponse.json({ success: false, error: 'Email and password required' }, { status: 400 });
  }

  const admin = await Admin.findOne({ email: email.toLowerCase() });
  if (!admin) {
    return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
  }

  const isValid = await verifyPassword(password, admin.password);
  if (!isValid) {
    return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
  }

  const token = generateToken({ id: admin._id, email: admin.email, role: 'SUPER_ADMIN' });

  return NextResponse.json({
    success: true,
    token,
    admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role }
  });
}

// GET /api/admin/me
async function getAdminMe(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const admin = await Admin.findById(payload.id).select('-password').lean();
  if (!admin) {
    return NextResponse.json({ success: false, error: 'Admin not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, admin });
}

// GET /api/admin/analytics
async function getAnalytics(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get('period') || 'week';

  const analytics = await getAdminAnalytics(period);

  return NextResponse.json({ success: true, analytics });
}

// POST /api/admin/upload
async function uploadImage(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get('image');

  if (!file) {
    return NextResponse.json({ success: false, error: 'No file provided' }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;

  const result = await uploadToCloudinary(base64, 'gully26/products');

  return NextResponse.json({
    success: true,
    image: { url: result.url, publicId: result.publicId, width: result.width, height: result.height }
  });
}

// GET /api/admin/products
async function getProducts(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const products = await Product.find().populate('category', 'name').sort('-createdAt').lean();

  return NextResponse.json({ success: true, products });
}

// POST /api/admin/products
async function createProduct(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const data = await request.json();
  const { name, description, shortDesc, price, category, images, variants, tags, handle, status } = data;

  if (!name || !price || !category) {
    return NextResponse.json({ success: false, error: 'Name, price, and category required' }, { status: 400 });
  }

  const slug = generateSlug(name);

  const existingProduct = await Product.findOne({ slug });
  if (existingProduct) {
    return NextResponse.json({ success: false, error: 'Product name already exists' }, { status: 400 });
  }

  const totalStock = variants?.reduce((sum, v) => sum + (v.stock || 0), 0) || 0;
  const tagArray = typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : tags || [];

  const product = await Product.create({
    name,
    slug,
    description: description || '',
    shortDesc: shortDesc || '',
    price: parseFloat(price),
    category,
    images: images || [],
    variants: variants || [],
    totalStock,
    tags: tagArray,
    handle: handle || '',
    status: status || 'active'
  });

  return NextResponse.json({ success: true, product });
}

// PUT /api/admin/products/[id]
async function updateProduct(request, id) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const data = await request.json();
  const { name, description, shortDesc, price, category, images, variants, tags, handle, status } = data;

  const product = await Product.findById(id);
  if (!product) {
    return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
  }

  if (name && name !== product.name) {
    product.name = name;
    product.slug = generateSlug(name);
  }
  if (description !== undefined) product.description = description;
  if (shortDesc !== undefined) product.shortDesc = shortDesc;
  if (price !== undefined) product.price = parseFloat(price);
  if (category !== undefined) product.category = category;
  if (images !== undefined) product.images = images;
  if (variants !== undefined) {
    product.variants = variants;
    product.totalStock = variants.reduce((sum, v) => sum + (v.stock || 0), 0);
  }
  if (tags !== undefined) {
    product.tags = typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : tags;
  }
  if (handle !== undefined) product.handle = handle;
  if (status !== undefined) product.status = status;

  product.updatedAt = new Date();
  await product.save();

  return NextResponse.json({ success: true, product });
}

// DELETE /api/admin/products/[id]
async function deleteProduct(request, id) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const product = await Product.findById(id);
  if (!product) {
    return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
  }

  for (const image of product.images) {
    if (image.publicId) {
      await deleteFromCloudinary(image.publicId);
    }
  }

  await Product.findByIdAndDelete(id);

  return NextResponse.json({ success: true, message: 'Product deleted' });
}

// GET /api/admin/orders
async function getOrders(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');

  let query = {};
  if (status && status !== 'all') query.status = status;

  const orders = await Order.find(query)
    .populate('user', 'name email')
    .sort('-createdAt')
    .limit(100)
    .lean();

  return NextResponse.json({ success: true, orders });
}

// PATCH /api/admin/orders/[id]
async function updateOrder(request, id) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const { status, trackingNumber, courierName, note } = await request.json();

  const order = await Order.findById(id);
  if (!order) {
    return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 });
  }

  if (status) {
    order.status = status;
    order.statusHistory.push({
      status,
      timestamp: new Date(),
      note: note || `Status updated to ${status}`
    });

    if (status === 'delivered') order.deliveredAt = new Date();
    if (status === 'cancelled') order.cancelledAt = new Date();
  }

  if (trackingNumber) order.trackingNumber = trackingNumber;
  if (courierName) order.courierName = courierName;

  await order.save();

  await Notification.create({
    user: order.user,
    type: 'order_status_update',
    title: `Order ${status}`,
    message: `Your order ${order.orderNumber} is now ${status}.`,
    link: `/orders/${order._id}`
  });

  return NextResponse.json({ success: true, order });
}

// GET /api/admin/users
async function getUsers(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const users = await User.find().select('-password').sort('-createdAt').lean();

  const usersWithStats = await Promise.all(
    users.map(async (user) => {
      const orderCount = await Order.countDocuments({ user: user._id });
      return { ...user, orderCount };
    })
  );

  return NextResponse.json({ success: true, users: usersWithStats });
}

// GET /api/admin/reviews
async function getReviews(request) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const reviews = await Review.find()
    .populate('product', 'name images')
    .populate('user', 'name email')
    .sort('-createdAt')
    .lean();

  return NextResponse.json({ success: true, reviews });
}

// PATCH /api/admin/reviews/[id]
async function updateReview(request, id) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload || payload.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
  }

  const { isApproved } = await request.json();

  const review = await Review.findById(id);
  if (!review) {
    return NextResponse.json({ success: false, error: 'Review not found' }, { status: 404 });
  }

  review.isApproved = isApproved;
  await review.save();

  if (isApproved) {
    const product = await Product.findById(review.product);
    const approvedReviews = await Review.find({ product: product._id, isApproved: true });
    
    const avgRating = approvedReviews.reduce((sum, r) => sum + r.rating, 0) / approvedReviews.length;
    product.rating = Math.round(avgRating * 10) / 10;
    product.reviewCount = approvedReviews.length;
    await product.save();
  }

  return NextResponse.json({ success: true, review });
}