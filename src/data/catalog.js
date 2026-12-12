export const BOOKS = [
  { name: 'Genesis', value: 'Gen', total: 50, type: 'old' },
  { name: 'Exodus', value: 'Exo', total: 40, type: 'old' },
  { name: 'Leviticus', value: 'Lev', total: 27, type: 'old' },
  { name: 'Numbers', value: 'Num', total: 36, type: 'old' },
  { name: 'Deuteronomy', value: 'Deu', total: 34, type: 'old' },
  { name: 'Joshua', value: 'Jos', total: 24, type: 'old' },
  { name: 'Judges', value: 'Jdg', total: 21, type: 'old' },
  { name: 'Ruth', value: 'Rth', total: 4, type: 'old' },
  { name: '1 Samuel', value: '1Sa', total: 31, type: 'old' },
  { name: '2 Samuel', value: '2Sa', total: 24, type: 'old' },
  { name: '1 Kings', value: '1Ki', total: 22, type: 'old' },
  { name: '2 Kings', value: '2Ki', total: 25, type: 'old' },
  { name: '1 Chronicles', value: '1Ch', total: 29, type: 'old' },
  { name: '2 Chronicles', value: '2Ch', total: 36, type: 'old' },
  { name: 'Ezra', value: 'Ezr', total: 10, type: 'old' },
  { name: 'Nehemiah', value: 'Neh', total: 13, type: 'old' },
  { name: 'Esther', value: 'Est', total: 10, type: 'old' },
  { name: 'Job', value: 'Job', total: 42, type: 'old' },
  { name: 'Psalms', value: 'Ps', total: 150, type: 'old' },
  { name: 'Proverbs', value: 'Pro', total: 31, type: 'old' },
  { name: 'Ecclesiastes', value: 'Ecc', total: 12, type: 'old' },
  { name: 'Song of Solomon', value: 'Son', total: 8, type: 'old' },
  { name: 'Isaiah', value: 'Isa', total: 66, type: 'old' },
  { name: 'Jeremiah', value: 'Jer', total: 52, type: 'old' },
  { name: 'Lamentations', value: 'Lam', total: 5, type: 'old' },
  { name: 'Ezekiel', value: 'Eze', total: 48, type: 'old' },
  { name: 'Daniel', value: 'Dan', total: 12, type: 'old' },
  { name: 'Hosea', value: 'Hos', total: 14, type: 'old' },
  { name: 'Joel', value: 'Joe', total: 3, type: 'old' },
  { name: 'Amos', value: 'Amo', total: 9, type: 'old' },
  { name: 'Obadiah', value: 'Oba', total: 1, type: 'old' },
  { name: 'Jonah', value: 'Jon', total: 4, type: 'old' },
  { name: 'Micah', value: 'Mic', total: 7, type: 'old' },
  { name: 'Nahum', value: 'Nah', total: 3, type: 'old' },
  { name: 'Habakkuk', value: 'Hab', total: 3, type: 'old' },
  { name: 'Zephaniah', value: 'Zep', total: 3, type: 'old' },
  { name: 'Haggai', value: 'Hag', total: 2, type: 'old' },
  { name: 'Zechariah', value: 'Zec', total: 14, type: 'old' },
  { name: 'Malachi', value: 'Mal', total: 4, type: 'old' },
  { name: 'Matthew', value: 'Mat', total: 28, type: 'new' },
  { name: 'Mark', value: 'Mrk', total: 16, type: 'new' },
  { name: 'Luke', value: 'Luk', total: 24, type: 'new' },
  { name: 'John', value: 'Joh', total: 21, type: 'new' },
  { name: 'Acts', value: 'Act', total: 28, type: 'new' },
  { name: 'Romans', value: 'Rom', total: 16, type: 'new' },
  { name: '1 Corinthians', value: '1Co', total: 16, type: 'new' },
  { name: '2 Corinthians', value: '2Co', total: 13, type: 'new' },
  { name: 'Galatians', value: 'Gal', total: 6, type: 'new' },
  { name: 'Ephesians', value: 'Eph', total: 6, type: 'new' },
  { name: 'Philippians', value: 'Php', total: 4, type: 'new' },
  { name: 'Colossians', value: 'Col', total: 4, type: 'new' },
  { name: '1 Thessalonians', value: '1Th', total: 5, type: 'new' },
  { name: '2 Thessalonians', value: '2Th', total: 3, type: 'new' },
  { name: '1 Timothy', value: '1Ti', total: 6, type: 'new' },
  { name: '2 Timothy', value: '2Ti', total: 4, type: 'new' },
  { name: 'Titus', value: 'Tit', total: 3, type: 'new' },
  { name: 'Philemon', value: 'Phm', total: 1, type: 'new' },
  { name: 'Hebrews', value: 'Heb', total: 13, type: 'new' },
  { name: 'James', value: 'Jas', total: 5, type: 'new' },
  { name: '1 Peter', value: '1Pe', total: 5, type: 'new' },
  { name: '2 Peter', value: '2Pe', total: 3, type: 'new' },
  { name: '1 John', value: '1Jo', total: 5, type: 'new' },
  { name: '2 John', value: '2Jo', total: 1, type: 'new' },
  { name: '3 John', value: '3Jo', total: 1, type: 'new' },
  { name: 'Jude', value: 'Jud', total: 1, type: 'new' },
  { name: 'Revelation', value: 'Rev', total: 22, type: 'new' },
];

const BOOK_COLOR_INDEX = new Map(BOOKS.map((book, index) => [book.value, index]));

/** Accepts a book value (Gen) or a full book name (Genesis). */
export function resolveBookValue(bookInput) {
  const key = String(bookInput || '').toLowerCase();
  const found = BOOKS.find(book => book.value.toLowerCase() === key || book.name.toLowerCase() === key);
  return found ? found.value : bookInput || '';
}

/** A stable, distinct colour for every Bible book, ordered canonically. */
export function getBookColor(bookInput) {
  const index = BOOK_COLOR_INDEX.get(resolveBookValue(bookInput));
  if (!Number.isFinite(index)) return '#0f766e';
  const hue = Math.round((index * 360) / BOOKS.length);
  const saturation = 0.46;
  const lightness = 0.42;
  const chroma = saturation * Math.min(lightness, 1 - lightness);
  const channel = offset => {
    const k = (offset + hue / 30) % 12;
    const value = lightness - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * value).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

export function getBookName(bookInput) {
  const value = resolveBookValue(bookInput);
  return BOOKS.find(book => book.value === value)?.name || value || '';
}

// Favorites shown at the top of every translation picker. Amharic Classic is
// included so Amharic readers reach their Bible without scrolling the list.
export const PINNED_VERSION_VALUES = ['kjv', 'niv', 'web', 'am_original'];

export const VERSIONS = [
  { name: 'King James Version (KJV)', value: 'kjv', lang: 'en', label: 'KJV', hasWebData: true, pinned: true, copyrightStatus: 'Public domain in the United States' },
  { name: 'New International Version (NIV)', value: 'niv', lang: 'en', label: 'NIV', hasWebData: true, pinned: true, requiresLicense: true, requiresOfflineFile: 'en_niv.json' },
  { name: 'World English Bible (WEB)', value: 'web', lang: 'en', label: 'WEB', hasWebData: true, pinned: true, copyrightStatus: 'Public domain' },
  { name: 'New King James Version (NKJV)', value: 'nkjv', lang: 'en', label: 'NKJV', hasWebData: true, apiSource: 'apiBible', apiBibleId: '63097d2a0a2f7db3-01', copyrightStatus: 'Copyright © 1982 Thomas Nelson. Used by permission via api.bible.' },
  { name: 'New International Version 2011 (NIV11)', value: 'niv11', lang: 'en', label: 'NIV11', hasWebData: true, apiSource: 'apiBible', apiBibleId: '78a9f6124f344018-01', requiresLicense: true, copyrightStatus: 'Copyright © 2011 Biblica. Used by permission via api.bible.' },
  { name: 'American Standard Version (ASV)', value: 'asv', lang: 'en', label: 'ASV', hasWebData: true, copyrightStatus: 'Public domain' },
  { name: 'Bible in Basic English (BBE)', value: 'bbe', lang: 'en', label: 'BBE', hasWebData: true, copyrightStatus: 'Public domain' },
  { name: 'Douay-Rheims Bible (DRA)', value: 'dra', lang: 'en', label: 'DRA', requiresOfflineFile: 'en_dra.json', hasWebData: true, copyrightStatus: 'Public domain' },
  { name: 'Darby Translation (DARBY)', value: 'darby', lang: 'en', label: 'DARBY', requiresOfflineFile: 'en_darby.json', hasWebData: true, copyrightStatus: 'Public domain' },
  { name: 'Literal Standard Version (LSV)', value: 'lsv', lang: 'en', label: 'LSV', hasWebData: true, apiSource: 'apiBible', apiBibleId: '01b29f4b342acc35-01', copyrightStatus: 'Copyright © Covenant Press. Used by permission via api.bible.' },
  { name: 'Revised Version 1885 (RV)', value: 'rv', lang: 'en', label: 'RV', hasWebData: true, apiSource: 'apiBible', apiBibleId: '40072c4a5aba4022-01', copyrightStatus: 'Public domain' },
  { name: 'Geneva Bible 1599 (GNV)', value: 'gen', lang: 'en', label: 'GNV', hasWebData: true, apiSource: 'apiBible', apiBibleId: 'c315fa9f71d4af3a-01', copyrightStatus: 'Public domain' },
  { name: 'Brenton English Septuagint (Brenton)', value: 'brenton', lang: 'en', label: 'Brenton', hasWebData: true, apiSource: 'apiBible', apiBibleId: '65bfdebd704a8324-01', copyrightStatus: 'Public domain' },
  { name: 'World English Bible, British Edition (WEBBE)', value: 'webbe', lang: 'en', label: 'WEBBE', hasWebData: true, apiSource: 'apiBible', apiBibleId: '7142879509583d59-01', copyrightStatus: 'Public domain' },
  { name: 'Cambridge Paragraph Bible (KJVPCE)', value: 'kjvpce', lang: 'en', label: 'KJVPCE', hasWebData: true, apiSource: 'apiBible', apiBibleId: '55212e3cf5d04d49-01', copyrightStatus: 'Public domain in the United States' },
  { name: 'Amplified Bible (AMP)', value: 'amp', lang: 'en', label: 'AMP', hasWebData: true, apiSource: 'apiBible', apiBibleId: '6bab4d6c61b31b80-01', copyrightStatus: 'Copyright © 2015 The Lockman Foundation. Used by permission via api.bible.' },
  { name: 'World Messianic Bible (WMB)', value: 'wmb', lang: 'en', label: 'WMB', hasWebData: true, apiSource: 'apiBible', apiBibleId: 'f72b840c855f362c-04', copyrightStatus: 'Public domain' },
  { name: 'Open English Bible, US Edition (OEB-US)', value: 'oeb-us', lang: 'en', label: 'OEB-US' },
  { name: 'Open English Bible, Commonwealth Edition (OEB-CW)', value: 'oeb-cw', lang: 'en', label: 'OEB-CW' },
  { name: "Young's Literal Translation (YLT)", value: 'ylt', lang: 'en', label: 'YLT', requiresOfflineFile: 'en_ylt.json' },
  { name: 'Clementine Latin Vulgate', value: 'clementine', lang: 'la', label: 'CLV' },
  { name: 'Biblia Almeida Revista e Corrigida', value: 'almeida', lang: 'pt', label: 'ALMEIDA' },
  { name: 'Romanian Corrected Cornilescu Version', value: 'rccv', lang: 'ro', label: 'RCCV' },
  { name: 'Cherokee New Testament', value: 'cherokee', lang: 'chr', label: 'CHR' },
  { name: 'Chinese Union Version', value: 'cuv', lang: 'zh', label: 'CUV' },
  { name: 'Bible kralicka', value: 'bkr', lang: 'cs', label: 'BKR' },
  { name: 'Russian Synodal Bible', value: 'synodal', lang: 'ru', label: 'SYN' },
  { name: 'Easy-to-Read Version (ERV)', value: 'erv', lang: 'en', label: 'ERV', requiresOfflineFile: 'en_erv.json' },
  { name: 'Berean Standard Bible (BSB)', value: 'bsb', lang: 'en', label: 'BSB', requiresOfflineFile: 'en_bsb.json' },
  { name: 'Amharic Bible (Original / Classic)', value: 'am_original', lang: 'am', label: 'AMH Classic', hasWebData: true, requiresOfflineFile: 'amharic_bible.json', requiresLicenseReview: true },
  { name: 'Amharic Bible (Modern)', value: 'am_modern', lang: 'am', label: 'AMH Modern', requiresOfflineFile: 'amharic_modern.json' },

  // Additional Amharic / Ethiopian translations commonly used by readers.
  // They appear in every picker and become readable once their offline file is
  // placed in src/assets/offline (same pattern as YLT / ERV / BSB above).
  { name: 'New Amharic Standard Version (2001)', value: 'am_nsv_2001', lang: 'am', label: 'AMH NSV 2001', requiresOfflineFile: 'amharic_nsv_2001.json' },
  { name: 'New Amharic Standard Version (2005)', value: 'am_nsv_2005', lang: 'am', label: 'AMH NSV 2005', requiresOfflineFile: 'amharic_nsv_2005.json' },

  // Widely used translations. NASB and CSB are available through api.bible
  // using their published Bible IDs; the others use the offline-file pattern.
  { name: 'New American Standard Bible (NASB)', value: 'nasb', lang: 'en', label: 'NASB', hasWebData: true, apiSource: 'apiBible', apiBibleId: 'a761ca71e0b3ddcf-01', copyrightStatus: 'Copyright © Lockman Foundation. Used by permission via api.bible.' },
  { name: 'Christian Standard Bible (CSB)', value: 'csb', lang: 'en', label: 'CSB', hasWebData: true, apiSource: 'apiBible', apiBibleId: 'a556c5305ee15c3f-01', copyrightStatus: 'Copyright © Holman Bible Publishers. Used by permission via api.bible.' },
  { name: 'New Living Translation (NLT)', value: 'nlt', lang: 'en', label: 'NLT', requiresOfflineFile: 'en_nlt.json', requiresLicense: true },
  { name: 'English Standard Version (ESV)', value: 'esv', lang: 'en', label: 'ESV', requiresOfflineFile: 'en_esv.json', requiresLicense: true },
  { name: 'The Message (MSG)', value: 'msg', lang: 'en', label: 'MSG', requiresOfflineFile: 'en_msg.json', requiresLicense: true },
];

export function sortVersionsForMenu(versions) {
  const rank = new Map(PINNED_VERSION_VALUES.map((value, index) => [value, index]));
  return [...versions].sort((a, b) => {
    // Working translations first, unavailable ones below them everywhere
    // this ordering is used (desktop toolbar, phone menu, split view).
    const aAvailable = isVersionAvailable(a) ? 0 : 1;
    const bAvailable = isVersionAvailable(b) ? 0 : 1;
    if (aAvailable !== bAvailable) {
      return aAvailable - bAvailable;
    }
    const aRank = rank.has(a.value) ? rank.get(a.value) : Number.MAX_SAFE_INTEGER;
    const bRank = rank.has(b.value) ? rank.get(b.value) : Number.MAX_SAFE_INTEGER;
    if (aRank !== bRank) {
      return aRank - bRank;
    }
    return a.name.localeCompare(b.name);
  });
}

export function isVersionAvailable(version) {
  if (!version) return false;
  if (version.hasWebData) return true;
  // api.bible translations are only readable when the site has an API key.
  if (version.apiBibleId) {
    try {
      return Boolean(import.meta.env.VITE_API_BIBLE_KEY);
    } catch (error) {
      return false;
    }
  }
  return false;
}

export function getVersionHint(version) {
  if (version?.apiBibleId) {
    return version.copyrightStatus ? 'via api.bible' : 'online';
  }
  return version?.hasWebData ? undefined : 'not installed';
}

export const READER_THEME_OPTIONS = [
  { id: 'original', name: 'White', description: 'Bright reading', background: '#ffffff', text: '#1f2933', weight: 400 },
  { id: 'paper', name: 'Paper', description: 'Soft paper', background: '#F3ECE3', text: '#2C2C2C', weight: 400 },
  { id: 'warm-parchment', name: 'Parchment', description: 'Warm reading', background: '#EFD09E', text: '#2C2C2C', weight: 500 },
  { id: 'soft-sand', name: 'Sand', description: 'Muted warm tone', background: '#D0BB9F', text: '#2C2C2C', weight: 500 },
  { id: 'muted-sage', name: 'Sage', description: 'Soft green tone', background: '#D0D0AF', text: '#2C2C2C', weight: 500 },
  { id: 'olive-shadow', name: 'Olive', description: 'Dark olive', background: '#505132', text: '#F3ECE3', weight: 500 },
  { id: 'dark-blue', name: 'Dark Blue', description: 'Deep blue', background: '#02171F', text: '#F3ECE3', weight: 500 },
  { id: 'dark-teal', name: 'Dark Teal', description: 'Deep teal', background: '#062632', text: '#F3ECE3', weight: 500 },
  { id: 'midnight-navy', name: 'Navy', description: 'Muted navy', background: '#222C49', text: '#F3ECE3', weight: 500 },
  { id: 'sepia-brown', name: 'Brown', description: 'Sepia brown', background: '#76541A', text: '#F3ECE3', weight: 500 },
  { id: 'dark-gray', name: 'Dark Gray', description: 'Neutral dark', background: '#1F2933', text: '#F3ECE3', weight: 500 },
  { id: 'black', name: 'Black', description: 'Maximum dark', background: '#000000', text: '#F3ECE3', weight: 500 },
];

export const FONT_CHOICES = [
  { id: 'lato', label: 'Lato', family: '"Lato-Regular", "Segoe UI", sans-serif' },
  { id: 'satoshi', label: 'Satoshi', family: '"Satoshi", "Lato-Regular", "Segoe UI", sans-serif' },
  { id: 'geist-mono', label: 'Geist Mono', family: '"Geist Mono", Consolas, "Courier New", monospace' },
  { id: 'azeret-mono', label: 'Azeret Mono', family: '"Azeret Mono", Consolas, "Courier New", monospace' },
  { id: 'aeonik-fono', label: 'Aeonik Fono', family: '"Aeonik Fono", "Azeret Mono", Consolas, monospace' },
  { id: 'georgia', label: 'Georgia', family: 'Georgia, serif' },
  { id: 'times', label: 'Times New Roman', family: '"Times New Roman", Times, serif' },
  { id: 'palatino', label: 'Palatino', family: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
  { id: 'garamond', label: 'Garamond', family: 'Garamond, "Times New Roman", serif' },
  { id: 'merriweather', label: 'Merriweather', family: 'Merriweather, Georgia, serif' },
  { id: 'noto', label: 'Noto Serif', family: '"Noto Serif", Georgia, serif' },
  { id: 'arial', label: 'Arial', family: 'Arial, "Helvetica Neue", sans-serif' },
  { id: 'banter-grotesk', label: 'Banter Grotesk', family: '"Banter Grotesk", "Lato-Regular", "Segoe UI", sans-serif' },
  { id: 'azurio', label: 'Azurio', family: '"Azurio", Georgia, serif' },
  { id: 'goga', label: 'Goga', family: '"Goga", "Lato-Regular", "Segoe UI", sans-serif' },
  { id: 'emilio', label: 'Emilio', family: '"Emilio", Georgia, serif' },
  { id: 'remixa', label: 'Remixa', family: '"Remixa", "Lato-Regular", "Segoe UI", sans-serif' },
  { id: 'crake', label: 'Crake', family: '"Crake", Georgia, serif' },
];

export const HIGHLIGHT_COLORS = [
  // Psalm 23 highlight colors
  '#b26e2b', // tan / amber
  '#b95e64', // muted rose
  '#8ca85e', // olive
  '#8fbc8f', // sage green
  '#2f6c5b', // deep teal
  // Distinct supporting hues (no near-duplicates)
  '#063921', // deep green
  '#d7263d', // red
  '#ff7420', // orange
  '#d9a741', // gold
  '#2092e9', // blue
  '#d2ff28', // neon lime
];

export const HOME_LIBRARY_CARDS = [
  { id: 'study', title: 'Study Bible', subtitle: "Scholar's tools", tone: 'study', location: { bookValue: 'Joh', chapter: 1, verse: 1, version: 'web' } },
  { id: 'devotional', title: 'Devotional Bible', subtitle: 'Daily reflections', tone: 'devotional', location: { bookValue: 'Ps', chapter: 23, verse: 1, version: 'web' } },
  { id: 'blueprint', title: 'Bible Blueprint', subtitle: 'Bible guide', tone: 'blueprint', location: { bookValue: 'Gen', chapter: 1, verse: 1, version: 'web' } },
  { id: 'illustrated', title: 'Illustrated Bible', subtitle: 'Visual Gospels', tone: 'illustrated', location: { bookValue: 'Mrk', chapter: 1, verse: 1, version: 'kjv' } },
  { id: 'kids', title: 'Kids Bible', subtitle: 'Stories for kids', tone: 'kids', location: { bookValue: 'Luk', chapter: 2, verse: 1, version: 'kjv' } },
];

export const DEFAULT_READING_PLANS = [
  { id: 'gospels', title: '28 Days in Matthew', subtitle: '28 days - Matthew 1', dayLimit: 28, bookValue: 'Mat', chapter: 1, verse: 1, color: '#a54201', builtIn: true },
  { id: 'psalms', title: 'Psalms for the Weary', subtitle: '21 days - Psalms 1', dayLimit: 21, bookValue: 'Ps', chapter: 1, verse: 1, color: '#063921', builtIn: true },
  { id: 'wisdom', title: 'Wisdom Every Morning', subtitle: '31 days - Proverbs 1', dayLimit: 31, bookValue: 'Pro', chapter: 1, verse: 1, color: '#70892e', builtIn: true },
];

function normalizeBookToken(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function getBookByValue(value) {
  return BOOKS.find(book => book.value === value) || BOOKS[0];
}

export function getVersionByValue(value) {
  return VERSIONS.find(version => version.value === value) || VERSIONS[0];
}

export function findBookByQuery(query) {
  const normalized = normalizeBookToken(query);
  if (!normalized) {
    return null;
  }
  return (
    BOOKS.find(book => normalizeBookToken(book.name) === normalized || normalizeBookToken(book.value) === normalized) ||
    BOOKS.find(book => normalizeBookToken(book.name).startsWith(normalized)) ||
    BOOKS.find(book => normalizeBookToken(book.name).includes(normalized)) ||
    null
  );
}

export function parseReference(input) {
  const trimmed = String(input || '').trim();
  if (!trimmed) {
    return null;
  }

  const match = trimmed.match(/^([1-3]?\s*[a-z][a-z\s]*?)(?:\s+(\d+)(?:\s*:\s*(\d+))?)?$/i);
  if (!match) return null;
  const token = normalizeBookToken(match[1]);
  const exact = BOOKS.find(book => normalizeBookToken(book.name) === token || normalizeBookToken(book.value) === token);
  const candidates = token.length >= 2 ? BOOKS.filter(book => normalizeBookToken(book.name).startsWith(token)) : [];
  const foundBook = exact || (candidates.length === 1 ? candidates[0] : null);
  if (!foundBook) return null;
  const chapter = match[2] ? Number(match[2]) : 1;
  const verse = match[3] ? Number(match[3]) : 1;
  if (!Number.isSafeInteger(chapter) || chapter < 1 || chapter > foundBook.total || !Number.isSafeInteger(verse) || verse < 1) return null;

  return {
    bookValue: foundBook.value,
    chapter: Number.isFinite(chapter) && chapter > 0 ? chapter : 1,
    verse: Number.isFinite(verse) && verse > 0 ? verse : 1,
  };
}

export function createLocationKey(location) {
  return `${location.version}:${location.bookValue}:${location.chapter}:${location.verse}`;
}

function sameBook(a, b) {
  if (!a || !b) return false;
  const av = String(a).toLowerCase();
  const bv = String(b).toLowerCase();
  if (av === bv) return true;
  const aBook = BOOKS.find(book => book.value.toLowerCase() === av || book.name.toLowerCase() === av);
  const bBook = BOOKS.find(book => book.value.toLowerCase() === bv || book.name.toLowerCase() === bv);
  return Boolean(aBook && bBook && aBook.value === bBook.value);
}

function sameVersion(a, b) {
  if (!a || !b) return false;
  const av = String(a).toLowerCase();
  const bv = String(b).toLowerCase();
  if (av === bv) return true;
  const aVersion = VERSIONS.find(version =>
    version.value.toLowerCase() === av ||
    version.name.toLowerCase() === av ||
    String(version.label || '').toLowerCase() === av,
  );
  const bVersion = VERSIONS.find(version =>
    version.value.toLowerCase() === bv ||
    version.name.toLowerCase() === bv ||
    String(version.label || '').toLowerCase() === bv,
  );
  return Boolean(aVersion && bVersion && aVersion.value === bVersion.value);
}

/**
 * Find a saved item for a reading position. Exact keys are checked first, then
 * a tolerant match by book/chapter/verse/version. Cloud and desktop items can
 * arrive with a full translation name or book name instead of the app's short
 * values; without this they show on the Saved page but never on the verses.
 */
export function findSavedItem(collection, location, { chapterScope = false } = {}) {
  if (!collection) return null;
  const exactKey = chapterScope
    ? `${location.version}:${location.bookValue}:${location.chapter}:chapter`
    : createLocationKey(location);
  if (collection[exactKey]) return collection[exactKey];

  const chapter = Number(location.chapter);
  const verse = Number(location.verse);
  for (const item of Object.values(collection)) {
    if (Number(item.chapter) !== chapter) continue;
    if (chapterScope) {
      // Chapter-scope items use verse 0 in the API and verse 1 in local state.
      if (item.verse !== 0 && item.verse !== 1) continue;
    } else if (Number(item.verse) !== verse) {
      continue;
    }
    if (!sameBook(item.bookValue, location.bookValue)) continue;
    if (!sameVersion(item.version, location.version)) continue;
    return item;
  }
  // A verse reference is the same in every translation. If nothing was saved
  // for the exact translation, show the item saved for that book/chapter/verse
  // in another one instead of hiding it from the reading page.
  for (const item of Object.values(collection)) {
    if (Number(item.chapter) !== chapter) continue;
    if (chapterScope) {
      if (item.verse !== 0 && item.verse !== 1) continue;
    } else if (Number(item.verse) !== verse) {
      continue;
    }
    if (!sameBook(item.bookValue, location.bookValue)) continue;
    return item;
  }
  return null;
}

export function getLocationLabel(location) {
  const book = getBookByValue(location.bookValue);
  return `${book.name} ${location.chapter}:${location.verse}`;
}

export function getPlanTheme(backgroundHex) {
  const hex = String(backgroundHex || '').replace('#', '');
  if (hex.length !== 6) {
    return null;
  }
  const rgb = {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  const text = luminance > 0.58 ? '#24221b' : '#ffeda8';
  return {
    '--home-plan-bg': backgroundHex,
    '--home-plan-text': text,
    '--home-plan-muted': luminance > 0.58 ? 'rgba(36, 34, 27, 0.74)' : 'rgba(255, 237, 168, 0.78)',
  };
}
