import { isSupabaseConfigured, supabase } from './supabase/client';

/**
 * Thin wrapper around the Supabase OAuth 2.1 Server user-facing methods
 * (supabase.auth.oauth.*). The desktop app starts an Authorization Code + PKCE
 * flow against the same Supabase project; the browser lands on the web app's
 * consent page (/auth with an ?authorization_id=), and when the user is already
 * signed in we auto-approve so the desktop finishes instantly with no email
 * step. When the user is not signed in, the normal auth page is shown first
 * and approval happens right after sign-in.
 */

export interface OAuthRedirect {
  redirect_url: string;
}

export interface OAuthAuthorizationDetails {
  authorization_id?: string;
  redirect_uri?: string;
  scope?: string;
  client?: { name?: string; uri?: string; logo_uri?: string };
}

function isOAuthRedirect(value: unknown): value is OAuthRedirect {
  return Boolean(value && typeof (value as OAuthRedirect).redirect_url === 'string');
}

/**
 * Fetch the details of a pending OAuth authorization request. When consent was
 * already given for this client the response is an OAuthRedirect instead, and
 * the caller should redirect the browser to redirect_url immediately.
 */
export async function getOAuthAuthorizationDetails(
  authorizationId: string,
): Promise<OAuthAuthorizationDetails | OAuthRedirect | null> {
  if (!isSupabaseConfigured || !supabase || !authorizationId) {
    return null;
  }
  const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
  if (error) {
    throw error;
  }
  if (isOAuthRedirect(data)) {
    return data;
  }
  const details = (data || {}) as OAuthAuthorizationDetails;
  return {
    authorization_id: details.authorization_id || authorizationId,
    redirect_uri: details.redirect_uri,
    scope: details.scope,
    client: details.client,
  };
}

/**
 * Approve a pending OAuth authorization request and return the redirect_url
 * that carries the one-time authorization code (and state) back to the desktop
 * app. The browser is navigated to that URL by the caller.
 */
export async function approveOAuthAuthorization(authorizationId: string): Promise<string> {
  if (!isSupabaseConfigured || !supabase || !authorizationId) {
    throw new Error('Cloud accounts are not configured on the web app yet.');
  }
  const { data, error } = await supabase.auth.oauth.approveAuthorization(authorizationId, {
    skipBrowserRedirect: true,
  });
  if (error) {
    throw error;
  }
  const redirectUrl = isOAuthRedirect(data) ? data.redirect_url : '';
  if (!redirectUrl) {
    throw new Error('The authorization request did not complete.');
  }
  return redirectUrl;
}

/** Deny a pending OAuth authorization request (the desktop flow is cancelled). */
export async function denyOAuthAuthorization(authorizationId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !authorizationId) {
    return;
  }
  const { error } = await supabase.auth.oauth.denyAuthorization(authorizationId, {
    skipBrowserRedirect: true,
  });
  if (error) {
    throw error;
  }
}