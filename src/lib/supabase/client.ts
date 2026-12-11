import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const supabaseAnonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

/**
 * True when both public Supabase values are present. The URL and anon key are
 * designed to be exposed to the browser; the service-role key must never be
 * added here. When unconfigured, auth features degrade gracefully to guest mode
 * instead of crashing the reading experience.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        // Token refresh is required for cloud sync on a device that stays
        // signed in for more than an hour. The sign-in reload loop was fixed
        // by the OAuth redirect guard in App.jsx, not by disabling these.
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        // Passkey (WebAuthn) sign-in/registration — enabled in the Supabase
        // project's Auth settings. The methods live behind this opt-in flag in
        // supabase-js; only the browser prompt (HTTPS only) is involved, never
        // passwords or tokens in URLs.
        experimental: { passkey: true },
      },
    })
  : null;

export async function getSupabaseAccessToken(): Promise<string | null> {
  if (!supabase) {
    return null;
  }
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  } catch (error) {
    return null;
  }
}
