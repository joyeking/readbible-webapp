import redLetterData from './redLetterVerses.json';
import { BOOKS } from './catalog.js';

/**
 * Red-letter data: which verses (and, where known, which exact words) were
 * spoken by Jesus. Source: kjvstudy.org red_letter_verses.json — 2,007 verses
 * from the Gospels, Acts and Revelation. Verse-level "full" entries apply to
 * every translation; partial entries only mark text that is actually present
 * in the current verse (so non-KJV translations are never falsely marked).
 */

const BOOK_VALUE_BY_NAME = new Map(BOOKS.map(book => [book.name.toLowerCase(), book.value]));

const RED_LETTER_BY_KEY = new Map();
Object.entries(redLetterData.verses || {}).forEach(([reference, value]) => {
  const match = /^([^0-9]+)\s+(\d+):(\d+)$/.exec(String(reference).trim());
  if (!match) return;
  const bookValue = BOOK_VALUE_BY_NAME.get(match[1].trim().toLowerCase());
  if (!bookValue) return;
  const key = `${bookValue}:${match[2]}:${match[3]}`;
  RED_LETTER_BY_KEY.set(key, value === 'full' ? { full: true } : { full: false, text: String(value || '') });
});

// Normalised comparison with a map back to the original offsets, so a
// slightly different apostrophe or whitespace never loses the red-letter mark.
function normalizeWithMap(value) {
  let out = '';
  const indices = [];
  const source = String(value || '');
  for (let index = 0; index < source.length; index += 1) {
    let character = source[index];
    if (character === '\u2018' || character === '\u2019') character = "'";
    else if (character === '\u201c' || character === '\u201d') character = '"';
    else if (character === '\u2014' || character === '\u2013') character = '-';
    if (/\s/.test(character)) {
      if (out && !/\s$/.test(out)) {
        out += ' ';
        indices.push(index);
      }
      continue;
    }
    out += character.toLowerCase();
    indices.push(index);
  }
  while (/\s$/.test(out)) {
    out = out.slice(0, -1);
    indices.pop();
  }
  return { value: out, indices };
}

/**
 * Character ranges of Christ's spoken words inside one verse's text.
 * @returns {Array<{start: number, end: number}>}
 */
export function getRedLetterRanges(location, content) {
  const text = String(content || '');
  if (!text) return [];
  const key = `${location?.bookValue}:${location?.chapter}:${location?.verse}`;
  const entry = RED_LETTER_BY_KEY.get(key);
  if (!entry) return [];

  if (entry.full) {
    return [{ start: 0, end: text.length }];
  }
  if (!entry.text) return [];

  const exactStart = text.indexOf(entry.text);
  if (exactStart >= 0) {
    return [{ start: exactStart, end: exactStart + entry.text.length }];
  }

  const needle = normalizeWithMap(entry.text);
  const haystack = normalizeWithMap(text);
  if (!needle.value) return [];
  const found = haystack.value.indexOf(needle.value);
  if (found < 0) return [];
  const start = haystack.indices[found];
  const lastIndex = haystack.indices[found + needle.value.length - 1];
  if (start === undefined || lastIndex === undefined) return [];
  return [{ start, end: lastIndex + 1 }];
}

export function isRedLetterVerse(location) {
  const key = `${location?.bookValue}:${location?.chapter}:${location?.verse}`;
  return RED_LETTER_BY_KEY.has(key);
}
