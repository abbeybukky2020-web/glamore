import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: { type: String, required: [true, 'Email is required'], trim: true, lowercase: true, maxlength: 120 },
    subject: { type: String, trim: true, default: 'General enquiry', maxlength: 140 },
    message: { type: String, required: [true, 'Message is required'], trim: true, minlength: 5, maxlength: 2000 },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Message = mongoose.model('Message', messageSchema);

const subscriberSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 120 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Subscriber = mongoose.model('Subscriber', subscriberSchema);
