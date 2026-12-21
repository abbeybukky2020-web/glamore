import Order from '../../models/Order.js';
import Product from '../../models/Product.js';
import User from '../../models/User.js';
import Review from '../../models/Review.js';
import { Message } from '../../models/Message.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { LOW_STOCK_THRESHOLD } from '../../utils/constants.js';
import { serializeOrder } from '../orders/order.serializer.js';

const PAID_MATCH = { 'payment.status': 'paid', status: { $in: ['processing', 'shipped', 'delivered'] } };
const DAY_MS = 24 * 60 * 60 * 1000;
const LAGOS = 'Africa/Lagos';

const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: LAGOS, year: 'numeric', month: '2-digit', day: '2-digit' });
const dayLabelFormatter = new Intl.DateTimeFormat('en-US', { timeZone: LAGOS, day: 'numeric', month: 'short' });

/** GET /api/admin/dashboard — KPIs, sales trend, recent orders, inventory alerts */
export const getDashboard = asyncHandler(async (_req, res) => {
  const since = new Date(Date.now() - 13 * DAY_MS);
  since.setUTCHours(0, 0, 0, 0);

  const [
    revenueAgg,
    totalOrders,
    pendingOrders,
    customersCount,
    productsCount,
    pendingReviews,
    unreadMessages,
    recentOrders,
    topProducts,
    productDocs,
    statusAgg,
    seriesAgg,
  ] = await Promise.all([
    Order.aggregate([{ $match: PAID_MATCH }, { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } }]),
    Order.countDocuments({}),
    Order.countDocuments({ status: 'pending_payment' }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({}),
    Review.countDocuments({ isApproved: false }),
    Message.countDocuments({ isRead: false }),
    Order.find({}).sort({ createdAt: -1 }).limit(6).populate('user', 'name email').lean(),
    Product.find({}).sort({ soldCount: -1 }).limit(5).select('name images price soldCount totalStock category slug').lean(),
    Product.find({ isPublished: true }).select('name slug price images variants totalStock').lean(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { ...PAID_MATCH, createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: LAGOS } },
          revenue: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
    ]),
  ]);

  const revenue = revenueAgg[0]?.revenue || 0;
  const paidOrders = revenueAgg[0]?.orders || 0;

  // Flatten variants to find low-stock / out-of-stock alerts.
  const lowStock = [];
  for (const product of productDocs) {
    for (const variant of product.variants) {
      if (variant.stock <= LOW_STOCK_THRESHOLD) {
        lowStock.push({
          productId: product._id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          image: product.images?.[0]?.url || '',
          variantId: variant._id,
          variantLabel: variant.label,
          stock: variant.stock,
        });
      }
    }
  }
  lowStock.sort((a, b) => a.stock - b.stock);

  // 14-day sales series (zero-filled) in West Africa Time.
  const seriesMap = new Map(seriesAgg.map((entry) => [entry._id, entry]));
  const salesSeries = [];
  for (let i = 13; i >= 0; i -= 1) {
    const date = new Date(Date.now() - i * DAY_MS);
    const key = dayKeyFormatter.format(date);
    const entry = seriesMap.get(key);
    salesSeries.push({
      date: key,
      label: dayLabelFormatter.format(date),
      revenue: entry?.revenue || 0,
      orders: entry?.orders || 0,
    });
  }

  const statusBreakdown = { pending_payment: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
  for (const entry of statusAgg) statusBreakdown[entry._id] = entry.count;

  res.json({
    success: true,
    data: {
      stats: {
        revenue,
        paidOrders,
        totalOrders,
        pendingOrders,
        averageOrderValue: paidOrders ? Math.round(revenue / paidOrders) : 0,
        customers: customersCount,
        products: productsCount,
        pendingReviews,
        unreadMessages,
        lowStockCount: lowStock.length,
      },
      salesSeries,
      statusBreakdown,
      recentOrders: recentOrders.map(serializeOrder),
      topProducts: topProducts.map((product) => ({
        id: product._id,
        name: product.name,
        slug: product.slug,
        image: product.images?.[0]?.url || '',
        price: product.price,
        soldCount: product.soldCount || 0,
        totalStock: product.totalStock || 0,
      })),
      lowStock: lowStock.slice(0, 8),
      lowStockThreshold: LOW_STOCK_THRESHOLD,
    },
  });
});
