import React, { useEffect, useRef, useState } from 'react';
import { LogIn, Menu, Moon, Sun, UserPlus, UserRound, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { appPaths } from '../routes/paths';
import readBibleLogo from '../assets/read_bible_icon_production.png';
import { useReaderChromeStore } from '../stores/readerChromeStore';
import { clampScrollTop } from '../lib/readerSelection.js';

/**
 * The landing page navigation, shared with every page of the web app so the
 * brand bar, links and actions read identically across the whole website.
 */
const NAV_LINKS = [
  { id: 'bible', label: 'Start Reading', to: appPaths.bible, action: 'read' },
  { id: 'saved', label: 'Saved', to: appPaths.bookmarks, action: 'saved' },
  { id: 'explore', label: 'Study', to: appPaths.studyTools, action: 'studyTools' },
  { id: 'plans', label: 'Plans', to: appPaths.plans, action: 'plans' },
  { id: 'notes', label: 'Notes', to: appPaths.notes, action: 'notes' },
  { id: 'prayer', label: 'Prayer', to: appPaths.prayer, action: 'prayerList' },
  { id: 'compare', label: 'Compare', to: appPaths.compare, action: 'compare' },
  { id: 'settings', label: 'Settings', to: appPaths.settings, action: 'settings' },
  { id: 'help', label: 'Help', to: appPaths.help, action: 'help' },
];

// The phone menu mirrors the desktop sidebar labels so navigation reads
// identically on every screen size.
const MOBILE_NAV_ITEMS = [
  { id: 'home', label: 'Home', to: appPaths.home },
  { id: 'read', label: 'Start Reading', to: appPaths.bible },
  { id: 'saved', label: 'Saved', to: appPaths.bookmarks },
  { id: 'studyTools', label: 'Study', to: appPaths.studyTools },
  { id: 'plans', label: 'Plans', to: appPaths.plans },
  { id: 'notes', label: 'Notes', to: appPaths.notes },
  { id: 'prayerList', label: 'Prayer List', to: appPaths.prayer },
  { id: 'compare', label: 'Compare & Reference', to: appPaths.compare },
  { id: 'settings', label: 'Settings', to: appPaths.settings },
  { id: 'help', label: 'Help', to: appPaths.help },
];

export default function SiteNav({
  themeMode,
  onToggleTheme,
  onOpenSignIn,
  onNavigate,
  accountLabel = 'Sign in',
  activePanel = '',
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const chromeLocked = useReaderChromeStore(state => state.locked);
  const resetChromeLock = useReaderChromeStore(state => state.reset);
  const chromeLockedRef = useRef(false);
  const wasLockedRef = useRef(false);
  const profileRef = useRef(null);
  const signedIn = accountLabel !== 'Sign In' && accountLabel !== 'Sign in' && accountLabel !== 'Account';

  // A locked reader keeps the nav out of the way even when scrolling back up.
  // Unlocking restores the normal scroll-driven behaviour immediately.
  useEffect(() => {
    chromeLockedRef.current = chromeLocked;
    if (chromeLocked) {
      setHidden(true);
    } else if (wasLockedRef.current) {
      setHidden(false);
    }
    wasLockedRef.current = chromeLocked;
  }, [chromeLocked]);

  // On the phone the nav gives way to the text while reading: it slides away
  // on scroll-down and returns on scroll-up. Capture listens on the reader's
  // own scroll container as well as the window.
  useEffect(() => {
    let last = 0;
    let frame = 0;
    let latestTarget = null;

    function update() {
      frame = 0;
      // One layout read per frame, not one per scroll event: scrollHeight and
      // clientHeight are synchronous layout reads and were the main cause of
      // jank while the reader scroller moved.
      const panes = Array.from(document.querySelectorAll('.reader-verse-list, .reader-split-verse-list'))
        .filter(node => node.scrollHeight > node.clientHeight + 8);
      let current = window.scrollY;
      let scroller = document.scrollingElement || document.documentElement;
      if (latestTarget && panes.includes(latestTarget)) {
        current = latestTarget.scrollTop;
        scroller = latestTarget;
      } else if (panes.length) {
        scroller = panes.reduce((highest, node) => node.scrollTop > highest.scrollTop ? node : highest);
        current = scroller.scrollTop;
      }
      const viewportHeight = scroller === document.scrollingElement ? window.innerHeight : scroller.clientHeight;
      current = clampScrollTop(current, scroller.scrollHeight, viewportHeight);
      // Hiding chrome resizes the phone scroller and may clamp its offset.
      // Compare both positions in the new range, not against the old maximum.
      last = clampScrollTop(last, scroller.scrollHeight, viewportHeight);
      latestTarget = null;
      let next = null;
      if (chromeLockedRef.current) {
        next = true;
      } else if (current < 24) {
        next = false;
      } else if (current > last + 4) {
        next = true;
      } else if (current < last - 4) {
        next = false;
      }
      last = current;
      if (next !== null) {
        setHidden(previous => (previous === next ? previous : next));
      }
    }

    function onScroll(event) {
      latestTarget = event?.target || null;
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, []);

  // Close the account popover on an outside click or Escape.
  useEffect(() => {
    if (!profileOpen) return undefined;
    function onPointerDown(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setProfileOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [profileOpen]);

  function handleNavigate(action) {
    setMenuOpen(false);
    resetChromeLock();
    setHidden(false);
    onNavigate?.(action);
  }

  return (
    <header className={`landing-nav site-nav ${hidden ? 'site-nav--hidden' : ''}`}>
      <div className='landing-nav__inner'>
        <Link to={appPaths.home} className='landing-brand' onClick={() => handleNavigate('home')}>
          <img className='landing-brand__logo' src={readBibleLogo} alt='' />
          <span className='landing-brand__text'>
            <strong>READ BIBLE</strong>
            <small>A quiet place in the Word</small>
          </span>
        </Link>

        <nav className='landing-nav__links' aria-label='Primary'>
          {NAV_LINKS.map(link => (
            <Link
              key={link.id}
              to={link.to}
              className='landing-nav__link'
              aria-current={activePanel === link.action ? 'page' : undefined}
              onClick={() => handleNavigate(link.action)}
            >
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
          <div className='landing-profile' ref={profileRef}>
            <button
              type='button'
              className='landing-icon-btn landing-profile__btn'
              onClick={() => setProfileOpen(open => !open)}
              aria-haspopup='menu'
              aria-expanded={profileOpen}
              aria-label={signedIn ? `Account: ${accountLabel}` : 'Account'}
              title={signedIn ? accountLabel : 'Account'}
            >
              <UserRound size={18} aria-hidden='true' />
            </button>
            {profileOpen ? (
              <div className='landing-profile__menu' role='menu' aria-label='Account options'>
                {signedIn ? <p className='landing-profile__name'>{accountLabel}</p> : null}
                {signedIn ? (
                  <button type='button' role='menuitem' onClick={() => { setProfileOpen(false); onOpenSignIn?.('login'); }}>
                    <UserRound size={15} aria-hidden='true' />
                    View account
                  </button>
                ) : (
                  <>
                    <button type='button' role='menuitem' onClick={() => { setProfileOpen(false); onOpenSignIn?.('login'); }}>
                      <LogIn size={15} aria-hidden='true' />
                      Sign in
                    </button>
                    <button type='button' role='menuitem' onClick={() => { setProfileOpen(false); onOpenSignIn?.('signup'); }}>
                      <UserPlus size={15} aria-hidden='true' />
                      Create account
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>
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
        <div className='landing-nav__sheet site-nav__sheet'>
          {MOBILE_NAV_ITEMS.map(item => (
            <Link
              key={item.id}
              to={item.to}
              className={activePanel === item.id ? 'is-active' : undefined}
              onClick={() => handleNavigate(item.id)}
            >
              {item.label}
            </Link>
          ))}
        </div>
      ) : null}
    </header>
  );
}
