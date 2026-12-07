import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env.js';

const hasRealSupabaseUrl =
  Boolean(env.SUPABASE_URL) &&
  env.SUPABASE_URL.startsWith('https://') &&
  !env.SUPABASE_URL.includes('your-project-id');

const hasServiceKey =
  Boolean(env.SUPABASE_SERVICE_ROLE_KEY) &&
  !env.SUPABASE_SERVICE_ROLE_KEY.includes('your-supabase');

export const isSupabaseConfigured = hasRealSupabaseUrl && hasServiceKey;

export const supabaseAdmin: SupabaseClient | null = isSupabaseConfigured
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;
