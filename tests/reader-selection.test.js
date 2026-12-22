import assert from 'node:assert/strict';
import test from 'node:test';
import { getSelectedVerseNumbers, getBookmarkTargets, formatSelectedVerses, clampScrollTop, toggleVerseSelection, formatVerseNumbers } from '../src/lib/readerSelection.js';

const verses = [1, 2, 3, 4].map(verse => ({ verse, content: `Verse ${verse}` }));

test('ordinary taps add verses without a mode button and tapping again removes only that verse', () => {
  const first = toggleVerseSelection([], 2);
  const second = toggleVerseSelection(first, 3);
  assert.deepEqual(first, [2]);
  assert.deepEqual(second, [2, 3]);
  assert.deepEqual(toggleVerseSelection(second, 2), [3]);
  assert.deepEqual(toggleVerseSelection([3], 3), []);
  assert.deepEqual(toggleVerseSelection([1], 4), [1, 4]);
});

test('native text selection keeps an already selected verse, while Shift still extends a range', () => {
  assert.deepEqual(toggleVerseSelection([2], 2, { ensure: true }), [2]);
  assert.deepEqual(toggleVerseSelection([2], 4, { extend: true }, verses), [2, 3, 4]);
});

test('nonadjacent selected verses have an honest reference, without including skipped verses', () => {
  assert.equal(formatVerseNumbers([4, 2, 3, 7]), '2-4, 7');
  assert.equal(formatVerseNumbers([2, 4]), '2, 4');
  assert.equal(formatSelectedVerses('Ezekiel', 33, 'NIV', verses, [2, 4]),
    'Ezekiel 33:2, 4 (NIV)\n2. Verse 2\n4. Verse 4');
});

test('verse ranges include both ends, work backwards and ignore missing verses', () => {
  assert.deepEqual(getSelectedVerseNumbers(verses, null, null), []);
  assert.deepEqual(getSelectedVerseNumbers(verses, 2, null), [2]);
  assert.deepEqual(getSelectedVerseNumbers(verses, 2, 4), [2, 3, 4]);
  assert.deepEqual(getSelectedVerseNumbers(verses, 4, 2), [2, 3, 4]);
  assert.deepEqual(getSelectedVerseNumbers([verses[0], verses[3]], 1, 4), [1, 4]);
  assert.deepEqual(getSelectedVerseNumbers([], 2, 4), []);
});

test('bookmark range fills missing bookmarks without removing existing ones', () => {
  const targets = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
  assert.deepEqual(getBookmarkTargets(targets, { a: {}, c: {} }), [targets[1]]);
  assert.deepEqual(getBookmarkTargets(targets, {}), targets);
  assert.deepEqual(getBookmarkTargets(targets, { a: {}, b: {}, c: {} }), targets);
});

test('copy and share contain only selected verses, in reading order, with their reference', () => {
  assert.equal(formatSelectedVerses('Ezekiel', 33, 'NIV', verses, [2, 3]),
    'Ezekiel 33:2-3 (NIV)\n2. Verse 2\n3. Verse 3');
});

test('elastic overscroll is clamped so settling at the bottom is not mistaken for scrolling up', () => {
  assert.equal(clampScrollTop(540, 1000, 500), 500);
  assert.equal(clampScrollTop(500, 1000, 500), 500);
  assert.equal(clampScrollTop(-40, 1000, 500), 0);
  assert.equal(clampScrollTop(250, 1000, 500), 250);
  assert.equal(clampScrollTop(20, 300, 500), 0);
});

test('a viewport growing at chapter end does not count as an upward scroll', () => {
  const previousBottom = 500;
  const newViewportHeight = 600;
  const currentBottom = 400;
  assert.equal(
    clampScrollTop(previousBottom, 1000, newViewportHeight),
    clampScrollTop(currentBottom, 1000, newViewportHeight),
  );
  assert.ok(clampScrollTop(370, 1000, newViewportHeight) < clampScrollTop(currentBottom, 1000, newViewportHeight) - 4);
});
