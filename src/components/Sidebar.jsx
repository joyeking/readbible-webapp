import React, { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  CalendarDays,
  Columns2,
  HelpCircle,
  House,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Star,
  Timer,
} from 'lucide-react';
import { getLocationLabel } from '../data/catalog.js';
import readBibleLogo from '../assets/read_bible_icon_production.png';

const SIDEBAR_ICONS = {
  home: House,
  read: BookOpen,
  plans: CalendarDays,
  saved: Star,
  notes: NotebookPen,
  prayerList: Timer,
  studyTools: BookMarked,
  compare: Columns2,
  settings: Settings,
  help: HelpCircle,
};

function getSidebarIcon(id) {
  return SIDEBAR_ICONS[id] || BookOpen;
}

// Editorial numbering shared with the landing page's feature cards (01, 02, …).
function navNumber(index) {
  return String(index + 1).padStart(2, '0');
}

export default function Sidebar({
  mainItems,
  settingsItems,
  activePanel,
  expanded,
  sidebarWidth,
  mobileOpen,
  themeMode,
  readerLocation,
  onCloseMobile,
  onAction,
  onSidebarWidth,
}) {
  const [resizingSidebar, setResizingSidebar] = useState(false);

  useEffect(() => {
    if (!resizingSidebar || !expanded) {
      return undefined;
    }

    function handleResizeMove(event) {
      onSidebarWidth(event.clientX);
    }

    function handleResizeStop() {
      setResizingSidebar(false);
    }

    window.addEventListener('mousemove', handleResizeMove);
    window.addEventListener('mouseup', handleResizeStop);
    return () => {
      window.removeEventListener('mousemove', handleResizeMove);
      window.removeEventListener('mouseup', handleResizeStop);
    };
  }, [expanded, onSidebarWidth, resizingSidebar]);

  function renderSettingsPanel() {
    return (
      <div className='sidebar-inline-panel'>
        <div className='sidebar-caption'>Settings</div>
        <div className='sidebar-list-card'>
          <strong>App mode</strong>
          <span>{themeMode === 'dark' ? 'Dark mode enabled' : 'Light mode enabled'}</span>
        </div>
        <div className='sidebar-list-card'>
          <strong>Reader sync</strong>
          <span>The web reader is tracking {getLocationLabel(readerLocation)}.</span>
        </div>
        <div className='sidebar-list-card'>
          <strong>Desktop parity</strong>
          <span>Main page, sidebar flows, and reader interactions are being ported from the current desktop app.</span>
        </div>
      </div>
    );
  }

  function renderPanel(panelId) {
    if (activePanel !== panelId) {
      return null;
    }
    return null;
  }

  return (
    <>
      <div className={`sidebar-backdrop ${mobileOpen ? 'is-open' : ''}`} onClick={onCloseMobile} />
      <div className={`sidebar-shell ${expanded ? '' : 'is-collapsed'} ${mobileOpen ? 'is-mobile-open' : ''}`}>
        <aside className={`sidebar ${expanded ? '' : 'is-collapsed'}`}>
          <div className='sidebar-top-controls'>
            <div className='sidebar-top-row'>
              <button type='button' className='sidebar-brand-btn' onClick={() => onAction('home')}>
                <span className='sidebar-brand-mark'>
                  <img src={readBibleLogo} alt='' />
                </span>
                {expanded ? (
                  <span className='sidebar-brand-copy'>
                    <strong>READ BIBLE</strong>
                    <span>A quiet place in the Word</span>
                  </span>
                ) : null}
              </button>
              <button
                type='button'
                className='sidebar-collapse-main sidebar-collapse-main-top'
                onClick={() => onAction('menu')}
                aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
                title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
              >
                {expanded ? <PanelLeftClose size={18} aria-hidden='true' /> : <PanelLeftOpen size={18} aria-hidden='true' />}
              </button>
            </div>
          </div>

          <div className='sidebar-group'>
            <div className='sidebar-group-header'>
              <span className='sidebar-group-label'>Main menu</span>
            </div>

            {mainItems.map((item, index) => (
              <div key={item.id} className='sidebar-nav-section'>
                <button
                  type='button'
                  className={`sidebar-nav-btn ${activePanel === item.id ? 'active' : ''}`}
                  onClick={() => onAction(item.id)}
                  title={item.label}
                  aria-label={item.label}
                >
                  <span className='sidebar-nav-num' aria-hidden='true'>{navNumber(index)}</span>
                  {React.createElement(getSidebarIcon(item.id), {
                    className: 'sidebar-nav-icon',
                    size: 16,
                    'aria-hidden': true,
                  })}
                  <span>{item.label}</span>
                </button>
                {expanded ? renderPanel(item.id) : null}
              </div>
            ))}
          </div>

          <div className='sidebar-group'>
            <div className='sidebar-group-label'>Settings</div>
            {settingsItems.map((item, index) => (
              <div key={item.id} className='sidebar-nav-section'>
                <button
                  type='button'
                  className={`sidebar-nav-btn ${activePanel === item.id ? 'active' : ''}`}
                  onClick={() => onAction(item.id)}
                  title={item.label}
                  aria-label={item.label}
                >
                  <span className='sidebar-nav-num' aria-hidden='true'>{navNumber(mainItems.length + index)}</span>
                  {React.createElement(getSidebarIcon(item.id), {
                    className: 'sidebar-nav-icon',
                    size: 16,
                    'aria-hidden': true,
                  })}
                  <span>{item.label}</span>
                </button>
                {expanded ? renderPanel(item.id) : null}
              </div>
            ))}
          </div>

          <div className='sidebar-group sidebar-help-zone'>
            <button
              type='button'
              className={`sidebar-nav-btn ${activePanel === 'help' ? 'active' : ''}`}
              onClick={() => onAction('help')}
              title='Help'
              aria-label='Help'
            >
              <span className='sidebar-nav-num' aria-hidden='true'>{navNumber(mainItems.length + settingsItems.length)}</span>
              <HelpCircle className='sidebar-nav-icon' size={16} aria-hidden='true' />
              <span>Help</span>
            </button>
          </div>
        </aside>
        {expanded ? (
          <button
            type='button'
            className='sidebar-resizer'
            aria-label='Resize sidebar'
            aria-valuemin={204}
            aria-valuemax={340}
            aria-valuenow={sidebarWidth}
            onMouseDown={event => {
              event.preventDefault();
              setResizingSidebar(true);
            }}
          />
        ) : null}
      </div>
    </>
  );
}
