import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

function read(name, fallback = '') {
  const value = process.env[name];
  return value === undefined || value.trim() === '' ? fallback : value.trim();
}

function secret(name, devFallback) {
  const value = read(name);
  if (value) return value;
  if (isProd) throw new Error(`Missing required environment variable: ${name}`);
  return devFallback;
}

const smtp = {
  host: read('SMTP_HOST'),
  port: Number(read('SMTP_PORT', '587')),
  secure: read('SMTP_SECURE', 'false') === 'true',
  user: read('SMTP_USER'),
  pass: read('SMTP_PASS'),
  from: read('EMAIL_FROM', 'GLAMORE <no-reply@glamore.com>'),
};

const cloudinary = {
  cloudName: read('CLOUDINARY_CLOUD_NAME'),
  apiKey: read('CLOUDINARY_API_KEY'),
  apiSecret: read('CLOUDINARY_API_SECRET'),
};

export const env = {
  nodeEnv: read('NODE_ENV', 'development'),
  isProd,
  isTest,
  port: Number(read('PORT', '5000')),
  clientUrl: read('CLIENT_URL', 'http://localhost:5173').replace(/\/+$/, ''),
  mongoUri: read('MONGODB_URI'),
  accessSecret: secret('JWT_ACCESS_SECRET', 'glamore-dev-access-secret-change-me'),
  refreshSecret: secret('JWT_REFRESH_SECRET', 'glamore-dev-refresh-secret-change-me'),
  accessTtl: read('ACCESS_TOKEN_TTL', '15m'),
  refreshDays: Number(read('REFRESH_TOKEN_DAYS', '7')),
  paystack: {
    secretKey: read('PAYSTACK_SECRET_KEY'),
    publicKey: read('PAYSTACK_PUBLIC_KEY'),
  },
  cloudinary,
  smtp,
  admin: {
    name: read('ADMIN_NAME', 'GLAMORE Admin'),
    email: read('ADMIN_EMAIL', 'admin@glamore.com').toLowerCase(),
    password: read('ADMIN_PASSWORD'),
  },
  orderExpiryMinutes: Number(read('ORDER_EXPIRY_MINUTES', '30')) || 30,
  cookieName: 'glamore_rt',
};

export const features = {
  paystack: Boolean(env.paystack.secretKey) && !env.paystack.secretKey.includes('xxxx'),
  cloudinary: Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret),
  email: Boolean(smtp.host && smtp.user),
};

if (!isProd && !isTest && !env.mongoUri) {
  console.warn('⚠  MONGODB_URI is not set. Copy server/.env.example to server/.env and add your MongoDB Atlas connection string.');
}
