/**
 * Bible reading progress.
 *
 * Tracks which chapters of which books the reader has opened so Study Tools can
 * show a read / partial / unread board for all 66 books. Storage is plain
 * browser localStorage so it survives a refresh and never touches Electron or
 * Node APIs.
 */

export const BIBLE_PROGRESS_STORAGE_KEY = 'readbible.bible-progress.v1';
export const BIBLE_PROGRESS_EVENT = 'rb:bible-progress';

function canUseStorage() {
  return typeof window !== 'undefined' && Boolean(window.localStorage);
}

function normalizeChapterList(chapters) {
  if (!Array.isArray(chapters)) {
    return [];
  }
  const unique = new Set();
  chapters.forEach(entry => {
    const chapter = parseInt(entry, 10);
    if (Number.isFinite(chapter) && chapter > 0) {
      unique.add(chapter);
    }
  });
  return [...unique].sort((a, b) => a - b);
}

/** Read the whole progress map: { [bookValue]: [chapter, ...] }. */
export function loadBibleProgress() {
  if (!canUseStorage()) {
    return {};
  }
  try {
    const raw = window.localStorage.getItem(BIBLE_PROGRESS_STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return {};
    }
    const next = {};
    Object.keys(parsed).forEach(bookValue => {
      const chapters = normalizeChapterList(parsed[bookValue]);
      if (chapters.length) {
        next[bookValue] = chapters;
      }
    });
    return next;
  } catch (error) {
    return {};
  }
}

function writeBibleProgress(progress) {
  if (!canUseStorage()) {
    return;
  }
  try {
    window.localStorage.setItem(BIBLE_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    window.dispatchEvent(new CustomEvent(BIBLE_PROGRESS_EVENT, { detail: progress }));
  } catch (error) {
    /* Storage full or blocked: progress simply stays unsaved. */
  }
}

/** Record one chapter as read. Safe to call repeatedly. */
export function markChapterRead(bookValue, chapter) {
  if (!bookValue) {
    return;
  }
  const parsedChapter = parseInt(chapter, 10);
  if (!Number.isFinite(parsedChapter) || parsedChapter < 1) {
    return;
  }
  const progress = loadBibleProgress();
  const existing = progress[bookValue] || [];
  if (existing.includes(parsedChapter)) {
    return;
  }
  progress[bookValue] = normalizeChapterList([...existing, parsedChapter]);
  writeBibleProgress(progress);
}

/** Mark every chapter of a book read, or clear it back to unread. */
export function setBookProgress(bookValue, totalChapters, isRead) {
  if (!bookValue) {
    return;
  }
  const progress = loadBibleProgress();
  if (isRead) {
    const total = Math.max(1, parseInt(totalChapters, 10) || 1);
    progress[bookValue] = Array.from({ length: total }, (_, index) => index + 1);
  } else {
    delete progress[bookValue];
  }
  writeBibleProgress(progress);
}

export function resetBibleProgress() {
  writeBibleProgress({});
}

/** read | partial | unread for one book. */
export function getBookProgressStatus(progress, bookValue, totalChapters) {
  const total = Math.max(1, parseInt(totalChapters, 10) || 1);
  const readCount = Math.min((progress?.[bookValue] || []).length, total);
  if (readCount >= total) {
    return { status: 'read', readCount, total };
  }
  if (readCount > 0) {
    return { status: 'partial', readCount, total };
  }
  return { status: 'unread', readCount, total };
}

export function subscribeBibleProgress(listener) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  function handleLocal() {
    listener(loadBibleProgress());
  }
  function handleStorage(event) {
    if (event.key === BIBLE_PROGRESS_STORAGE_KEY) {
      listener(loadBibleProgress());
    }
  }
  window.addEventListener(BIBLE_PROGRESS_EVENT, handleLocal);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(BIBLE_PROGRESS_EVENT, handleLocal);
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Canon groups used by the reading board. `short` matches the compact chip
 * labels readers already recognise; `value` matches BOOKS in data/catalog.js.
 */
export const BIBLE_READING_SECTIONS = [
  {
    id: 'torah',
    label: 'Torah',
    books: [
      { value: 'Gen', short: 'Gen' },
      { value: 'Exo', short: 'Exod' },
      { value: 'Lev', short: 'Lev' },
      { value: 'Num', short: 'Num' },
      { value: 'Deu', short: 'Deut' },
    ],
  },
  {
    id: 'history',
    label: 'History',
    books: [
      { value: 'Jos', short: 'Josh' },
      { value: 'Jdg', short: 'Judg' },
      { value: 'Rth', short: 'Ruth' },
      { value: '1Sa', short: '1Sam' },
      { value: '2Sa', short: '2Sam' },
      { value: '1Ki', short: '1Kgs' },
      { value: '2Ki', short: '2Kgs' },
      { value: '1Ch', short: '1Chr' },
      { value: '2Ch', short: '2Chr' },
      { value: 'Ezr', short: 'Ezra' },
      { value: 'Neh', short: 'Neh' },
      { value: 'Est', short: 'Esth' },
    ],
  },
  {
    id: 'wisdom',
    label: 'Wisdom',
    books: [
      { value: 'Job', short: 'Job' },
      { value: 'Ps', short: 'Ps' },
      { value: 'Pro', short: 'Prov' },
      { value: 'Ecc', short: 'Eccl' },
      { value: 'Son', short: 'Song' },
    ],
  },
  {
    id: 'major',
    label: 'Major Proph.',
    books: [
      { value: 'Isa', short: 'Isa' },
      { value: 'Jer', short: 'Jer' },
      { value: 'Lam', short: 'Lam' },
      { value: 'Eze', short: 'Ezek' },
      { value: 'Dan', short: 'Dan' },
    ],
  },
  {
    id: 'minor',
    label: 'Minor Proph.',
    books: [
      { value: 'Hos', short: 'Hos' },
      { value: 'Joe', short: 'Joel' },
      { value: 'Amo', short: 'Amos' },
      { value: 'Oba', short: 'Obad' },
      { value: 'Jon', short: 'Jonah' },
      { value: 'Mic', short: 'Mic' },
      { value: 'Nah', short: 'Nah' },
      { value: 'Hab', short: 'Hab' },
      { value: 'Zep', short: 'Zeph' },
      { value: 'Hag', short: 'Hag' },
      { value: 'Zec', short: 'Zech' },
      { value: 'Mal', short: 'Mal' },
    ],
  },
  {
    id: 'gospels',
    label: 'Gospels+Acts',
    books: [
      { value: 'Mat', short: 'Matt' },
      { value: 'Mrk', short: 'Mark' },
      { value: 'Luk', short: 'Luke' },
      { value: 'Joh', short: 'John' },
      { value: 'Act', short: 'Acts' },
    ],
  },
  {
    id: 'paul',
    label: 'Paul',
    books: [
      { value: 'Rom', short: 'Rom' },
      { value: '1Co', short: '1Cor' },
      { value: '2Co', short: '2Cor' },
      { value: 'Gal', short: 'Gal' },
      { value: 'Eph', short: 'Eph' },
      { value: 'Php', short: 'Phil' },
      { value: 'Col', short: 'Col' },
      { value: '1Th', short: '1Thess' },
      { value: '2Th', short: '2Thess' },
      { value: '1Ti', short: '1Tim' },
      { value: '2Ti', short: '2Tim' },
      { value: 'Tit', short: 'Titus' },
      { value: 'Phm', short: 'Phlm' },
    ],
  },
  {
    id: 'general',
    label: 'Heb + General',
    books: [
      { value: 'Heb', short: 'Heb' },
      { value: 'Jas', short: 'Jas' },
      { value: '1Pe', short: '1Pet' },
      { value: '2Pe', short: '2Pet' },
      { value: '1Jo', short: '1Jn' },
      { value: '2Jo', short: '2Jn' },
      { value: '3Jo', short: '3Jn' },
      { value: 'Jud', short: 'Jude' },
    ],
  },
  {
    id: 'apocalyptic',
    label: 'Apocalyptic',
    books: [{ value: 'Rev', short: 'Rev' }],
  },
];
