import { HIGHLIGHT_COLORS } from '../data/catalog.js';

const STORAGE_KEY = 'readbible.highlight-colors.v1';
const EVENT = 'rb:highlight-colors';
// The palette shows three fewer colours than the built-in set, with a
// little more breathing room between dots. Recent colours still move to
// the front instead of growing the row.
const MAX_COLORS = Math.max(1, HIGHLIGHT_COLORS.length - 3);

function normalizeColor(value) {
  const color = String(value || '').trim().toLowerCase();
  return /^#[0-9a-f]{6}$/.test(color) ? color : null;
}

function colorDistance2(a, b) {
  const dr = parseInt(a.slice(1, 3), 16) - parseInt(b.slice(1, 3), 16);
  const dg = parseInt(a.slice(3, 5), 16) - parseInt(b.slice(3, 5), 16);
  const db = parseInt(a.slice(5, 7), 16) - parseInt(b.slice(5, 7), 16);
  return dr * dr + dg * dg + db * db;
}

// Colours from one picker drag differ by only a few RGB steps. Treat those as
// the same recent colour so a single drag cannot fill the whole palette.
function isNearDuplicate(color, list) {
  return list.some(other => colorDistance2(color, other) < 36 * 36);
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
    if (color && !ordered.includes(color) && !isNearDuplicate(color, ordered)) ordered.push(color);
  });
  HIGHLIGHT_COLORS.forEach(color => {
    if (!ordered.includes(color) && !isNearDuplicate(color, ordered)) ordered.push(color);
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

let customRecordTimer = null;

/**
 * Remember a colour picked in the native colour picker only once the drag
 * settles. Recording every intermediate colour would fill the recents with
 * near-identical shades from a single swipe.
 */
export function recordCustomHighlightColor(value) {
  const color = normalizeColor(value);
  if (!color) return;
  if (customRecordTimer) clearTimeout(customRecordTimer);
  customRecordTimer = setTimeout(() => {
    customRecordTimer = null;
    recordHighlightColor(color);
  }, 500);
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
