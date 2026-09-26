export const NOTIFICATION_STORAGE_KEY = 'readbible.notifications.v1';

function isSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission() {
  if (!isSupported()) {
    return 'unsupported';
  }
  return window.Notification.permission;
}

export function canRequestPermission() {
  return isSupported() && window.Notification.permission === 'default';
}

export async function requestNotificationPermission() {
  if (!isSupported()) {
    return 'unsupported';
  }
  if (window.Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    return await window.Notification.requestPermission();
  } catch (error) {
    return 'denied';
  }
}

export function showOsNotification(title, options = {}) {
  if (!isSupported()) {
    return false;
  }
  if (window.Notification.permission !== 'granted') {
    return false;
  }
  try {
    const notification = new window.Notification(title, {
      icon: options.icon,
      badge: options.badge,
      body: options.body || '',
      tag: options.tag,
      silent: Boolean(options.silent),
    });
    if (typeof options.onClick === 'function') {
      notification.onclick = () => {
        window.focus();
        options.onClick();
        notification.close();
      };
    }
    if (typeof options.onClose === 'function') {
      notification.onclose = options.onClose;
    }
    return true;
  } catch (error) {
    return false;
  }
}

function loadFiredState() {
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    return {};
  }
}

function saveFiredState(state) {
  try {
    window.localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    // Storage unavailable; the in-memory check still prevents double-firing.
  }
}

export function getFiredNotificationState() {
  return loadFiredState();
}

export function markNotificationFired(key) {
  const state = loadFiredState();
  state[key] = new Date().toISOString();
  saveFiredState(state);
}

export function hasNotificationFiredToday(key) {
  const state = loadFiredState();
  const stored = state[key];
  if (!stored) {
    return false;
  }
  const today = new Date().toDateString();
  return new Date(stored).toDateString() === today;
}