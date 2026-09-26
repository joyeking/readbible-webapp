import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, Eye, EyeOff, Fingerprint, KeyRound, LogIn, LogOut, Mail, Settings, UserPlus, UserRound, ShieldCheck } from 'lucide-react';
import { isGoogleSignInEnabled, signInWithGoogle } from '../lib/authClient.js';

function getInitials(name) {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) {
    return 'RB';
  }
  return words
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('');
}

export default function AuthPage({
  profileUser,
  profileBusy,
  profileStatus,
  profileMode,
  authConfigured = true,
  onModeChange,
  onSubmit,
  onLogout,
  onOpenSettings,
  onBackHome,
  onPasskeySignIn,
  onRegisterPasskey,
}) {
  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (profileMode === 'signup' && nameRef.current) {
      nameRef.current.focus();
    } else if ((profileMode === 'forgot' || profileMode === 'login') && emailRef.current) {
      emailRef.current.focus();
    }
  }, [profileMode]);

  const googleEnabled = isGoogleSignInEnabled();
  const isSignup = profileMode === 'signup';
  const isForgot = profileMode === 'forgot';
  const isReset = profileMode === 'reset';
  const displayName = profileUser?.user?.name || profileUser?.user?.email?.split('@')[0] || 'Friend';

  const accountEmail = profileUser?.user?.email || '';

  const statusCopy = useMemo(() => {
    if (!profileStatus) {
      return null;
    }
    const ok = /signed in|signed out|created|synced|updated|on its way|confirmation email/i.test(profileStatus);
    return { text: profileStatus, ok };
  }, [profileStatus]);

  const formTitle = isReset ? 'Set a new password' : isForgot ? 'Reset your password' : isSignup ? 'Create your account' : 'Welcome back';

  function handleSubmit(event) {
    if (!authConfigured) {
      event.preventDefault();
      return;
    }
    if (onSubmit) {
      onSubmit(event);
    }
  }

  return (
    <div className='auth-page'>
      <button type='button' className='auth-back' onClick={onBackHome}>
        <ArrowLeft size={16} aria-hidden='true' />
        <span>Back to reading</span>
      </button>

      <section className='auth-card'>
        <div className='auth-card__hero'>
          <div className='auth-brand'>
            <span className='auth-brand__logo'>
              <BookOpen size={22} aria-hidden='true' />
            </span>
            <div>
              <div className='auth-eyebrow'>ReadBible account</div>
              <h1>{profileUser ? 'Your account' : formTitle}</h1>
            </div>
          </div>
          <p className='auth-card__intro'>
            {profileUser
              ? 'Sign in once to sync your notes, highlights, bookmarks, and reading progress across devices.'
              : 'Sign in to sync your notes, highlights, bookmarks, and reading progress across devices. Reading always works locally without an account.'}
          </p>
        </div>

        {profileUser ? (
          <div className='auth-account'>
            <div className='auth-account__avatar'>
              {profileUser?.user?.avatarUrl ? (
                <img
                  className='auth-account__avatar-photo'
                  src={profileUser.user.avatarUrl}
                  alt=''
                  referrerPolicy='no-referrer'
                />
              ) : (
                getInitials(displayName)
              )}
            </div>
            <div className='auth-account__copy'>
              <strong>{displayName}</strong>
              <span>{accountEmail || 'Signed in'}</span>
              <span className='auth-account__sync'>
                <Check size={13} aria-hidden='true' />
                Cloud sync available
              </span>
            </div>
            <div className='auth-account__actions'>
              {onRegisterPasskey ? (
                <button
                  type='button'
                  className='page-secondary-btn'
                  onClick={onRegisterPasskey}
                  disabled={profileBusy}
                  title='Add a passkey for one-tap sign-in on this device'
                >
                  <Fingerprint size={15} aria-hidden='true' />
                  Add passkey
                </button>
              ) : null}
              <button type='button' className='page-secondary-btn' onClick={onOpenSettings}>
                <Settings size={15} aria-hidden='true' />
                Settings
              </button>
              {onLogout ? (
                <button type='button' className='page-secondary-btn' onClick={onLogout} disabled={profileBusy}>
                  <LogOut size={15} aria-hidden='true' />
                  Logout
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            {isReset ? null : (
              <div className='auth-tabs' role='tablist' aria-label='Account access mode'>
                <button
                  type='button'
                  className={isSignup ? 'is-active' : ''}
                  onClick={() => onModeChange('signup')}
                  role='tab'
                  aria-selected={isSignup}
                >
                  <UserPlus size={15} aria-hidden='true' />
                  Sign up
                </button>
                <button
                  type='button'
                  className={!isSignup ? 'is-active' : ''}
                  onClick={() => onModeChange('login')}
                  role='tab'
                  aria-selected={!isSignup}
                >
                  <LogIn size={15} aria-hidden='true' />
                  Login
                </button>
              </div>
            )}

            {!authConfigured ? (
              <p className='auth-status is-error' role='status'>
                Accounts are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the web app environment, then reload.
              </p>
            ) : null}

            <form className='auth-form' onSubmit={handleSubmit}>
              {isSignup ? (
                <label className='auth-field'>
                  <span>Name</span>
                  <input ref={nameRef} type='text' name='name' autoComplete='name' placeholder='Your name' />
                </label>
              ) : null}
              {isReset ? null : (
                <label className='auth-field'>
                  <span>Email</span>
                  <input
                    ref={emailRef}
                    type='email'
                    name='email'
                    autoComplete='email'
                    placeholder='you@example.com'
                    required
                  />
                </label>
              )}
              {isForgot ? null : (
                <label className='auth-field'>
                  <span>{isReset ? 'New password' : 'Password'}</span>
                  <div className='auth-password-wrap'>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name='password'
                      autoComplete={isSignup || isReset ? 'new-password' : 'current-password'}
                      placeholder={isReset ? 'New password' : 'Password'}
                      minLength={isSignup || isReset ? 8 : undefined}
                      required
                    />
                    <button
                      type='button'
                      className='auth-password-toggle'
                      onClick={() => setShowPassword(visible => !visible)}
                      tabIndex={-1}
                      title={showPassword ? 'Hide password' : 'Show password'}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} aria-hidden='true' /> : <Eye size={16} aria-hidden='true' />}
                    </button>
                  </div>
                </label>
              )}
              {isReset ? (
                <label className='auth-field'>
                  <span>Confirm new password</span>
                  <div className='auth-password-wrap'>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name='confirmPassword'
                      autoComplete='new-password'
                      placeholder='Repeat the new password'
                      minLength={8}
                      required
                    />
                    <button
                      type='button'
                      className='auth-password-toggle'
                      onClick={() => setShowConfirmPassword(visible => !visible)}
                      tabIndex={-1}
                      title={showConfirmPassword ? 'Hide password' : 'Show password'}
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? <EyeOff size={16} aria-hidden='true' /> : <Eye size={16} aria-hidden='true' />}
                    </button>
                  </div>
                </label>
              ) : null}
              <button type='submit' className='page-primary-btn auth-submit' disabled={profileBusy || !authConfigured}>
                {profileBusy
                  ? 'Working...'
                  : isReset
                    ? 'Update password'
                    : isForgot
                      ? 'Send reset email'
                      : isSignup
                        ? 'Create account'
                        : 'Login'}
              </button>
            </form>

            {isReset ? (
              <button type='button' className='auth-forgot-link' onClick={() => onModeChange('login')}>
                Back to login
              </button>
            ) : isForgot ? (
              <button type='button' className='auth-forgot-link' onClick={() => onModeChange('login')}>
                Back to login
              </button>
            ) : (
              <button type='button' className='auth-forgot-link' onClick={() => onModeChange('forgot')}>
                Forgot password?
              </button>
            )}

            {!isReset && !isForgot && (!isSignup || googleEnabled) ? (
              <>
                <div className='auth-divider' aria-hidden='true'>
                  <span>or continue with</span>
                </div>
                {!isSignup ? (
                  <button
                    type='button'
                    className='auth-passkey'
                    onClick={() => {
                      if (onPasskeySignIn) {
                        onPasskeySignIn();
                      }
                    }}
                    disabled={profileBusy || !authConfigured}
                  >
                    <Fingerprint size={16} aria-hidden='true' />
                    Sign in with Passkey
                  </button>
                ) : null}
                {googleEnabled ? (
                  <button
                    type='button'
                    className='auth-google'
                    onClick={() => signInWithGoogle().catch(error => console.warn('Google sign-in failed:', error))}
                    disabled={profileBusy}
                  >
                    <Mail size={16} aria-hidden='true' />
                    Continue with Google
                  </button>
                ) : null}
                {isSignup ? (
                  <p className='auth-passkey-hint'>You can add a passkey for one-tap sign-in right after creating your account.</p>
                ) : null}
              </>
            ) : null}
          </>
        )}

        {statusCopy ? (
          <p className={`auth-status ${statusCopy.ok ? 'is-ok' : 'is-error'}`} role='status'>
            {statusCopy.text}
          </p>
        ) : null}

        {!profileUser ? (
          <div className='auth-privacy'>
            <ShieldCheck size={14} aria-hidden='true' />
            <span>Your data stays yours. Local reading never requires an account.</span>
          </div>
        ) : (
          <div className='auth-privacy'>
            <ShieldCheck size={14} aria-hidden='true' />
            <span>Signed in as <strong>{accountEmail || displayName}</strong> — your local reading remains available offline.</span>
          </div>
        )}
      </section>

      <div className='auth-avatar-note'>
        {isReset || isForgot ? (
          <KeyRound size={13} aria-hidden='true' />
        ) : (
          <UserRound size={13} aria-hidden='true' />
        )}
        <span>
          {isReset
            ? 'Password reset links open this page and sign you in securely to finish the change.'
            : 'Open the profile menu in the top-right corner anytime to return here.'}
        </span>
      </div>
    </div>
  );
}
