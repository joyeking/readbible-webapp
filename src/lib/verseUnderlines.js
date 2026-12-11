const STORAGE_KEY = 'readbible.verse-underlines.v1';
const EVENT = 'rb:verse-underlines';

function canUseStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage);
}

function normalizeRanges(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map(range => {
      const start = Number(range?.start);
      const end = Number(range?.end);
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
      return { start, end, text: String(range?.text || '') };
    })
    .filter(Boolean);
}

export function loadUnderlines() {
  if (!canUseStorage()) return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object') return {};
    const next = {};
    Object.keys(parsed).forEach(key => {
      const ranges = normalizeRanges(parsed[key]);
      if (ranges.length) next[key] = ranges;
    });
    return next;
  } catch (error) {
    return {};
  }
}

/** Set (or clear, with null) the underlined ranges for one verse. */
export function setVerseUnderlines(key, ranges) {
  if (!key || !canUseStorage()) return;
  const next = loadUnderlines();
  const normalized = normalizeRanges(ranges);
  if (normalized.length) next[key] = normalized;
  else delete next[key];
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  } catch (error) {
    // Storage may be full or blocked; keep reading without persisting.
  }
}

export function subscribeUnderlines(listener) {
  if (typeof window === 'undefined') return () => {};
  function handleEvent(event) {
    listener(event.detail && typeof event.detail === 'object' ? event.detail : loadUnderlines());
  }
  function handleStorage(event) {
    if (event.key === STORAGE_KEY) listener(loadUnderlines());
  }
  window.addEventListener(EVENT, handleEvent);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(EVENT, handleEvent);
    window.removeEventListener('storage', handleStorage);
  };
}
