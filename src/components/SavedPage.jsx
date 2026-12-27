import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { Bookmark, ExternalLink, Grid2X2, Highlighter, RefreshCw } from 'lucide-react';
import { getBookColor, getBookName } from '../data/catalog.js';

function getSavedTime(item) {
  const value = item?.savedAt || item?.updatedAt || item?.createdAt;
  const time = value ? new Date(value).getTime() : 0;
  return Number.isFinite(time) ? time : 0;
}

function formatSavedDate(item) {
  const value = item?.savedAt || item?.updatedAt || item?.createdAt;
  if (!value) {
    return 'Saved earlier';
  }

  try {
    return new Date(value).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch (error) {
    return 'Saved earlier';
  }
}

function getHighlightColorName(color) {
  const hex = String(color || '').toLowerCase();
  const colorNames = {
    '#800020': 'Burgundy',
    '#a54201': 'Orange',
    '#d9a741': 'Yellow',
    '#837627': 'Olive',
    '#063921': 'Green',
    '#084734': 'Green',
    '#cef17b': 'Green',
    '#5ddc62': 'Green',
    '#d7263d': 'Red',
    '#ed254e': 'Red',
    '#2092e9': 'Blue',
    '#ff7420': 'Orange',
    '#81c028': 'Green',
    '#d2ff28': 'Yellow',
    '#8a4b35': 'Brown',
    '#a66a2c': 'Amber',
    '#b9a15d': 'Gold',
    '#6f7f45': 'Olive',
    '#2f6b58': 'Teal',
    '#7aa88a': 'Sage',
    '#9bbf8a': 'Sage',
    '#b65d5a': 'Red',
    '#c77d66': 'Coral',
    '#4c8fa8': 'Blue',
    '#d08a45': 'Orange',
    '#8da85a': 'Olive',
    '#c9bd72': 'Gold',
  };

  return colorNames[hex] || 'Custom';
}

function getReadableTextColor(backgroundHex) {
  const hex = String(backgroundHex || '').replace('#', '');
  if (hex.length !== 6) {
    return 'var(--chrome-strong)';
  }

  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  return luminance > 0.58 ? '#111111' : '#fff8ea';
}

function sortSavedItems(items, sortMode) {
  const nextItems = [...items];
  if (sortMode === 'oldest') {
    return nextItems.sort((a, b) => getSavedTime(a) - getSavedTime(b));
  }
  if (sortMode === 'reference') {
    return nextItems.sort((a, b) => String(a.label || '').localeCompare(String(b.label || '')));
  }
  return nextItems.sort((a, b) => getSavedTime(b) - getSavedTime(a));
}

const PHONE_LAYOUT = '(max-width: 720px)';

function subscribeToPhoneLayout(onChange) {
  const query = window.matchMedia(PHONE_LAYOUT);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function getPhoneLayout() {
  return window.matchMedia(PHONE_LAYOUT).matches;
}

export default function SavedPage({ savedCollections, onOpenLocation, onSync, syncStatus, syncing = false, signedIn = false }) {
  const { bookmarkItems, highlightItems } = savedCollections;
  const totalSaved = bookmarkItems.length + highlightItems.length;
  const [activeTab, setActiveTab] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortMode, setSortMode] = useState('newest');
  const [denseView, setDenseView] = useState(true);
  const isPhone = useSyncExternalStore(subscribeToPhoneLayout, getPhoneLayout, () => false);

  const visibleType = isPhone ? 'all' : activeTab === 'all' ? typeFilter : activeTab;
  const visibleSort = isPhone ? 'newest' : sortMode;
  const visibleBookmarks = useMemo(
    () => (visibleType === 'all' || visibleType === 'bookmarks' ? sortSavedItems(bookmarkItems, visibleSort) : []),
    [bookmarkItems, visibleSort, visibleType],
  );
  const visibleHighlights = useMemo(
    () => (visibleType === 'all' || visibleType === 'highlights' ? sortSavedItems(highlightItems, visibleSort) : []),
    [highlightItems, visibleSort, visibleType],
  );

  function handleTabChange(nextTab) {
    setActiveTab(nextTab);
    if (nextTab !== 'all') {
      setTypeFilter('all');
    }
  }

  function renderGroup(title, subtitle, items, emptyLabel, kind, Icon) {
    return (
      <section className={`saved-group saved-group-${kind}`}>
        <div className='saved-header'>
          <div className='saved-heading-main'>
            <span className='saved-heading-icon' aria-hidden='true'>
              <Icon size={18} />
            </span>
            <div>
              <h2>{title}</h2>
              <p>{subtitle}</p>
            </div>
          </div>
          <span className='saved-count-pill'>{items.length}</span>
        </div>

        <div className='saved-grid'>
          {items.length ? (
            items.map(item => {
              const bookValue = item.bookValue || item.book || '';
              const cardColor = kind === 'highlights' ? item.color : getBookColor(bookValue);
              return (
                <article
                  key={item.key}
                  className={`saved-card saved-card-${kind}`}
                  style={{
                    '--saved-accent': cardColor || 'var(--chrome-accent)',
                    '--saved-contrast': getReadableTextColor(cardColor),
                    '--book-color': kind === 'highlights' ? undefined : cardColor,
                  }}
                >
                  <div className='saved-card-topline'>
                    <span className='saved-type-chip'>
                      <Icon size={12} aria-hidden='true' />
                      {kind === 'highlights' ? 'Highlight' : 'Bookmark'}
                    </span>
                    {kind === 'highlights' ? (
                      <span className='saved-highlight-color'>
                        <span className='saved-color' style={{ background: item.color }} aria-hidden='true' />
                        {getHighlightColorName(item.color)}
                      </span>
                    ) : (
                      <span className='saved-book-color'>
                        <span className='saved-color' style={{ background: cardColor }} aria-hidden='true' />
                        {getBookName(bookValue)}
                      </span>
                    )}
                  </div>
                  <div className='saved-card-title'>{item.label}</div>
                  <p className='saved-card-subtitle'>{item.preview || 'Open this saved verse in the reader.'}</p>
                  <div className='saved-card-actions'>
                    <span className='saved-card-date'>{formatSavedDate(item)}</span>
                    <button type='button' className='saved-open-btn' onClick={() => onOpenLocation(item, { newTab: true })}>
                      <ExternalLink size={12} aria-hidden='true' />
                      Open
                    </button>
                  </div>
                </article>
              );
            })
          ) : (
            <div className='saved-empty'>
              <Icon size={22} aria-hidden='true' />
              <strong>{emptyLabel}</strong>
              <span>Use the reader toolbar on a selected verse to save one here.</span>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className={`saved-page ${denseView ? 'saved-page-dense' : 'saved-page-roomy'}`}>
      <header className='saved-page-hero'>
        <div className='saved-page-hero-copy'>
          <span className='saved-heading-icon is-large' aria-hidden='true'>
            <Bookmark size={18} />
          </span>
          <div>
            <div className='page-eyebrow'>Saved Scripture</div>
            <h1>Bookmarks and Highlights</h1>
            <p>Keep important verses easy to return to without pulling focus away from reading.</p>
          </div>
        </div>
        <div className='saved-hero-actions'>
          <button
            type='button'
            className='saved-sync-btn'
            onClick={onSync}
            disabled={!signedIn || syncing}
            title={signedIn ? 'Sync saved items with your account' : 'Sign in to sync saved items'}
          >
            <RefreshCw size={14} className={syncing ? 'is-spinning' : ''} aria-hidden='true' />
            {syncing ? 'Syncing…' : 'Sync now'}
          </button>
          <div className='saved-hero-stat'>
            <strong>{totalSaved}</strong>
            <span>saved items</span>
            {isPhone && <span className='saved-phone-order'>Newest first</span>}
          </div>
        </div>
      </header>

      <div role='status' hidden={!signedIn || !syncStatus}>{signedIn ? syncStatus : ''}</div>
      {!isPhone && (
        <div className='saved-filter-bar' aria-label='Saved item filters'>
          <div className='saved-tabs' role='tablist' aria-label='Saved item type'>
            {[
              ['all', 'All'],
              ['highlights', 'Highlights'],
              ['bookmarks', 'Bookmarks'],
            ].map(([id, label]) => (
              <button
                key={id}
                type='button'
                className={`saved-tab ${activeTab === id ? 'is-active' : ''}`}
                onClick={() => handleTabChange(id)}
                role='tab'
                aria-selected={activeTab === id}
              >
                {label}
              </button>
            ))}
          </div>

          <div className='saved-filter-controls'>
            <label className='saved-filter-select'>
              <span>Type</span>
              <select value={typeFilter} onChange={event => setTypeFilter(event.target.value)} disabled={activeTab !== 'all'}>
                <option value='all'>All Types</option>
                <option value='highlights'>Highlights</option>
                <option value='bookmarks'>Bookmarks</option>
              </select>
            </label>
            <label className='saved-filter-select'>
              <span>Sort</span>
              <select value={sortMode} onChange={event => setSortMode(event.target.value)}>
                <option value='newest'>Newest First</option>
                <option value='oldest'>Oldest First</option>
                <option value='reference'>Reference</option>
              </select>
            </label>
            <button
              type='button'
              className={`saved-view-btn ${denseView ? 'is-active' : ''}`}
              onClick={() => setDenseView(value => !value)}
              aria-pressed={denseView}
              aria-label='Toggle compact card view'
              title='Toggle compact card view'
            >
              <Grid2X2 size={14} aria-hidden='true' />
            </button>
          </div>
        </div>
      )}

      <div className={`saved-groups${visibleType === 'all' ? ' is-paired' : ''}`}>
        {visibleType === 'all' || visibleType === 'highlights'
          ? renderGroup('Highlights', 'Highlighted verses across your reading.', visibleHighlights, 'No highlights saved yet.', 'highlights', Highlighter)
          : null}
        {visibleType === 'all' || visibleType === 'bookmarks'
          ? renderGroup('Bookmarks', 'Saved verses you marked for later.', visibleBookmarks, 'No bookmarks saved yet.', 'bookmarks', Bookmark)
          : null}
      </div>
    </div>
  );
}
