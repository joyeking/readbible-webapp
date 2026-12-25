import { useEffect, useState } from 'react';
import { authRequest } from '../lib/authClient.js';

const DEVICE_KEY = 'readbible.daily-verse-reminder.device';
const SERVICE_WORKER = '/daily-verse-sw.js';
const PROMPT_KEY = 'readbible.daily-verse-reminder.prompt.v1';

export function hasAnsweredDailyVersePrompt() {
  try {
    return localStorage.getItem(PROMPT_KEY) === 'seen';
  } catch {
    return false;
  }
}

export function dismissDailyVersePrompt() {
  try {
    localStorage.setItem(PROMPT_KEY, 'seen');
  } catch {
    // A browser that blocks storage can still close the prompt for this visit.
  }
}

function unsupportedMessage() {
  if (typeof window === 'undefined') return 'Reminders are unavailable here.';
  const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isAppleMobile && !navigator.standalone && !window.matchMedia('(display-mode: standalone)').matches) {
    return 'Add ReadBible to your Home Screen, then open it from there to enable reminders.';
  }
  if (!window.isSecureContext || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return 'This browser does not support reminders while the app is closed.';
  }
  return '';
}

function subscriptionKey(encoded) {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(encoded.length / 4) * 4, '=');
  return Uint8Array.from(atob(base64), character => character.charCodeAt(0));
}

function saveSubscription(path, subscription, timeZone) {
  return authRequest(path, { method: 'POST', body: JSON.stringify({ ...subscription.toJSON(), timeZone }) });
}

export default function DailyVerseReminder({
  signedIn,
  onSignIn,
  onEnabled,
  buttonClassName = 'settings-action-pill',
}) {
  const [setup, setSetup] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const unsupported = unsupportedMessage();

  useEffect(() => {
    if (!signedIn || unsupported) return undefined;
    let active = true;

    async function loadReminder() {
      try {
        const deviceId = localStorage.getItem(DEVICE_KEY) || crypto.randomUUID();
        localStorage.setItem(DEVICE_KEY, deviceId);
        const path = `/api/daily-verse-reminder/${deviceId}`;
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const { publicKey, timeZone: savedZone } = await authRequest(path);
        await navigator.serviceWorker.register(SERVICE_WORKER);
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (active && savedZone && subscription && Notification.permission === 'granted') {
          await saveSubscription(path, subscription, timeZone);
        }
        if (active) setSetup({ path, registration, publicKey, timeZone, savedZone, subscription });
      } catch {
        if (active) setMessage('Could not load Daily Verse reminders. Try again in a moment.');
      }
    }

    loadReminder();
    return () => { active = false; };
  }, [signedIn, unsupported, attempt]);

  async function enable() {
    setBusy(true);
    setMessage('');
    try {
      const subscription = setup.subscription || await setup.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: subscriptionKey(setup.publicKey),
      });
      setSetup(current => ({ ...current, subscription }));
      await saveSubscription(setup.path, subscription, setup.timeZone);
      setSetup(current => ({ ...current, savedZone: setup.timeZone }));
      setMessage('Daily Verse reminders are on for this device.');
      dismissDailyVersePrompt();
      onEnabled?.();
    } catch {
      setMessage(Notification.permission === 'denied'
        ? 'Notifications are blocked. Allow them in your browser or phone settings, then try again.'
        : 'Could not enable Daily Verse reminders. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage('');
    try {
      await authRequest(setup.path, { method: 'DELETE' });
      const unsubscribed = await setup.subscription?.unsubscribe().catch(() => false);
      setSetup(current => ({ ...current, savedZone: null, subscription: unsubscribed ? null : current.subscription }));
      setMessage('Daily Verse reminders are off for this device.');
    } catch {
      setMessage('Could not turn off Daily Verse reminders. Try again.');
    } finally {
      setBusy(false);
    }
  }

  if (unsupported) return <span>{unsupported}</span>;
  if (!signedIn) {
    return onSignIn
      ? <button type='button' className={buttonClassName} onClick={onSignIn}>Sign in to enable</button>
      : <span>Sign in to enable reminders on this device.</span>;
  }

  const enabled = Boolean(setup?.savedZone && setup.subscription && Notification.permission === 'granted');
  const canTurnOn = setup && !enabled && Notification.permission !== 'denied';
  let statusMessage = message;
  if (!statusMessage) {
    if (busy) statusMessage = 'Saving…';
    else if (!setup) statusMessage = 'Checking reminders…';
    else if (enabled) statusMessage = 'On for this device';
    else if (Notification.permission === 'denied') statusMessage = 'Notifications are blocked in your device settings.';
  }
  return (
    <>
      {setup?.savedZone ? (
        <button type='button' className={buttonClassName} onClick={disable} disabled={busy}>Turn off</button>
      ) : null}
      {canTurnOn ? (
        <button type='button' className={buttonClassName} onClick={enable} disabled={busy}>Enable 7:00 a.m. reminder</button>
      ) : null}
      {!setup && message ? (
        <button type='button' className={buttonClassName} onClick={() => { setMessage(''); setAttempt(value => value + 1); }}>Try again</button>
      ) : null}
      <span role='status'>{statusMessage}</span>
    </>
  );
}
