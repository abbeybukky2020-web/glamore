import crypto from 'node:crypto';
import { env, features } from './env.js';
import ApiError, { serviceUnavailable } from '../utils/ApiError.js';

const BASE_URL = 'https://api.paystack.co';

const NOT_CONFIGURED =
  'Online payments are not configured yet. Add your Paystack secret key to server/.env and restart the server.';

function ensureConfigured() {
  if (!features.paystack) throw serviceUnavailable(NOT_CONFIGURED);
}

async function request(path, { method = 'GET', body } = {}) {
  ensureConfigured();
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${env.paystack.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    console.error('Paystack network error:', error?.message || error);
    throw new ApiError(502, 'Could not reach Paystack. Please check your connection and try again.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data || data.status === false) {
    throw new ApiError(502, data?.message || 'Paystack request failed. Please try again.');
  }
  return data.data ?? data;
}

/** Initializes a Paystack transaction. Amount must be in kobo. */
export function initializeTransaction({ email, amountKobo, reference, callbackUrl, metadata }) {
  return request('/transaction/initialize', {
    method: 'POST',
    body: {
      email,
      amount: Math.round(amountKobo),
      reference,
      callback_url: callbackUrl,
      metadata,
      currency: 'NGN',
      channels: ['card', 'bank', 'ussd', 'bank_transfer'],
    },
  });
}

/** Verifies a transaction by reference directly with Paystack. */
export function verifyTransaction(reference) {
  return request(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/** Verifies the x-paystack-signature header against the raw webhook body. */
export function verifySignature(rawBody, signature) {
  if (!features.paystack || !signature || !rawBody) return false;
  const expected = crypto.createHmac('sha512', env.paystack.secretKey).update(rawBody).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
