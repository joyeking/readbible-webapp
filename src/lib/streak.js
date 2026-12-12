const STORAGE_KEY = 'readbible.reading-streak.v1';

function canUseStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage);
}

function dayKey(date = new Date()) {
  return (
    date.getFullYear() +
    '-' +
    String(date.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(date.getDate()).padStart(2, '0')
  );
}

function daysBetween(fromKey, toKey) {
  const from = String(fromKey).split('-').map(Number);
  const to = String(toKey).split('-').map(Number);
  return Math.round(
    (Date.UTC(to[0], to[1] - 1, to[2]) - Date.UTC(from[0], from[1] - 1, from[2])) / 86400000,
  );
}

function normalizeStreak(value) {
  const count = parseInt(value?.count, 10) || 0;
  const lastKey = /^\d{4}-\d{2}-\d{2}$/.test(String(value?.lastKey || '')) ? String(value.lastKey) : '';
  return { count: Math.max(0, count), lastKey };
}

/** The streak that is still alive on a given day (0 once a day is missed). */
export function streakOn(stored, todayKey = dayKey()) {
  const { count, lastKey } = normalizeStreak(stored);
  if (!count || !lastKey) return 0;
  const gap = daysBetween(lastKey, todayKey);
  if (gap <= 0) return count;
  if (gap === 1) return count;
  return 0;
}

/** Advance a stored streak for a day on which the reader actually read. */
export function advanceStreak(stored, todayKey = dayKey()) {
  const { count, lastKey } = normalizeStreak(stored);
  if (lastKey === todayKey) {
    return { count: Math.max(1, count), lastKey: todayKey };
  }
  const gap = lastKey ? daysBetween(lastKey, todayKey) : Infinity;
  return { count: gap === 1 ? count + 1 : 1, lastKey: todayKey };
}

function loadStoredStreak() {
  if (!canUseStorage()) return { count: 0, lastKey: '' };
  try {
    return normalizeStreak(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}'));
  } catch (error) {
    return { count: 0, lastKey: '' };
  }
}

/** Current streak for display: today's reading extends it, a missed day resets it. */
export function loadStreak() {
  const stored = loadStoredStreak();
  return { count: streakOn(stored), lastKey: stored.lastKey };
}

/** Record that the reader read today. Safe to call repeatedly. */
export function recordReadingDay() {
  const next = advanceStreak(loadStoredStreak());
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      // Storage may be unavailable; the streak simply will not persist.
    }
  }
  return next.count;
}
