import { BOOKS, DEFAULT_READING_PLANS, getBookByValue } from '../data/catalog.js';

export const PLAN_STORAGE_VERSION = 1;

export function getDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey) {
  const parts = String(dateKey || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some(value => !Number.isFinite(value))) {
    return null;
  }
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function getStartOfDay(date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function daysBetween(start, end) {
  const a = getStartOfDay(start);
  const b = getStartOfDay(end);
  return Math.round((b - a) / 86400000);
}

export function normalizePlan(plan) {
  if (!plan) {
    return null;
  }
  // Earlier built-in plans omitted their schedule and were persisted as one day.
  // Only migrate untouched defaults; keep user-edited schedules and completion data.
  const preset = plan.builtIn && !plan.updatedAt && DEFAULT_READING_PLANS.find(item => item.id === plan.id);
  if (preset && (!plan.dayLimit || plan.dayLimit === 1)) {
    plan = { ...plan, dayLimit: preset.dayLimit, title: preset.title, subtitle: preset.subtitle };
  }
  const book = getBookByValue(plan.bookValue);
  const dayLimit = Math.max(1, Math.min(365, parseInt(plan.dayLimit, 10) || 1));
  const today = getDateKey();
  return {
    ...plan,
    bookValue: book.value,
    dayLimit,
    startDate: plan.startDate || today,
    reminderTime: plan.reminderTime || '08:00',
    remindersEnabled: Boolean(plan.remindersEnabled),
    completedDays: plan.completedDays || {},
    lastCompletedDate: plan.lastCompletedDate || null,
    notes: plan.notes || {},
    planNote: plan.planNote || '',
    currentStreak: Math.max(0, parseInt(plan.currentStreak, 10) || 0),
    bestStreak: Math.max(0, parseInt(plan.bestStreak, 10) || 0),
    title: plan.title || `${book.name} Journey`,
    subtitle: plan.subtitle || `${dayLimit} days - ${book.name} 1`,
    finished: Boolean(plan.finished),
  };
}

export function getChaptersPerDay(plan) {
  const book = getBookByValue(plan.bookValue);
  return Math.max(1, Math.ceil(book.total / plan.dayLimit));
}

export function getChapterRangeForDay(plan, dayIndex) {
  if (!Number.isInteger(dayIndex) || dayIndex < 1 || dayIndex > plan.dayLimit) return null;
  const book = getBookByValue(plan.bookValue);
  const chaptersPerDay = getChaptersPerDay(plan);
  const start = (dayIndex - 1) * chaptersPerDay + 1;
  const end = Math.min(dayIndex * chaptersPerDay, book.total);
  if (start > book.total) {
    return null;
  }
  return { start, end };
}

export function getDayIndexForDate(plan, date = new Date()) {
  const start = parseDateKey(plan.startDate);
  if (!start) {
    return 1;
  }
  const day = Math.floor(daysBetween(start, date)) + 1;
  return day;
}

export function getDayForToday(plan) {
  return getDayIndexForDate(plan, new Date());
}

export function getPlanEndDate(plan) {
  const start = parseDateKey(plan.startDate);
  if (!start) {
    return new Date();
  }
  return addDays(start, plan.dayLimit - 1);
}

export function isPlanFinished(plan, date = new Date()) {
  const end = getPlanEndDate(plan);
  return getStartOfDay(date) > getStartOfDay(end);
}

export function getTodayReading(plan) {
  const book = getBookByValue(plan.bookValue);
  if (plan.finished || isPlanFinished(plan)) {
    return null;
  }
  const dayIndex = getDayForToday(plan);
  const range = getChapterRangeForDay(plan, dayIndex);
  if (!range) {
    return null;
  }
  return {
    dayIndex,
    dateKey: getDateKey(),
    chapter: range.start,
    endChapter: range.end,
    bookValue: book.value,
    bookName: book.name,
    label: range.start === range.end ? `${book.name} ${range.start}` : `${book.name} ${range.start}-${range.end}`,
    completed: Boolean(plan.completedDays && plan.completedDays[getDateKey()]),
  };
}

export function getPlanProgress(plan) {
  const total = plan.dayLimit;
  const completedCount = Object.keys(plan.completedDays || {}).length;
  const completed = Math.min(total, completedCount);
  const percent = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
  const end = getPlanEndDate(plan);
  const daysLeft = Math.max(0, daysBetween(new Date(), end));
  return {
    total,
    completed,
    percent,
    daysLeft,
    endDate: end,
  };
}

function computeStreakFromCompleted(completedDays, reference = new Date()) {
  const dateSet = new Set(Object.keys(completedDays || {}));
  let current = 0;
  let cursor = getStartOfDay(reference);
  const yesterday = addDays(cursor, -1);

  if (dateSet.has(getDateKey(cursor)) || dateSet.has(getDateKey(yesterday))) {
    let probe = dateSet.has(getDateKey(cursor)) ? cursor : yesterday;
    while (dateSet.has(getDateKey(probe))) {
      current += 1;
      probe = addDays(probe, -1);
    }
  }

  const keys = [...dateSet].sort();
  let best = 0;
  let run = 0;
  let previous = null;
  for (const key of keys) {
    const date = parseDateKey(key);
    if (!date) {
      continue;
    }
    if (previous && daysBetween(previous, date) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    best = Math.max(best, run);
    previous = date;
  }
  return { current, best };
}

export function getPlanStreak(plan) {
  const { current, best } = computeStreakFromCompleted(plan.completedDays);
  return {
    current,
    best: Math.max(best, plan.bestStreak || 0, current),
  };
}

export function getCalendarDays(plan, viewMonth = new Date()) {
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const completed = plan.completedDays || {};
  const todayKey = getDateKey();
  const start = parseDateKey(plan.startDate);
  const end = getPlanEndDate(plan);

  const cells = [];
  const leading = startWeekday;
  for (let i = 0; i < leading; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const dateKey = getDateKey(date);
    let status = 'rest';
    if (start && date < getStartOfDay(start)) {
      status = 'rest';
    } else if (date > getStartOfDay(end)) {
      status = 'rest';
    } else if (completed[dateKey]) {
      status = 'done';
    } else if (dateKey === todayKey) {
      status = 'today';
    } else if (date < getStartOfDay(new Date())) {
      status = 'missed';
    } else {
      status = 'upcoming';
    }
    const dayIndex = start ? getDayIndexForDate(plan, date) : 1;
    cells.push({ date, dateKey, dayIndex, status, day });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return { cells, year, month, leading, daysInMonth };
}

export function getWeekdayLabels() {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
}

export function getMonthLabel(date = new Date()) {
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function formatTime(timeValue) {
  const parts = String(timeValue || '').split(':');
  const hour = parseInt(parts[0], 10);
  const minute = parseInt(parts[1], 10);
  if (!Number.isFinite(hour)) {
    return '8:00 AM';
  }
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${Number.isFinite(minute) ? `${minute}`.padStart(2, '0') : '00'} ${suffix}`;
}

export function formatPlanDate(date) {
  if (!date) {
    return '';
  }
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function isTimeDueNow(timeValue, now = new Date()) {
  const parts = String(timeValue || '').split(':');
  const hour = parseInt(parts[0], 10);
  const minute = parseInt(parts[1], 10);
  if (!Number.isFinite(hour)) {
    return false;
  }
  const nowHour = now.getHours();
  const nowMinute = now.getMinutes();
  const dueMinute = (Number.isFinite(minute) ? minute : 0) + 1;
  return nowHour === hour && nowMinute >= 0 && nowMinute < dueMinute;
}

export function getPlanBookList() {
  return BOOKS;
}

function planUpdatedTime(plan) {
  const time = new Date(plan && plan.updatedAt ? plan.updatedAt : 0).getTime();
  return Number.isFinite(time) ? time : 0;
}

/**
 * Union of two plan libraries keyed by id; on conflicts the record with the
 * newer updatedAt wins. Used when syncing the plan library through the account
 * memory blob so plans created on the desktop app and the web app converge.
 */
export function mergePlanLibraries(primaryPlans, secondaryPlans) {
  const map = new Map();
  [...(secondaryPlans || []), ...(primaryPlans || [])].forEach(item => {
    if (!item || !item.id) {
      return;
    }
    const normalized = normalizePlan(item);
    const existing = map.get(normalized.id);
    if (!existing || planUpdatedTime(normalized) >= planUpdatedTime(existing)) {
      map.set(normalized.id, normalized);
    }
  });
  return Array.from(map.values()).sort((left, right) => planUpdatedTime(right) - planUpdatedTime(left));
}

/** Set of plan mutation handlers stamp updatedAt so cross-app merges resolve. */
export function withPlanUpdatedAt(plan) {
  return { ...plan, updatedAt: new Date().toISOString() };
}
