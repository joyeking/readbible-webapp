import { BOOKS, getBookByValue, getVersionByValue } from './catalog.js';
import { scoreVerseSearch } from '../lib/readerSearch';

const OFFLINE_BIBLE_LOADERS = {
  kjv: () => import('../assets/offline/en_kjv.json?url').then(loadBibleAsset),
  web: () => import('../assets/offline/en_web.json?url').then(loadBibleAsset),
  asv: () => import('../assets/offline/en_asv.json?url').then(loadBibleAsset),
  bbe: () => import('../assets/offline/en_bbe.json?url').then(loadBibleAsset),
  niv: () => import('../assets/offline/en_niv.json?url').then(loadBibleAsset),
  dra: () => import('../assets/offline/en_dra.json?url').then(loadBibleAsset),
  darby: () => import('../assets/offline/en_darby.json?url').then(loadBibleAsset),
  am_original: () => import('../assets/offline/amharic_bible.json?url').then(loadBibleAsset),
};

const datasetCache = new Map();

async function loadBibleAsset(module) {
  const response = await fetch(module.default || module);
  if (!response.ok) {
    throw new Error(`Unable to load Bible asset (${response.status}).`);
  }
  return response.json();
}

function normalizeText(content) {
  if (typeof content === 'string') {
    return content;
  }
  if (content && typeof content.verse === 'string') {
    return content.verse;
  }
  if (content && typeof content.text === 'string') {
    return content.text;
  }
  if (content && Array.isArray(content.parts)) {
    return content.parts.map(part => part?.text || '').join('');
  }
  return '';
}

async function getDataset(versionValue) {
  const version = getVersionByValue(versionValue);
  const key = version.value;
  if (!OFFLINE_BIBLE_LOADERS[key]) {
    throw new Error(`${version.label} Bible data is not available in this web build yet.`);
  }
  if (!datasetCache.has(key)) {
    datasetCache.set(
      key,
      OFFLINE_BIBLE_LOADERS[key]().then(module => module.default || module).catch(error => {
        datasetCache.delete(key);
        throw error;
      }),
    );
  }
  return datasetCache.get(key);
}

function getBookRecord(dataset, book) {
  // Most translations are a plain array of books; the Amharic dataset is an
  // object with a `books` array, so accept both shapes here.
  const bookList = Array.isArray(dataset)
    ? dataset
    : Array.isArray(dataset?.books) ? dataset.books : null;
  if (!bookList || !book) {
    return null;
  }
  const bookIndex = BOOKS.findIndex(item => item.value === book.value);
  return (
    bookList.find(item => String(item?.name || '').toLowerCase() === book.name.toLowerCase()) ||
    bookList.find(item => String(item?.title || '').toLowerCase() === book.name.toLowerCase()) ||
    bookList[bookIndex] ||
    null
  );
}

export async function loadLocalChapterResult(location) {
  const book = getBookByValue(location?.bookValue);
  const version = getVersionByValue(location?.version);
  const chapter = Math.max(1, Math.min(book.total, parseInt(location?.chapter || 1, 10) || 1));
  let dataset = [];

  try {
    dataset = await getDataset(version.value);
  } catch (error) {
    return {
      verses: [],
      loading: false,
      error: `Could not load ${version.label} Bible data.`,
    };
  }

  const bookRecord = getBookRecord(dataset, book);

  if (!bookRecord || !Array.isArray(bookRecord.chapters)) {
    return {
      verses: [],
      loading: false,
      error: `Could not find ${book.name} in ${version.label}.`,
    };
  }

  const chapterRecord = bookRecord.chapters[chapter - 1];
  // The bundled Amharic dataset stores chapters as
  // { chapter, title, verses: [...] } instead of a plain verse array.
  const chapterVerses = Array.isArray(chapterRecord)
    ? chapterRecord
    : Array.isArray(chapterRecord?.verses)
      ? chapterRecord.verses
      : null;
  if (!chapterVerses) {
    return {
      verses: [],
      loading: false,
      error: `Could not find ${book.name} ${chapter} in ${version.label}.`,
    };
  }

  const verses = chapterVerses
    .map((content, index) => ({
      id: `${version.value}:${book.value}:${chapter}:${index + 1}`,
      book: book.value,
      chapter,
      verse: index + 1,
      content: normalizeText(content).trim(),
      type: 'v',
      order: index + 1,
    }))
    .filter(item => item.content);

  return {
    verses,
    loading: false,
    error: verses.length ? null : `No verses were found for ${book.name} ${chapter}.`,
  };
}

export async function searchLocalBible(versionValue, query, limit = 40) {
  const version = getVersionByValue(versionValue);
  const searchQuery = String(query || '').trim();
  if (!searchQuery) {
    return [];
  }

  const rawDataset = await getDataset(version.value);
  const dataset = Array.isArray(rawDataset)
    ? rawDataset
    : Array.isArray(rawDataset?.books) ? rawDataset.books : [];
  const results = [];

  BOOKS.forEach((book, bookIndex) => {
    const bookRecord =
      dataset.find(item => String(item?.name || '').toLowerCase() === book.name.toLowerCase()) ||
      dataset.find(item => String(item?.title || '').toLowerCase() === book.name.toLowerCase()) ||
      dataset[bookIndex] ||
      null;

    if (!bookRecord || !Array.isArray(bookRecord.chapters)) {
      return;
    }

    bookRecord.chapters.forEach((chapterRecord, chapterIndex) => {
      const chapterVerses = Array.isArray(chapterRecord)
        ? chapterRecord
        : Array.isArray(chapterRecord?.verses) ? chapterRecord.verses : null;
      if (!chapterVerses) {
        return;
      }

      chapterVerses.forEach((content, verseIndex) => {
        const verse = {
          id: `${version.value}:${book.value}:${chapterIndex + 1}:${verseIndex + 1}`,
          book: book.value,
          chapter: chapterIndex + 1,
          verse: verseIndex + 1,
          content: normalizeText(content).trim(),
          type: 'v',
          order: verseIndex + 1,
        };
        if (!verse.content) {
          return;
        }

        const score = scoreVerseSearch(verse, searchQuery, book.name);
        if (score > 0) {
          results.push({
            ...verse,
            bookName: book.name,
            version: version.value,
            score,
          });
        }
      });
    });
  });

  return results
    .sort((a, b) => b.score - a.score || BOOKS.findIndex(book => book.value === a.book) - BOOKS.findIndex(book => book.value === b.book) || a.chapter - b.chapter || a.verse - b.verse)
    .slice(0, limit);
}
