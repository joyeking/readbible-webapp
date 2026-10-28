import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  CalendarDays,
  Flame,
  Laptop,
  Menu,
  MonitorDown,
  Moon,
  MoreHorizontal,
  NotebookPen,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { Link } from 'react-router-dom';
import { appPaths } from '../routes/paths';
import { getPlanStreak } from '../lib/planUtils.js';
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

export default function LandingPage({
  dailyVerse,
  versionCount,
  downloadLinks,
  themeMode,
  onToggleTheme,
  onStartReading,
  onOpenPlans,
  onOpenBookmarks,
  onOpenNotes,
  onReadFullChapter,
  onOpenPastQuotes,
  onDownload,
  onOpenPrayer,
  onOpenSignIn,
  isSignedIn,
  accountName,
  plans,
  savedState,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [verseOverlayOpen, setVerseOverlayOpen] = useState(false);
  const [verseMenuOpen, setVerseMenuOpen] = useState(false);
  const overlayRef = useRef(null);

  // The landing page is a standalone surface, so start at the top on mount.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!verseOverlayOpen) {
      return undefined;
    }
    function handleKey(event) {
      if (event.key === 'Escape') {
        setVerseOverlayOpen(false);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [verseOverlayOpen]);

  const accountLabel = isSignedIn ? accountName : 'Sign In';

  async function handleDownloadVerseImage() {
    setVerseMenuOpen(false);
    const overlayNode = overlayRef.current;
    const cardNode = overlayNode?.querySelector('.daily-verse-overlay__card');
    if (!overlayNode || !cardNode) {
      return;
    }
    try {
      // Hide the overlay for the backdrop capture so the page behind it is shot
      // clean, then bake a real blur on the canvas the way the overlay blurs
      // the viewport (html-to-image cannot read backdrop-filter).
      overlayNode.style.visibility = 'hidden';
      const backdropDataUrl = await toPng(document.body, { pixelRatio: 1, cacheBust: true });
      overlayNode.style.visibility = '';
      const cardDataUrl = await toPng(cardNode, { pixelRatio: 2, cacheBust: true });

      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const canvas = document.createElement('canvas');
      canvas.width = viewportWidth;
      canvas.height = viewportHeight;
      const context = canvas.getContext('2d');

      const backdrop = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = backdropDataUrl;
      });
      context.filter = 'blur(14px)';
      context.drawImage(
        backdrop,
        window.scrollX,
        window.scrollY,
        viewportWidth,
        viewportHeight,
        0,
        0,
        viewportWidth,
        viewportHeight,
      );
      context.filter = 'none';
      context.fillStyle = themeMode === 'dark' ? 'rgba(21, 19, 17, 0.6)' : 'rgba(243, 242, 238, 0.6)';
      context.fillRect(0, 0, viewportWidth, viewportHeight);

      const card = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = cardDataUrl;
      });
      const cardRect = cardNode.getBoundingClientRect();
      context.drawImage(card, cardRect.left, cardRect.top, cardRect.width, cardRect.height);

      const link = document.createElement('a');
      link.download = 'verse-of-the-day.png';
      link.href = URL.createObjectURL(new Blob([canvas], { type: 'image/png' }));
      // Chrome only honours a programmatic download for anchors that are in
      // the document, so the link is mounted for the duration of the click.
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    } catch (error) {
      overlayNode.style.visibility = '';
      console.error('Verse image export failed', error);
    }
  }

  function handleOpenFullChapter() {
    setVerseMenuOpen(false);
    setVerseOverlayOpen(false);
    onReadFullChapter?.();
  }

  function handleOpenPastQuotes() {
    setVerseMenuOpen(false);
    setVerseOverlayOpen(false);
    onOpenPastQuotes?.();
  }

  return (
    <div className='landing' id='landing-top'>
      <LandingNav
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
        themeMode={themeMode}
        onToggleTheme={onToggleTheme}
        onOpenSignIn={onOpenSignIn}
        onStartReading={onStartReading}
        accountLabel={accountLabel}
      />

      <main className='landing-main'>
        <LandingHero
          onStartReading={onStartReading}
          versionCount={versionCount}
          dailyVerse={dailyVerse}
          downloadLinks={downloadLinks}
          onDownload={onDownload}
          onOpenVerse={() => setVerseOverlayOpen(true)}
        />
        <LandingFeatures />
        <LandingReader dailyVerse={dailyVerse} />
        <LandingRhythm onOpenPlans={onOpenPlans} onStartReading={onStartReading} plans={plans} savedState={savedState} />
        <LandingCta onOpenPrayer={onOpenPrayer} onOpenSignIn={onOpenSignIn} accountLabel={accountLabel} />
      </main>

      <LandingFooter onOpenSignIn={onOpenSignIn} accountLabel={accountLabel} />

      {verseOverlayOpen ? (
        <div
          className='daily-verse-overlay'
          ref={overlayRef}
          role='dialog'
          aria-modal='true'
          aria-label='Verse of the day'
          onClick={() => {
            setVerseOverlayOpen(false);
            setVerseMenuOpen(false);
          }}
        >
          <figure className='landing-plate daily-verse-overlay__card' onClick={event => event.stopPropagation()}>
            <div className='landing-plate__frame'>
              <p className='landing-plate__eyebrow'>Verse of the day</p>
              <p className='landing-plate__quote'>
                {dailyVerse ? dailyVerse.text : 'Your word is a lamp for my feet and a light for my path.'}
              </p>
              <figcaption className='landing-plate__caption'>{dailyVerse ? dailyVerse.ref : 'Psalm 119:105'}</figcaption>
            </div>
            <p className='landing-plate__aside'>
              {versionCount ? `${versionCount} translations included. ` : ''}
              Read freely, online, without distraction.
            </p>
          </figure>
          <button
            type='button'
            className='daily-verse-overlay__more'
            aria-label='More verse actions'
            aria-expanded={verseMenuOpen}
            onClick={event => {
              event.stopPropagation();
              setVerseMenuOpen(open => !open);
            }}
          >
            <MoreHorizontal size={18} aria-hidden='true' />
          </button>
          {verseMenuOpen ? (
            <div className='daily-verse-overlay__menu' role='menu' onClick={event => event.stopPropagation()}>
              <button type='button' role='menuitem' onClick={handleOpenFullChapter}>
                Read full chapter
              </button>
              <button type='button' role='menuitem' onClick={handleDownloadVerseImage}>
                Download image
              </button>
              <button type='button' role='menuitem' onClick={handleOpenPastQuotes}>
                Past daily verses
              </button>
            </div>
          ) : null}
          <button
            type='button'
            className='daily-verse-overlay__close'
            aria-label='Close verse of the day'
            onClick={() => {
              setVerseOverlayOpen(false);
              setVerseMenuOpen(false);
            }}
          >
            <X size={18} aria-hidden='true' />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Brand() {
  return (
    <div className='landing-brand'>
      <img className='landing-brand__logo' src={readBibleLogo} alt='' />
      <span className='landing-brand__text'>
        <strong>READ BIBLE</strong>
        <small>{BRAND_LINE}</small>
      </span>
    </div>
  );
}

function LandingNav({ menuOpen, setMenuOpen, themeMode, onToggleTheme, onOpenSignIn, onStartReading, accountLabel }) {
  return (
    <header className='landing-nav'>
      <div className='landing-nav__inner'>
        <Brand />

        <nav className='landing-nav__links' aria-label='Primary'>
          {NAV_LINKS.map(link => (
            <Link key={link.id} to={link.to} className='landing-nav__link' onClick={() => setMenuOpen(false)}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className='landing-nav__actions'>
          <button
            type='button'
            className='landing-icon-btn'
            onClick={onToggleTheme}
            aria-label={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={themeMode === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {themeMode === 'dark' ? <Sun size={18} aria-hidden='true' /> : <Moon size={18} aria-hidden='true' />}
          </button>
          <button type='button' className='landing-btn landing-btn--ghost' onClick={onOpenSignIn}>
            {accountLabel}
          </button>
          <button type='button' className='landing-btn landing-btn--primary' onClick={onStartReading}>
            Start Reading <ArrowRight size={16} aria-hidden='true' />
          </button>
          <button
            type='button'
            className='landing-icon-btn landing-nav__toggle'
            onClick={() => setMenuOpen(open => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={20} aria-hidden='true' /> : <Menu size={20} aria-hidden='true' />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className='landing-nav__sheet'>
          {NAV_LINKS.map(link => (
            <Link key={link.id} to={link.to} onClick={() => setMenuOpen(false)}>
              {link.label}
            </Link>
          ))}
          <button type='button' onClick={onOpenSignIn}>
            {accountLabel}
          </button>
          <button type='button' onClick={onStartReading}>
            Start Reading
          </button>
        </div>
      ) : null}
    </header>
  );
}

function LandingHero({ onStartReading, versionCount, dailyVerse, downloadLinks, onDownload, onOpenVerse }) {
  return (
    <section className='landing-hero'>
      <p className='landing-eyebrow landing-reveal' style={{ '--reveal-delay': '0ms' }}>READ BIBLE</p>
      <h1 className='landing-hero__title landing-reveal' style={{ '--reveal-delay': '90ms' }}>
        Read. Reflect. Live.
      </h1>
      <p className='landing-hero__lede landing-reveal' style={{ '--reveal-delay': '180ms' }}>
        A quiet place to read Scripture, understand the Word, and grow every day.
      </p>
      {/* Desktop downloads sit directly under the primary action so the
          install path is visible without leaving the hero. */}
      <div className='landing-hero__downloads landing-reveal' style={{ '--reveal-delay': '330ms' }}>
        <span className='landing-hero__downloads-label'>Download the app</span>
        <div className='landing-hero__downloads-row'>
          <button
            type='button'
            className='landing-btn landing-btn--outline landing-btn--download'
            onClick={() => onDownload('windows')}
            disabled={!downloadLinks.windows}
            title={downloadLinks.windows ? 'Download for Windows' : undefined}
          >
            <MonitorDown size={16} aria-hidden='true' />
            Windows
          </button>
          <button
            type='button'
            className='landing-btn landing-btn--outline landing-btn--download'
            onClick={() => onDownload('mac')}
            disabled={!downloadLinks.mac}
            title={downloadLinks.mac ? 'Download for Mac' : 'Mac download coming soon'}
          >
            <Laptop size={16} aria-hidden='true' />
            Mac
          </button>
        </div>
      </div>

      <p className='landing-hero__ref landing-reveal' style={{ '--reveal-delay': '390ms' }}>John 1:1-5</p>

      {/* Daily verse, given a filled plate so it reads as the focal point of
          the hero instead of an inset card. Scripture, not stock imagery. */}
      <figure
        className='landing-plate landing-reveal'
        style={{ '--reveal-delay': '450ms', cursor: 'pointer' }}
        role='button'
        tabIndex={0}
        aria-label='Open verse of the day'
        onClick={onOpenVerse}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onOpenVerse?.();
          }
        }}
      >
        <div className='landing-plate__frame'>
          <p className='landing-plate__eyebrow'>Verse of the day</p>
          <p className='landing-plate__quote'>
            {dailyVerse ? dailyVerse.text : 'Your word is a lamp for my feet and a light for my path.'}
          </p>
          <figcaption className='landing-plate__caption'>{dailyVerse ? dailyVerse.ref : 'Psalm 119:105'}</figcaption>
        </div>
        <p className='landing-plate__aside'>
          {versionCount ? `${versionCount} translations included. ` : ''}
          Read freely, online, without distraction.
        </p>
      </figure>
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

function LandingRhythm({ onOpenPlans, onStartReading, plans, savedState }) {
  const currentStreak = (plans || []).reduce((best, plan) => {
    try {
      return Math.max(best, getPlanStreak(plan)?.current || 0);
    } catch {
      return best;
    }
  }, 0);
  const bookmarkCount = Object.keys(savedState?.bookmarks || {}).length + Object.keys(savedState?.highlights || {}).length;
  const noteCount = Object.keys(savedState?.notes || {}).length + Object.keys(savedState?.chapterNotes || {}).length;
  const rows = [
    { icon: Flame, title: `${currentStreak} day streak`, sub: 'Keep going.', to: appPaths.plans },
    { icon: Bookmark, title: `${bookmarkCount} bookmarks & highlights`, sub: 'Return to any verse', to: appPaths.bookmarks },
    { icon: NotebookPen, title: `${noteCount} notes`, sub: 'Write what you noticed', to: appPaths.notes },
  ];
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
        {rows.map(row => {
          const Icon = row.icon;
          return (
            <Link key={row.title} to={row.to} className='landing-rhythm__row'>
              <Icon size={18} aria-hidden='true' />
              <span>
                <strong>{row.title}</strong>
                <small>{row.sub}</small>
              </span>
              <ArrowRight size={16} aria-hidden='true' />
            </Link>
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











