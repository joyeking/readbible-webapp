// Auth-adjacent API helpers. Cloud memory endpoints live on the Worker API and
// now authenticate with a Supabase access token instead of the legacy
// Better Auth cookie session. The base is the site origin because the
// endpoints already carry the /api prefix (defaulting to '/api' here produced
// double-prefixed URLs like /api/api/me).
import { getSupabaseAccessToken, isSupabaseConfigured, supabase } from './supabase/client';

const AUTH_API_BASE_URL = String(import.meta.env.VITE_AUTH_API_BASE_URL || '').replace(/\/+$/, '');

async function readJson(response) {
  const text = await response.text();
  if (!text) {
    return {};
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    return { message: text };
  }
}

export async function authRequest(path, options = {}) {
  const headers = {
    accept: 'application/json',
    ...(options.body ? { 'content-type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  // Worker endpoints that require an account expect the Supabase session's
  // access token as a bearer token. Guest requests simply omit it.
  const accessToken = await getSupabaseAccessToken();
  if (accessToken) {
    headers.authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${AUTH_API_BASE_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });
  const payload = await readJson(response);
  if (!response.ok) {
    throw new Error(payload?.message || payload?.error || `Request failed (${response.status}).`);
  }
  return payload;
}

export function getAuthApiBaseUrl() {
  return AUTH_API_BASE_URL;
}

export function isGoogleSignInEnabled() {
  return isSupabaseConfigured && String(import.meta.env.VITE_SUPABASE_GOOGLE_ENABLED || '') === 'true';
}

export async function signInWithGoogle() {
  if (!supabase) {
    throw new Error('Google sign-in is not available yet. Add the Supabase configuration first.');
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) {
    throw error;
  }
  // Supabase redirects the browser to Google; nothing else to do on success.
  return null;
}

const WINDOWS_INSTALLER_URL = 'https://github.com/joyeking/read-bible-downloads/releases/latest/download/Read-Bible-Setup.exe';

export function getDesktopDownloadUrl() {
  return WINDOWS_INSTALLER_URL;
}

export function getDesktopDownloadLinks() {
  return {
    windows: WINDOWS_INSTALLER_URL,
    mac: import.meta.env.VITE_DESKTOP_DOWNLOAD_MAC_URL || '',
  };
}
