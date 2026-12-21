import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const jsonLimit = (message) => (_req, res) => {
  res.status(429).json({ success: false, message });
};

const skip = () => env.isTest;

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  handler: jsonLimit('Too many requests. Please slow down and try again shortly.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  handler: jsonLimit('Too many authentication attempts. Please try again in a few minutes.'),
});

export const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  handler: jsonLimit('Too many checkout attempts. Please wait a moment and try again.'),
});

export const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 80,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  handler: jsonLimit('Too many requests. Please try again shortly.'),
});
