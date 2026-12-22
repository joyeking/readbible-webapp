import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { createPortal } from 'react-dom';
import type { BibleBook, BibleVersion, ReaderTab, Verse } from '../../types/bible';
import { Check, ChevronDown, Menu, Minus, MoreHorizontal, Palette, Plus, Search, Type, Volume2, VolumeX, X } from 'lucide-react';
import { PhoneLocationTrigger, ReaderLocationPicker } from './ReaderLocationPicker';
import { sortVersionsForMenu, isVersionAvailable, getVersionHint } from '../../data/catalog.js';

interface FontChoice {
  id: string;
  label: string;
  family: string;
}

interface ReaderThemeChoice {
  id: string;
  name: string;
  description?: string;
  background: string;
  text: string;
}

interface BibleSearchResult extends Verse {
  bookName: string;
  version: string;
  score: number;
}

interface SelectMenuOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
  pinned?: boolean;
}

interface SelectMenuGroup {
  label: string;
  values: string[];
  className?: string;
}

interface SelectMenuProps {
  id: 'book' | 'chapter' | 'version';
  label: string;
  className: string;
  valueClass?: string;
  open: boolean;
  options: SelectMenuOption[];
  activeValue?: string;
  disabled?: boolean;
  searchable?: boolean;
  pinnedValues?: string[];
  groups?: SelectMenuGroup[];
  gridColumns?: number;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (value: string) => void;
  renderValue?: () => ReactNode;
}

function SelectMenu({
  id,
  label,
  className,
  valueClass,
  open,
  options,
  activeValue,
  disabled,
  searchable,
  pinnedValues = [],
  groups = [],
  gridColumns,
  onToggle,
  onClose,
  onSelect,
  renderValue,
}: SelectMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open) {
      setQuery('');
      setCollapsedGroups({});
    }
  }, [open]);

  // Open the menu already scrolled to the current selection (the book being
  // read, the current chapter, the active translation) instead of the top.
  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const frame = requestAnimationFrame(() => {
      const option = menuRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
      option?.scrollIntoView({ block: 'center' });
      if (id === 'chapter' || id === 'book') option?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, activeValue, id]);

  function restoreMenuFocus() {
    if ((id === 'chapter' || id === 'book') && menuRef.current?.contains(document.activeElement)) {
      menuRef.current.querySelector<HTMLButtonElement>('.reader-custom-menu__trigger')?.focus({ preventScroll: true });
    }
  }

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handlePointerDown(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        restoreMenuFocus();
        onClose();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && searchable) {
      const frame = requestAnimationFrame(() => searchRef.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [open, searchable]);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredOptions = normalizedQuery
    ? options.filter(option => option.label.toLowerCase().includes(normalizedQuery) || option.value.toLowerCase().includes(normalizedQuery))
    : options;

  const pinnedOptions = filteredOptions.filter(option => pinnedValues.includes(option.value) || option.pinned);
  const otherOptions = filteredOptions.filter(option => !(pinnedValues.includes(option.value) || option.pinned));
  const showPinned = pinnedOptions.length > 0 && !normalizedQuery;
  const hasGroups = groups.length > 0;

  function renderOption(option: SelectMenuOption) {
    return (
      <button
        key={option.value}
        type='button'
        role='option'
        aria-selected={option.value === activeValue}
        className={`reader-custom-menu__option ${gridColumns ? `reader-custom-menu__option-grid is-grid-${gridColumns}` : ''} ${
          option.value === activeValue ? 'is-active' : ''
        }`}
        disabled={option.disabled}
        onClick={() => {
          onSelect(option.value);
          restoreMenuFocus();
          onClose();
        }}
      >
        <span className='reader-custom-menu__option-label'>{option.label}</span>
        {option.hint && !gridColumns ? <span className='reader-custom-menu__option-hint'>{option.hint}</span> : null}
        {option.value === activeValue ? (
          <Check size={14} className='reader-custom-menu__option-check' aria-hidden='true' />
        ) : null}
      </button>
    );
  }

  function renderGroupedOptions() {
    return groups.map(group => {
      const groupOptions = filteredOptions.filter(option => group.values.includes(option.value));
      if (!groupOptions.length) {
        return null;
      }
      const collapsed = Boolean(collapsedGroups[group.label]);
      return (
        <div key={group.label} className={`reader-custom-menu__group ${group.className || ''}`}>
          <button
            type='button'
            className='reader-custom-menu__group-label reader-custom-menu__group-toggle'
            aria-expanded={!collapsed}
            onClick={() => setCollapsedGroups(prev => ({ ...prev, [group.label]: !prev[group.label] }))}
          >
            <span>{group.label}</span>
            <ChevronDown
              size={13}
              className={`reader-custom-menu__group-caret ${collapsed ? 'is-collapsed' : ''}`}
              aria-hidden='true'
            />
          </button>
          {collapsed ? null : groupOptions.map(renderOption)}
        </div>
      );
    });
  }

  return (
    <div ref={menuRef} className={`reader-select reader-custom-menu ${className}`}>
      <button
        type='button'
        className='reader-custom-menu__trigger'
        onClick={onToggle}
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup='listbox'
        title={label}
      >
        <span className='reader-custom-menu__label'>{label}</span>
        {renderValue ? renderValue() : <span className={valueClass || 'reader-control-value'}>{activeValue}</span>}
        <ChevronDown size={13} className='reader-custom-menu__caret' aria-hidden='true' />
      </button>
      {open ? (
        <div className='reader-custom-menu__panel' role='listbox' aria-label={label}>
          <div className='reader-custom-menu__panel-title'>{label}</div>
          {searchable ? (
            <label className='reader-custom-menu__search'>
              <Search size={14} aria-hidden='true' />
              <input
                ref={searchRef}
                type='text'
                value={query}
                placeholder='Search translations'
                aria-label={`Search ${label}`}
                onChange={event => setQuery(event.target.value)}
              />
              {query ? (
                <button
                  type='button'
                  className='reader-custom-menu__search-clear'
                  aria-label='Clear search'
                  title='Clear search'
                  onClick={() => setQuery('')}
                >
                  <X size={13} aria-hidden='true' />
                </button>
              ) : null}
            </label>
          ) : null}
          <div className={`reader-custom-menu__list ${gridColumns ? 'reader-custom-menu__list-grid' : ''}`}>
            {filteredOptions.length ? (
              hasGroups ? (
                renderGroupedOptions()
              ) : (
                <>
                  {showPinned ? (
                    <>
                      <div className='reader-custom-menu__group-label'>Favorites</div>
                      {pinnedOptions.map(renderOption)}
                      <div className='reader-custom-menu__group-label'>All translations</div>
                    </>
                  ) : null}
                  {otherOptions.map(renderOption)}
                </>
              )
            ) : (
              <div className='reader-custom-menu__empty'>No options match</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

type LocationMenu = 'book' | 'chapter' | 'version' | null;

interface ReaderNavigationProps {
  activeTab: ReaderTab;
  newTabId?: string | null;
  versions: BibleVersion[];
  books: BibleBook[];
  verses: Verse[];
  chapterOptions: number[];
  audioPlaying: boolean;
  searchText: string;
  bibleSearchResults?: BibleSearchResult[];
  bibleSearchLoading?: boolean;
  bibleSearchError?: string;
  globalSearch?: string;
  fontSize: number;
  fontFamily: string;
  fontChoices: FontChoice[];
  readerTheme: string;
  readerThemes: ReaderThemeChoice[];
  onUpdateLocation: (updates: Partial<ReaderTab>) => void;
  onSelectVerse: (verse: number) => void;
  onToggleAudio: () => void;
  onSearchText: (value: string) => void;
  onOpenSearchResult?: (result: BibleSearchResult) => void;
  onGlobalSearchChange?: (value: string) => void;
  onFontSize: (value: number) => void;
  onFontFamily: (value: string) => void;
  onReaderTheme: (value: string) => void;
  onToggleSidebar?: () => void;
  onToggleMore?: () => void;
  moreOpen?: boolean;
}

export interface ReaderLocationSelectsProps {
  books: BibleBook[];
  versions: BibleVersion[];
  activeTab: ReaderTab;
  activeBook?: BibleBook;
  activeVersion?: BibleVersion;
  chapterOptions: number[];
  openMenu: LocationMenu;
  setOpenMenu: Dispatch<SetStateAction<LocationMenu>>;
  onUpdateLocation: (updates: Partial<ReaderTab>) => void;
}

/**
 * The reader's own Book / Chapter / Translation navigation. Exported so the
 * landing page and every other section can use these exact controls rather
 * than a second, lookalike design.
 */
export function ReaderLocationSelects({
  books,
  versions,
  activeTab,
  activeBook,
  activeVersion,
  chapterOptions,
  openMenu,
  setOpenMenu,
  onUpdateLocation,
}: ReaderLocationSelectsProps) {

  // Active translation first, then the working ones, unavailable ones last.
  const versionOptions = useMemo(() => {
    const options = sortVersionsForMenu(versions).map(version => ({
      value: version.value,
      label: version.name,
      hint: getVersionHint(version),
      disabled: !isVersionAvailable(version),
    }));
    const activeIndex = options.findIndex(option => option.value === activeTab.version);
    if (activeIndex > 0) {
      const [active] = options.splice(activeIndex, 1);
      options.unshift(active);
    }
    return options;
  }, [versions, activeTab.version]);
  const availableVersionValues = versionOptions.filter(option => !option.disabled).map(option => option.value);
  const unavailableVersionValues = versionOptions.filter(option => option.disabled).map(option => option.value);

  return (
    <div className='reader-toolbar__group reader-location-group'>
      <SelectMenu
        id='book'
        label='Book'
        className='reader-jump-select'
        open={openMenu === 'book'}
        options={books.map(book => ({ value: book.value, label: book.name, hint: book.total + ' chapters' }))}
        activeValue={activeBook?.value || activeTab.bookValue}
        renderValue={() => <span className='reader-control-value'>{activeBook?.name || activeTab.bookValue}</span>}
        groups={[
          { label: 'Old Testament', className: 'is-old', values: books.filter(book => book.type === 'old').map(book => book.value) },
          { label: 'New Testament', className: 'is-new', values: books.filter(book => book.type === 'new').map(book => book.value) },
        ]}
        onToggle={() => setOpenMenu(prev => (prev === 'book' ? null : 'book'))}
        onClose={() => setOpenMenu(prev => (prev === 'book' ? null : prev))}
        onSelect={value => onUpdateLocation({ bookValue: value, chapter: 1, verse: 1 })}
      />

      <SelectMenu
        id='chapter'
        label='Chapter'
        className='reader-chapter-select'
        open={openMenu === 'chapter'}
        options={chapterOptions.map(chapter => ({ value: String(chapter), label: String(chapter) }))}
        activeValue={String(activeTab.chapter)}
        gridColumns={4}
        onToggle={() => setOpenMenu(prev => (prev === 'chapter' ? null : 'chapter'))}
        onClose={() => setOpenMenu(prev => (prev === 'chapter' ? null : prev))}
        onSelect={value => onUpdateLocation({ chapter: parseInt(value, 10), verse: 1 })}
      />

      <SelectMenu
        id='version'
        label='Translation'
        className='reader-version-select'
        open={openMenu === 'version'}
        options={versionOptions}
        groups={[
          { label: 'Available translations', values: availableVersionValues },
          { label: 'Not available', values: unavailableVersionValues },
        ]}
        activeValue={activeVersion?.value || activeTab.version}
        renderValue={() => (
          <span className='reader-version-abbr' aria-hidden='true'>
            {(activeVersion?.value || activeTab.version).toUpperCase()}
          </span>
        )}
        onToggle={() => setOpenMenu(prev => (prev === 'version' ? null : 'version'))}
        onClose={() => setOpenMenu(prev => (prev === 'version' ? null : prev))}
        onSelect={value => onUpdateLocation({ version: value, verse: 1 })}
      />
    </div>
  );
}

export function ReaderNavigation({
  activeTab,
  newTabId,
  versions,
  books,
  chapterOptions,
  audioPlaying,
  searchText,
  bibleSearchResults = [],
  bibleSearchLoading = false,
  bibleSearchError = '',
  globalSearch,
  fontSize,
  fontFamily,
  fontChoices,
  readerTheme,
  readerThemes,
  onUpdateLocation,
  onSelectVerse,
  onToggleAudio,
  onSearchText,
  onOpenSearchResult,
  onGlobalSearchChange,
  onFontSize,
  onFontFamily,
  onReaderTheme,
  onToggleSidebar,
  onToggleMore,
  moreOpen = false,
}: ReaderNavigationProps) {
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchRect, setSearchRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const [openMenu, setOpenMenu] = useState<LocationMenu>(null);
  const [locationPickerStep, setLocationPickerStep] = useState<'book' | 'chapter' | null>(null);
  const [phoneVersionOpen, setPhoneVersionOpen] = useState(false);
  const themePickerRef = useRef<HTMLDivElement | null>(null);
  const searchWrapRef = useRef<HTMLLabelElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchValue = onGlobalSearchChange ? globalSearch || '' : searchText;
  const handleSearchChange = onGlobalSearchChange || onSearchText;
  const activeVersion = versions.find(version => version.value === activeTab.version) || versions[0];
  const activeBook = books.find(book => book.value === activeTab.bookValue) || books[0];
  const activeTheme = readerThemes.find(theme => theme.id === readerTheme) || readerThemes[0];
  const currentVersionValue = activeVersion?.value || activeTab.version;

  useEffect(() => {
    if (!newTabId) return;
    if (window.matchMedia('(max-width: 720px)').matches) {
      setLocationPickerStep('book');
    } else {
      setOpenMenu('book');
    }
  }, [newTabId]);
  // Active translation first, available ones next, unavailable ones last.
  const phoneVersionOptions = useMemo(() => {
    const rank = (option: { value: string; disabled: boolean }) => (option.value === currentVersionValue ? 0 : option.disabled ? 2 : 1);
    return sortVersionsForMenu(versions)
      .map(version => ({
        value: version.value,
        label: version.name,
        hint: getVersionHint(version),
        disabled: !isVersionAvailable(version),
      }))
      .sort((a, b) => rank(a) - rank(b));
  }, [versions, currentVersionValue]);
  const decreaseFontSize = () => onFontSize(Math.max(15, Number(fontSize || 19) - 2));
  const increaseFontSize = () => onFontSize(Math.min(30, Number(fontSize || 19) + 2));
  const searchQuery = searchValue.trim().toLowerCase();
  const verseSuggestions = useMemo(
    () =>
      searchQuery
        ? bibleSearchResults.map(verse => ({ verse, score: verse.score }))
        : [],
    [bibleSearchResults, searchQuery],
  );
  const bookSuggestions = useMemo(
    () =>
      searchQuery
        ? books
            .filter(book => book.name.toLowerCase().includes(searchQuery) || book.value.toLowerCase().includes(searchQuery))
            .slice(0, 5)
        : [],
    [books, searchQuery],
  );
  const versionSuggestions = useMemo(
    () =>
      searchQuery
        ? versions
            .filter(version => version.name.toLowerCase().includes(searchQuery) || version.value.toLowerCase().includes(searchQuery))
            .slice(0, 3)
        : [],
    [searchQuery, versions],
  );

  useEffect(() => {
    if (!searchFocused) {
      return undefined;
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      // The results dropdown is portaled to <body>, outside the search box.
      // Clicks inside it must not close it first, or the click never lands.
      if (target instanceof Element && target.closest('.reader-search-dropdown')) {
        return;
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSearchFocused(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSearchFocused(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [searchFocused]);

  useEffect(() => {
    if (!searchFocused || !searchQuery) {
      setSearchRect(null);
      return undefined;
    }
    function update() {
      const node = searchWrapRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const width = Math.min(430, window.innerWidth - 24);
      setSearchRect({
        top: rect.bottom + 8,
        left: Math.max(12, rect.right - width),
        width,
      });
    }
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [searchFocused, searchQuery]);

  useEffect(() => {
    if (!themePickerOpen) {
      return undefined;
    }

    function handlePointerDown(event: PointerEvent) {
      if (!themePickerRef.current?.contains(event.target as Node)) {
        setThemePickerOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setThemePickerOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [themePickerOpen]);

  return (
    <nav className='reader-toolbar' aria-label='Bible reading controls'>
      <button
        type='button'
        className='reader-mobile-menu has-tooltip'
        onClick={onToggleSidebar}
        aria-label='Open navigation'
        title='Open navigation'
        data-tooltip='Open navigation'
      >
        <Menu size={18} aria-hidden='true' />
      </button>

      <ReaderLocationSelects
        books={books}
        versions={versions}
        activeTab={activeTab}
        activeBook={activeBook}
        activeVersion={activeVersion}
        chapterOptions={chapterOptions}
        openMenu={openMenu}
        setOpenMenu={setOpenMenu}
        onUpdateLocation={onUpdateLocation}
      />

      <PhoneLocationTrigger
        book={activeBook}
        chapter={activeTab.chapter}
        onClick={() => setLocationPickerStep('book')}
      />

      {/* Phone: translation lives in the nav bar, beside the book/chapter pill. */}
      <div className='reader-phone-version'>
        <SelectMenu
          id='version'
          label='Translation'
          className='reader-phone-version-select'
          open={phoneVersionOpen}
          options={phoneVersionOptions}
          activeValue={currentVersionValue}
          renderValue={() => (
            <span className='reader-version-abbr' aria-hidden='true'>
              {(activeVersion?.value || activeTab.version).toUpperCase()}
            </span>
          )}
          onToggle={() => setPhoneVersionOpen(open => !open)}
          onClose={() => setPhoneVersionOpen(false)}
          onSelect={value => onUpdateLocation({ version: value, verse: 1 })}
        />
      </div>

      <div className='reader-toolbar__group reader-nav-tools'>
        <button
          type='button'
          className={`reader-mobile-top-more-btn reader-icon-tool has-tooltip ${moreOpen ? 'is-active' : ''}`}
          onClick={onToggleMore}
          aria-label='More reader controls'
          aria-expanded={moreOpen}
          title='More reader controls'
          data-tooltip='More reader controls'
        >
          <MoreHorizontal size={18} aria-hidden='true' />
        </button>

        <div className='reader-font-tools' aria-label='Reader font controls'>
          <button
            type='button'
            className='reader-font-size-btn has-tooltip'
            onClick={decreaseFontSize}
            aria-label='Decrease reader font size'
            title='Decrease font size'
            data-tooltip='Decrease font size'
            disabled={fontSize <= 15}
          >
            <Minus size={14} aria-hidden='true' />
          </button>

          <label className='reader-font-select' title='Reader font'>
            <Type size={16} aria-hidden='true' />
            <select value={fontFamily} onChange={event => onFontFamily(event.target.value)} aria-label='Reader font'>
              {fontChoices.map(choice => (
                <option key={choice.id} value={choice.family}>
                  {choice.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type='button'
            className='reader-font-size-btn has-tooltip'
            onClick={increaseFontSize}
            aria-label='Increase reader font size'
            title='Increase font size'
            data-tooltip='Increase font size'
            disabled={fontSize >= 30}
          >
            <Plus size={14} aria-hidden='true' />
          </button>
        </div>

        <div className='reader-theme-picker' ref={themePickerRef}>
          <button
            type='button'
            className='reader-theme-trigger has-tooltip'
            onClick={() => setThemePickerOpen(open => !open)}
            aria-label='Reader theme'
            aria-expanded={themePickerOpen}
            title={activeTheme.name}
            data-tooltip={activeTheme.name}
          >
            <Palette size={16} aria-hidden='true' />
            <span>Theme</span>
            <ChevronDown size={14} aria-hidden='true' />
          </button>
          {themePickerOpen ? (
            <div className='reader-theme-menu' aria-label='Reader theme colors'>
              <div className='reader-theme-menu-header'>
                <strong>Reading Theme</strong>
                <button type='button' onClick={() => setThemePickerOpen(false)} aria-label='Close reader theme menu' title='Close'>
                  <X size={16} aria-hidden='true' />
                </button>
              </div>
              <div className='reader-theme-list'>
                {readerThemes.map(theme => (
                  <button
                    key={theme.id}
                    type='button'
                    className={`reader-theme-card ${theme.id === activeTheme.id ? 'is-active' : ''}`}
                    onClick={() => {
                      onReaderTheme(theme.id);
                      setThemePickerOpen(false);
                    }}
                    title={theme.name}
                    aria-label={theme.name}
                  >
                    <span className='reader-theme-card-preview' style={{ background: theme.background, color: theme.text }} aria-hidden='true'>
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className='reader-theme-card-copy'>
                      <strong>{theme.name}</strong>
                      <small>{theme.description || 'Reader color theme'}</small>
                    </span>
                    <span className='reader-theme-card-check' aria-hidden='true'>
                      {theme.id === activeTheme.id ? <Check size={15} /> : null}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <button
          type='button'
          className='reader-audio-btn reader-icon-tool has-tooltip'
          onClick={onToggleAudio}
          aria-label={audioPlaying ? 'Stop audio' : 'Read aloud'}
          title={audioPlaying ? 'Stop audio' : 'Read aloud'}
          data-tooltip={audioPlaying ? 'Stop audio' : 'Read aloud'}
        >
          {audioPlaying ? <VolumeX size={18} aria-hidden='true' /> : <Volume2 size={18} aria-hidden='true' />}
          <span>{audioPlaying ? 'Stop' : 'Read'}</span>
        </button>

        <label
          ref={searchWrapRef}
          className='reader-search'
          title='Search'
          onClick={event => {
            const target = event.target as HTMLElement | null;
            if (target === searchWrapRef.current || target?.closest?.('.reader-search svg')) {
              searchInputRef.current?.focus();
            }
          }}
          onFocusCapture={() => setSearchFocused(true)}
          onBlurCapture={() => {
            window.setTimeout(() => setSearchFocused(false), 180);
          }}
        >
          <span>Search</span>
          <Search size={15} aria-hidden='true' />
          <input
            ref={searchInputRef}
            type='text'
            value={searchValue}
            placeholder='Search'
            onFocus={() => setSearchFocused(true)}
            onChange={event => handleSearchChange(event.target.value)}
          />
          {searchFocused && searchQuery && searchRect ? createPortal((
            <div
              className='reader-search-dropdown reader-search-dropdown--portal'
              role='listbox'
              aria-label='Reader search suggestions'
              style={{
                position: 'fixed',
                top: searchRect.top,
                left: searchRect.left,
                width: searchRect.width,
                zIndex: 9999,
                borderRadius: 10,
                boxShadow: '0 20px 48px rgba(0, 0, 0, 0.32)',
              }}
            >
              <div className='reader-search-dropdown-header'>
                <strong>Search Bible</strong>
                <span>
                  {bibleSearchLoading
                    ? 'Searching...'
                    : bibleSearchError
                      ? 'Search unavailable'
                      : verseSuggestions.length
                        ? `${verseSuggestions.length} matches`
                        : 'No matches yet'}
                </span>
              </div>
              {bibleSearchError ? <div className='reader-search-empty'>{bibleSearchError}</div> : null}
              {verseSuggestions.length ? (
                <div className='reader-search-section-label'>Bible-wide verse matches</div>
              ) : null}
              {verseSuggestions.map(({ verse }) => (
                <button
                  key={`verse-${verse.book || activeTab.bookValue}-${verse.chapter || activeTab.chapter}-${verse.verse}`}
                  type='button'
                  className='reader-search-suggestion reader-search-verse-result'
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => {
                    onSearchText(searchValue);
                    if (onOpenSearchResult && 'book' in verse && verse.book) {
                      onOpenSearchResult(verse as BibleSearchResult);
                    } else {
                      onSelectVerse(verse.verse);
                    }
                    setSearchFocused(false);
                  }}
                >
                  <strong>{verse.content}</strong>
                  <span>{'bookName' in verse ? verse.bookName : activeBook.name} {verse.chapter || activeTab.chapter}:{verse.verse}</span>
                </button>
              ))}
              {bookSuggestions.length || versionSuggestions.length ? (
                <div className='reader-search-section-label'>Jump suggestions</div>
              ) : null}
              {bookSuggestions.map(book => (
                <button
                  key={`book-${book.value}`}
                  type='button'
                  className='reader-search-suggestion'
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => {
                    onUpdateLocation({ bookValue: book.value, chapter: 1, verse: 1 });
                    onSearchText('');
                    setSearchFocused(false);
                  }}
                >
                  <strong>{book.name}</strong>
                  <span>{book.total} chapters</span>
                </button>
              ))}
              {versionSuggestions.map(version => (
                <button
                  key={`version-${version.value}`}
                  type='button'
                  className='reader-search-suggestion'
                  disabled={!isVersionAvailable(version)}
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => {
                    onUpdateLocation({ version: version.value, verse: 1 });
                    onSearchText('');
                    setSearchFocused(false);
                  }}
                >
                  <strong>{version.value.toUpperCase()}</strong>
                  <span>{version.name}{isVersionAvailable(version) ? '' : ' not installed'}</span>
                </button>
              ))}
            </div>
          ), document.body) : null}
        </label>
      </div>

      <ReaderLocationPicker
        open={locationPickerStep !== null}
        initialStep={locationPickerStep ?? 'book'}
        books={books}
        versions={versions}
        activeBook={activeBook}
        activeChapter={activeTab.chapter}
        activeVersion={activeVersion}
        onClose={() => setLocationPickerStep(null)}
        onUpdateLocation={onUpdateLocation}
      />
    </nav>
  );
}
