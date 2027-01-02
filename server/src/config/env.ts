import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  STORE_URL: z.string().default('http://localhost:5173'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173,http://localhost:5174'),
  BRAND_NAME: z.string().default('Sindhuja Fin Tamarind'),

  SUPABASE_URL: z.string().optional().default(''),
  SUPABASE_ANON_KEY: z.string().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(''),

  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  STRIPE_SECRET_KEY: z.string().optional().default(''),
  STRIPE_WEBHOOK_SECRET: z.string().optional().default(''),

  META_PIXEL_ID: z.string().optional().default(''),
  META_CONVERSIONS_API_TOKEN: z.string().optional().default(''),
  WHATSAPP_BUSINESS_NUMBER: z.string().optional().default('919876543210'),
  WHATSAPP_WEBHOOK_URL: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().optional().default(465),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  BREVO_API_KEY: z.string().optional().default(''),
  GMAIL_SCRIPT_URL: z.string().optional().default(''),
  GMAIL_SCRIPT_SECRET: z.string().optional().default(''),
  RESEND_API_KEY: z.string().optional().default(''),
  NOTIFY_FROM_EMAIL: z.string().optional().default(''),
  NOTIFY_OWNER_EMAIL: z.string().optional().default(''),
  SHIPROCKET_EMAIL: z.string().optional().default(''),
  SHIPROCKET_PASSWORD: z.string().optional().default(''),
  SHIPROCKET_PICKUP_LOCATION: z.string().optional().default('home'),
  SHIPROCKET_PICKUP_PINCODE: z.string().optional().default('624306'),
  SHIPROCKET_WEBHOOK_SECRET: z.string().optional().default(''),
  INSTAGRAM_HANDLE: z.string().optional().default('tamarind.organics'),
  ADMIN_ACCESS_KEY: z.string().optional().default('Sugumar'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
