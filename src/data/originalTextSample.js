/**
 * Original-language (Hebrew / Greek) interlinear sample data.
 *
 * This mirrors the shape returned by the desktop/bun build's
 * `/api/original/{book}/{chapter}` reference service:
 *
 *   { ok, language, book, chapter, verses: [ { verse, words: [ { word,
 *     translit, strongs, gloss, morph } ] } ], source }
 *
 * The public website does not have that local service, so a small, real
 * sample set is bundled here to make the design reviewable offline. When a
 * chapter is not in the sample set, the component tries the same API route
 * (useful once a Worker/original-text service is attached) and otherwise
 * shows a clear empty state.
 */

const H = (word, translit, strongs, gloss, morph) => ({ word, translit, strongs, gloss, morph });
const G = (word, translit, strongs, gloss, morph) => ({ word, translit, strongs, gloss, morph });

const HEBREW = {
  gen: {
    1: [
      {
        verse: 1,
        words: [
          H('בְּרֵאשִׁית', "bere'shit", 'H7225', 'In beginning', 'prep / noun'),
          H('בָּרָא', "bara'", 'H1254', 'created', 'verb'),
          H('אֱלֹהִים', 'elohim', 'H430', 'God', 'noun'),
          H('אֵת', 'et', 'H853', '', 'particle'),
          H('הַשָּׁמַיִם', 'hashamayim', 'H8064', 'the heavens', 'noun'),
          H('וְאֵת', "ve'et", 'H853', 'and', 'conj / particle'),
          H('הָאָרֶץ', "ha'aretz", 'H776', 'the earth', 'noun'),
        ],
      },
      {
        verse: 2,
        words: [
          H('וְהָאָרֶץ', "veha'aretz", 'H776', 'and the earth', 'noun'),
          H('הָיְתָה', 'hayetah', 'H1961', 'was', 'verb'),
          H('תֹהוּ', 'tohu', 'H8414', 'formless', 'noun'),
          H('וָבֹהוּ', 'vavohu', 'H922', 'and void', 'noun'),
          H('וְחֹשֶׁךְ', 'vechoshekh', 'H2822', 'and darkness', 'noun'),
          H('עַל־פְּנֵי', 'al-penei', 'H6440', 'over the face of', 'prep / noun'),
          H('תְהוֹם', 'tehom', 'H8415', 'the deep', 'noun'),
          H('וְרוּחַ', 'veruach', 'H7307', 'and the Spirit', 'noun'),
          H('אֱלֹהִים', 'elohim', 'H430', 'of God', 'noun'),
          H('מְרַחֶפֶת', 'merachefet', 'H7363', 'hovering', 'verb'),
          H('עַל־פְּנֵי', 'al-penei', 'H6440', 'over the face of', 'prep / noun'),
          H('הַמָּיִם', 'hamayim', 'H4325', 'the waters', 'noun'),
        ],
      },
      {
        verse: 3,
        words: [
          H('וַיֹּאמֶר', 'vayyomer', 'H559', 'And said', 'verb'),
          H('אֱלֹהִים', 'elohim', 'H430', 'God', 'noun'),
          H('יְהִי', 'yehi', 'H1961', 'Let be', 'verb'),
          H('אוֹר', 'or', 'H216', 'light', 'noun'),
          H('וַיְהִי', 'vayehi', 'H1961', 'and was', 'verb'),
          H('אוֹר', 'or', 'H216', 'light', 'noun'),
        ],
      },
      {
        verse: 4,
        words: [
          H('וַיַּרְא', 'vayyar', 'H7200', 'And saw', 'verb'),
          H('אֱלֹהִים', 'elohim', 'H430', 'God', 'noun'),
          H('אֶת־הָאוֹר', 'et-haor', 'H216', 'the light', 'particle / noun'),
          H('כִּי', 'ki', 'H3588', 'that', 'conj'),
          H('טוֹב', 'tov', 'H2896', 'good', 'adj'),
          H('וַיַּבְדֵּל', 'vayyavdel', 'H914', 'and separated', 'verb'),
          H('אֱלֹהִים', 'elohim', 'H430', 'God', 'noun'),
          H('בֵּין', 'bein', 'H996', 'between', 'prep'),
          H('הָאוֹר', 'haor', 'H216', 'the light', 'noun'),
          H('וּבֵין', 'uvein', 'H996', 'and between', 'conj / prep'),
          H('הַחֹשֶׁךְ', 'hachoshekh', 'H2822', 'the darkness', 'noun'),
        ],
      },
      {
        verse: 5,
        words: [
          H('וַיִּקְרָא', 'vayyikra', 'H7121', 'And called', 'verb'),
          H('אֱלֹהִים', 'elohim', 'H430', 'God', 'noun'),
          H('לָאוֹר', 'laor', 'H216', 'the light', 'prep / noun'),
          H('יוֹם', 'yom', 'H3117', 'Day', 'noun'),
          H('וְלַחֹשֶׁךְ', 'velachoshekh', 'H2822', 'and the darkness', 'conj / noun'),
          H('קָרָא', 'kara', 'H7121', 'called', 'verb'),
          H('לָיְלָה', 'laylah', 'H3915', 'Night', 'noun'),
          H('וַיְהִי', 'vayehi', 'H1961', 'And was', 'verb'),
          H('עֶרֶב', 'erev', 'H6153', 'evening', 'noun'),
          H('וַיְהִי', 'vayehi', 'H1961', 'and was', 'verb'),
          H('בֹקֶר', 'boker', 'H1242', 'morning', 'noun'),
          H('יוֹם', 'yom', 'H3117', 'day', 'noun'),
          H('אֶחָד', 'echad', 'H259', 'one', 'num'),
        ],
      },
    ],
  },
};

const GREEK = {
  joh: {
    1: [
      {
        verse: 1,
        words: [
          G('Ἐν', 'En', 'G1722', 'In', 'prep'),
          G('ἀρχῇ', 'archē', 'G746', 'beginning', 'noun'),
          G('ἦν', 'ēn', 'G2258', 'was', 'verb'),
          G('ὁ', 'ho', 'G3588', 'the', 'article'),
          G('λόγος', 'logos', 'G3056', 'Word', 'noun'),
          G('καὶ', 'kai', 'G2532', 'and', 'conj'),
          G('ὁ', 'ho', 'G3588', 'the', 'article'),
          G('λόγος', 'logos', 'G3056', 'Word', 'noun'),
          G('ἦν', 'ēn', 'G2258', 'was', 'verb'),
          G('πρὸς', 'pros', 'G4314', 'with', 'prep'),
          G('τὸν', 'ton', 'G3588', 'the', 'article'),
          G('θεόν', 'theon', 'G2316', 'God', 'noun'),
          G('καὶ', 'kai', 'G2532', 'and', 'conj'),
          G('θεὸς', 'theos', 'G2316', 'God', 'noun'),
          G('ἦν', 'ēn', 'G2258', 'was', 'verb'),
          G('ὁ', 'ho', 'G3588', 'the', 'article'),
          G('λόγος', 'logos', 'G3056', 'Word', 'noun'),
        ],
      },
      {
        verse: 2,
        words: [
          G('οὗτος', 'houtos', 'G3778', 'He', 'pronoun'),
          G('ἦν', 'ēn', 'G2258', 'was', 'verb'),
          G('ἐν', 'en', 'G1722', 'in', 'prep'),
          G('ἀρχῇ', 'archē', 'G746', 'beginning', 'noun'),
          G('πρὸς', 'pros', 'G4314', 'with', 'prep'),
          G('τὸν', 'ton', 'G3588', 'the', 'article'),
          G('θεόν', 'theon', 'G2316', 'God', 'noun'),
        ],
      },
      {
        verse: 3,
        words: [
          G('πάντα', 'panta', 'G3956', 'All things', 'adj / noun'),
          G('δι᾽', "di'", 'G1223', 'through', 'prep'),
          G('αὐτοῦ', 'autou', 'G846', 'him', 'pronoun'),
          G('ἐγένετο', 'egeneto', 'G1096', 'was made', 'verb'),
          G('καὶ', 'kai', 'G2532', 'and', 'conj'),
          G('χωρὶς', 'chōris', 'G5565', 'without', 'prep'),
          G('αὐτοῦ', 'autou', 'G846', 'him', 'pronoun'),
          G('ἐγένετο', 'egeneto', 'G1096', 'was made', 'verb'),
          G('οὐδὲ', 'oude', 'G3761', 'not even', 'conj'),
          G('ἕν', 'hen', 'G1520', 'one', 'num'),
          G('ὃ', 'ho', 'G3739', 'what', 'pronoun'),
          G('γέγονεν', 'gegonen', 'G1096', 'has been made', 'verb'),
        ],
      },
      {
        verse: 4,
        words: [
          G('ἐν', 'en', 'G1722', 'In', 'prep'),
          G('αὐτῷ', 'autō', 'G846', 'him', 'pronoun'),
          G('ζωὴ', 'zōē', 'G2222', 'life', 'noun'),
          G('ἦν', 'ēn', 'G2258', 'was', 'verb'),
          G('καὶ', 'kai', 'G2532', 'and', 'conj'),
          G('ἡ', 'hē', 'G3588', 'the', 'article'),
          G('ζωὴ', 'zōē', 'G2222', 'life', 'noun'),
          G('ἦν', 'ēn', 'G2258', 'was', 'verb'),
          G('τὸ', 'to', 'G3588', 'the', 'article'),
          G('φῶς', 'phōs', 'G5457', 'light', 'noun'),
          G('τῶν', 'tōn', 'G3588', 'of the', 'article'),
          G('ἀνθρώπων', 'anthrōpōn', 'G444', 'of men', 'noun'),
        ],
      },
      {
        verse: 5,
        words: [
          G('καὶ', 'kai', 'G2532', 'And', 'conj'),
          G('τὸ', 'to', 'G3588', 'the', 'article'),
          G('φῶς', 'phōs', 'G5457', 'light', 'noun'),
          G('ἐν', 'en', 'G1722', 'in', 'prep'),
          G('τῇ', 'tē', 'G3588', 'the', 'article'),
          G('σκοτίᾳ', 'skotia', 'G4653', 'darkness', 'noun'),
          G('φαίνει', 'phainei', 'G5316', 'shines', 'verb'),
          G('καὶ', 'kai', 'G2532', 'and', 'conj'),
          G('ἡ', 'hē', 'G3588', 'the', 'article'),
          G('σκοτία', 'skotia', 'G4653', 'darkness', 'noun'),
          G('αὐτὸ', 'auto', 'G846', 'it', 'pronoun'),
          G('οὐ', 'ou', 'G3756', 'not', 'adv'),
          G('κατέλαβεν', 'katelaben', 'G2638', 'overcame', 'verb'),
        ],
      },
    ],
  },
};

const NEW_TESTAMENT_BOOKS = new Set([
  'mat', 'mrk', 'luk', 'joh', 'act', 'rom', '1co', '2co', 'gal', 'eph', 'php', 'col',
  '1th', '2th', '1ti', '2ti', 'tit', 'phm', 'heb', 'jas', '1pe', '2pe', '1jo', '2jo',
  '3jo', 'jud', 'rev',
]);

function normalizeBookKey(bookValue) {
  return String(bookValue || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 3);
}

/**
 * Returns the bundled interlinear data for a chapter, or null when this
 * chapter is not part of the sample set.
 */
export function getSampleOriginalChapter(bookValue, chapter) {
  const key = normalizeBookKey(bookValue);
  const language = NEW_TESTAMENT_BOOKS.has(key) ? 'greek' : 'hebrew';
  const table = language === 'greek' ? GREEK : HEBREW;
  const chapterData = table[key]?.[Number(chapter)];
  if (!chapterData) {
    return null;
  }
  return {
    ok: true,
    language,
    book: bookValue,
    chapter: Number(chapter),
    verses: chapterData,
    source: 'Bundled interlinear sample (offline review copy)',
    sample: true,
  };
}

/** True when the chapter has bundled original-language words. */
export function hasSampleOriginalChapter(bookValue, chapter) {
  return Boolean(getSampleOriginalChapter(bookValue, chapter));
}
