import React, { useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { appPaths } from '../routes/paths';
import readBibleLogo from '../assets/read_bible_icon_production.png';

/**
 * The landing page navigation, shared with every page of the web app so the
 * brand bar, links and actions read identically across the whole website.
 */
const NAV_LINKS = [
  { id: 'bible', label: 'Bible', to: appPaths.bible, action: 'read' },
  { id: 'plans', label: 'Plans', to: appPaths.plans, action: 'plans' },
  { id: 'explore', label: 'Explore', to: appPaths.studyTools, action: 'studyTools' },
  { id: 'notes', label: 'Notes', to: appPaths.notes, action: 'notes' },
  { id: 'saved', label: 'Saved', to: appPaths.bookmarks, action: 'saved' },
  { id: 'prayer', label: 'Prayer', to: appPaths.prayer, action: 'prayerList' },
  { id: 'compare', label: 'Compare', to: appPaths.compare, action: 'compare' },
  { id: 'settings', label: 'Settings', to: appPaths.settings, action: 'settings' },
  { id: 'help', label: 'Help', to: appPaths.help, action: 'help' },
];

// The phone menu mirrors the numbered desktop sidebar so navigation reads
// identically on every screen size.
const MOBILE_NAV_ITEMS = [
  { id: 'home', label: 'Home', to: appPaths.home },
  { id: 'read', label: 'Read', to: appPaths.bible },
  { id: 'plans', label: 'Reading Plans', to: appPaths.plans },
  { id: 'saved', label: 'Bookmarks / Highlights', to: appPaths.bookmarks },
  { id: 'notes', label: 'Notes', to: appPaths.notes },
  { id: 'prayerList', label: 'Prayer List', to: appPaths.prayer },
  { id: 'studyTools', label: 'Study Tools', to: appPaths.studyTools },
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
  const [hidden, setHidden] = useState(false);

  // On the phone the nav gives way to the text while reading: it slides away
  // on scroll-down and returns on scroll-up. Capture listens on the reader's
  // own scroll container as well as the window.
  useEffect(() => {
    let last = 0;
    function onScroll(event) {
      // In split view there are two scrollable panes. Follow whichever pane
      // is actually scrolling so the nav returns on scroll-up in either one.
      const panes = Array.from(document.querySelectorAll('.reader-verse-list, .reader-split-verse-list'))
        .filter(node => node.scrollHeight > node.clientHeight + 8);
      let current = window.scrollY;
      if (event?.target && panes.includes(event.target)) {
        current = event.target.scrollTop;
      } else if (panes.length) {
        current = Math.max(...panes.map(node => node.scrollTop));
      }
      if (current < 24) {
        setHidden(false);
      } else if (current > last + 4) {
        setHidden(true);
      } else if (current < last - 4) {
        setHidden(false);
      }
      last = current;
    }
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, []);

  function handleNavigate(action) {
    setMenuOpen(false);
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
          <button type='button' className='landing-btn landing-btn--ghost' onClick={onOpenSignIn}>
            {accountLabel}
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
        <div className='landing-nav__sheet site-nav__sheet'>
          {MOBILE_NAV_ITEMS.map((item, index) => (
            <Link
              key={item.id}
              to={item.to}
              className={activePanel === item.id ? 'is-active' : undefined}
              onClick={() => handleNavigate(item.id)}
            >
              <span className='site-nav__num' aria-hidden='true'>{String(index + 1).padStart(2, '0')}</span>
              {item.label}
            </Link>
          ))}
        </div>
      ) : null}
    </header>
  );
}
