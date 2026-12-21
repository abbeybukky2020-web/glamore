import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../../models/User.js';
import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import ApiError, { badRequest, conflict, forbidden, unauthorized } from '../../utils/ApiError.js';
import { sanitizeUser } from '../../utils/helpers.js';
import { clearRefreshCookie, hashToken, issueSession } from '../../services/token.service.js';
import { passwordResetEmail, sendEmail, welcomeEmail } from '../../services/email.service.js';

const INVALID_CREDENTIALS = 'Invalid email or password.';

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw conflict('An account with this email already exists. Please sign in instead.');

  const user = new User({ name, email, phone, password, role: 'customer' });
  const accessToken = await issueSession(user, res);

  // Fire-and-forget welcome email
  sendEmail({ to: user.email, ...welcomeEmail(user) }).catch(() => {});

  res.status(201).json({
    success: true,
    message: 'Welcome to GLAMORE!',
    data: { user: sanitizeUser(user), accessToken },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password +refreshTokens');
  if (!user) throw unauthorized(INVALID_CREDENTIALS);

  const matches = await user.comparePassword(password);
  if (!matches) throw unauthorized(INVALID_CREDENTIALS);
  if (!user.isActive) throw forbidden('Your account has been disabled. Please contact support for assistance.');

  const accessToken = await issueSession(user, res);
  res.json({
    success: true,
    message: 'Welcome back!',
    data: { user: sanitizeUser(user), accessToken },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[env.cookieName];
  if (!token) throw unauthorized('No active session. Please sign in.');

  let payload;
  try {
    payload = jwt.verify(token, env.refreshSecret);
  } catch {
    clearRefreshCookie(res);
    throw unauthorized('Your session has expired. Please sign in again.');
  }

  const user = await User.findById(payload.sub).select('+refreshTokens');
  if (!user || !user.isActive || (user.tokenVersion || 0) !== payload.tv) {
    clearRefreshCookie(res);
    throw unauthorized('Your session is no longer valid. Please sign in again.');
  }

  const tokenHash = hashToken(token);
  const index = (user.refreshTokens || []).findIndex((entry) => entry.tokenHash === tokenHash);
  if (index === -1) {
    // Token reuse or already-rotated token: revoke every session for safety.
    user.refreshTokens = [];
    await user.save();
    clearRefreshCookie(res);
    throw unauthorized('Your session is no longer valid. Please sign in again.');
  }

  user.refreshTokens.splice(index, 1);
  const accessToken = await issueSession(user, res);
  res.json({ success: true, data: { user: sanitizeUser(user), accessToken } });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[env.cookieName];
  if (token) {
    try {
      const payload = jwt.verify(token, env.refreshSecret);
      const user = await User.findById(payload.sub).select('+refreshTokens');
      if (user) {
        const tokenHash = hashToken(token);
        user.refreshTokens = (user.refreshTokens || []).filter((entry) => entry.tokenHash !== tokenHash);
        await user.save();
      }
    } catch {
      /* ignore invalid/expired cookies on logout */
    }
  }
  clearRefreshCookie(res);
  res.json({ success: true, message: 'You have been signed out.' });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: sanitizeUser(req.user) } });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  let devResetUrl;

  if (user) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordTokenHash = hashToken(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
    const result = await sendEmail({ to: user.email, ...passwordResetEmail(user, resetUrl) });
    if (!result.delivered && !env.isProd) devResetUrl = resetUrl;
  }

  res.json({
    success: true,
    message: 'If an account exists for that email, a password reset link has been sent. Please check your inbox.',
    ...(devResetUrl ? { data: { devResetUrl } } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const user = await User.findOne({
    resetPasswordTokenHash: hashToken(token),
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpires +refreshTokens');

  if (!user) throw badRequest('This reset link is invalid or has expired. Please request a new one.');

  user.password = password;
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.refreshTokens = [];
  await user.save();

  res.json({ success: true, message: 'Your password has been reset. You can now sign in with your new password.' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password +refreshTokens');
  if (!user) throw new ApiError(404, 'Account not found.');

  const matches = await user.comparePassword(currentPassword);
  if (!matches) throw badRequest('Your current password is incorrect.');

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  user.refreshTokens = [];
  const accessToken = await issueSession(user, res);

  res.json({
    success: true,
    message: 'Password updated successfully.',
    data: { user: sanitizeUser(user), accessToken },
  });
});
