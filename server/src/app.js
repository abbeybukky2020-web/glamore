import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { errorHandler, notFound, sanitizeRequest } from './middleware/error.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { paystackWebhook } from './modules/payments/payment.controller.js';
import routes from './routes/index.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(compression());

  // Paystack webhook: MUST be registered before express.json() so the raw body is preserved
  // for HMAC signature verification.
  app.post('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }), paystackWebhook);

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequest);

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, message: 'GLAMORE API is running.', time: new Date().toISOString() });
  });

  app.use('/api', generalLimiter, routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
