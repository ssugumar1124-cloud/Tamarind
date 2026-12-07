import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env.js';

const normalizedSupabaseUrl = env.SUPABASE_URL.trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');

const hasRealSupabaseUrl =
  Boolean(normalizedSupabaseUrl) &&
  normalizedSupabaseUrl.startsWith('https://') &&
  !normalizedSupabaseUrl.includes('your-project-id');

const hasServiceKey =
  Boolean(env.SUPABASE_SERVICE_ROLE_KEY) &&
  !env.SUPABASE_SERVICE_ROLE_KEY.includes('your-supabase');

export const isSupabaseConfigured = hasRealSupabaseUrl && hasServiceKey;

export const supabaseAdmin: SupabaseClient | null = isSupabaseConfigured
  ? createClient(normalizedSupabaseUrl, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;
