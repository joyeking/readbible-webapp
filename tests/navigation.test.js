import assert from 'node:assert/strict';
import test from 'node:test';
import { BOOKS, DEFAULT_READING_PLANS, parseReference } from '../src/data/catalog.js';
import { getChapterRangeForDay, getDayIndexForDate, getTodayReading, getDateKey, normalizePlan } from '../src/lib/planUtils.js';

test('full and abbreviated references preserve chapter and verse', () => {
  assert.deepEqual(parseReference('Gen 12:3'), { bookValue: 'Gen', chapter: 12, verse: 3 });
  assert.deepEqual(parseReference('John 3:16'), { bookValue: 'Joh', chapter: 3, verse: 16 });
  assert.deepEqual(parseReference('1 Cor 13:4'), { bookValue: '1Co', chapter: 13, verse: 4 });
  assert.deepEqual(parseReference('Song of Solomon 2:1'), { bookValue: 'Son', chapter: 2, verse: 1 });
  for (const book of BOOKS) {
    assert.deepEqual(parseReference(`${book.name} ${book.total}:1`), { bookValue: book.value, chapter: book.total, verse: 1 });
    assert.deepEqual(parseReference(`${book.value} 1:1`), { bookValue: book.value, chapter: 1, verse: 1 });
  }
});

test('invalid references and topic searches never silently jump to chapter one', () => {
  for (const query of ['love', 'peace', 'John xyz', 'John 0:1', 'John 22:1', 'Gen 1:0', 'Gen -1:2', '1', '']) {
    assert.equal(parseReference(query), null, query);
  }
});

test('plans reject dates before their start and after their day limit', () => {
  const plan = normalizePlan({ bookValue: 'Joh', dayLimit: 7, startDate: '2026-09-09' });
  assert.equal(getDayIndexForDate(plan, new Date(2026, 8, 8)), 0);
  assert.equal(getChapterRangeForDay(plan, 0), null);
  assert.deepEqual(getChapterRangeForDay(plan, 1), { start: 1, end: 3 });
  assert.deepEqual(getChapterRangeForDay(plan, 7), { start: 19, end: 21 });
  assert.equal(getChapterRangeForDay(plan, 8), null);
});

test('future, completed, and rest-day plans have no passage scheduled today', () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  assert.equal(getTodayReading(normalizePlan({ bookValue: 'Joh', dayLimit: 7, startDate: getDateKey(tomorrow) })), null);
  assert.equal(getTodayReading(normalizePlan({ bookValue: 'Joh', dayLimit: 7, finished: true })), null);
  assert.equal(getChapterRangeForDay(normalizePlan({ bookValue: 'Jud', dayLimit: 7 }), 2), null);
});

test('built-in plan schedules match their labels and migrate untouched defaults', () => {
  assert.deepEqual(DEFAULT_READING_PLANS.map(plan => normalizePlan(plan).dayLimit), [28, 21, 31]);
  const old = { id: 'gospels', builtIn: true, bookValue: 'Mat', dayLimit: 1, completedDays: { '2026-09-09': true } };
  assert.equal(normalizePlan(old).dayLimit, 28);
  assert.deepEqual(normalizePlan(old).completedDays, old.completedDays);
  assert.equal(normalizePlan({ ...old, updatedAt: '2026-09-09' }).dayLimit, 1);
});
