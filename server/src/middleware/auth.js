import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { forbidden, unauthorized } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function extractToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

/** Requires a valid access token belonging to an active user. */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) throw unauthorized('Please sign in to continue.');

  let payload;
  try {
    payload = jwt.verify(token, env.accessSecret);
  } catch {
    throw unauthorized('Your session has expired. Please sign in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw unauthorized('Your account is unavailable. Please contact support.');
  if (user.tokenVersion !== payload.tv) throw unauthorized('Your session is no longer valid. Please sign in again.');

  req.user = user;
  next();
});

/** Attaches req.user when a valid token is present; never rejects. */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.accessSecret);
    const user = await User.findById(payload.sub);
    if (user && user.isActive && user.tokenVersion === payload.tv) req.user = user;
  } catch {
    /* ignore invalid tokens for optional auth */
  }
  next();
});

export const adminOnly = (req, _res, next) => {
  if (!req.user) return next(unauthorized('Please sign in to continue.'));
  if (req.user.role !== 'admin') return next(forbidden('Administrator access is required.'));
  next();
};
