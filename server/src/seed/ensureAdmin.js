import User from '../models/User.js';
import { env } from '../config/env.js';

/**
 * Creates (or promotes) the administrator account from ADMIN_EMAIL / ADMIN_PASSWORD.
 *
 * `server/.env` is the source of truth for the administrator credentials: if the
 * account already exists but ADMIN_PASSWORD was changed in `.env`, the stored
 * password is updated to match and all existing admin sessions are signed out.
 */
export async function seedAdmin({ silent = false } = {}) {
  const { name, email, password } = env.admin;
  if (!email || !password) {
    const message = 'ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env to create the administrator account.';
    if (silent) return { created: false, skipped: true, message };
    throw new Error(message);
  }
  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  const existing = await User.findOne({ email }).select('+password +refreshTokens');
  if (existing) {
    const promoted = existing.role !== 'admin';
    if (promoted) existing.role = 'admin';

    const passwordMatches = await existing.comparePassword(password);
    const passwordSynced = !passwordMatches;
    if (passwordSynced) {
      existing.password = password;
      existing.tokenVersion = (existing.tokenVersion || 0) + 1;
      existing.refreshTokens = [];
    }

    if (promoted || passwordSynced) await existing.save();

    if (promoted && passwordSynced) {
      return {
        created: false,
        promoted: true,
        passwordSynced: true,
        message: `Existing account ${email} was promoted to administrator and its password was synced with server/.env.`,
      };
    }
    if (promoted) {
      return { created: false, promoted: true, message: `Existing account ${email} was promoted to administrator.` };
    }
    if (passwordSynced) {
      return {
        created: false,
        passwordSynced: true,
        message: `Administrator ${email} password synced with ADMIN_PASSWORD in server/.env (existing sessions signed out).`,
      };
    }
    return { created: false, message: `Administrator ${email} already exists and matches server/.env.` };
  }

  await User.create({ name, email, password, role: 'admin' });
  return { created: true, message: `Administrator created: ${email}` };
}
