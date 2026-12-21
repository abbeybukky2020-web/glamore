import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, tv: user.tokenVersion || 0 },
    env.accessSecret,
    { expiresIn: env.accessTtl }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    { sub: String(user._id), tv: user.tokenVersion || 0, jti: crypto.randomBytes(16).toString('hex') },
    env.refreshSecret,
    { expiresIn: `${env.refreshDays}d` }
  );
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/auth',
  };
}

export function setRefreshCookie(res, token) {
  res.cookie(env.cookieName, token, {
    ...cookieOptions(),
    maxAge: env.refreshDays * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie(env.cookieName, cookieOptions());
}

/**
 * Creates a new refresh token, stores its hash on the user (max 10 active sessions)
 * and sets the httpOnly cookie. Returns a fresh access token.
 * The user document must include `refreshTokens`.
 */
export async function issueSession(user, res) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const expiresAt = new Date(Date.now() + env.refreshDays * 24 * 60 * 60 * 1000);
  const now = new Date();
  const active = (user.refreshTokens || []).filter((entry) => entry.expiresAt > now);
  active.push({ tokenHash: hashToken(refreshToken), expiresAt });
  user.refreshTokens = active.slice(-10);
  await user.save();
  setRefreshCookie(res, refreshToken);
  return accessToken;
}
