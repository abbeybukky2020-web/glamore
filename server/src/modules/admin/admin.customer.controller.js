import mongoose from 'mongoose';
import User from '../../models/User.js';
import Order from '../../models/Order.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { badRequest, notFound } from '../../utils/ApiError.js';
import { escapeRegex, paginationMeta, parsePagination, sanitizeUser } from '../../utils/helpers.js';
import { serializeOrder } from '../orders/order.serializer.js';

const PAID_ORDER_MATCH = { 'payment.status': 'paid', status: { $in: ['processing', 'shipped', 'delivered'] } };

/** GET /api/admin/customers */
export const listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const filter = { role: 'customer' };

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }
  if (req.query.status === 'active') filter.isActive = true;
  else if (req.query.status === 'disabled') filter.isActive = false;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const ids = users.map((user) => user._id);
  const stats = await Order.aggregate([
    { $match: { ...PAID_ORDER_MATCH, user: { $in: ids } } },
    { $group: { _id: '$user', orders: { $sum: 1 }, spent: { $sum: '$total' } } },
  ]);
  const statMap = new Map(stats.map((entry) => [String(entry._id), entry]));

  const items = users.map((user) => ({
    ...sanitizeUser(user),
    ordersCount: statMap.get(String(user._id))?.orders || 0,
    totalSpent: statMap.get(String(user._id))?.spent || 0,
  }));

  res.json({ success: true, data: { items, pagination: paginationMeta(total, page, limit) } });
});

/** GET /api/admin/customers/:id */
export const getCustomer = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Customer not found.');
  const user = await User.findOne({ _id: req.params.id, role: 'customer' }).lean();
  if (!user) throw notFound('Customer not found.');

  const [orders, statsAgg, spentAgg] = await Promise.all([
    Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(20).lean(),
    Order.countDocuments({ user: user._id }),
    Order.aggregate([{ $match: { ...PAID_ORDER_MATCH, user: user._id } }, { $group: { _id: null, spent: { $sum: '$total' } } }]),
  ]);

  res.json({
    success: true,
    data: {
      customer: {
        ...sanitizeUser(user),
        ordersCount: statsAgg,
        paidOrdersCount: await Order.countDocuments({ ...PAID_ORDER_MATCH, user: user._id }),
        totalSpent: spentAgg[0]?.spent || 0,
      },
      orders: orders.map(serializeOrder),
    },
  });
});

/** PATCH /api/admin/customers/:id/status — enable or disable a customer account */
export const updateCustomerStatus = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Customer not found.');
  const user = await User.findOne({ _id: req.params.id, role: 'customer' }).select('+refreshTokens');
  if (!user) throw notFound('Customer not found.');

  user.isActive = req.body.isActive;
  if (!user.isActive) {
    // Immediately invalidate every active session.
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.refreshTokens = [];
  }
  await user.save();

  res.json({
    success: true,
    message: user.isActive ? 'Customer account enabled.' : 'Customer account disabled.',
    data: { customer: sanitizeUser(user) },
  });
});
