import { create } from 'zustand';
import { isSupabaseConfigured, supabase } from '../lib/supabase/client';
import type { Session, User } from '@supabase/supabase-js';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'unconfigured';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  busy: boolean;
  error: string;
  initialized: boolean;
  init: () => void;
  ensureListener: () => void;
  signUp: (email: string, password: string, name: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signInWithPasskey: () => Promise<{ ok: boolean; error: string }>;
  registerPasskey: () => Promise<{ ok: boolean; error: string }>;
  signOut: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  updatePassword: (password: string) => Promise<boolean>;
  getError: () => string;
  clearError: () => void;
}

// Supabase error strings are stable enough to translate into reader-friendly
// copy; anything unrecognized falls back to a generic message so raw internal
// errors never reach the UI.
function friendlyAuthError(error: unknown): string {
  const raw = String((error as { message?: string })?.message || '');
  if (/invalid login credentials/i.test(raw)) {
    return 'That email and password combination did not match an account.';
  }
  if (/user already registered|already been registered/i.test(raw)) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (/password should be at least/i.test(raw)) {
    return 'That password is too short. Use at least 6 characters.';
  }
  if (/unable to validate email/i.test(raw) || /invalid email/i.test(raw)) {
    return 'That email address does not look valid.';
  }
  if (/email not confirmed/i.test(raw)) {
    return 'Please confirm your email address first. Check your inbox for the verification link.';
  }
  if (/failed to fetch|networkerror|network error|fetch failed/i.test(raw)) {
    return 'Could not reach the sign-in service. Check your connection and try again.';
  }
  if (/rate limit/i.test(raw)) {
    return 'Too many attempts in a short time. Please wait a moment and try again.';
  }
  return 'Something went wrong with that request. Please try again.';
}

function toAuthUser(user: User): AuthUser {
  const metadata = (user.user_metadata || {}) as Record<string, unknown>;
  const email = String(user.email || '');
  const name = String(
    metadata.full_name || metadata.name || metadata.display_name || (email ? email.split('@')[0] : '') || 'Reader',
  );
  const avatarUrl = typeof metadata.avatar_url === 'string' ? metadata.avatar_url : typeof metadata.picture === 'string' ? metadata.picture : null;
  return { id: user.id, email, name, avatarUrl };
}

function sessionToStatus(session: Session | null): { status: AuthStatus; user: AuthUser | null } {
  if (session?.user) {
    return { status: 'authenticated', user: toAuthUser(session.user) };
  }
  return { status: 'unauthenticated', user: null };
}

let authListenerAttached = false;

export const useAuthStore = create<AuthState>((set, get) => ({
  status: isSupabaseConfigured ? 'loading' : 'unconfigured',
  user: null,
  busy: false,
  error: '',
  initialized: false,

  ensureListener: () => {
    if (authListenerAttached || !supabase) {
      return;
    }
    authListenerAttached = true;
    supabase.auth.onAuthStateChange((_event, session) => {
      // SIGNED_OUT keeps guest reading available; token refreshes simply
      // refresh the stored user.
      set(sessionToStatus(session));
    });
  },

  init: () => {
    if (!isSupabaseConfigured || !supabase) {
      set({ status: 'unconfigured', initialized: true });
      return;
    }
    get().ensureListener();
    supabase.auth
      .getSession()
      .then(({ data }) => {
        set({ ...sessionToStatus(data.session), initialized: true });
      })
      .catch(() => {
        set({ status: 'unauthenticated', user: null, initialized: true });
      });
  },

  signUp: async (email, password, name) => {
    if (!supabase) {
      set({ error: 'Accounts are not available yet. Add the Supabase configuration first.' });
      return false;
    }
    set({ busy: true, error: '' });
    try {
      const trimmedName = String(name || '').trim();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: String(email || '').trim(),
        password,
        options: {
          data: trimmedName ? { full_name: trimmedName, name: trimmedName } : undefined,
          emailRedirectTo: `${window.location.origin}/auth`,
        },
      });
      if (signUpError) {
        set({ busy: false, error: friendlyAuthError(signUpError) });
        return false;
      }
      set({ busy: false });
      // When email verification is on, Supabase returns a user without a
      // session; the caller decides which success message to show.
      if (data.session) {
        set(sessionToStatus(data.session));
      }
      return true;
    } catch (error) {
      set({ busy: false, error: friendlyAuthError(error) });
      return false;
    }
  },

  signIn: async (email, password) => {
    if (!supabase) {
      set({ error: 'Accounts are not available yet. Add the Supabase configuration first.' });
      return false;
    }
    set({ busy: true, error: '' });
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: String(email || '').trim(),
        password,
      });
      if (signInError) {
        set({ busy: false, error: friendlyAuthError(signInError) });
        return false;
      }
      set({ ...sessionToStatus(data.session), busy: false });
      return true;
    } catch (error) {
      set({ busy: false, error: friendlyAuthError(error) });
      return false;
    }
  },

  signInWithPasskey: async () => {
    if (!supabase) {
      const error = 'Accounts are not available yet. Add the Supabase configuration first.';
      set({ error });
      return { ok: false, error };
    }
    set({ busy: true, error: '' });
    try {
      const { error: passkeyError } = await supabase.auth.signInWithPasskey();
      if (passkeyError) {
        let message = friendlyAuthError(passkeyError);
        if (/passkey/i.test(String(passkeyError.message || '')) || /webauthn/i.test(String(passkeyError.message || ''))) {
        if (/not enabled|disabled/i.test(String(passkeyError.message || ''))) {
          message = 'Passkeys are not enabled for this project yet. Enable them in the Supabase dashboard, then try again.';
        } else if (/not registered|no passkey|not found/i.test(String(passkeyError.message || ''))) {
            message = 'No passkey was found for this account. Sign in once, then add a passkey from the account screen.';
          } else {
            message = String(passkeyError.message || 'The passkey prompt did not complete.');
          }
        }
        if (/cancelled|canceled|not allowed|user cancelled/i.test(String(passkeyError.message || ''))) {
          message = 'Passkey prompt cancelled.';
        }
        set({ busy: false, error: message });
        return { ok: false, error: message };
      }
      // The session arrives through the onAuthStateChange listener.
      set({ busy: false });
      return { ok: true, error: '' };
    } catch (error) {
      const message = friendlyAuthError(error);
      set({ busy: false, error: message });
      return { ok: false, error: message };
    }
  },

  registerPasskey: async () => {
    if (!supabase) {
      const error = 'Accounts are not available yet. Add the Supabase configuration first.';
      set({ error });
      return { ok: false, error };
    }
    set({ busy: true, error: '' });
    try {
      const { error: passkeyError } = await supabase.auth.registerPasskey();
      if (passkeyError) {
        let message = friendlyAuthError(passkeyError);
        if (/cancelled|canceled|not allowed|user cancelled/i.test(String(passkeyError.message || ''))) {
          message = 'Passkey prompt cancelled.';
        } else if (/session|no session|log in/i.test(String(passkeyError.message || ''))) {
          message = 'Sign in first, then add a passkey.';
        } else if (/passkey|webauthn/i.test(String(passkeyError.message || ''))) {
          message = String(passkeyError.message || 'Could not register the passkey.');
        }
        set({ busy: false, error: message });
        return { ok: false, error: message };
      }
      set({ busy: false });
      return { ok: true, error: '' };
    } catch (error) {
      const message = friendlyAuthError(error);
      set({ busy: false, error: message });
      return { ok: false, error: message };
    }
  },

  signOut: async () => {
    if (!supabase) {
      return true;
    }
    set({ busy: true, error: '' });
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        set({ busy: false, error: friendlyAuthError(signOutError) });
        return false;
      }
      // Only authentication state is cleared here: reading preferences, Bible
      // data, and theme live in separate storage and must survive logout.
      set({ status: 'unauthenticated', user: null, busy: false });
      return true;
    } catch (error) {
      set({ busy: false, error: friendlyAuthError(error) });
      return false;
    }
  },

  sendPasswordReset: async email => {
    if (!supabase) {
      set({ error: 'Accounts are not available yet. Add the Supabase configuration first.' });
      return false;
    }
    set({ busy: true, error: '' });
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(String(email || '').trim(), {
        redirectTo: `${window.location.origin}/auth?reset=1`,
      });
      if (resetError) {
        set({ busy: false, error: friendlyAuthError(resetError) });
        return false;
      }
      set({ busy: false });
      return true;
    } catch (error) {
      set({ busy: false, error: friendlyAuthError(error) });
      return false;
    }
  },

  updatePassword: async password => {
    if (!supabase) {
      set({ error: 'Accounts are not available yet. Add the Supabase configuration first.' });
      return false;
    }
    set({ busy: true, error: '' });
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        set({ busy: false, error: friendlyAuthError(updateError) });
        return false;
      }
      set({ busy: false });
      return true;
    } catch (error) {
      set({ busy: false, error: friendlyAuthError(error) });
      return false;
    }
  },

  getError: () => get().error,
  clearError: () => set({ error: '' }),
}));
