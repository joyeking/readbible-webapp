// Structured cloud sync for signed-in users. The Worker API stores saved items
// keyed by (user, location) — translation, book, chapter, verse — where
// verse 0 marks a chapter-scope item. The web app keeps the same data in
// savedState keyed by `version:bookValue:chapter:verse` (verse-scope) or
// `version:bookValue:chapter:chapter` (chapter-scope), so every local mutation
// maps 1:1 to an idempotent API upsert/delete, and signing in pulls + merges
// the account's collections into the local state.
//
// Authentication is handled by authClient (Supabase bearer token); these
// helpers assume the caller already knows the user is signed in.
import { authRequest } from './authClient.js';
import { BOOKS, createLocationKey, getBookByValue, getLocationLabel } from '../data/catalog.js';

const MAX_PAGE = 500;

function createChapterKey(location) {
  return `${location.version}:${location.bookValue}:${location.chapter}:chapter`;
}

function getChapterLabel(location) {
  const book = getBookByValue(location.bookValue);
  return `${book.name} ${location.chapter}`;
}

export function bookValueFromApiName(bookName) {
  const normalized = String(bookName || '').toLowerCase();
  const book =
    BOOKS.find(item => item.name.toLowerCase() === normalized) ||
    BOOKS.find(item => item.value.toLowerCase() === normalized) ||
    null;
  return book ? book.value : null;
}

/** App location {version, bookValue, chapter, verse} -> API location payload. */
export function toApiLocation(location, { chapterScope = false } = {}) {
  return {
    translation: location.version,
    book: getBookByValue(location.bookValue).name,
    chapter: location.chapter,
    // Chapter-scope items are stored at verse 0 so they never collide with a
    // verse-1 bookmark/note on the same chapter.
    verse: chapterScope ? 0 : Math.max(1, Number(location.verse) || 1),
  };
}

/** API location row -> app location {version, bookValue, chapter, verse}. */
export function fromApiLocation(row) {
  return {
    version: row.translation,
    bookValue: bookValueFromApiName(row.book) || row.book,
    chapter: Number(row.chapter),
    verse: Number(row.verse),
  };
}

/** Push one saved item (create or update) as an idempotent upsert. */
export async function pushSavedItem(kind, item, { chapterScope = false } = {}) {
  const location = toApiLocation(item, { chapterScope });
  const body = { ...location };
  if (kind === 'notes') {
    body.text = item.text;
  } else if (kind === 'bookmarks') {
    body.label = item.label;
  } else if (kind === 'highlights') {
    body.color = item.color;
  }
  await authRequest(`/api/${kind}`, { method: 'POST', body: JSON.stringify(body) });
}

/** Delete a saved item by its location. */
export async function deleteSavedItem(kind, location, { chapterScope = false } = {}) {
  const query = new URLSearchParams(toApiLocation(location, { chapterScope })).toString();
  await authRequest(`/api/${kind}?${query}`, { method: 'DELETE' });
}

/** Pull the saved collections and upload any items still only on this device. */
export async function syncSavedCollections(applyCollections) {
  const collections = await Promise.all(['notes', 'bookmarks', 'highlights'].map(async kind => {
    const response = await authRequest(`/api/${kind}?limit=${MAX_PAGE}`);
    if (!Array.isArray(response?.[kind])) throw new Error(`Invalid ${kind} response.`);
    return [kind, response[kind]];
  }));
  const localOnly = applyCollections(Object.fromEntries(collections));
  const uploads = await Promise.allSettled(localOnly.map(({ kind, item, chapterScope }) =>
    pushSavedItem(kind, item, { chapterScope }),
  ));
  const failed = uploads.find(result => result.status === 'rejected');
  if (failed) throw failed.reason;
}

export async function pullReadingProgress() {
  const response = await authRequest('/api/progress');
  return response.progress || null;
}

/** Convert API rows into the app's savedState maps for one collection kind. */
export function rowsToCollection(kind, rows) {
  const verse = {};
  const chapter = {};
  for (const row of rows || []) {
    const base = fromApiLocation(row);
    const chapterScope = base.verse === 0;
    if (chapterScope) {
      const key = createChapterKey(base);
      if (kind === 'notes') {
        chapter[key] = { key, ...base, verse: 1, text: row.text, label: getChapterLabel(base), savedAt: row.updatedAt || row.createdAt };
      } else if (kind === 'bookmarks') {
        chapter[key] = { key, ...base, verse: 1, label: row.label, savedAt: row.createdAt };
      }
      // highlights have no chapter-scope concept in the app; skip verse-0 rows.
    } else {
      const key = createLocationKey(base);
      if (kind === 'notes') {
        verse[key] = { key, ...base, text: row.text, label: getLocationLabel(base), savedAt: row.updatedAt || row.createdAt };
      } else if (kind === 'bookmarks') {
        verse[key] = { key, ...base, label: row.label, preview: '', savedAt: row.createdAt };
      } else if (kind === 'highlights') {
        verse[key] = {
          key,
          ...base,
          color: row.color,
          label: getLocationLabel(base),
          preview: '',
          savedAt: row.createdAt,
          updatedAt: row.updatedAt || row.createdAt,
        };
      }
    }
  }
  return { verse, chapter };
}

/**
 * Merge pulled cloud collections into the local savedState.
 * Local wins on conflicting keys (this device is the source of truth for what
 * it already has); cloud items the device doesn't know about are added. Also
 * returns which local keys are missing from the cloud so the caller can push
 * them up, making sign-in a true two-way union.
 */
function pickNewerSavedItem(local, incoming) {
  if (!local) return incoming;
  if (!incoming) return local;
  const localTime = Date.parse(local.updatedAt || local.savedAt || 0) || 0;
  const incomingTime = Date.parse(incoming.updatedAt || incoming.savedAt || 0) || 0;
  return incomingTime > localTime ? incoming : local;
}

export function mergeCloudCollections(localSavedState, cloud) {
  const next = {
    bookmarks: { ...localSavedState.bookmarks },
    highlights: { ...localSavedState.highlights },
    notes: { ...localSavedState.notes },
    chapterLikes: { ...localSavedState.chapterLikes },
    chapterBookmarks: { ...localSavedState.chapterBookmarks },
    chapterNotes: { ...localSavedState.chapterNotes },
  };

  const cloudKeys = { bookmarks: new Set(), highlights: new Set(), notes: new Set(), chapterBookmarks: new Set(), chapterNotes: new Set() };

  for (const [kind, rows] of [
    ['notes', cloud.notes],
    ['bookmarks', cloud.bookmarks],
    ['highlights', cloud.highlights],
  ]) {
    const { verse, chapter } = rowsToCollection(kind, rows);
    if (kind === 'notes') {
      for (const [key, item] of Object.entries(verse)) {
        cloudKeys.notes.add(key);
        next.notes[key] = pickNewerSavedItem(next.notes[key], item);
      }
      for (const [key, item] of Object.entries(chapter)) {
        cloudKeys.chapterNotes.add(key);
        next.chapterNotes[key] = pickNewerSavedItem(next.chapterNotes[key], item);
      }
    } else if (kind === 'bookmarks') {
      for (const [key, item] of Object.entries(verse)) {
        cloudKeys.bookmarks.add(key);
        next.bookmarks[key] = pickNewerSavedItem(next.bookmarks[key], item);
      }
      for (const [key, item] of Object.entries(chapter)) {
        cloudKeys.chapterBookmarks.add(key);
        next.chapterBookmarks[key] = pickNewerSavedItem(next.chapterBookmarks[key], item);
      }
    } else if (kind === 'highlights') {
      for (const [key, item] of Object.entries(verse)) {
        cloudKeys.highlights.add(key);
        next.highlights[key] = pickNewerSavedItem(next.highlights[key], item);
      }
    }
  }

  // Local keys absent from the cloud — push these up so the account learns
  // about anything saved on this device before (or while) signed in.
  const localOnly = [];
  for (const key of Object.keys(next.bookmarks)) if (!cloudKeys.bookmarks.has(key)) localOnly.push({ kind: 'bookmarks', item: next.bookmarks[key] });
  for (const key of Object.keys(next.highlights)) if (!cloudKeys.highlights.has(key)) localOnly.push({ kind: 'highlights', item: next.highlights[key] });
  for (const key of Object.keys(next.notes)) if (!cloudKeys.notes.has(key)) localOnly.push({ kind: 'notes', item: next.notes[key] });
  for (const key of Object.keys(next.chapterBookmarks)) if (!cloudKeys.chapterBookmarks.has(key)) localOnly.push({ kind: 'bookmarks', item: next.chapterBookmarks[key], chapterScope: true });
  for (const key of Object.keys(next.chapterNotes)) if (!cloudKeys.chapterNotes.has(key)) localOnly.push({ kind: 'notes', item: next.chapterNotes[key], chapterScope: true });

  return { merged: next, localOnly };
}

/** Push the signed-in user's current reading location. */
export async function pushReadingProgress(location) {
  await authRequest('/api/progress', {
    method: 'POST',
    body: JSON.stringify(toApiLocation(location)),
  });
}
