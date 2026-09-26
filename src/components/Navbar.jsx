import React from 'react';

export default function Navbar({
  pageLabel,
  dateLabel,
  searchValue,
  onSearchChange,
  onToggleTheme,
  onToggleSidebar,
  themeMode,
}) {
  return (
    <header className='global-navbar'>
      <div className='global-navbar__left'>
        <div className='global-navbar__brand'>
          <span className='global-navbar__title'>ReadBible</span>
          <span className='global-navbar__subtitle'>A quiet place in the Word</span>
        </div>
        <button type='button' className='global-navbar__menu' onClick={onToggleSidebar} aria-label='Toggle navigation'>
          Menu
        </button>
      </div>

      <div className='global-navbar__search'>
        <span className='global-navbar__search-icon'>Search</span>
        <input
          type='text'
          value={searchValue}
          placeholder='Search plans, notes, highlights, or references'
          onChange={event => onSearchChange(event.target.value)}
        />
        {searchValue ? (
          <button type='button' className='global-navbar__clear' onClick={() => onSearchChange('')} aria-label='Clear search'>
            Clear
          </button>
        ) : null}
      </div>

      <div className='global-navbar__right'>
        <div className='global-navbar__meta'>
          <span className='global-navbar__page'>{pageLabel}</span>
          <span className='global-navbar__date'>{dateLabel}</span>
        </div>
        <button type='button' className='global-navbar__pill' onClick={onToggleTheme}>
          {themeMode === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </header>
  );
}
