import { z } from 'zod';
import './load-env.js';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).pipe(z.number().min(1).max(65535)).default('3001'),
  HOST: z.string().default('localhost'),
  DATABASE_URL: z.string().optional(),
  CORS_ORIGINS: z.string().transform(val => val.split(',')).default('http://localhost:3000'),
  API_PREFIX: z.string().default('/api/v1'),
  JWT_SECRET: z.string().default('dev-secret-key-change-in-production'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  LOG_LEVEL: z.string().default('info'),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  RAZORPAY_ALLOW_TEST_KEYS: z.string().default('false'),
  RAZORPAYX_ACCOUNT_NUMBER: z.string().optional(),
  RAZORPAYX_PAYOUT_MODE: z.enum(['mock', 'live']).default('mock'),
  CASHFREE_CLIENT_ID: z.string().optional(),
  CASHFREE_CLIENT_SECRET: z.string().optional(),
  CASHFREE_ENVIRONMENT: z.enum(['sandbox', 'production']).default('production'),
  CASHFREE_API_VERSION: z.string().default('2025-01-01'),
  CASHFREE_RETURN_URL: z.string().optional(),
  CASHFREE_WEBHOOK_SECRET: z.string().optional(),
  SMS_PROVIDER: z.enum(['none', 'godspeed']).default('none'),
  DEMO_LOGIN_PHONE: z.string().optional(),
  DEMO_LOGIN_OTP: z.string().regex(/^\d{4,6}$/).optional(),
  GODSPEED_SMS_BASE_URL: z.string().default('https://godspeed.liveair.co.in'),
  GODSPEED_SMS_TOKEN: z.string().optional(),
  GODSPEED_SMS_SENDER: z.string().default('LNCHLY'),
  GODSPEED_SMS_ROUTE: z.string().default('4'),
  GODSPEED_SMS_TYPE: z.string().default('1'),
  GODSPEED_SMS_TEMPLATE_ID: z.string().default('1707177830570453979'),
  GODSPEED_SMS_SIGNATURE: z.string().default('-Launchly'),
  GODSPEED_SMS_MESSAGE_TEMPLATE: z.string().optional(),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_PUBLIC_URL: z.string().optional(),
});

const DEV_JWT_SECRET = 'dev-secret-key-change-in-production';

const parseEnv = () => {
  try {
    const parsed = envSchema.parse({
      NODE_ENV: process.env['NODE_ENV'],
      PORT: process.env['PORT'],
      HOST: process.env['HOST'],
      DATABASE_URL: process.env['DATABASE_URL'],
      CORS_ORIGINS: process.env['CORS_ORIGINS'],
      API_PREFIX: process.env['API_PREFIX'],
      JWT_SECRET: process.env['JWT_SECRET'],
      JWT_EXPIRES_IN: process.env['JWT_EXPIRES_IN'],
      LOG_LEVEL: process.env['LOG_LEVEL'],
      RAZORPAY_KEY_ID: (process.env['RAZORPAY_KEY_ID'] || process.env['RAZORPAY_LIVE_KEY_ID'] || '').trim(),
      RAZORPAY_KEY_SECRET: (process.env['RAZORPAY_KEY_SECRET'] || process.env['RAZORPAY_LIVE_KEY_SECRET'] || '').trim(),
      RAZORPAY_WEBHOOK_SECRET: (process.env['RAZORPAY_WEBHOOK_SECRET'] || '').trim(),
      RAZORPAY_ALLOW_TEST_KEYS: process.env['RAZORPAY_ALLOW_TEST_KEYS'],
      RAZORPAYX_ACCOUNT_NUMBER: (process.env['RAZORPAYX_ACCOUNT_NUMBER'] || '').trim(),
      RAZORPAYX_PAYOUT_MODE: (process.env['RAZORPAYX_PAYOUT_MODE'] || 'mock').trim(),
      CASHFREE_CLIENT_ID: (process.env['CASHFREE_CLIENT_ID'] || process.env['CASHFREE_APP_ID'] || '').trim(),
      CASHFREE_CLIENT_SECRET: (process.env['CASHFREE_CLIENT_SECRET'] || process.env['CASHFREE_SECRET_KEY'] || '').trim(),
      CASHFREE_ENVIRONMENT: (process.env['CASHFREE_ENVIRONMENT'] || 'production').trim(),
      CASHFREE_API_VERSION: (process.env['CASHFREE_API_VERSION'] || '2025-01-01').trim(),
      CASHFREE_RETURN_URL: (process.env['CASHFREE_RETURN_URL'] || '').trim(),
      CASHFREE_WEBHOOK_SECRET: (process.env['CASHFREE_WEBHOOK_SECRET'] || '').trim(),
      SMS_PROVIDER: (process.env['SMS_PROVIDER'] || 'none').trim(),
      DEMO_LOGIN_PHONE: (process.env['DEMO_LOGIN_PHONE'] || '').trim() || undefined,
      DEMO_LOGIN_OTP: (process.env['DEMO_LOGIN_OTP'] || '').trim() || undefined,
      GODSPEED_SMS_BASE_URL: (process.env['GODSPEED_SMS_BASE_URL'] || 'https://godspeed.liveair.co.in').trim(),
      GODSPEED_SMS_TOKEN: (process.env['GODSPEED_SMS_TOKEN'] || '').trim(),
      GODSPEED_SMS_SENDER: (process.env['GODSPEED_SMS_SENDER'] || 'LNCHLY').trim(),
      GODSPEED_SMS_ROUTE: (process.env['GODSPEED_SMS_ROUTE'] || '4').trim(),
      GODSPEED_SMS_TYPE: (process.env['GODSPEED_SMS_TYPE'] || '1').trim(),
      GODSPEED_SMS_TEMPLATE_ID: (process.env['GODSPEED_SMS_TEMPLATE_ID'] || '1707177830570453979').trim(),
      GODSPEED_SMS_SIGNATURE: (process.env['GODSPEED_SMS_SIGNATURE'] || '-Launchly').trim(),
      GODSPEED_SMS_MESSAGE_TEMPLATE: (process.env['GODSPEED_SMS_MESSAGE_TEMPLATE'] || 'Your verification code is {otp} Use this OTP to complete your login. Do not share this code with anyone. -Launchly').trim(),
      R2_ACCOUNT_ID: (process.env['R2_ACCOUNT_ID'] || process.env['CLOUDFLARE_ACCOUNT_ID'] || '').trim(),
      R2_ACCESS_KEY_ID: (process.env['R2_ACCESS_KEY_ID'] || process.env['CLOUDFLARE_R2_ACCESS_KEY_ID'] || '').trim(),
      R2_SECRET_ACCESS_KEY: (process.env['R2_SECRET_ACCESS_KEY'] || process.env['CLOUDFLARE_R2_SECRET_ACCESS_KEY'] || '').trim(),
      R2_BUCKET: (process.env['R2_BUCKET'] || process.env['CLOUDFLARE_R2_BUCKET'] || '').trim(),
      R2_PUBLIC_URL: (process.env['R2_PUBLIC_URL'] || process.env['CLOUDFLARE_R2_PUBLIC_URL'] || '').trim(),
    });

    if (parsed.NODE_ENV === 'production' && parsed.JWT_SECRET === DEV_JWT_SECRET) {
      console.error('❌ JWT_SECRET must be set to a non-default value in production');
      process.exit(1);
    }

    return parsed;
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('❌ Invalid environment variables:');
      console.error(error.flatten().fieldErrors);
      process.exit(1);
    }
    throw error;
  }
};

export const envConfig = parseEnv();
