import React, { useEffect, useMemo, useRef, useState } from 'react';
import DailyVerseReminder, { dismissDailyVersePrompt, hasAnsweredDailyVersePrompt } from './DailyVerseReminder.jsx';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  ChevronLeft,
  Copy,
  CalendarDays,
  Flame,
  Laptop,
  MonitorDown,
  NotebookPen,
  Search,
  Share2,
  Sun,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { appPaths } from '../routes/paths';
import { VERSIONS, createLocationKey, getBookByValue, parseReference } from '../data/catalog.js';
import { fetchDailyVerse, loadChapterResult } from '../data/scripture.js';
import { loadStreak } from '../lib/streak.js';
import readBibleLogo from '../assets/read_bible_icon_production.png';

/**
 * Public landing page for ReadBible.
 *
 * Visual identity: "Quiet Sacred Editorial" — warm parchment surfaces, thin
 * structural borders instead of shadows, serif display type over a modern sans,
 * and slow, purposeful motion. Scripture itself is used as the imagery.
 *
 * The three middle feature panels carry full-box colour backgrounds drawn from
 * the project palette (Rangitoto, Excellence, Super Leaf Brown).
 */

const BRAND_LINE = 'A quiet place in the Word';

// The landing page mirrors the chapters the reader has actually opened. A
// small canonical set fills the list when there is no history yet, so the
// "Currently reading" section always shows at least five chapters.
const CURRENTLY_READING_MIN = 10;
const CURRENTLY_READING_MAX = 12;
const CURRENTLY_READING_FALLBACK = [
  { bookValue: 'Joh', chapter: 1, verse: 1 },
  { bookValue: 'Ps', chapter: 23, verse: 1 },
  { bookValue: 'Pro', chapter: 3, verse: 1 },
  { bookValue: 'Gen', chapter: 1, verse: 1 },
  { bookValue: 'Rom', chapter: 8, verse: 1 },
  { bookValue: 'Mat', chapter: 6, verse: 1 },
  { bookValue: 'Luk', chapter: 4, verse: 1 },
  { bookValue: 'Act', chapter: 2, verse: 1 },
  { bookValue: 'Eph', chapter: 2, verse: 1 },
  { bookValue: 'Php', chapter: 4, verse: 1 },
  { bookValue: 'Jas', chapter: 1, verse: 1 },
  { bookValue: '1Pe', chapter: 1, verse: 1 },
];

// Nav items are real app routes, rendered as router <Link>s so the URL and
// the app's route effect stay in sync (no callback-only navigation).
const NAV_LINKS = [
  { id: 'bible', label: 'Bible', to: appPaths.bible, action: 'read' },
  { id: 'plans', label: 'Plans', to: appPaths.plans, action: 'plans' },
  { id: 'explore', label: 'Explore', to: appPaths.studyTools, action: 'explore' },
  { id: 'notes', label: 'Notes', to: appPaths.notes, action: 'notes' },
];

// Editorial feature panels. `tone` maps to a full-box background in landing.css.
const FEATURES = [
  {
    number: '01',
    tone: 'rangitoto',
    title: 'Read Scripture',
    to: appPaths.bible,
    body: 'A focused reading experience designed to keep you in the Word.',
    icon: BookOpen,
  },
  {
    number: '02',
    tone: 'excellence',
    title: 'Study',
    to: appPaths.studyTools,
    body: 'Search, compare and explore Scripture with clarity.',
    icon: Search,
  },
  {
    number: '03',
    tone: 'leafbrown',
    title: 'Grow',
    to: appPaths.plans,
    body: 'Build a daily rhythm through reading plans and devotionals.',
    icon: CalendarDays,
  },
];

// Reader mock content. KJV wording (public domain in the United States).
const READER_VERSES = [
  { number: 1, text: 'In the beginning was the Word, and the Word was with God, and the Word was God.' },
  { number: 2, text: 'The same was in the beginning with God.' },
  { number: 3, text: 'All things were made by him; and without him not any thing was made that was made.' },
  { number: 4, text: 'In him was life; and the life was the light of men.' },
  { number: 5, text: 'And the light shineth in darkness; and the darkness hath not overcome it.' },
];

const READER_SIDEBAR = ['Home', 'Bible', 'Read Plans', 'Bookmarks', 'Notes', 'Search', 'Settings'];

const RHYTHM_ROWS = [
  { icon: Flame, title: '12 day streak', sub: 'Keep going.' },
  { icon: Bookmark, title: 'Bookmarks & highlights', sub: 'Return to any verse' },
  { icon: NotebookPen, title: 'Notes', sub: 'Write what you noticed' },
];

export default function LandingPage({
  dailyVerse,
  bookmarks,
  onToggleBookmark,
  versionCount,
  downloadLinks,
  onStartReading,
  onReadVerse,
  onOpenPlans,
  onDownload,
  onOpenPrayer,
  onOpenSignIn,
  isSignedIn,
  authLoading,
  accountName,
  recentLocations,
}) {
  // The landing page is a standalone surface, so start at the top on mount.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const accountLabel = isSignedIn ? accountName : 'Sign In';

  return (
    <div className='landing' id='landing-top'>
      <main className='landing-main'>
        <LandingHero
          onStartReading={onStartReading}
          onReadVerse={onReadVerse}
          versionCount={versionCount}
          dailyVerse={dailyVerse}
          bookmarks={bookmarks}
          onToggleBookmark={onToggleBookmark}
          downloadLinks={downloadLinks}
          onDownload={onDownload}
          isSignedIn={isSignedIn}
          authLoading={authLoading}
          onReminderSignIn={() => onOpenSignIn({ dailyVerseReminder: true })}
        />
        <LandingCurrentlyReading recentLocations={recentLocations} onReadVerse={onReadVerse} />
        <LandingFeatures />
        <LandingReader dailyVerse={dailyVerse} />
        <LandingRhythm onOpenPlans={onOpenPlans} onStartReading={onStartReading} />
        <LandingCta onOpenPrayer={onOpenPrayer} onOpenSignIn={onOpenSignIn} accountLabel={accountLabel} />
      </main>

      <LandingFooter onOpenSignIn={onOpenSignIn} accountLabel={accountLabel} />
    </div>
  );
}

function localDateKey(date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
}

function shiftDateKey(dateKey, days) {
  const parts = String(dateKey).split('-').map(Number);
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  return date.toISOString().slice(0, 10);
}

function verseTone(dateKey) {
  if (!dateKey) return 'rangitoto';
  const parts = dateKey.split('-').map(Number);
  const day = Math.floor((Date.UTC(parts[0], parts[1] - 1, parts[2]) - Date.UTC(parts[0], 0, 0)) / 86400000);
  return ['rangitoto', 'excellence', 'leafbrown'][day % 3];
}

function LandingHero({ onStartReading, onReadVerse, versionCount, dailyVerse, bookmarks, onToggleBookmark, downloadLinks, onDownload, isSignedIn, authLoading, onReminderSignIn }) {
  const [streakCount] = useState(() => loadStreak().count);
  const todayKey = useMemo(() => localDateKey(new Date()), []);
  const [selectedDate, setSelectedDate] = useState('');
  const [datedVerse, setDatedVerse] = useState(null);
  const [verseLoading, setVerseLoading] = useState(false);
  const [verseError, setVerseError] = useState('');
  const [verseNotice, setVerseNotice] = useState('');
  const [showReminderPrompt, setShowReminderPrompt] = useState(() => !hasAnsweredDailyVersePrompt());
  const [translation, setTranslation] = useState('niv');
  const [translatedVerse, setTranslatedVerse] = useState(null);

  useEffect(() => {
    if (!selectedDate) return undefined;
    let active = true;
    setVerseLoading(true);
    setVerseError('');
    fetchDailyVerse(selectedDate)
      .then(verse => {
        if (active) {
          setDatedVerse(verse);
          setVerseLoading(false);
        }
      })
      .catch(error => {
        if (active) {
          setVerseError(error?.message || 'That verse could not be loaded.');
          setVerseLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedDate]);

  const datedVerseForSelection = datedVerse?.dateKey === selectedDate ? datedVerse : null;
  const verse = selectedDate ? datedVerseForSelection : dailyVerse;
  const verseDateKey = selectedDate || verse?.dateKey || todayKey;
  const location = useMemo(() => parseReference(verse?.ref?.split(/[-–—]/)[0]), [verse?.ref]);
  const translatedText = translatedVerse?.version === translation && translatedVerse.source === verse
    ? translatedVerse.text
    : '';
  const displayedVersion = translatedText ? translation : 'niv';
  const bookmarkLocation = location ? { ...location, version: displayedVersion } : null;
  const isBookmarked = Boolean(bookmarkLocation && bookmarks[createLocationKey(bookmarkLocation)]);
  useEffect(() => {
    if (!location || translation === 'niv') return undefined;
    let active = true;
    loadChapterResult({ ...location, version: translation })
      .then(result => {
        if (!active) return;
        const found = result.verses.find(item => item.verse === location.verse);
        setTranslatedVerse({ source: verse, version: translation, text: found?.content || '' });
      })
      .catch(() => {
        if (active) setTranslatedVerse(null);
      });
    return () => {
      active = false;
    };
  }, [location, verse, translation]);


  const tone = verseTone(verseDateKey);

  function selectDate(dateKey) {
    if (!dateKey) return;
    setSelectedDate(dateKey === todayKey ? '' : dateKey);
    // Reset the previous day's status so returning to today shows today's
    // verse again instead of a stale loading or error message.
    setVerseLoading(false);
    setVerseError('');
    setVerseNotice('');
  }

  function verseText() {
    if (!verse) return '';
    return verse.ref + ' — ' + (translatedText || verse.text) + ' (' + displayedVersion.toUpperCase() + ')';
  }

  async function handleCopy() {
    if (!verse) return;
    try {
      await navigator.clipboard.writeText(verseText());
      setVerseNotice('Verse copied.');
    } catch (error) {
      setVerseNotice('Copy is not available here.');
    }
  }

  async function handleShare() {
    if (!verse) return;
    const text = verseText();
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Verse of the day — ' + verse.ref, text, url: verse.link || window.location.href });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    await handleCopy();
  }

  function handleReadChapter() {
    if (location) onReadVerse?.(location);
  }
  function handleBookmark() {
    if (!bookmarkLocation || !verse) return;
    onToggleBookmark(bookmarkLocation, translatedText || verse.text);
    setVerseNotice(isBookmarked ? 'Bookmark removed.' : 'Verse bookmarked.');
  }
  function closeReminderPrompt() {
    dismissDailyVersePrompt();
    setShowReminderPrompt(false);
  }

  return (
    <section className='landing-hero'>
      <div className='landing-hero__copy'>
        <h1 className='landing-hero__title landing-reveal' style={{ '--reveal-delay': '90ms' }}>
          Read. Reflect. Live.
        </h1>
        <p className='landing-hero__lede landing-reveal' style={{ '--reveal-delay': '180ms' }}>
          A quiet place to read Scripture, understand the Word, and grow every day.
        </p>
        <div className='landing-hero__actions landing-reveal' style={{ '--reveal-delay': '270ms' }}>
          <button type='button' className='landing-btn landing-btn--primary' onClick={onStartReading}>
            Start Reading <ArrowRight size={16} aria-hidden='true' />
          </button>
        </div>

        <div className='landing-hero__downloads landing-reveal' style={{ '--reveal-delay': '330ms' }}>
          <span className='landing-hero__downloads-label'>Download the app</span>
          <div className='landing-hero__downloads-row'>
            <button
              type='button'
              className='landing-btn landing-btn--outline landing-btn--download'
              onClick={() => onDownload('windows')}
              disabled={!downloadLinks.windows}
            >
              <MonitorDown size={16} aria-hidden='true' />
              Windows
            </button>
            <button
              type='button'
              className='landing-btn landing-btn--outline landing-btn--download'
              onClick={() => onDownload('mac')}
              disabled={!downloadLinks.mac}
            >
              <Laptop size={16} aria-hidden='true' />
              Mac
            </button>
          </div>
        </div>
      </div>

      <div className='landing-hero__verse'>
        <figure
          className={'landing-plate landing-plate--' + tone + ' landing-reveal'}
          style={{
            '--reveal-delay': '390ms',
          }}
        >
          <div className='landing-plate__frame'>
            <p className='landing-plate__label'>Verse of the day</p>
          <p className='landing-plate__quote'>
            {verseLoading ? 'Opening that day’s verse…' : verseError ? verseError : (translatedText || verse?.text || 'Your word is a lamp for my feet and a light for my path.')}
          </p>
          <figcaption className='landing-plate__caption'>
            <strong>{verse ? verse.ref : 'Psalm 119:105'}</strong>
            <span className='landing-plate__source'>
              {verseDateKey === todayKey ? 'Today' : verseDateKey} · DailyVerses.net
              <label className='landing-plate__translation'>
                <select
                  value={translation}
                  aria-label='Daily verse translation'
                  onChange={event => setTranslation(event.target.value)}
                >
                  {VERSIONS.filter(item => item.pinned).map(item => (
                    <option key={item.value} value={item.value}>{item.label}</option>
                  ))}
                </select>
              </label>
            </span>
          </figcaption>

          <div className='landing-plate__actions'>
            <button
              type='button'
              className={'landing-plate__prev' + (selectedDate ? ' is-active' : '')}
              onClick={() => selectDate(shiftDateKey(verseDateKey, -1))}
              title="Read yesterday's verse"
              aria-label="Read yesterday's verse"
            >
              <ChevronLeft size={15} aria-hidden='true' />
            </button>
            <button
              type='button'
              className='landing-plate__today'
              onClick={() => selectDate(todayKey)}
              title="Back to today's verse"
              aria-label="Back to today's verse"
              disabled={!selectedDate}
            >
              <CalendarDays size={15} aria-hidden='true' />
            </button>
            <button type='button' onClick={handleReadChapter} disabled={!verse || verseLoading}>Read whole chapter</button>
            <button
              type='button'
              className={`landing-plate__bookmark${isBookmarked ? ' is-active' : ''}`}
              onClick={handleBookmark}
              disabled={!bookmarkLocation || verseLoading || Boolean(verseError)}
              aria-label='Bookmark daily verse'
              aria-pressed={isBookmarked}
            >
              <Bookmark size={15} fill={isBookmarked ? 'currentColor' : 'none'} aria-hidden='true' />
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
            <button type='button' onClick={handleCopy} disabled={!verse || verseLoading}>Copy</button>
            <button type='button' onClick={handleShare} disabled={!verse || verseLoading}>Share</button>
            <span className='landing-plate__streak'>
              {streakCount > 0 ? streakCount + (streakCount === 1 ? ' day streak' : ' days streak') : 'Start a streak'}
            </span>
          </div>
            {showReminderPrompt && !authLoading ? (
              <section className='landing-plate__reminder' aria-labelledby='landing-verse-reminder-title'>
                <h2 id='landing-verse-reminder-title'>Get the Daily Verse at 7:00 a.m.</h2>
                <p>Receive one notification each morning, even when ReadBible is closed.</p>
                <div className='landing-plate__reminder-actions'>
                  <DailyVerseReminder
                    signedIn={isSignedIn}
                    onSignIn={onReminderSignIn}
                    buttonClassName='landing-plate__reminder-enable'
                    onEnabled={() => {
                      closeReminderPrompt();
                      setVerseNotice('Daily Verse reminders are on for this device.');
                    }}
                  />
                  <button type='button' className='landing-plate__reminder-dismiss' onClick={closeReminderPrompt}>Not now</button>
                </div>
              </section>
            ) : null}
            <p className='landing-plate__notice' role='status'>{verseNotice}</p>
          </div>
        </figure>
        <p className='landing-plate__aside'>
          {versionCount ? versionCount + ' translations included. ' : ''}
          Read freely, online, without distraction.
        </p>
      </div>
    </section>
  );
}


function getCurrentlyReadingChapters(recentLocations) {
  const seen = new Set();
  const chapters = [];

  function add(entry) {
    const book = getBookByValue(entry?.bookValue);
    if (!book) return;
    const chapter = Math.max(1, Math.min(book.total, parseInt(entry.chapter, 10) || 1));
    const key = `${book.value}:${chapter}`;
    if (seen.has(key)) return;
    seen.add(key);
    chapters.push({
      key,
      bookValue: book.value,
      bookName: book.name,
      chapter,
      verse: Math.max(1, parseInt(entry.verse, 10) || 1),
      fromHistory: Boolean(entry.fromHistory),
    });
  }

  (Array.isArray(recentLocations) ? recentLocations : []).forEach(entry => add({ ...entry, fromHistory: true }));
  CURRENTLY_READING_FALLBACK.forEach(entry => {
    if (chapters.length < CURRENTLY_READING_MIN) add(entry);
  });
  return chapters.slice(0, CURRENTLY_READING_MAX);
}

function LandingCurrentlyReading({ recentLocations, onReadVerse }) {
  const chapters = useMemo(() => getCurrentlyReadingChapters(recentLocations), [recentLocations]);
  const listRef = useRef(null);

  // Desktop: a plain mouse wheel over the row scrolls it sideways instead of
  // scrolling the page away. Touch devices keep their native swipe.
  useEffect(() => {
    const list = listRef.current;
    if (!list || !window.matchMedia('(pointer: fine)').matches) {
      return undefined;
    }
    let target = null;
    let raf = null;
    function animate() {
      if (target === null) {
        raf = null;
        return;
      }
      const remaining = target - list.scrollLeft;
      if (Math.abs(remaining) < 1) {
        list.scrollLeft = target;
        target = null;
        raf = null;
        return;
      }
      list.scrollLeft += remaining * 0.18;
      raf = window.requestAnimationFrame(animate);
    }
    function handleWheel(event) {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || list.scrollWidth <= list.clientWidth) {
        return;
      }
      event.preventDefault();
      if (target === null) {
        target = list.scrollLeft;
      }
      const maxScroll = list.scrollWidth - list.clientWidth;
      target = Math.max(0, Math.min(maxScroll, target + event.deltaY));
      if (raf === null) {
        raf = window.requestAnimationFrame(animate);
      }
    }
    list.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      list.removeEventListener('wheel', handleWheel);
      if (raf !== null) {
        window.cancelAnimationFrame(raf);
      }
    };
  }, []);

  return (
    <section className='landing-currently-reading' id='landing-currently-reading' aria-label='Currently reading'>
      <header className='landing-section-head'>
        <p className='landing-eyebrow'>Currently reading</p>
        <h2>Right where you left off.</h2>
      </header>

      <ol className='landing-currently-reading__list' ref={listRef}>
        {chapters.map(chapter => (
          <li key={chapter.key}>
            <button
              type='button'
              className='landing-currently-reading__row'
              onClick={() => onReadVerse?.({
                bookValue: chapter.bookValue,
                chapter: chapter.chapter,
                verse: chapter.verse,
              })}
              aria-label={`Read ${chapter.bookName} ${chapter.chapter}:${chapter.verse}`}
            >
              <span className='landing-currently-reading__ref'>
                {chapter.bookName} {chapter.chapter}:{chapter.verse}
              </span>
              <ArrowRight size={16} aria-hidden='true' />
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function LandingFeatures() {
  return (
    <section className='landing-features' id='landing-features' aria-label='What ReadBible offers'>
      <header className='landing-section-head'>
        <p className='landing-eyebrow'>A place to return to</p>
        <h2>Everything you need. Nothing you don&rsquo;t.</h2>
      </header>

      <div className='landing-feature-grid'>
        {FEATURES.map(feature => {
          const Icon = feature.icon;
          return (
            <Link
              key={feature.number}
              to={feature.to}
              className={`landing-feature landing-feature--${feature.tone}`}
            >
              <span className='landing-feature__number'>{feature.number}</span>
              <Icon className='landing-feature__icon' size={22} aria-hidden='true' />
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
              <span className='landing-feature__arrow' aria-hidden='true'>
                <ArrowRight size={18} />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function LandingReader({ dailyVerse }) {
  return (
    <section className='landing-reader' id='landing-reader' aria-label='The reading experience'>
      <header className='landing-section-head'>
        <p className='landing-eyebrow'>The reader</p>
        <h2>A Bible reader designed for focus.</h2>
      </header>

      <div className='landing-reader__frame'>
        <div className='landing-reader__chrome' aria-hidden='true'>
          <span className='landing-reader__dots' />
          <span className='landing-reader__url'>readbible.app/bible/joh/1</span>
        </div>
        <div className='landing-reader__body'>
          <aside className='landing-reader__nav'>
            {READER_SIDEBAR.map((item, index) => (
              <span key={item} className={index === 1 ? 'is-active' : undefined}>
                {item}
              </span>
            ))}
          </aside>
          <div className='landing-reader__page'>
            <p className='landing-reader__ref'>John 1</p>
            <h3>The Word Became Flesh</h3>
            {READER_VERSES.map(verse => (
              <p key={verse.number} className='landing-reader__verse'>
                <sup>{verse.number}</sup>
                {verse.text}
              </p>
            ))}
          </div>
          <aside className='landing-reader__utility'>
            <div>
              <Sun size={16} aria-hidden='true' />
              <span>Verse of the day</span>
            </div>
            {dailyVerse ? <p>&ldquo;{dailyVerse.text}&rdquo;</p> : null}
            {dailyVerse ? <small>{dailyVerse.ref}</small> : null}
          </aside>
        </div>
      </div>

      <p className='landing-reader__tagline'>No distractions. Just Scripture.</p>
    </section>
  );
}

function LandingRhythm({ onOpenPlans, onStartReading }) {
  return (
    <section className='landing-rhythm' id='landing-rhythm' aria-label='A daily rhythm'>
      <div className='landing-rhythm__copy'>
        <p className='landing-eyebrow'>A gentle rhythm</p>
        <h2>Come back tomorrow.</h2>
        <p>
          Reading plans, bookmarks and notes keep your place, so returning costs you nothing. A streak
          encourages consistency &mdash; it never turns Scripture into a game.
        </p>
        <div className='landing-rhythm__actions'>
          <button type='button' className='landing-btn landing-btn--primary' onClick={onOpenPlans}>
            View Reading Plans <ArrowRight size={16} aria-hidden='true' />
          </button>
          <button type='button' className='landing-btn landing-btn--outline' onClick={onStartReading}>
            Continue Reading
          </button>
        </div>
      </div>

      <div className='landing-rhythm__card'>
        {RHYTHM_ROWS.map(row => {
          const Icon = row.icon;
          return (
            <div key={row.title} className='landing-rhythm__row'>
              <Icon size={18} aria-hidden='true' />
              <span>
                <strong>{row.title}</strong>
                <small>{row.sub}</small>
              </span>
              <ArrowRight size={16} aria-hidden='true' />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function LandingCta({ onOpenPrayer, onOpenSignIn, accountLabel }) {
  return (
    <section className='landing-cta' id='landing-about' aria-label='Start praying'>
      <p className='landing-eyebrow'>A quiet place to begin</p>
      <h2>Would you like to sit for ten minutes?</h2>
      <p className='landing-cta__lede'>
        Set a timer, write down what you are carrying, and pray. No account is required.
      </p>
      <div className='landing-cta__actions'>
        <button type='button' className='landing-btn landing-btn--primary' onClick={onOpenPrayer}>
          Start Now <ArrowRight size={16} aria-hidden='true' />
        </button>
        <button type='button' className='landing-btn landing-btn--outline' onClick={onOpenSignIn}>
          {accountLabel}
        </button>
      </div>
    </section>
  );
}

function LandingFooter({ onOpenSignIn, accountLabel }) {
  return (
    <footer className='landing-footer'>
      <div className='landing-brand landing-brand--footer'>
        <img className='landing-brand__logo' src={readBibleLogo} alt='' />
        <span className='landing-brand__text'>
          <strong>READ BIBLE</strong>
          <small>{BRAND_LINE}</small>
        </span>
      </div>
      <p className='landing-footer__line'>
        A timeless editorial Bible experience designed around quietness, clarity, Scripture, and daily
        return.
      </p>
      <nav className='landing-footer__links' aria-label='Footer'>
        {NAV_LINKS.map(link => (
          <Link key={link.id} to={link.to}>
            {link.label}
          </Link>
        ))}
        <button type='button' onClick={onOpenSignIn}>
          {accountLabel}
        </button>
      </nav>
    </footer>
  );
}











