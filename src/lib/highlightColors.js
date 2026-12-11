import { HIGHLIGHT_COLORS } from '../data/catalog.js';

const STORAGE_KEY = 'readbible.highlight-colors.v1';
const EVENT = 'rb:highlight-colors';
const MAX_COLORS = 18;

function normalizeColor(value) {
  const color = String(value || '').trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(color) ? color : null;
}

function canUseStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage);
}

/**
 * Palette order: the most recently used / picked colours first, then the
 * built-in colours that have not been used yet. Custom colours picked in the
 * colour input become permanent palette entries the next time they are used.
 */
export function loadHighlightColors() {
  let saved = [];
  if (canUseStorage()) {
    try {
      saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    } catch (error) {
      saved = [];
    }
  }
  const ordered = [];
  (Array.isArray(saved) ? saved : []).forEach(value => {
    const color = normalizeColor(value);
    if (color && !ordered.includes(color)) ordered.push(color);
  });
  HIGHLIGHT_COLORS.forEach(color => {
    if (!ordered.includes(color)) ordered.push(color);
  });
  return ordered.slice(0, MAX_COLORS);
}

/** Move a colour to the front of the palette and remember it. */
export function recordHighlightColor(value) {
  const color = normalizeColor(value);
  if (!color || !canUseStorage()) return;
  const next = [color, ...loadHighlightColors().filter(item => item !== color)].slice(0, MAX_COLORS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  } catch (error) {
    // Storage may be full or blocked; the current session still works.
  }
}

export function subscribeHighlightColors(listener) {
  if (typeof window === 'undefined') return () => {};
  function handleEvent(event) {
    listener(Array.isArray(event.detail) ? event.detail : loadHighlightColors());
  }
  function handleStorage(event) {
    if (event.key === STORAGE_KEY) listener(loadHighlightColors());
  }
  window.addEventListener(EVENT, handleEvent);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(EVENT, handleEvent);
    window.removeEventListener('storage', handleStorage);
  };
}
