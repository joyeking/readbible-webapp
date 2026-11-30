import { BOOKS, getBookByValue, getVersionByValue } from './catalog.js';
import { loadLocalChapterResult, searchLocalBible } from '#localBibleData';

const BIBLE_DATA_MODE = import.meta.env.VITE_BIBLE_DATA_MODE || 'local';
const BIBLE_API_BASE_URL = String(import.meta.env.VITE_BIBLE_API_BASE_URL || import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
const BIBLE_DATA_API_ONLY = import.meta.env.VITE_BIBLE_DATA_MODE === 'api' || import.meta.env.VITE_BIBLE_DATA_MODE === 'remote';
const BIBLE_DATA_AUTO = import.meta.env.VITE_BIBLE_DATA_MODE === 'auto';

// Translations that ship as per-book static files under /bibles/books/{translation}/{book}.json.
// Loading these directly in the browser makes chapter navigation instant after the first
// chapter of a book is fetched (the file is immutable-cached for a year and kept in memory).
const STATIC_BOOK_TRANSLATIONS = new Set(['kjv', 'web', 'asv', 'bbe', 'dra', 'darby', 'niv']);
const STATIC_BOOK_CACHE = new Map();

function normalizeBookAssetName(bookName) {
  return String(bookName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

async function fetchStaticBook(versionValue, bookName) {
  const normalized = normalizeBookAssetName(bookName);
  const key = `${versionValue}:${normalized}`;
  if (!STATIC_BOOK_CACHE.has(key)) {
    STATIC_BOOK_CACHE.set(
      key,
      fetch(`/bibles/books/${encodeURIComponent(versionValue)}/${encodeURIComponent(normalized)}.json`, {
        headers: { accept: 'application/json' },
      }).then(response => {
        if (!response.ok) {
          throw new Error(`Bible book data request failed (${response.status}).`);
        }
        return response.json();
      }).catch(error => {
        STATIC_BOOK_CACHE.delete(key);
        throw error;
      }),
    );
  }
  return STATIC_BOOK_CACHE.get(key);
}

async function loadChapterFromStaticBook(location) {
  const book = getBookByValue(location?.bookValue);
  const version = getVersionByValue(location?.version);
  const chapter = Math.max(1, Math.min(book.total, parseInt(location?.chapter || 1, 10) || 1));
  const bookRecord = await fetchStaticBook(version.value, book.name);
  const chapterVerses = Array.isArray(bookRecord?.chapters) ? bookRecord.chapters[chapter - 1] : null;
  const verses = Array.isArray(chapterVerses)
    ? chapterVerses
        .map((content, index) => ({
          id: `${version.value}:${book.value}:${chapter}:${index + 1}`,
          book: book.value,
          chapter,
          verse: index + 1,
          content: String(content || '').trim(),
          type: 'v',
          order: index + 1,
        }))
        .filter(item => item.content)
    : [];

  return {
    verses,
    loading: false,
    error: verses.length ? null : `No verses were found for ${book.name} ${chapter}.`,
  };
}

const API_BIBLE_KEY = import.meta.env.VITE_API_BIBLE_KEY || '';
const API_BIBLE_BASE_URL = 'https://api.scripture.api.bible/v1';
const API_BIBLE_CACHE_KEY = 'readbible.api-bible-chapters.v1';
const API_BIBLE_CACHE_LIMIT = 120;

const apiBibleChapterCache = new Map();
const apiBibleChapterInFlight = new Map();

function loadApiBibleCacheFromStorage() {
  if (apiBibleChapterCache.size > 0 || typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const raw = window.localStorage.getItem(API_BIBLE_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [key, value] of Object.entries(parsed)) {
          apiBibleChapterCache.set(key, value);
        }
      }
    }
  } catch (error) {
    // Corrupt or unavailable storage is non-fatal; start with an empty cache.
  }
}

function saveApiBibleCacheToStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const entries = [...apiBibleChapterCache.entries()].slice(-API_BIBLE_CACHE_LIMIT);
    window.localStorage.setItem(API_BIBLE_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch (error) {
    // Quota or storage errors are non-fatal; the in-memory cache still works.
  }
}

const API_BIBLE_BOOK_IDS = {
  Gen: 'GEN', Exo: 'EXO', Lev: 'LEV', Num: 'NUM', Deu: 'DEU', Jos: 'JOS', Jdg: 'JDG', Rth: 'RUT',
  '1Sa': '1SA', '2Sa': '2SA', '1Ki': '1KI', '2Ki': '2KI', '1Ch': '1CH', '2Ch': '2CH', Ezr: 'EZR', Neh: 'NEH',
  Est: 'EST', Job: 'JOB', Ps: 'PSA', Pro: 'PRO', Ecc: 'ECC', Son: 'SNG', Isa: 'ISA', Jer: 'JER',
  Lam: 'LAM', Eze: 'EZK', Dan: 'DAN', Hos: 'HOS', Joe: 'JOL', Amo: 'AMO', Oba: 'OBA', Jon: 'JON',
  Mic: 'MIC', Nah: 'NAM', Hab: 'HAB', Zep: 'ZEP', Hag: 'HAG', Zec: 'ZEC', Mal: 'MAL',
  Mat: 'MAT', Mrk: 'MRK', Luk: 'LUK', Joh: 'JHN', Act: 'ACT', Rom: 'ROM', '1Co': '1CO', '2Co': '2CO',
  Gal: 'GAL', Eph: 'EPH', Php: 'PHP', Col: 'COL', '1Th': '1TH', '2Th': '2TH', '1Ti': '1TI', '2Ti': '2TI',
  Tit: 'TIT', Phm: 'PHM', Heb: 'HEB', Jas: 'JAS', '1Pe': '1PE', '2Pe': '2PE', '1Jo': '1JN', '2Jo': '2JN',
  '3Jo': '3JN', Jud: 'JUD', Rev: 'REV',
};

const API_BIBLE_BOOK_IDS_REVERSE = Object.fromEntries(
  Object.entries(API_BIBLE_BOOK_IDS).map(([value, apiId]) => [apiId, value]),
);

export const DAILY_VERSE_ROTATION = [
  { ref: "Genesis 1:1", text: "In the beginning God created the heavens and the earth." },
  { ref: "Psalm 23:1", text: "The LORD is my shepherd, I lack nothing." },
  { ref: "Psalm 46:1", text: "God is our refuge and strength, an ever-present help in trouble." },
  { ref: "Psalm 27:1", text: "The LORD is my light and my salvation; whom shall I fear? The LORD is the stronghold of my life; of whom shall I be afraid?" },
  { ref: "Psalm 37:4", text: "Take delight in the LORD, and he will give you the desires of your heart." },
  { ref: "Psalm 46:10", text: "Be still, and know that I am God; I will be exalted among the nations, I will be exalted in the earth." },
  { ref: "Psalm 91:1", text: "Whoever dwells in the shelter of the Most High will rest in the shadow of the Almighty." },
  { ref: "Psalm 118:24", text: "The LORD has done it this very day; let us rejoice today and be glad." },
  { ref: "Psalm 119:105", text: "Your word is a lamp for my feet, a light on my path." },
  { ref: "Proverbs 3:5-6", text: "Trust in the LORD with all your heart and lean not on your own understanding; in all your ways submit to him, and he will make your paths straight." },
  { ref: "Proverbs 18:10", text: "The name of the LORD is a fortified tower; the righteous run to it and are safe." },
  { ref: "Ecclesiastes 3:1", text: "There is a time for everything, and a season for every activity under the heavens:" },
  { ref: "Isaiah 40:31", text: "but those who hope in the LORD will renew their strength. They will soar on wings like eagles; they will run and not grow weary, they will walk and not be faint." },
  { ref: "Isaiah 41:10", text: "So do not fear, for I am with you; do not be dismayed, for I am your God. I will strengthen you and help you; I will uphold you with my righteous right hand." },
  { ref: "Isaiah 53:5", text: "But he was pierced for our transgressions, he was crushed for our iniquities; the punishment that brought us peace was on him, and by his wounds we are healed." },
  { ref: "Micah 6:8", text: "He has shown you, O mortal, what is good. And what does the LORD require of you? To act justly and to love mercy and to walk humbly with your God." },
  { ref: "Matthew 5:16", text: "In the same way, let your light shine before others, that they may see your good deeds and glorify your Father in heaven." },
  { ref: "Matthew 6:33", text: "But seek first his kingdom and his righteousness, and all these things will be given to you as well." },
  { ref: "Matthew 11:28", text: "Come to me, all you who are weary and burdened, and I will give you rest." },
  { ref: "Matthew 28:19", text: "Therefore go and make disciples of all nations, baptizing them in the name of the Father and of the Son and of the Holy Spirit, and teaching them to obey everything I have commanded you." },
  { ref: "John 3:16", text: "For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life." },
  { ref: "John 8:12", text: "When Jesus spoke again to the people, he said, I am the light of the world. Whoever follows me will never walk in darkness, but will have the light of life." },
  { ref: "John 14:6", text: "Jesus answered, I am the way and the truth and the life. No one comes to the Father except through me." },
  { ref: "Romans 5:8", text: "But God demonstrates his own love for us in this: while we were still sinners, Christ died for us." },
  { ref: "Romans 8:28", text: "And we know that in all things God works for the good of those who love him, who have been called according to his purpose." },
  { ref: "Romans 12:2", text: "Do not conform to the pattern of this world, but be transformed by the renewing of your mind. Then you will be able to test and approve what God will is; his good, pleasing and perfect will." },
  { ref: "1 Corinthians 13:4", text: "Love is patient, love is kind. It does not envy, it does not boast, it is not proud." },
  { ref: "1 Corinthians 16:14", text: "Do everything in love." },
  { ref: "2 Corinthians 5:17", text: "Therefore, if anyone is in Christ, the new creation has come: the old has gone, the new is here!" },
  { ref: "Galatians 5:22", text: "But the fruit of the Spirit is love, joy, peace, forbearance, kindness, goodness, faithfulness, gentleness and self-control." },
  { ref: "Galatians 6:9", text: "Let us not become weary in doing good, for at the proper time we will reap a harvest if we do not give up." },
  { ref: "Ephesians 2:8", text: "For it is by grace you have been saved, through faith; and this is not from yourselves, it is the gift of God;" },
  { ref: "Ephesians 4:32", text: "Be kind and compassionate to one another, forgiving each other, just as in Christ God forgave you." },
  { ref: "Philippians 4:6", text: "Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God." },
  { ref: "Philippians 4:13", text: "I can do all this through him who gives me strength." },
  { ref: "Colossians 3:23", text: "Whatever you do, work at it with all your heart, as working for the Lord, not for human masters, since you know that you will receive an inheritance from the Lord as a reward." },
  { ref: "1 Thessalonians 5:16", text: "Rejoice always, pray continually, give thanks in all circumstances; for this is God will for you in Christ Jesus." },
  { ref: "Hebrews 11:1", text: "Now faith is confidence in what we hope for and assurance about what we do not see." },
  { ref: "Hebrews 13:8", text: "Jesus Christ is the same yesterday and today and forever." },
  { ref: "James 1:5", text: "If any of you lacks wisdom, you should ask God, who gives generously to all without finding fault, and it will be given to you." },
  { ref: "1 Peter 5:7", text: "Cast all your anxiety on him because he cares for you." },
  { ref: "2 Timothy 1:7", text: "For the Spirit God gave us does not make us timid, but gives us power, love and self-discipline." },
  { ref: "1 John 1:9", text: "If we confess our sins, he is faithful and just and will forgive us our sins and purify us from all unrighteousness." },
  { ref: "1 John 4:19", text: "We love because he first loved us." },
  { ref: "Jeremiah 29:11", text: "For I know the plans I have for you, declares the LORD, plans to prosper you and not to harm you, plans to give you hope and a future." },
  { ref: "Numbers 6:24", text: "The LORD bless you and keep you; the LORD make his face shine on you and be gracious to you." },
  { ref: "Job 1:1", text: "In the land of Uz there lived a man whose name was Job. This man was blameless and upright; he feared God and shunned evil." },
  { ref: "Job 3:23", text: "Why is life given to a man whose way is hidden, whom God has hedged in?" },
  { ref: "Job 5:3", text: "I myself have seen a fool taking root, but suddenly his house was cursed." },
  { ref: "Job 5:24", text: "You will know that your tent is secure; you will take stock of your property and find nothing missing." },
  { ref: "Job 6:27", text: "You would even cast lots for the fatherless and barter away your friend." },
  { ref: "Job 8:10", text: "Will they not instruct you and tell you? Will they not bring forth words from their understanding?" },
  { ref: "Job 9:23", text: "When a scourge brings sudden death, he mocks the despair of the innocent." },
  { ref: "Job 11:11", text: "Surely he recognizes deceivers; and when he sees evil, does he not take note?" },
  { ref: "Job 12:15", text: "If he holds back the waters, there is drought; if he lets them loose, they devastate the land." },
  { ref: "Job 13:16", text: "Indeed, this will turn out for my deliverance, for no godless person would dare come before him!" },
  { ref: "Job 14:10", text: "But a man dies and is laid low; he breathes his last and is no more." },
  { ref: "Job 15:20", text: "All his days the wicked man suffers torment, the ruthless man through all the years stored up for him." },
  { ref: "Job 16:19", text: "Even now my witness is in heaven; my advocate is on high." },
  { ref: "Job 18:11", text: "Terrors startle him on every side and dog his every step." },
  { ref: "Job 19:18", text: "Even the little boys scorn me; when I appear, they ridicule me." },
  { ref: "Job 20:27", text: "The heavens will expose his guilt; the earth will rise up against him." },
  { ref: "Job 21:31", text: "Who denounces their conduct to their face? Who repays them for what they have done?" },
  { ref: "Job 23:7", text: "There the upright can establish their innocence before him, and there I would be delivered forever from my judge." },
  { ref: "Job 24:19", text: "As heat and drought snatch away the melted snow, so the grave snatches away those who have sinned." },
  { ref: "Job 27:10", text: "Will they find delight in the Almighty? Will they call on God at all times?" },
  { ref: "Job 28:9", text: "People assault the flinty rock with their hands and lay bare the roots of the mountains." },
  { ref: "Job 29:19", text: "My roots will reach to the water, and the dew will lie all night on my branches." },
  { ref: "Job 30:23", text: "I know you will bring me down to death, to the place appointed for all the living." },
  { ref: "Job 31:36", text: "Surely I would wear it on my shoulder, I would put it on like a crown." },
  { ref: "Job 33:7", text: "No fear of me should alarm you, nor should my hand be heavy on you." },
  { ref: "Job 34:24", text: "Without inquiry he shatters the mighty and sets up others in their place." },
  { ref: "Job 36:17", text: "But now you are laden with the judgment due the wicked; judgment and justice have taken hold of you." },
  { ref: "Job 37:7", text: "So that everyone he has made may know his work, he stops all people from their labor." },
  { ref: "Job 38:17", text: "Have the gates of death been shown to you? Have you seen the gates of the deepest darkness?" },
  { ref: "Job 39:8", text: "It ranges the hills for its pasture and searches for any green thing." },
  { ref: "Job 40:10", text: "Then adorn yourself with glory and splendor, and clothe yourself in honor and majesty." },
  { ref: "Job 41:4", text: "Will it make an agreement with you for you to take it as your slave for life?" },
  { ref: "Job 41:22", text: "Strength resides in its neck; dismay goes before it." },
  { ref: "Job 42:14", text: "The first daughter he named Jemimah, the second Keziah and the third Keren-Happuch." },
  { ref: "Psalms 3:4", text: "I call out to the Lord, and he answers me from his holy mountain." },
  { ref: "Psalms 5:3", text: "In the morning, Lord, you hear my voice; in the morning I lay my requests before you and wait expectantly." },
  { ref: "Psalms 6:7", text: "My eyes grow weak with sorrow; they fail because of all my foes." },
  { ref: "Psalms 7:17", text: "I will give thanks to the Lord because of his righteousness; I will sing the praises of the name of the Lord Most High." },
  { ref: "Psalms 9:12", text: "For he who avenges blood remembers; he does not ignore the cries of the afflicted." },
  { ref: "Psalms 10:14", text: "But you, God, see the trouble of the afflicted; you consider their grief and take it in hand. The victims commit themselves to you; you are the helper of the fatherless." },
  { ref: "Psalms 13:6", text: "I will sing the Lord's praise, for he has been good to me." },
  { ref: "Psalms 16:11", text: "You make known to me the path of life; you will fill me with joy in your presence, with eternal pleasures at your right hand." },
  { ref: "Psalms 18:12", text: "Out of the brightness of his presence clouds advanced, with hailstones and bolts of lightning." },
  { ref: "Psalms 18:35", text: "You make your saving help my shield, and your right hand sustains me; your help has made me great." },
  { ref: "Psalms 19:7", text: "The law of the Lord is perfect, refreshing the soul. The statutes of the Lord are trustworthy, making wise the simple." },
  { ref: "Psalms 21:1", text: "The king rejoices in your strength, Lord. How great is his joy in the victories you give!" },
  { ref: "Psalms 22:7", text: "All who see me mock me; they hurl insults, shaking their heads." },
  { ref: "Psalms 22:25", text: "From you comes the theme of my praise in the great assembly; before those who fear you I will fulfill my vows." },
  { ref: "Psalms 25:2", text: "I trust in you; do not let me be put to shame, nor let my enemies triumph over me." },
  { ref: "Psalms 25:18", text: "Look on my affliction and my distress and take away all my sins." },
  { ref: "Psalms 27:4", text: "One thing I ask from the Lord, this only do I seek: that I may dwell in the house of the Lord all the days of my life, to gaze on the beauty of the Lord and to seek him in his temple." },
  { ref: "Psalms 28:5", text: "Because they have no regard for the deeds of the Lord and what his hands have done, he will tear them down and never build them up again." },
  { ref: "Psalms 30:1", text: "I will exalt you, Lord, for you lifted me out of the depths and did not let my enemies gloat over me." },
  { ref: "Psalms 31:11", text: "Because of all my enemies, I am the utter contempt of my neighbors and an object of dread to my closest friends— those who see me on the street flee from me." },
  { ref: "Psalms 32:6", text: "Therefore let all the faithful pray to you while you may be found; surely the rising of the mighty waters will not reach them." },
  { ref: "Psalms 33:11", text: "But the plans of the Lord stand firm forever, the purposes of his heart through all generations." },
  { ref: "Psalms 34:9", text: "Fear the Lord, you his holy people, for those who fear him lack nothing." },
  { ref: "Psalms 35:16", text: "Like the ungodly they maliciously mocked; they gnashed their teeth at me." },
  { ref: "Psalms 36:6", text: "Your righteousness is like the highest mountains, your justice like the great deep. You, Lord, preserve both people and animals." },
  { ref: "Psalms 37:15", text: "But their swords will pierce their own hearts, and their bows will be broken." },
  { ref: "Psalms 37:40", text: "The Lord helps them and delivers them; he delivers them from the wicked and saves them, because they take refuge in him." },
  { ref: "Psalms 38:17", text: "For I am about to fall, and my pain is ever with me." },
  { ref: "Psalms 40:6", text: "Sacrifice and offering you did not desire— but my ears you have opened— burnt offerings and sin offerings you did not require." },
  { ref: "Psalms 41:11", text: "I know that you are pleased with me, for my enemy does not triumph over me." },
  { ref: "Psalms 43:4", text: "Then I will go to the altar of God, to God, my joy and my delight. I will praise you with the lyre, O God, my God." },
  { ref: "Psalms 44:22", text: "Yet for your sake we face death all day long; we are considered as sheep to be slaughtered." },
  { ref: "Psalms 45:11", text: "Let the king be enthralled by your beauty; honor him, for he is your lord." },
  { ref: "Psalms 47:5", text: "God has ascended amid shouts of joy, the Lord amid the sounding of trumpets." },
  { ref: "Psalms 49:3", text: "My mouth will speak words of wisdom; the meditation of my heart will give you understanding." },
  { ref: "Psalms 50:13", text: "Do I eat the flesh of bulls or drink the blood of goats?" },
  { ref: "Psalms 51:9", text: "Hide your face from my sins and blot out all my iniquity." },
  { ref: "Psalms 52:4", text: "You love every harmful word, you deceitful tongue!" },
  { ref: "Psalms 54:6", text: "I will sacrifice a freewill offering to you; I will praise your name, Lord, for it is good." },
  { ref: "Psalms 55:22", text: "Cast your cares on the Lord and he will sustain you; he will never let the righteous be shaken." },
  { ref: "Psalms 57:4", text: "I am in the midst of lions; I am forced to dwell among ravenous beasts— men whose teeth are spears and arrows, whose tongues are sharp swords." },
  { ref: "Psalms 58:10", text: "The righteous will be glad when they are avenged, when they dip their feet in the blood of the wicked." },
  { ref: "Psalms 60:5", text: "Save us and help us with your right hand, that those you love may be delivered." },
  { ref: "Psalms 62:1", text: "Truly my soul finds rest in God; my salvation comes from him." },
  { ref: "Psalms 63:5", text: "I will be fully satisfied as with the richest of foods; with singing lips my mouth will praise you." },
  { ref: "Psalms 65:8", text: "The whole earth is filled with awe at your wonders; where morning dawns, where evening fades, you call forth songs of joy." },
  { ref: "Psalms 67:6", text: "The land yields its harvest; God, our God, blesses us." },
  { ref: "Psalms 68:24", text: "Your procession, God, has come into view, the procession of my God and King into the sanctuary." },
  { ref: "Psalms 69:5", text: "You, God, know my folly; my guilt is not hidden from you." },
  { ref: "Psalms 69:25", text: "May their place be deserted; let there be no one to dwell in their tents." },
  { ref: "Psalms 71:3", text: "Be my rock of refuge, to which I can always go; give the command to save me, for you are my rock and my fortress." },
  { ref: "Psalms 71:19", text: "Your righteousness, God, reaches to the heavens, you who have done great things. Who is like you, God?" },
  { ref: "Psalms 72:9", text: "May the desert tribes bow before him and his enemies lick the dust." },
  { ref: "Psalms 73:7", text: "From their callous hearts comes iniquity; their evil imaginations have no limits." },
  { ref: "Psalms 73:27", text: "Those who are far from you will perish; you destroy all who are unfaithful to you." },
  { ref: "Psalms 74:20", text: "Have regard for your covenant, because haunts of violence fill the dark places of the land." },
  { ref: "Psalms 76:6", text: "At your rebuke, God of Jacob, both horse and chariot lie still." },
  { ref: "Psalms 77:20", text: "You led your people like a flock by the hand of Moses and Aaron." },
  { ref: "Psalms 79:1", text: "O God, the nations have invaded your inheritance; they have defiled your holy temple, they have reduced Jerusalem to rubble." },
  { ref: "Psalms 80:10", text: "The mountains were covered with its shade, the mighty cedars with its branches." },
  { ref: "Psalms 82:8", text: "Rise up, O God, judge the earth, for all the nations are your inheritance." },
  { ref: "Psalms 84:6", text: "As they pass through the Valley of Baka, they make it a place of springs; the autumn rains also cover it with pools." },
  { ref: "Psalms 85:10", text: "Love and faithfulness meet together; righteousness and peace kiss each other." },
  { ref: "Psalms 86:13", text: "For great is your love toward me; you have delivered me from the depths, from the realm of the dead." },
  { ref: "Psalms 88:12", text: "Are your wonders known in the place of darkness, or your righteous deeds in the land of oblivion?" },
  { ref: "Psalms 89:11", text: "The heavens are yours, and yours also the earth; you founded the world and all that is in it." },
  { ref: "Psalms 89:28", text: "I will maintain my love to him forever, and my covenant with him will never fail." },
  { ref: "Psalms 89:49", text: "Lord, where is your former great love, which in your faithfulness you swore to David?" },
  { ref: "Psalms 90:16", text: "May your deeds be shown to your servants, your splendor to their children." },
  { ref: "Psalms 93:3", text: "The seas have lifted up, Lord, the seas have lifted up their voice; the seas have lifted up their pounding waves." },
  { ref: "Psalms 94:20", text: "Can a corrupt throne be allied with you— a throne that brings on misery by its decrees?" },
  { ref: "Psalms 96:7", text: "Ascribe to the Lord, all you families of nations, ascribe to the Lord glory and strength." },
  { ref: "Psalms 97:9", text: "For you, Lord, are the Most High over all the earth; you are exalted far above all gods." },
  { ref: "Psalms 100:3", text: "Know that the Lord is God. It is he who made us, and we are his; we are his people, the sheep of his pasture." },
  { ref: "Psalms 102:4", text: "My heart is blighted and withered like grass; I forget to eat my food." },
  { ref: "Psalms 103:1", text: "Praise the Lord, my soul; all my inmost being, praise his holy name." },
  { ref: "Psalms 104:20", text: "You bring darkness, it becomes night, and all the beasts of the forest prowl." },
  { ref: "Psalms 105:1", text: "Give praise to the Lord, proclaim his name; make known among the nations what he has done." },
  { ref: "Psalms 106:19", text: "At Horeb they made a calf and worshiped an idol cast from metal." },
  { ref: "Psalms 107:42", text: "The upright see and rejoice, but all the wicked shut their mouths." },
  { ref: "Psalms 109:4", text: "In return for my friendship they accuse me, but I am a man of prayer." },
  { ref: "Psalms 109:22", text: "For I am poor and needy, and my heart is wounded within me." },
  { ref: "Psalms 111:3", text: "Glorious and majestic are his deeds, and his righteousness endures forever." },
  { ref: "Psalms 113:4", text: "The Lord is exalted over all the nations, his glory above the heavens." },
  { ref: "Psalms 116:5", text: "The Lord is gracious and righteous; our God is full of compassion." },
  { ref: "Psalms 118:9", text: "It is better to take refuge in the Lord than to trust in princes." },
  { ref: "Psalms 119:4", text: "You have laid down precepts that are to be fully obeyed." },
  { ref: "Psalms 119:18", text: "Open my eyes that I may see wonderful things in your law." },
  { ref: "Psalms 119:33", text: "Teach me, Lord, the way of your decrees, that I may follow it to the end." },
  { ref: "Psalms 119:51", text: "The arrogant mock me unmercifully, but I do not turn from your law." },
  { ref: "Psalms 119:66", text: "Teach me knowledge and good judgment, for I trust your commands." },
  { ref: "Psalms 119:81", text: "My soul faints with longing for your salvation, but I have put my hope in your word." },
  { ref: "Psalms 119:97", text: "Oh, how I love your law! I meditate on it all day long." },
  { ref: "Psalms 119:112", text: "My heart is set on keeping your decrees to the very end." },
  { ref: "Psalms 119:126", text: "It is time for you to act, Lord; your law is being broken." },
  { ref: "Psalms 119:142", text: "Your righteousness is everlasting and your law is true." },
  { ref: "Psalms 119:156", text: "Your compassion, Lord, is great; preserve my life according to your laws." },
  { ref: "Psalms 119:170", text: "May my supplication come before you; deliver me according to your promise." },
  { ref: "Psalms 121:2", text: "My help comes from the Lord, the Maker of heaven and earth." },
  { ref: "Psalms 125:3", text: "The scepter of the wicked will not remain over the land allotted to the righteous, for then the righteous might use their hands to do evil." },
  { ref: "Psalms 128:2", text: "You will eat the fruit of your labor; blessings and prosperity will be yours." },
  { ref: "Psalms 131:3", text: "Israel, put your hope in the Lord both now and forevermore." },
  { ref: "Psalms 135:5", text: "I know that the Lord is great, that our Lord is greater than all gods." },
  { ref: "Psalms 137:5", text: "If I forget you, Jerusalem, may my right hand forget its skill." },
  { ref: "Psalms 139:5", text: "You hem me in behind and before, and you lay your hand upon me." },
  { ref: "Psalms 140:4", text: "Keep me safe, Lord, from the hands of the wicked; protect me from the violent, who devise ways to trip my feet." },
  { ref: "Psalms 141:6", text: "Their rulers will be thrown down from the cliffs, and the wicked will learn that my words were well spoken." },
  { ref: "Psalms 143:5", text: "I remember the days of long ago; I meditate on all your works and consider what your hands have done." },
  { ref: "Psalms 145:1", text: "I will exalt you, my God the King; I will praise your name for ever and ever." },
  { ref: "Psalms 145:21", text: "My mouth will speak in praise of the Lord. Let every creature praise his holy name for ever and ever." },
  { ref: "Psalms 148:1", text: "Praise the Lord. Praise the Lord from the heavens; praise him in the heights above." },
  { ref: "Proverbs 1:7", text: "The fear of the Lord is the beginning of knowledge, but fools despise wisdom and instruction." },
  { ref: "Proverbs 3:3", text: "Let love and faithfulness never leave you; bind them around your neck, write them on the tablet of your heart." },
  { ref: "Proverbs 4:1", text: "Listen, my sons, to a father's instruction; pay attention and gain understanding." },
  { ref: "Proverbs 4:19", text: "But the way of the wicked is like deep darkness; they do not know what makes them stumble." },
  { ref: "Proverbs 5:21", text: "For your ways are in full view of the Lord, and he examines all your paths." },
  { ref: "Proverbs 6:27", text: "Can a man scoop fire into his lap without his clothes being burned?" },
  { ref: "Proverbs 7:17", text: "I have perfumed my bed with myrrh, aloes and cinnamon." },
  { ref: "Proverbs 8:18", text: "With me are riches and honor, enduring wealth and prosperity." },
  { ref: "Proverbs 10:1", text: "The proverbs of Solomon: A wise son brings joy to his father, but a foolish son brings grief to his mother." },
  { ref: "Proverbs 10:16", text: "The wages of the righteous is life, but the earnings of the wicked are sin and death." },
  { ref: "Proverbs 10:30", text: "The righteous will never be uprooted, but the wicked will not remain in the land." },
  { ref: "Proverbs 11:13", text: "A gossip betrays a confidence, but a trustworthy person keeps a secret." },
  { ref: "Proverbs 11:27", text: "Whoever seeks good finds favor, but evil comes to one who searches for it." },
  { ref: "Proverbs 12:10", text: "The righteous care for the needs of their animals, but the kindest acts of the wicked are cruel." },
  { ref: "Proverbs 12:24", text: "Diligent hands will rule, but laziness ends in forced labor." },
  { ref: "Proverbs 13:10", text: "Where there is strife, there is pride, but wisdom is found in those who take advice." },
  { ref: "Proverbs 13:25", text: "The righteous eat to their hearts' content, but the stomach of the wicked goes hungry." },
  { ref: "Proverbs 14:14", text: "The faithless will be fully repaid for their ways, and the good rewarded for theirs." },
  { ref: "Proverbs 14:28", text: "A large population is a king's glory, but without subjects a prince is ruined." },
  { ref: "Proverbs 15:8", text: "The Lord detests the sacrifice of the wicked, but the prayer of the upright pleases him." },
  { ref: "Proverbs 15:22", text: "Plans fail for lack of counsel, but with many advisers they succeed." },
  { ref: "Proverbs 16:3", text: "Commit to the Lord whatever you do, and he will establish your plans." },
  { ref: "Proverbs 16:17", text: "The highway of the upright avoids evil; those who guard their ways preserve their lives." },
  { ref: "Proverbs 16:31", text: "Gray hair is a crown of splendor; it is attained in the way of righteousness." },
  { ref: "Proverbs 17:13", text: "Evil will never leave the house of one who pays back evil for good." },
  { ref: "Proverbs 17:27", text: "The one who has knowledge uses words with restraint, and whoever has understanding is even-tempered." },
  { ref: "Proverbs 18:14", text: "The human spirit can endure in sickness, but a crushed spirit who can bear?" },
  { ref: "Proverbs 19:5", text: "A false witness will not go unpunished, and whoever pours out lies will not go free." },
  { ref: "Proverbs 19:19", text: "A hot-tempered person must pay the penalty; rescue them, and you will have to do it again." },
  { ref: "Proverbs 20:5", text: "The purposes of a person's heart are deep waters, but one who has insight draws them out." },
  { ref: "Proverbs 20:21", text: "An inheritance claimed too soon will not be blessed at the end." },
  { ref: "Proverbs 21:8", text: "The way of the guilty is devious, but the conduct of the innocent is upright." },
  { ref: "Proverbs 21:23", text: "Those who guard their mouths and their tongues keep themselves from calamity." },
  { ref: "Proverbs 22:8", text: "Whoever sows injustice reaps calamity, and the rod they wield in fury will be broken." },
  { ref: "Proverbs 23:8", text: "You will vomit up the little you have eaten and will have wasted your compliments." },
  { ref: "Proverbs 23:34", text: "You will be like one sleeping on the high seas, lying on top of the rigging." },
  { ref: "Proverbs 25:2", text: "It is the glory of God to conceal a matter; to search out a matter is the glory of kings." },
  { ref: "Proverbs 25:23", text: "Like a north wind that brings unexpected rain is a sly tongue—which provokes a horrified look." },
  { ref: "Proverbs 26:9", text: "Like a thornbush in a drunkard's hand is a proverb in the mouth of a fool." },
  { ref: "Proverbs 26:26", text: "Their malice may be concealed by deception, but their wickedness will be exposed in the assembly." },
  { ref: "Proverbs 27:13", text: "Take the garment of one who puts up security for a stranger; hold it in pledge if it is done for an outsider." },
  { ref: "Proverbs 28:6", text: "Better the poor whose walk is blameless than the rich whose ways are perverse." },
  { ref: "Proverbs 28:20", text: "A faithful person will be richly blessed, but one eager to get rich will not go unpunished." },
  { ref: "Proverbs 29:7", text: "The righteous care about justice for the poor, but the wicked have no such concern." },
  { ref: "Proverbs 29:22", text: "An angry person stirs up conflict, and a hot-tempered person commits many sins." },
  { ref: "Proverbs 31:7", text: "Let them drink and forget their poverty and remember their misery no more." },
  { ref: "Ecclesiastes 1:7", text: "All streams flow into the sea, yet the sea is never full. To the place the streams come from, there they return again." },
  { ref: "Ecclesiastes 2:9", text: "I became greater by far than anyone in Jerusalem before me. In all this my wisdom stayed with me." },
  { ref: "Ecclesiastes 3:13", text: "That each of them may eat and drink, and find satisfaction in all their toil—this is the gift of God." },
  { ref: "Ecclesiastes 4:12", text: "Though one may be overpowered, two can defend themselves. A cord of three strands is not quickly broken." },
  { ref: "Ecclesiastes 5:15", text: "Everyone comes naked from their mother's womb, and as everyone comes, so they depart. They take nothing from their toil that they can carry in their hands." },
  { ref: "Ecclesiastes 7:4", text: "The heart of the wise is in the house of mourning, but the heart of fools is in the house of pleasure." },
  { ref: "Ecclesiastes 7:19", text: "Wisdom makes one wise person more powerful than ten rulers in a city." },
  { ref: "Ecclesiastes 8:13", text: "Yet because the wicked do not fear God, it will not go well with them, and their days will not lengthen like a shadow." },
  { ref: "Ecclesiastes 10:3", text: "Even as fools walk along the road, they lack sense and show everyone how stupid they are." },
  { ref: "Ecclesiastes 11:1", text: "Ship your grain across the sea; after many days you may receive a return." },
  { ref: "Isaiah 1:1", text: "The vision concerning Judah and Jerusalem that Isaiah son of Amoz saw during the reigns of Uzziah, Jotham, Ahaz and Hezekiah, kings of Judah." },
  { ref: "Isaiah 1:25", text: "I will turn my hand against you; I will thoroughly purge away your dross and remove all your impurities." },
  { ref: "Isaiah 3:11", text: "Woe to the wicked! Disaster is upon them! They will be paid back for what their hands have done." },
  { ref: "Isaiah 5:13", text: "Therefore my people will go into exile for lack of understanding; those of high rank will die of hunger and the common people will be parched with thirst." },
  { ref: "Isaiah 7:14", text: "Therefore the Lord himself will give you a sign: The virgin will conceive and give birth to a son, and will call him Immanuel." },
  { ref: "Isaiah 9:2", text: "The people walking in darkness have seen a great light; on those living in the land of deep darkness a light has dawned." },
  { ref: "Isaiah 10:9", text: "'Has not Kalno fared like Carchemish? Is not Hamath like Arpad, and Samaria like Damascus?" },
  { ref: "Isaiah 11:5", text: "Righteousness will be his belt and faithfulness the sash around his waist." },
  { ref: "Isaiah 13:9", text: "See, the day of the Lord is coming —a cruel day, with wrath and fierce anger— to make the land desolate and destroy the sinners within it." },
  { ref: "Isaiah 14:12", text: "How you have fallen from heaven, morning star, son of the dawn! You have been cast down to the earth, you who once laid low the nations!" },
  { ref: "Isaiah 15:9", text: "The waters of Dimon are full of blood, but I will bring still more upon Dimon— a lion upon the fugitives of Moab and upon those who remain in the land." },
  { ref: "Isaiah 17:13", text: "Although the peoples roar like the roar of surging waters, when he rebukes them they flee far away, driven before the wind like chaff on the hills, like tumbleweed before a gale." },
  { ref: "Isaiah 19:16", text: "In that day the Egyptians will become weaklings. They will shudder with fear at the uplifted hand that the Lord Almighty raises against them." },
  { ref: "Isaiah 22:5", text: "The Lord, the Lord Almighty, has a day of tumult and trampling and terror in the Valley of Vision, a day of battering down walls and of crying out to the mountains." },
  { ref: "Isaiah 23:5", text: "When word comes to Egypt, they will be in anguish at the report from Tyre." },
  { ref: "Isaiah 24:8", text: "The joyful timbrels are stilled, the noise of the revelers has stopped, the joyful harp is silent." },
  { ref: "Isaiah 25:6", text: "On this mountain the Lord Almighty will prepare a feast of rich food for all peoples, a banquet of aged wine— the best of meats and the finest of wines." },
  { ref: "Isaiah 26:15", text: "You have enlarged the nation, Lord; you have enlarged the nation. You have gained glory for yourself; you have extended all the borders of the land." },
  { ref: "Isaiah 28:1", text: "Woe to that wreath, the pride of Ephraim's drunkards, to the fading flower, his glorious beauty, set on the head of a fertile valley— to that city, the pride of those laid low by wine!" },
  { ref: "Isaiah 28:27", text: "Caraway is not threshed with a sledge, nor is the wheel of a cart rolled over cumin; caraway is beaten out with a rod, and cumin with a stick." },
  { ref: "Isaiah 30:19", text: "People of Zion, who live in Jerusalem, you will weep no more. How gracious he will be when you cry for help! As soon as he hears, he will answer you." },
  { ref: "Isaiah 31:7", text: "For in that day every one of you will reject the idols of silver and gold your sinful hands have made." },
  { ref: "Isaiah 33:1", text: "Woe to you, destroyer, you who have not been destroyed! Woe to you, betrayer, you who have not been betrayed! When you stop destroying, you will be destroyed; when you stop betraying, you will be betrayed." },
  { ref: "Isaiah 33:23", text: "Your rigging hangs loose: The mast is not held secure, the sail is not spread. Then an abundance of spoils will be divided and even the lame will carry off plunder." },
  { ref: "Isaiah 34:14", text: "Desert creatures will meet with hyenas, and wild goats will bleat to each other; there the night creatures will also lie down and find for themselves places of rest." },
  { ref: "Isaiah 37:32", text: "For out of Jerusalem will come a remnant, and out of Mount Zion a band of survivors. The zeal of the Lord Almighty will accomplish this." },
  { ref: "Isaiah 40:16", text: "Lebanon is not sufficient for altar fires, nor its animals enough for burnt offerings." },
  { ref: "Isaiah 42:11", text: "Let the wilderness and its towns raise their voices; let the settlements where Kedar lives rejoice. Let the people of Sela sing for joy; let them shout from the mountaintops." },
  { ref: "Isaiah 43:11", text: "I, even I, am the Lord, and apart from me there is no savior." },
  { ref: "Isaiah 45:4", text: "For the sake of Jacob my servant, of Israel my chosen, I summon you by name and bestow on you a title of honor, though you do not acknowledge me." },
  { ref: "Isaiah 47:9", text: "Both of these will overtake you in a moment, on a single day: loss of children and widowhood. They will come upon you in full measure, in spite of your many sorceries and all your potent spells." },
  { ref: "Isaiah 49:11", text: "I will turn all my mountains into roads, and my highways will be raised up." },
  { ref: "Isaiah 51:11", text: "Those the Lord has rescued will return. They will enter Zion with singing; everlasting joy will crown their heads. Gladness and joy will overtake them, and sorrow and sighing will flee away." },
  { ref: "Isaiah 52:12", text: "But you will not leave in haste or go in flight; for the Lord will go before you, the God of Israel will be your rear guard." },
  { ref: "Isaiah 55:7", text: "Let the wicked forsake their ways and the unrighteous their thoughts. Let them turn to the Lord, and he will have mercy on them, and to our God, for he will freely pardon." },
  { ref: "Isaiah 58:7", text: "Is it not to share your food with the hungry and to provide the poor wanderer with shelter— when you see the naked, to clothe them, and not to turn away from your own flesh and blood?" },
  { ref: "Isaiah 59:14", text: "So justice is driven back, and righteousness stands at a distance; truth has stumbled in the streets, honesty cannot enter." },
  { ref: "Isaiah 60:21", text: "Then all your people will be righteous and they will possess the land forever. They are the shoot I have planted, the work of my hands, for the display of my splendor." },
  { ref: "Isaiah 63:18", text: "For a little while your people possessed your holy place, but now our enemies have trampled down your sanctuary." },
  { ref: "Isaiah 65:15", text: "You will leave your name for my chosen ones to use in their curses; the Sovereign Lord will put you to death, but to his servants he will give another name." },
  { ref: "Jeremiah 2:15", text: "Lions have roared; they have growled at him. They have laid waste his land; his towns are burned and deserted." },
  { ref: "Jeremiah 3:23", text: "Surely the idolatrous commotion on the hills and mountains is a deception; surely in the Lord our God is the salvation of Israel." },
  { ref: "Jeremiah 4:30", text: "What are you doing, you devastated one? Why dress yourself in scarlet and put on jewels of gold? Why highlight your eyes with makeup? You adorn yourself in vain. Your lovers despise you; they want to kill you." },
  { ref: "Jeremiah 7:11", text: "Has this house, which bears my Name, become a den of robbers to you? But I have been watching! declares the Lord." },
  { ref: "Jeremiah 8:18", text: "You who are my Comforter in sorrow, my heart is faint within me." },
  { ref: "Jeremiah 10:12", text: "But God made the earth by his power; he founded the world by his wisdom and stretched out the heavens by his understanding." },
  { ref: "Jeremiah 12:1", text: "You are always righteous, Lord, when I bring a case before you. Yet I would speak with you about your justice: Why does the way of the wicked prosper? Why do all the faithless live at ease?" },
  { ref: "Jeremiah 13:16", text: "Give glory to the Lord your God before he brings the darkness, before your feet stumble on the darkening hills. You hope for light, but he will turn it to utter darkness and change it to deep gloom." },
  { ref: "Jeremiah 15:8", text: "I will make their widows more numerous than the sand of the sea. At midday I will bring a destroyer against the mothers of their young men; suddenly I will bring down on them anguish and terror." },
  { ref: "Jeremiah 17:16", text: "I have not run away from being your shepherd; you know I have not desired the day of despair. What passes my lips is open before you." },
  { ref: "Jeremiah 19:12", text: "This is what I will do to this place and to those who live here, declares the Lord. I will make this city like Topheth." },
  { ref: "Jeremiah 22:7", text: "I will send destroyers against you, each man with his weapons, and they will cut up your fine cedar beams and throw them into the fire." },
  { ref: "Jeremiah 23:26", text: "How long will this continue in the hearts of these lying prophets, who prophesy the delusions of their own minds?" },
  { ref: "Jeremiah 25:38", text: "Like a lion he will leave his lair, and their land will become desolate because of the sword of the oppressor and because of the Lord's fierce anger." },
  { ref: "Jeremiah 29:27", text: "So why have you not reprimanded Jeremiah from Anathoth, who poses as a prophet among you?" },
  { ref: "Jeremiah 31:11", text: "For the Lord will deliver Jacob and redeem them from the hand of those stronger than they." },
  { ref: "Jeremiah 33:8", text: "I will cleanse them from all the sin they have committed against me and will forgive all their sins of rebellion against me." },
  { ref: "Jeremiah 37:12", text: "Jeremiah started to leave the city to go to the territory of Benjamin to get his share of the property among the people there." },
  { ref: "Jeremiah 44:13", text: "I will punish those who live in Egypt with the sword, famine and plague, as I punished Jerusalem." },
  { ref: "Jeremiah 48:6", text: "Flee! Run for your lives; become like a bush in the desert." },
  { ref: "Jeremiah 48:46", text: "Woe to you, Moab! The people of Chemosh are destroyed; your sons are taken into exile and your daughters into captivity." },
  { ref: "Jeremiah 50:24", text: "I set a trap for you, Babylon, and you were caught before you knew it; you were found and captured because you opposed the Lord." },
  { ref: "Jeremiah 51:12", text: "Lift up a banner against the walls of Babylon! Reinforce the guard, station the watchmen, prepare an ambush! The Lord will carry out his purpose, his decree against the people of Babylon." },
  { ref: "Jeremiah 51:55", text: "The Lord will destroy Babylon; he will silence her noisy din. Waves of enemies will rage like great waters; the roar of their voices will resound." },
  { ref: "Lamentations 1:8", text: "Jerusalem has sinned greatly and so has become unclean. All who honored her despise her, for they have all seen her naked; she herself groans and turns away." },
  { ref: "Lamentations 3:1", text: "I am the man who has seen affliction by the rod of the Lord's wrath." },
  { ref: "Lamentations 3:37", text: "Who can speak and have it happen if the Lord has not decreed it?" },
  { ref: "Lamentations 3:65", text: "Put a veil over their hearts, and may your curse be on them!" },
  { ref: "Lamentations 4:14", text: "Now they grope through the streets as if they were blind. They are so defiled with blood that no one dares to touch their garments." },
  { ref: "Lamentations 5:8", text: "Slaves rule over us, and there is no one to free us from their hands." },
  { ref: "Daniel 1:15", text: "At the end of the ten days they looked healthier and better nourished than any of the young men who ate the royal food." },
  { ref: "Daniel 3:17", text: "If we are thrown into the blazing furnace, the God we serve is able to deliver us from it, and he will deliver us from Your Majesty's hand." },
  { ref: "Daniel 4:37", text: "Now I, Nebuchadnezzar, praise and exalt and glorify the King of heaven, because everything he does is right and all his ways are just. And those who walk in pride he is able to humble." },
  { ref: "Daniel 7:17", text: "'The four great beasts are four kings that will rise from the earth." },
  { ref: "Daniel 9:13", text: "Just as it is written in the Law of Moses, all this disaster has come on us, yet we have not sought the favor of the Lord our God by turning from our sins and giving attention to your truth." },
  { ref: "Daniel 11:15", text: "Then the king of the North will come and build up siege ramps and will capture a fortified city. The forces of the South will be powerless to resist; even their best troops will not have the strength to stand." },
  { ref: "Daniel 11:44", text: "But reports from the east and the north will alarm him, and he will set out in a great rage to destroy and annihilate many." },
  { ref: "Hosea 2:17", text: "I will remove the names of the Baals from her lips; no longer will their names be invoked." },
  { ref: "Hosea 5:10", text: "Judah's leaders are like those who move boundary stones. I will pour out my wrath on them like a flood of water." },
  { ref: "Hosea 7:9", text: "Foreigners sap his strength, but he does not realize it. His hair is sprinkled with gray, but he does not notice." },
  { ref: "Hosea 9:7", text: "The days of punishment are coming, the days of reckoning are at hand. Let Israel know this. Because your sins are so many and your hostility so great, the prophet is considered a fool, the inspired person a maniac." },
  { ref: "Hosea 11:12", text: "Ephraim has surrounded me with lies, Israel with deceit. And Judah is unruly against God, even against the faithful Holy One." },
  { ref: "Hosea 14:1", text: "Return, Israel, to the Lord your God. Your sins have been your downfall!" },
  { ref: "Joel 1:16", text: "Has not the food been cut off before our very eyes— joy and gladness from the house of our God?" },
  { ref: "Joel 2:22", text: "Do not be afraid, you wild animals, for the pastures in the wilderness are becoming green. The trees are bearing their fruit; the fig tree and the vine yield their riches." },
  { ref: "Joel 3:20", text: "Judah will be inhabited forever and Jerusalem through all generations." },
  { ref: "Amos 5:7", text: "There are those who turn justice into bitterness and cast righteousness to the ground." },
  { ref: "Amos 6:2", text: "Go to Kalneh and look at it; go from there to great Hamath, and then go down to Gath in Philistia. Are they better off than your two kingdoms? Is their land larger than yours?" },
  { ref: "Micah 1:3", text: "Look! The Lord is coming from his dwelling place; he comes down and treads on the heights of the earth." },
  { ref: "Micah 2:8", text: "Lately my people have risen up like an enemy. You strip off the rich robe from those who pass by without a care, like men returning from battle." },
  { ref: "Micah 5:11", text: "I will destroy the cities of your land and tear down all your strongholds." },
  { ref: "Micah 7:4", text: "The best of them is like a brier, the most upright worse than a thorn hedge. The day God visits you has come, the day your watchmen sound the alarm. Now is the time of your confusion." },
  { ref: "Nahum 1:1", text: "A prophecy concerning Nineveh. The book of the vision of Nahum the Elkoshite." },
  { ref: "Nahum 2:9", text: "Plunder the silver! Plunder the gold! The supply is endless, the wealth from all its treasures!" },
  { ref: "Nahum 3:19", text: "Nothing can heal you; your wound is fatal. All who hear the news about you clap their hands at your fall, for who has not felt your endless cruelty?" },
  { ref: "Habakkuk 2:11", text: "The stones of the wall will cry out, and the beams of the woodwork will echo it." },
  { ref: "Habakkuk 3:15", text: "You trampled the sea with your horses, churning the great waters." },
  { ref: "Zephaniah 3:7", text: "Of Jerusalem I thought, 'Surely you will fear me and accept correction!' Then her place of refuge would not be destroyed, nor all my punishments come upon her. But they were still eager to act corruptly in all they did." },
  { ref: "Zechariah 5:9", text: "Then I looked up—and there before me were two women, with the wind in their wings! They had wings like those of a stork, and they lifted up the basket between heaven and earth." },
  { ref: "Zechariah 9:13", text: "I will bend Judah as I bend my bow and fill it with Ephraim. I will rouse your sons, Zion, against your sons, Greece, and make you like a warrior's sword." },
  { ref: "Zechariah 11:11", text: "It was revoked on that day, and so the oppressed of the flock who were watching me knew it was the word of the Lord." },
  { ref: "Zechariah 14:13", text: "On that day people will be stricken by the Lord with great panic. They will seize each other by the hand and attack one another." },
  { ref: "Malachi 3:2", text: "But who can endure the day of his coming? Who can stand when he appears? For he will be like a refiner's fire or a launderer's soap." },
  { ref: "Romans 1:32", text: "Although they know God's righteous decree that those who do such things deserve death, they not only continue to do these very things but also approve of those who practice them." },
  { ref: "Romans 2:28", text: "A person is not a Jew who is one only outwardly, nor is circumcision merely outward and physical." },
  { ref: "Romans 4:9", text: "Is this blessedness only for the circumcised, or also for the uncircumcised? We have been saying that Abraham's faith was credited to him as righteousness." },
  { ref: "Romans 6:3", text: "Or don't you know that all of us who were baptized into Christ Jesus were baptized into his death?" },
  { ref: "Romans 6:21", text: "What benefit did you reap at that time from the things you are now ashamed of? Those things result in death!" },
  { ref: "Romans 7:17", text: "As it is, it is no longer I myself who do it, but it is sin living in me." },
  { ref: "Romans 8:12", text: "Therefore, brothers and sisters, we have an obligation—but it is not to the flesh, to live according to it." },
  { ref: "Romans 8:30", text: "And those he predestined, he also called; those he called, he also justified; those he justified, he also glorified." },
  { ref: "Romans 9:32", text: "Why not? Because they pursued it not by faith but as if it were by works. They stumbled over the stumbling stone." },
  { ref: "Romans 11:22", text: "Consider therefore the kindness and sternness of God: sternness to those who fell, but kindness to you, provided that you continue in his kindness. Otherwise, you also will be cut off." },
  { ref: "Romans 12:17", text: "Do not repay anyone evil for evil. Be careful to do what is right in the eyes of everyone." },
  { ref: "Romans 13:13", text: "Let us behave decently, as in the daytime, not in carousing and drunkenness, not in sexual immorality and debauchery, not in dissension and jealousy." },
  { ref: "Romans 14:15", text: "If your brother or sister is distressed because of what you eat, you are no longer acting in love. Do not by your eating destroy someone for whom Christ died." },
  { ref: "Romans 15:20", text: "It has always been my ambition to preach the gospel where Christ was not known, so that I would not be building on someone else's foundation." },
  { ref: "Romans 16:8", text: "Greet Ampliatus, my dear friend in the Lord." },
  { ref: "Romans 16:22", text: "I, Tertius, who wrote down this letter, greet you in the Lord." },
  { ref: "1 Corinthians 1:26", text: "Brothers and sisters, think of what you were when you were called. Not many of you were wise by human standards; not many were influential; not many were of noble birth." },
  { ref: "1 Corinthians 3:7", text: "So neither the one who plants nor the one who waters is anything, but only God, who makes things grow." },
  { ref: "1 Corinthians 4:8", text: "Already you have all you want! Already you have become rich! You have begun to reign—and that without us! How I wish that you really had begun to reign so that we also might reign with you!" },
  { ref: "1 Corinthians 5:8", text: "Therefore let us keep the Festival, not with the old bread leavened with malice and wickedness, but with the unleavened bread of sincerity and truth." },
  { ref: "1 Corinthians 7:2", text: "But since sexual immorality is occurring, each man should have sexual relations with his own wife, and each woman with her own husband." },
  { ref: "1 Corinthians 7:19", text: "Circumcision is nothing and uncircumcision is nothing. Keeping God's commands is what counts." },
  { ref: "1 Corinthians 7:39", text: "A woman is bound to her husband as long as he lives. But if her husband dies, she is free to marry anyone she wishes, but he must belong to the Lord." },
  { ref: "1 Corinthians 9:6", text: "Or is it only I and Barnabas who lack the right to not work for a living?" },
  { ref: "1 Corinthians 9:24", text: "Do you not know that in a race all the runners run, but only one gets the prize? Run in such a way as to get the prize." },
  { ref: "1 Corinthians 10:17", text: "Because there is one loaf, we, who are many, are one body, for we all share the one loaf." },
  { ref: "1 Corinthians 11:4", text: "Every man who prays or prophesies with his head covered dishonors his head." },
  { ref: "1 Corinthians 11:29", text: "For those who eat and drink without discerning the body of Christ eat and drink judgment on themselves." },
  { ref: "1 Corinthians 12:13", text: "For we were all baptized by one Spirit so as to form one body—whether Jews or Gentiles, slave or free—and we were all given the one Spirit to drink." },
  { ref: "1 Corinthians 13:3", text: "If I give all I possess to the poor and give over my body to hardship that I may boast, but do not have love, I gain nothing." },
  { ref: "1 Corinthians 14:7", text: "Even in the case of lifeless things that make sounds, such as the pipe or harp, how will anyone know what tune is being played unless there is a distinction in the notes?" },
  { ref: "1 Corinthians 14:28", text: "If there is no interpreter, the speaker should keep quiet in the church and speak to himself and to God." },
  { ref: "1 Corinthians 15:9", text: "For I am the least of the apostles and do not even deserve to be called an apostle, because I persecuted the church of God." },
  { ref: "1 Corinthians 15:25", text: "For he must reign until he has put all his enemies under his feet." },
  { ref: "1 Corinthians 15:48", text: "As was the earthly man, so are those who are of the earth; and as is the heavenly man, so also are those who are of heaven." },
  { ref: "1 Corinthians 16:11", text: "No one, then, should treat him with contempt. Send him on his way in peace so that he may return to me. I am expecting him along with the brothers." },
  { ref: "2 Corinthians 1:7", text: "And our hope for you is firm, because we know that just as you share in our sufferings, so also you share in our comfort." },
  { ref: "2 Corinthians 2:15", text: "For we are to God the pleasing aroma of Christ among those who are being saved and those who are perishing." },
  { ref: "2 Corinthians 4:1", text: "Therefore, since through God's mercy we have this ministry, we do not lose heart." },
  { ref: "2 Corinthians 5:5", text: "Now the one who has fashioned us for this very purpose is God, who has given us the Spirit as a deposit, guaranteeing what is to come." },
  { ref: "2 Corinthians 6:12", text: "We are not withholding our affection from you, but you are withholding yours from us." },
  { ref: "2 Corinthians 8:6", text: "So we urged Titus, just as he had earlier made a beginning, to bring also to completion this act of grace on your part." },
  { ref: "2 Corinthians 8:22", text: "In addition, we are sending with them our brother who has often proved to us in many ways that he is zealous, and now even more so because of his great confidence in you." },
  { ref: "2 Corinthians 10:3", text: "For though we live in the world, we do not wage war as the world does." },
  { ref: "2 Corinthians 11:7", text: "Was it a sin for me to lower myself in order to elevate you by preaching the gospel of God to you free of charge?" },
  { ref: "2 Corinthians 11:23", text: "Are they servants of Christ? (I am out of my mind to talk like this.) I am more. I have worked much harder, been in prison more frequently, been flogged more severely, and been exposed to death again and again." },
  { ref: "2 Corinthians 12:12", text: "I persevered in demonstrating among you the marks of a true apostle, including signs, wonders and miracles." },
  { ref: "2 Corinthians 13:14", text: "May the grace of the Lord Jesus Christ, and the love of God, and the fellowship of the Holy Spirit be with you all." },
  { ref: "Galatians 2:8", text: "For God, who was at work in Peter as an apostle to the circumcised, was also at work in me as an apostle to the Gentiles." },
  { ref: "Galatians 3:21", text: "Is the law, therefore, opposed to the promises of God? Absolutely not! For if a law had been given that could impart life, then righteousness would certainly have come by the law." },
  { ref: "Galatians 4:15", text: "Where, then, is your blessing of me now? I can testify that, if you could have done so, you would have torn out your eyes and given them to me." },
  { ref: "Galatians 5:3", text: "Again I declare to every man who lets himself be circumcised that he is obligated to obey the whole law." },
  { ref: "Galatians 5:25", text: "Since we live by the Spirit, let us keep in step with the Spirit." },
  { ref: "Galatians 6:16", text: "Peace and mercy to all who follow this rule—to the Israel of God." },
  { ref: "Ephesians 3:12", text: "In him and through faith in him we may approach God with freedom and confidence." },
  { ref: "Ephesians 4:30", text: "And do not grieve the Holy Spirit of God, with whom you were sealed for the day of redemption." },
  { ref: "Ephesians 5:28", text: "In this same way, husbands ought to love their wives as their own bodies. He who loves his wife loves himself." },
  { ref: "Ephesians 6:18", text: "And pray in the Spirit on all occasions with all kinds of prayers and requests. With this in mind, be alert and always keep on praying for all the Lord's people." },
  { ref: "Philippians 1:17", text: "The former preach Christ out of selfish ambition, not sincerely, supposing that they can stir up trouble for me while I am in chains." },
  { ref: "Philippians 2:27", text: "Indeed he was ill, and almost died. But God had mercy on him, and not on him only but also on me, to spare me sorrow upon sorrow." },
  { ref: "Philippians 4:7", text: "And the peace of God, which transcends all understanding, will guard your hearts and your minds in Christ Jesus." },
  { ref: "Colossians 1:15", text: "The Son is the image of the invisible God, the firstborn over all creation." },
  { ref: "Colossians 2:22", text: "These rules, which have to do with things that are all destined to perish with use, are based on merely human commands and teachings." },
  { ref: "Colossians 3:15", text: "Let the peace of Christ rule in your hearts, since as members of one body you were called to peace. And be thankful." },
  { ref: "Colossians 4:6", text: "Let your conversation be always full of grace, seasoned with salt, so that you may know how to answer everyone." },
  { ref: "1 Thessalonians 1:7", text: "And so you became a model to all the believers in Macedonia and Achaia." },
  { ref: "1 Thessalonians 3:9", text: "How can we thank God enough for you in return for all the joy we have in the presence of our God because of you?" },
  { ref: "1 Thessalonians 5:5", text: "You are all children of the light and children of the day. We do not belong to the night or to the darkness." },
  { ref: "1 Thessalonians 5:28", text: "The grace of our Lord Jesus Christ be with you." },
  { ref: "2 Thessalonians 3:1", text: "As for other matters, brothers and sisters, pray for us that the message of the Lord may spread rapidly and be honored, just as it was with you." },
  { ref: "2 Thessalonians 3:18", text: "The grace of our Lord Jesus Christ be with you all." },
  { ref: "1 Timothy 2:12", text: "I do not permit a woman to teach or to assume authority over a man; she must be quiet." },
  { ref: "1 Timothy 4:13", text: "Until I come, devote yourself to the public reading of Scripture, to preaching and to teaching." },
  { ref: "1 Timothy 5:17", text: "The elders who direct the affairs of the church well are worthy of double honor, especially those whose work is preaching and teaching." },
  { ref: "1 Timothy 6:17", text: "Command those who are rich in this present world not to be arrogant nor to put their hope in wealth, which is so uncertain, but to put their hope in God, who richly provides us with everything for our enjoyment." },
  { ref: "2 Timothy 1:16", text: "May the Lord show mercy to the household of Onesiphorus, because he often refreshed me and was not ashamed of my chains." },
  { ref: "2 Timothy 2:21", text: "Those who cleanse themselves from the latter will be instruments for special purposes, made holy, useful to the Master and prepared to do any good work." },
  { ref: "2 Timothy 4:18", text: "The Lord will rescue me from every evil attack and will bring me safely to his heavenly kingdom. To him be glory for ever and ever. Amen." },
  { ref: "Titus 2:11", text: "For the grace of God has appeared that offers salvation to all people." },
  { ref: "Philemon 1:13", text: "I would have liked to keep him with me so that he could take your place in helping me while I am in chains for the gospel." },
  { ref: "Hebrews 2:5", text: "It is not to angels that he has subjected the world to come, about which we are speaking." },
  { ref: "Hebrews 4:8", text: "For if Joshua had given them rest, God would not have spoken later about another day." },
  { ref: "Hebrews 6:8", text: "But land that produces thorns and thistles is worthless and is in danger of being cursed. In the end it will be burned." },
  { ref: "Hebrews 8:10", text: "This is the covenant I will establish with the people of Israel after that time, declares the Lord. I will put my laws in their minds and write them on their hearts. I will be their God, and they will be my people." },
  { ref: "Hebrews 10:3", text: "But those sacrifices are an annual reminder of sins." },
  { ref: "Hebrews 11:6", text: "And without faith it is impossible to please God, because anyone who comes to him must believe that he exists and that he rewards those who earnestly seek him." },
  { ref: "Hebrews 12:3", text: "Consider him who endured such opposition from sinners, so that you will not grow weary and lose heart." },
  { ref: "Hebrews 13:10", text: "We have an altar from which those who minister at the tabernacle have no right to eat." },
  { ref: "James 1:7", text: "That person should not expect to receive anything from the Lord." },
  { ref: "James 2:7", text: "Are they not the ones who are blaspheming the noble name of him to whom you belong?" },
  { ref: "James 3:4", text: "Or take ships as an example. Although they are so large and are driven by strong winds, they are steered by a very small rudder wherever the pilot wants to go." },
  { ref: "James 4:3", text: "When you ask, you do not receive, because you ask with wrong motives, that you may spend what you get on your pleasures." },
  { ref: "James 5:5", text: "You have lived on earth in luxury and self-indulgence. You have fattened yourselves in the day of slaughter." },
  { ref: "1 Peter 1:23", text: "For you have been born again, not of perishable seed, but of imperishable, through the living and enduring word of God." },
  { ref: "1 Peter 3:7", text: "Husbands, in the same way be considerate as you live with your wives, and treat them with respect as the weaker partner and as heirs with you of the gracious gift of life, so that nothing will hinder your prayers." },
  { ref: "1 Peter 4:14", text: "If you are insulted because of the name of Christ, you are blessed, for the Spirit of glory and of God rests on you." },
  { ref: "2 Peter 1:8", text: "For if you possess these qualities in increasing measure, they will keep you from being ineffective and unproductive in your knowledge of our Lord Jesus Christ." },
  { ref: "2 Peter 3:3", text: "Above all, you must understand that in the last days scoffers will come, scoffing and following their own evil desires." },
  { ref: "1 John 1:7", text: "But if we walk in the light, as he is in the light, we have fellowship with one another, and the blood of Jesus, his Son, purifies us from all sin." },
];

async function fetchBibleApi(path) {
  const response = await fetch(`${BIBLE_API_BASE_URL}${path}`, {
    headers: { accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Bible API request failed (${response.status}).`);
  }
  return response.json();
}

function getBookValueFromApiName(bookName) {
  return (
    BOOKS.find(book => book.name.toLowerCase() === String(bookName || '').toLowerCase()) ||
    BOOKS.find(book => book.value.toLowerCase() === String(bookName || '').toLowerCase()) ||
    BOOKS[0]
  ).value;
}

async function loadChapterFromApi(location) {
  const book = getBookByValue(location?.bookValue);
  const version = getVersionByValue(location?.version);
  const chapter = Math.max(1, Math.min(book.total, parseInt(location?.chapter || 1, 10) || 1));
  const payload = await fetchBibleApi(`/bibles/${encodeURIComponent(version.value)}/${encodeURIComponent(book.name)}/${chapter}`);
  const verses = Array.isArray(payload?.verses)
    ? payload.verses
        .map(item => ({
          id: `${version.value}:${book.value}:${chapter}:${item.verse}`,
          book: book.value,
          chapter,
          verse: item.verse,
          content: String(item.content || '').trim(),
          type: 'v',
          order: item.verse,
        }))
        .filter(item => item.content)
    : [];

  return {
    verses,
    loading: false,
    error: verses.length ? null : `No verses were found for ${book.name} ${chapter}.`,
  };
}

async function searchBibleApi(versionValue, query, limit) {
  const version = getVersionByValue(versionValue);
  const searchQuery = String(query || '').trim();
  if (!searchQuery) {
    return [];
  }

  const payload = await fetchBibleApi(
    `/search?translation=${encodeURIComponent(version.value)}&q=${encodeURIComponent(searchQuery)}&limit=${encodeURIComponent(limit)}`,
  );

  return Array.isArray(payload?.results)
    ? payload.results.map(item => {
        const bookValue = getBookValueFromApiName(item.book);
        const book = getBookByValue(bookValue);
        return {
          id: `${version.value}:${bookValue}:${item.chapter}:${item.verse}`,
          book: bookValue,
          bookName: book.name,
          chapter: item.chapter,
          verse: item.verse,
          content: String(item.content || '').trim(),
          type: 'v',
          order: item.verse,
          version: version.value,
          score: 1,
        };
      })
    : [];
}

function getApiBibleBookId(bookValue) {
  return API_BIBLE_BOOK_IDS[bookValue] || String(bookValue || '').toUpperCase();
}

function getBookValueFromApiBibleBookId(bookId) {
  return API_BIBLE_BOOK_IDS_REVERSE[bookId] || getBookValueFromApiName(bookId);
}

async function fetchApiBible(path) {
  const response = await fetch(`${API_BIBLE_BASE_URL}${path}`, {
    headers: {
      'api-key': API_BIBLE_KEY,
      accept: 'application/json',
    },
  });
  if (!response.ok) {
    throw new Error(`api.bible request failed (${response.status}).`);
  }
  return response.json();
}

function parseApiBibleChapterContent(content) {
  const verses = [];
  const text = String(content || '');
  const regex = /\s*\[\s*(\d+)\s*\]\s*/g;
  let match;
  let previousIndex = 0;
  let previousNumber = null;

  while ((match = regex.exec(text)) !== null) {
    if (previousNumber !== null) {
      const verseText = text.slice(previousIndex, match.index).trim();
      if (verseText) {
        verses.push({ verse: previousNumber, content: verseText });
      }
    }
    previousNumber = parseInt(match[1], 10);
    previousIndex = match.index + match[0].length;
  }

  if (previousNumber !== null) {
    const verseText = text.slice(previousIndex).trim();
    if (verseText) {
      verses.push({ verse: previousNumber, content: verseText });
    }
  }

  return verses;
}

async function loadApiBibleChapter(location) {
  const book = getBookByValue(location?.bookValue);
  const version = getVersionByValue(location?.version);
  const chapter = Math.max(1, Math.min(book.total, parseInt(location?.chapter || 1, 10) || 1));
  const cacheKey = `${version.value}:${book.value}:${chapter}`;

  loadApiBibleCacheFromStorage();
  const cached = apiBibleChapterCache.get(cacheKey);
  if (cached) {
    return {
      verses: cached,
      loading: false,
      error: cached.length ? null : `No verses were found for ${book.name} ${chapter}.`,
    };
  }

  if (apiBibleChapterInFlight.has(cacheKey)) {
    return apiBibleChapterInFlight.get(cacheKey);
  }

  const promise = (async () => {
    const payload = await fetchApiBible(
      `/bibles/${encodeURIComponent(version.apiBibleId)}/chapters/${getApiBibleBookId(book.value)}.${chapter}?content-type=text`,
    );

    const verses = parseApiBibleChapterContent(payload?.data?.content).map(item => ({
      id: `${version.value}:${book.value}:${chapter}:${item.verse}`,
      book: book.value,
      chapter,
      verse: item.verse,
      content: String(item.content || '').trim(),
      type: 'v',
      order: item.verse,
    }));

    apiBibleChapterCache.set(cacheKey, verses);
    saveApiBibleCacheToStorage();

    return {
      verses,
      loading: false,
      error: verses.length ? null : `No verses were found for ${book.name} ${chapter}.`,
    };
  })();

  apiBibleChapterInFlight.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    apiBibleChapterInFlight.delete(cacheKey);
  }
}

async function searchApiBible(versionValue, query, limit) {
  const version = getVersionByValue(versionValue);
  const searchQuery = String(query || '').trim();
  if (!searchQuery) {
    return [];
  }

  const payload = await fetchApiBible(
    `/bibles/${encodeURIComponent(version.apiBibleId)}/search?query=${encodeURIComponent(searchQuery)}&limit=${encodeURIComponent(limit)}`,
  );

  return Array.isArray(payload?.data?.verses)
    ? payload.data.verses.map(item => {
        const bookValue = getBookValueFromApiBibleBookId(item.bookId);
        const book = getBookByValue(bookValue);
        const chapterMatch = String(item.chapterId || '').split('.');
        const chapter = parseInt(chapterMatch[1] || item.chapterId, 10) || 0;
        const verse = parseInt(String(item.id || '').split('.').pop(), 10) || 0;
        return {
          id: `${version.value}:${bookValue}:${chapter}:${verse}`,
          book: bookValue,
          bookName: book.name,
          chapter,
          verse,
          content: String(item.text || '').trim(),
          type: 'v',
          order: verse,
          version: version.value,
          score: 1,
        };
      })
    : [];
}

function isApiBibleVersion(version) {
  return version?.apiSource === 'apiBible' && Boolean(version?.apiBibleId) && Boolean(API_BIBLE_KEY);
}

export async function loadChapterResult(location) {
  const version = getVersionByValue(location?.version);

  if (isApiBibleVersion(version)) {
    try {
      return await loadApiBibleChapter(location);
    } catch (error) {
      return {
        verses: [],
        loading: false,
        error: error?.message || 'Could not load this translation from api.bible.',
      };
    }
  }

  if (STATIC_BOOK_TRANSLATIONS.has(version.value)) {
    try {
      return await loadChapterFromStaticBook(location);
    } catch (error) {
      // Static books are the preferred fast path; fall back to the API below.
    }
  }

  if (BIBLE_DATA_API_ONLY) {
    try {
      return await loadChapterFromApi(location);
    } catch (error) {
      return {
        verses: [],
        loading: false,
        error: error?.message || 'Could not load Bible data from the API.',
      };
    }
  }

  if (BIBLE_DATA_AUTO) {
    try {
      return await loadChapterFromApi(location);
    } catch (error) {
      // Auto mode intentionally keeps the local data fallback available.
    }
  }

  return loadLocalChapterResult(location);
}

export function prefetchChapterResult(location) {
  if (!location?.bookValue || !location?.chapter) {
    return Promise.resolve({ verses: [], loading: false, error: null });
  }
  // Prefetch warms the cache for likely next/previous chapters without surfacing errors.
  return loadChapterResult(location).catch(() => ({
    verses: [],
    loading: false,
    error: null,
  }));
}

export async function searchBible(versionValue, query, limit = 40) {
  const version = getVersionByValue(versionValue);

  if (isApiBibleVersion(version)) {
    try {
      return await searchApiBible(versionValue, query, limit);
    } catch (error) {
      throw error;
    }
  }

  if (BIBLE_DATA_API_ONLY) {
    try {
      return await searchBibleApi(versionValue, query, limit);
    } catch (error) {
      throw error;
    }
  }

  if (BIBLE_DATA_AUTO) {
    try {
      return await searchBibleApi(versionValue, query, limit);
    } catch (error) {
      // Auto mode intentionally keeps the local data fallback available.
    }
  }

  return searchLocalBible(versionValue, query, limit);
}

// Offline fallback only: a complete, stand-alone verse per calendar day.
// The live verse of the day comes from fetchDailyVerse() below.
export function getDailyVerse(date = new Date()) {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const dayOfYear = Math.floor((today - start) / 86400000);
  return DAILY_VERSE_ROTATION[dayOfYear % DAILY_VERSE_ROTATION.length];
}

const DAILY_VERSE_CACHE_KEY = 'readbible.daily-verse.v1';

/** Fetch the real verse of the day through the site's own API (no CORS issues). */
export async function fetchDailyVerse(dateKey) {
  const query = dateKey ? '?date=' + encodeURIComponent(dateKey) : '';
  const response = await fetch('/api/daily-verse' + query, { credentials: 'same-origin' });
  if (!response.ok) {
    throw new Error('Daily verse is unavailable right now.');
  }
  const data = await response.json();
  if (!data || !data.ref || !data.text) {
    throw new Error('The daily verse response was incomplete.');
  }
  return {
    ref: String(data.ref),
    text: String(data.text),
    dateKey: data.dateKey || '',
    source: data.source || 'DailyVerses.net',
    link: data.link || '',
  };
}

/** Last successfully fetched verse, shown immediately while the feed loads. */
export function getCachedDailyVerse(dateKey) {
  if (typeof window === 'undefined' || !window.localStorage || !dateKey) return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(DAILY_VERSE_CACHE_KEY) || 'null');
    if (parsed && parsed.dateKey === dateKey && parsed.ref && parsed.text) return parsed;
  } catch (error) {
    // A bad cache entry is simply ignored.
  }
  return null;
}

export function saveDailyVerseCache(dateKey, verse) {
  if (typeof window === 'undefined' || !window.localStorage || !dateKey || !verse) return;
  try {
    window.localStorage.setItem(
      DAILY_VERSE_CACHE_KEY,
      JSON.stringify({ dateKey, ref: verse.ref, text: verse.text, source: verse.source }),
    );
  } catch (error) {
    // Storage can be full or disabled; the verse still displays this session.
  }
}
