import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { isSupabaseConfigured } from './config/supabase.js';
import { adminRouter } from './routes/admin.js';
import { feedsRouter } from './routes/feeds.js';
import { ordersRouter } from './routes/orders.js';
import { pincodeRouter } from './routes/pincode.js';
import { productsRouter } from './routes/products.js';
import { shiprocketRouter } from './routes/shiprocket.js';
import { socialRouter } from './routes/social.js';
import { trackingRouter } from './routes/tracking.js';

const app = express();

const allowedOrigins = Array.from(
  new Set(
    [...env.CLIENT_ORIGIN.split(','), env.STORE_URL]
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean),
  ),
);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.replace(/\/+$/, '');
      if (
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(normalized) ||
        normalized.endsWith('.vercel.app')
      ) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
  }),
);
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: Buffer }).rawBody = buf;
    },
  }),
);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'tamarind-ecommerce-api',
    supabase_connected: isSupabaseConfigured,
    cod_enabled: false,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', productsRouter);
app.use('/api/feeds', feedsRouter);
app.use('/api/tracking', trackingRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/pincode', pincodeRouter);
app.use('/api/courier', shiprocketRouter);
app.use('/api/shiprocket', shiprocketRouter);
app.use('/api/social', socialRouter);
app.use('/api/admin', adminRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[API Error]', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(env.PORT, () => {
  console.log(`\n[Tamarind API] Running on http://localhost:${env.PORT}`);
  console.log(`[Tamarind API] Supabase mode: ${isSupabaseConfigured ? 'LIVE' : 'FALLBACK CATALOG'}`);
  console.log(`[Tamarind API] Meta Feed: http://localhost:${env.PORT}/api/feeds/meta-catalog.csv`);
  console.log(`[Tamarind API] Google Feed: http://localhost:${env.PORT}/api/feeds/google-merchant.xml\n`);
});
