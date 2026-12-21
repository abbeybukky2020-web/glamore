import { Message, Subscriber } from '../../models/Message.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notFound } from '../../utils/ApiError.js';
import { paginationMeta, parsePagination } from '../../utils/helpers.js';

/* ───────────── Public endpoints ───────────── */

/** POST /api/messages — contact form */
export const createMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  await Message.create({ name, email, subject: subject || 'General enquiry', message });
  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out! Our team will get back to you within 24 hours.',
  });
});

/** POST /api/subscribers — newsletter signup */
export const subscribe = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const existing = await Subscriber.findOne({ email }).lean();
  if (existing) {
    if (!existing.isActive) await Subscriber.updateOne({ _id: existing._id }, { $set: { isActive: true } });
    return res.json({ success: true, message: "You're already on the list — thank you for being part of GLAMORE!" });
  }
  await Subscriber.create({ email });
  res.status(201).json({
    success: true,
    message: "You're on the list! Watch your inbox for new arrivals and exclusive offers.",
  });
});

/* ───────────── Admin endpoints ───────────── */

/** GET /api/admin/messages?status=unread|all */
export const listMessages = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const filter = req.query.status === 'unread' ? { isRead: false } : {};
  const [messages, total, unreadCount] = await Promise.all([
    Message.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Message.countDocuments(filter),
    Message.countDocuments({ isRead: false }),
  ]);
  res.json({
    success: true,
    data: {
      items: messages.map((m) => ({
        id: m._id,
        name: m.name,
        email: m.email,
        subject: m.subject,
        message: m.message,
        isRead: m.isRead,
        createdAt: m.createdAt,
      })),
      pagination: paginationMeta(total, page, limit),
      unreadCount,
    },
  });
});

/** PATCH /api/admin/messages/:id — mark read/unread */
export const updateMessage = asyncHandler(async (req, res) => {
  const message = await Message.findByIdAndUpdate(
    req.params.id,
    { $set: { isRead: req.body.isRead } },
    { new: true }
  ).lean();
  if (!message) throw notFound('Message not found.');
  res.json({ success: true, message: message.isRead ? 'Message marked as read.' : 'Message marked as unread.' });
});

/** DELETE /api/admin/messages/:id */
export const deleteMessage = asyncHandler(async (req, res) => {
  const message = await Message.findByIdAndDelete(req.params.id);
  if (!message) throw notFound('Message not found.');
  res.json({ success: true, message: 'Message deleted.' });
});

/** GET /api/admin/subscribers */
export const listSubscribers = asyncHandler(async (_req, res) => {
  const subscribers = await Subscriber.find({ isActive: true }).sort({ createdAt: -1 }).limit(500).lean();
  res.json({
    success: true,
    data: {
      items: subscribers.map((s) => ({ id: s._id, email: s.email, createdAt: s.createdAt })),
      total: subscribers.length,
    },
  });
});

/** DELETE /api/admin/subscribers/:id */
export const deleteSubscriber = asyncHandler(async (req, res) => {
  const subscriber = await Subscriber.findByIdAndDelete(req.params.id);
  if (!subscriber) throw notFound('Subscriber not found.');
  res.json({ success: true, message: 'Subscriber removed.' });
});
