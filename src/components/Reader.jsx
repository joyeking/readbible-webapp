import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Heart,
  Lock,
  LockOpen,
  Minus,
  Moon,
  MoreHorizontal,
  Palette,
  Plus,
  Settings,
  Share2,
  StickyNote,
  Sun,
  Type,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { createLocationKey, sortVersionsForMenu } from '../data/catalog.js';
import { loadHighlightColors, recordCustomHighlightColor, recordHighlightColor, subscribeHighlightColors } from '../lib/highlightColors.js';
import { loadUnderlines, setVerseUnderlines, subscribeUnderlines } from '../lib/verseUnderlines.js';
import { createPortal } from 'react-dom';
import { loadChapterResult, searchBible } from '../data/scripture.js';
import { ReaderNavigation } from './bible/ReaderNavigation';
import { VerseItem } from './bible/VerseItem';
import { useReaderChromeStore } from '../stores/readerChromeStore';
import { clampScrollTop, formatSelectedVerses, formatVerseNumbers, getBookmarkTargets, getSelectedVerseNumbers, toggleVerseSelection } from '../lib/readerSelection.js';
import { tapHaptic } from '../lib/haptics.js';

function getReadableTextColor(backgroundHex) {
  const hex = String(backgroundHex || '').replace('#', '');
  if (hex.length !== 6) {
    return '#1f2933';
  }
  const rgb = {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.58 ? '#1f2933' : '#fff8ea';
}

function locationForVerse(activeTab, verse) {
  return {
    bookValue: activeTab.bookValue,
    chapter: activeTab.chapter,
    verse,
    version: activeTab.version,
  };
}

function sameReaderLocation(a, b) {
  if (!a || !b) {
    return false;
  }
  return (
    a.bookValue === b.bookValue &&
    a.chapter === b.chapter &&
    (a.verse || 1) === (b.verse || 1) &&
    a.version === b.version
  );
}

function getChapterNavTarget(books, currentBook, chapter, delta) {
  const nextChapter = chapter + delta;

  if (nextChapter >= 1 && nextChapter <= currentBook.total) {
    return { book: currentBook, chapter: nextChapter };
  }

  // At a book's edge, Next continues into the following book (and Previous
  // into the last chapter of the preceding one) instead of stopping.
  const bookIndex = books.findIndex(book => book.value === currentBook.value);
  const neighbor = books[bookIndex + delta];
  if (!neighbor) {
    return null;
  }
  return { book: neighbor, chapter: delta > 0 ? 1 : neighbor.total };
}

function getTabBookName(books, bookValue) {
  return books.find(book => book.value === bookValue)?.name || bookValue;
}

export default function Reader({
  activeTab,
  tabs,
  currentBook,
  currentVersion,
  verses,
  loading,
  error,
  books,
  versions,
  fontSize,
  fontFamily,
  fontChoices,
  bookmarks,
  notes,
  highlights,
  readerTheme,
  readerThemes,
  themeMode,
  chapterActions,
  onSelectTab,
  onAddTab,
  onCloseTab,
  onOpenLocation,
  onUpdateLocation,
  onFontSize,
  onFontFamily,
  onReaderTheme,
  onThemeMode,
  onToggleBookmark,
  onHighlight,
  onSaveNote,
  onToggleChapterLove,
  onToggleChapterBookmark,
  onSaveChapterNote,
  onShowNotice,
  dateLabel,
  onToggleSidebar,
  onDesktopDownload,
  onOpenSettings,
}) {
  const chromeLocked = useReaderChromeStore(state => state.locked);
  const toggleChromeLock = useReaderChromeStore(state => state.toggleLocked);
  const verseRefs = useRef({});
  const speechRef = useRef(null);
  const skipHistoryCaptureRef = useRef(false);
  const activeReaderLocation = useMemo(
    () => ({
      bookValue: activeTab.bookValue,
      chapter: activeTab.chapter,
      verse: activeTab.verse || 1,
      version: activeTab.version,
    }),
    [activeTab.bookValue, activeTab.chapter, activeTab.verse, activeTab.version],
  );
  const [selectedVerses, setSelectedVerses] = useState([]);
  const selectedVerse = selectedVerses[0] || null;
  const [atChapterEnd, setAtChapterEnd] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [noteEditorOpen, setNoteEditorOpen] = useState(false);
  const [chapterNoteOpen, setChapterNoteOpen] = useState(false);
  const [chapterMoreOpen, setChapterMoreOpen] = useState(false);
  // The '...' reader-controls panel closes when clicking anywhere outside it
  // (or pressing Escape), like the other popovers in the app.
  useEffect(() => {
    if (!chapterMoreOpen) {
      return undefined;
    }
    function handleMorePointerDown(event) {
      const target = event.target;
      if (target instanceof Element && target.closest('.reader-mobile-more-panel, .reader-mobile-more-btn')) {
        return;
      }
      setChapterMoreOpen(false);
    }
    function handleMoreKeyDown(event) {
      if (event.key === 'Escape') {
        setChapterMoreOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleMorePointerDown);
    document.addEventListener('keydown', handleMoreKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleMorePointerDown);
      document.removeEventListener('keydown', handleMoreKeyDown);
    };
  }, [chapterMoreOpen]);
  const [chapterFloatOpen, setChapterFloatOpen] = useState(false);
  const [chapterNoteDraft, setChapterNoteDraft] = useState('');
  const [tabBookMenuOpenFor, setTabBookMenuOpenFor] = useState(null);
  const [newTabId, setNewTabId] = useState(null);
  const [tabBookMenuAnchor, setTabBookMenuAnchor] = useState(null);
  const [collapsedTestaments, setCollapsedTestaments] = useState({});
  const [highlightPaletteOpen, setHighlightPaletteOpen] = useState(false);
  const [highlightColors, setHighlightColors] = useState(() => loadHighlightColors());
  const [underlines, setUnderlines] = useState(() => loadUnderlines());
  const [audioPlaying, setAudioPlaying] = useState(false);
  // New design: split view (side-by-side translations).
  const [splitView, setSplitView] = useState(false);
  const [partnerTabId, setPartnerTabId] = useState(null);
  const [partnerLocation, setPartnerLocation] = useState(null);
  const [partnerState, setPartnerState] = useState({ verses: [], loading: false, error: '' });
  const [activeSplitPane, setActiveSplitPane] = useState('main');
  // Right-side reader rail (same as the desktop build), including drag-to-resize.
  const [railWidth, setRailWidth] = useState(140);
  const [railResizing, setRailResizing] = useState(false);
  const [readerSearchState, setReaderSearchState] = useState({
    loading: false,
    error: '',
    results: [],
  });
  const [readerHistoryState, setReaderHistoryState] = useState(() => ({
    items: [activeReaderLocation],
    index: 0,
  }));
  const [cleanChromeVisible, setCleanChromeVisible] = useState(true);
  const cleanChromeTimerRef = useRef(null);
  const readerScrollRef = useRef(null);
  const lastCleanScrollRef = useRef({ reader: 0, window: 0 });
  const touchStartRef = useRef(null);
  const handlePrevNextRef = useRef(null);

  const selectedLocation = useMemo(
    () => (selectedVerse ? locationForVerse(activeTab, selectedVerse) : null),
    [activeTab, selectedVerse],
  );
  const selectedKey = useMemo(() => (selectedLocation ? createLocationKey(selectedLocation) : ''), [selectedLocation]);

  const selectedVerseNumbers = useMemo(
    () => verses.filter(verse => selectedVerses.includes(verse.verse)).map(verse => verse.verse),
    [selectedVerses, verses],
  );
  const selectionKey = selectedVerseNumbers.join(',');
  const isMultiSelection = selectedVerseNumbers.length > 1;
  const selectionEnd = selectedVerseNumbers.length ? Math.max(...selectedVerseNumbers) : null;
  const selectionReference = isMultiSelection
    ? `${currentBook.name} ${activeTab.chapter}:${formatVerseNumbers(selectedVerseNumbers)}`
    : undefined;
  const selectionTargets = selectedVerseNumbers.map(verse => {
    const location = locationForVerse(activeTab, verse);
    return { location, key: createLocationKey(location) };
  });
  const allSelectedBookmarked = selectionTargets.every(target => Boolean(bookmarks[target.key]));
  const allSelectedUnderlined = verses.filter(verse => selectedVerseNumbers.includes(verse.verse)).every(verse =>
    underlines[createLocationKey(locationForVerse(activeTab, verse.verse))]?.some(range =>
      range.start === 0 && range.end === verse.content.length));

  const chapterOptions = useMemo(() => Array.from({ length: currentBook.total }, (_, index) => index + 1), [currentBook.total]);
  const previousChapterTarget = useMemo(
    () => getChapterNavTarget(books, currentBook, activeTab.chapter, -1),
    [activeTab.chapter, books, currentBook],
  );
  const nextChapterTarget = useMemo(
    () => getChapterNavTarget(books, currentBook, activeTab.chapter, 1),
    [activeTab.chapter, books, currentBook],
  );

  // The split-view partner is another open tab, or a temporary tab with the
  // next available translation when only one tab is open (same as the desktop build).
  const partnerTab = useMemo(() => {
    if (!splitView) return null;
    const chosen = tabs.find(tab => tab.id === partnerTabId && tab.id !== activeTab.id)
      || tabs.find(tab => tab.id !== activeTab.id);
    if (chosen) return chosen;
    const nextVersion = versions.find(version => version.value !== activeTab.version && version.hasWebData !== false);
    return {
      id: 'split-partner',
      bookValue: activeTab.bookValue,
      chapter: activeTab.chapter,
      version: nextVersion?.value || activeTab.version,
    };
  }, [splitView, tabs, partnerTabId, activeTab.id, activeTab.bookValue, activeTab.chapter, activeTab.version, versions]);

  const partnerLocationResolved = useMemo(
    () => partnerTab
      ? (partnerLocation || {
          bookValue: partnerTab.bookValue,
          chapter: partnerTab.chapter,
          version: partnerTab.version,
        })
      : null,
    [partnerTab, partnerLocation],
  );

  const partnerBook = useMemo(
    () => books.find(book => book.value === partnerLocationResolved?.bookValue) || currentBook,
    [books, partnerLocationResolved?.bookValue, currentBook],
  );

  useEffect(() => {
    // Only reset when the partner tab itself changes — never when the main
    // pane navigates, or the two panes would be coupled again.
    setPartnerLocation(null);
  }, [partnerTab?.id]);

  useEffect(() => {
    if (!partnerLocationResolved) {
      setPartnerState({ verses: [], loading: false, error: '' });
      return undefined;
    }
    let active = true;
    setPartnerState({ verses: [], loading: true, error: '' });
    loadChapterResult(partnerLocationResolved)
      .then(result => {
        if (active) {
          setPartnerState({
            verses: Array.isArray(result?.verses) ? result.verses : [],
            loading: false,
            error: result?.error || '',
          });
        }
      })
      .catch(error => {
        if (active) {
          setPartnerState({ verses: [], loading: false, error: error?.message || 'Could not load this translation.' });
        }
      });
    return () => { active = false; };
  }, [partnerLocationResolved]);

  useEffect(() => {
    setSelectedVerses([]);
    setAtChapterEnd(false);
    setSearchText('');
    setNoteEditorOpen(false);
    setChapterNoteOpen(false);
    setChapterMoreOpen(false);
    setHighlightPaletteOpen(false);
  }, [activeTab.bookValue, activeTab.chapter, activeTab.version]);

  useEffect(() => subscribeHighlightColors(setHighlightColors), []);
  useEffect(() => subscribeUnderlines(setUnderlines), []);

  useEffect(() => {
    const lastVerse = verseRefs.current[verses[verses.length - 1]?.verse];
    if (loading || !lastVerse || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setAtChapterEnd(entry.isIntersecting), {
      root: readerScrollRef.current,
      threshold: 0,
    });
    observer.observe(lastVerse);
    return () => observer.disconnect();
  }, [verses, loading, activeReaderLocation]);

  useEffect(() => {
    setNoteDraft(isMultiSelection ? '' : selectedKey ? notes[selectedKey]?.text || '' : '');
  }, [notes, selectedKey, isMultiSelection, selectionKey]);

  useEffect(() => {
    setChapterNoteDraft(chapterActions?.note || '');
  }, [chapterActions?.note, activeTab.bookValue, activeTab.chapter, activeTab.version]);

  useEffect(() => {
    const query = searchText.trim();
    if (!query) {
      setReaderSearchState({ loading: false, error: '', results: [] });
      return undefined;
    }

    let active = true;
    setReaderSearchState(prev => ({ ...prev, loading: true, error: '' }));
    const timer = window.setTimeout(() => {
      searchBible(activeTab.version, query, 60)
        .then(results => {
          if (active) {
            setReaderSearchState({ loading: false, error: '', results });
          }
        })
        .catch(error => {
          if (active) {
            setReaderSearchState({
              loading: false,
              error: error?.message || 'Bible search is unavailable.',
              results: [],
            });
          }
        });
    }, 160);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [activeTab.version, searchText]);

  useEffect(() => {
    if (!selectedVerse) {
      return undefined;
    }

    function handleClickAway(event) {
      if (event.target?.closest?.('.reader-verse-card')) {
        return;
      }
      clearVerseSelection();
    }

    document.addEventListener('pointerdown', handleClickAway);
    return () => document.removeEventListener('pointerdown', handleClickAway);
  }, [selectedVerse]);

  useEffect(() => {
    function captureVerseRange() {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) return;
      const contentFor = node => (node?.nodeType === 1 ? node : node?.parentElement)?.closest?.('.reader-verse-content');
      const anchor = contentFor(selection.anchorNode);
      const end = contentFor(selection.focusNode);
      if (!anchor || !end || !readerScrollRef.current?.contains(anchor) || !readerScrollRef.current.contains(end)) return;
      const first = Number(anchor.closest('[data-verse]')?.dataset.verse);
      const last = Number(end.closest('[data-verse]')?.dataset.verse);
      if (first && last && first !== last) {
        const range = getSelectedVerseNumbers(verses, first, last);
        setSelectedVerses(previous => previous.join(',') === range.join(',') ? previous : range);
        setNoteEditorOpen(false);
        setHighlightPaletteOpen(false);
      }
    }
    document.addEventListener('selectionchange', captureVerseRange);
    return () => document.removeEventListener('selectionchange', captureVerseRange);
  }, [verses]);

  useEffect(() => {
    if (skipHistoryCaptureRef.current) {
      skipHistoryCaptureRef.current = false;
      return;
    }

    setReaderHistoryState(prev => {
      const currentLocation = prev.items[prev.index];
      if (sameReaderLocation(currentLocation, activeReaderLocation)) {
        return prev;
      }
      const nextItems = prev.items.slice(0, prev.index + 1);
      nextItems.push(activeReaderLocation);
      const boundedItems = nextItems.slice(-50);
      return {
        items: boundedItems,
        index: boundedItems.length - 1,
      };
    });
  }, [activeReaderLocation]);

  useEffect(
    () => () => {
      if (speechRef.current && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    },
    [],
  );

  useEffect(() => {
    function handleKeyboardNavigation(event) {
      const target = event.target;
      const tagName = target?.tagName ? target.tagName.toLowerCase() : '';
      if (event.key === 'Escape') {
        clearVerseSelection();
        return;
      }
      if (tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target?.isContentEditable) {
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        tapHaptic();
        const delta = event.key === 'ArrowLeft' ? -1 : 1;
        // In split view the last-focused pane owns the arrow keys; Alt always
        // drives the partner pane so it can be navigated without a mouse.
        const drivePartner = event.altKey || (splitView && activeSplitPane === 'partner');
        if (drivePartner && splitView && partnerLocationResolved) {
          handlePartnerChapter(delta);
        } else {
          handlePrevNext(delta);
        }
      }
    }

    window.addEventListener('keydown', handleKeyboardNavigation);
    return () => window.removeEventListener('keydown', handleKeyboardNavigation);
  });

  useEffect(() => {
    handlePrevNextRef.current = handlePrevNext;
  });

  useEffect(() => {
    if (!tabBookMenuOpenFor) {
      return undefined;
    }

    function handlePointerDown(event) {
      if (
        event.target?.closest?.('.reader-tab-btn') ||
        event.target?.closest?.('.reader-tab-book-menu')
      ) {
        return;
      }
      setTabBookMenuOpenFor(null);
      setTabBookMenuAnchor(null);
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setTabBookMenuOpenFor(null);
        setTabBookMenuAnchor(null);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [tabBookMenuOpenFor]);

  useEffect(() => {
    const scroller = readerScrollRef.current;
    if (!scroller) {
      return undefined;
    }

    function handleTouchStart(event) {
      if (event.target?.closest?.('button, select, input, a, textarea, label, .reader-custom-menu__option')) {
        touchStartRef.current = null;
        return;
      }
      const touch = event.touches?.[0];
      if (!touch) {
        touchStartRef.current = null;
        return;
      }
      touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    }

    function handleTouchEnd(event) {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start) {
        return;
      }
      const touch = event.changedTouches?.[0];
      if (!touch) {
        return;
      }
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const dt = Date.now() - start.time;
      if (dt > 600 || dt < 40) {
        return;
      }
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.3) {
        return;
      }
      tapHaptic();
      handlePrevNextRef.current?.(dx < 0 ? 1 : -1);
    }

    scroller.addEventListener('touchstart', handleTouchStart, { passive: true });
    scroller.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      scroller.removeEventListener('touchstart', handleTouchStart);
      scroller.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  useEffect(() => {
    function revealCleanChrome() {
      setCleanChromeVisible(true);
      if (cleanChromeTimerRef.current) {
        window.clearTimeout(cleanChromeTimerRef.current);
        cleanChromeTimerRef.current = null;
      }
    }

    function hideCleanChrome() {
      if (cleanChromeTimerRef.current) {
        window.clearTimeout(cleanChromeTimerRef.current);
        cleanChromeTimerRef.current = null;
      }
      setCleanChromeVisible(false);
    }

    const readerScroller = readerScrollRef.current;
    lastCleanScrollRef.current = {
      reader: readerScroller?.scrollTop || 0,
      window: window.scrollY || 0,
    };

    function handleReaderScroll() {
      const { scrollHeight, clientHeight } = readerScroller;
      const currentScrollTop = clampScrollTop(readerScroller.scrollTop, scrollHeight, clientHeight);
      const previousScrollTop = clampScrollTop(lastCleanScrollRef.current.reader, scrollHeight, clientHeight);
      if (currentScrollTop < previousScrollTop - 2) {
        revealCleanChrome();
      } else if (currentScrollTop > previousScrollTop + 2) {
        hideCleanChrome();
      }
      lastCleanScrollRef.current.reader = currentScrollTop;
    }

    function handleWindowScroll() {
      const height = document.documentElement.scrollHeight;
      const currentScrollY = clampScrollTop(window.scrollY || 0, height, window.innerHeight);
      const previousScrollY = clampScrollTop(lastCleanScrollRef.current.window, height, window.innerHeight);
      if (currentScrollY < previousScrollY - 2) {
        revealCleanChrome();
      } else if (currentScrollY > previousScrollY + 2) {
        hideCleanChrome();
      }
      lastCleanScrollRef.current.window = currentScrollY;
    }

    const passiveOptions = { passive: true };
    readerScroller?.addEventListener('scroll', handleReaderScroll, passiveOptions);
    window.addEventListener('scroll', handleWindowScroll, passiveOptions);

    return () => {
      readerScroller?.removeEventListener('scroll', handleReaderScroll);
      window.removeEventListener('scroll', handleWindowScroll);
      if (cleanChromeTimerRef.current) {
        window.clearTimeout(cleanChromeTimerRef.current);
        cleanChromeTimerRef.current = null;
      }
    };
  }, []);

  function selectVerse(verse, options = {}) {
    setSelectedVerses(previous => toggleVerseSelection(previous, verse, options, verses));
    setNoteEditorOpen(false);
    setHighlightPaletteOpen(false);
  }

  function handleSelectionHighlight(location, color, custom = false) {
    const targets = isMultiSelection ? selectionTargets.map(target => target.location) : [location];
    targets.forEach(target => onHighlight(target, color));
    if (color) (custom ? recordCustomHighlightColor : recordHighlightColor)(color);
    if (!custom) {
      onShowNotice(color ? `${isMultiSelection ? 'Selected verses' : 'Verse'} highlighted and saved.` : 'Highlight removed.');
      setHighlightPaletteOpen(false);
    }
  }

  function handleSelectionUnderline() {
    const selected = verses.filter(verse => selectedVerseNumbers.includes(verse.verse));
    selected.forEach(verse => {
      setVerseUnderlines(createLocationKey(locationForVerse(activeTab, verse.verse)), allSelectedUnderlined
        ? null
        : [{ start: 0, end: verse.content.length, text: verse.content }]);
    });
    onShowNotice(allSelectedUnderlined ? 'Underlines removed from selected verses.' : 'Selected verses underlined and saved.');
  }

  async function copyText(payload) {
    const text = String(payload || '').trim();
    if (!text) {
      return false;
    }
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        return false;
      }
    }
    return false;
  }

  function formatVersePayload(verseData) {
    if (!verseData) {
      return '';
    }
    if (isMultiSelection && selectedVerseNumbers.includes(verseData.verse)) {
      return formatSelectedVerses(currentBook.name, activeTab.chapter, currentVersion.name, verses, selectedVerseNumbers);
    }
    return `${currentBook.name} ${activeTab.chapter}:${verseData.verse} ${verseData.content}`;
  }

  async function handleCopyVerse(verseData) {
    if (!verseData) {
      return;
    }
    const ok = await copyText(formatVersePayload(verseData));
    onShowNotice(ok
      ? (isMultiSelection ? 'Selected verses copied to clipboard.' : 'Verse copied to clipboard.')
      : 'Copy is not available in this browser.');
  }

  async function handleShareVerse(verseData) {
    if (!verseData) {
      return;
    }
    const payload = formatVersePayload(verseData);
    const title = isMultiSelection
      ? selectionReference
      : `${currentBook.name} ${activeTab.chapter}:${verseData.verse}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: payload });
        onShowNotice(isMultiSelection ? 'Selected verses shared.' : 'Verse shared.');
        return;
      } catch (error) {
        // Fall back to copy.
      }
    }
    await handleCopyVerse(verseData);
  }

  function handleBookmarkVerse(location, key) {
    if (!isMultiSelection) {
      onToggleBookmark(location);
      onShowNotice(bookmarks[key] ? 'Bookmark removed.' : 'Verse bookmarked.');
      return;
    }
    getBookmarkTargets(selectionTargets, bookmarks).forEach(target => onToggleBookmark(target.location));
    onShowNotice(`${selectionTargets.length} verses ${allSelectedBookmarked ? 'removed from' : 'added to'} bookmarks.`);
  }

  function handleSaveCurrentNote() {
    if (!selectedLocation) {
      return;
    }
    if (isMultiSelection) {
      if (!noteDraft.trim()) {
        onShowNotice('Write a note to add to the selected verses.');
        return;
      }
      // Adding a passage note must not overwrite an existing verse note.
      selectionTargets.forEach(target => {
        const previous = notes[target.key]?.text;
        onSaveNote(target.location, previous ? `${previous}\n\n${noteDraft.trim()}` : noteDraft);
      });
    } else {
      onSaveNote(selectedLocation, noteDraft);
    }
    onShowNotice(noteDraft.trim() ? 'Note saved.' : 'Note cleared.');
    setNoteEditorOpen(false);
  }

  function handleToggleChapterLove() {
    onToggleChapterLove(activeReaderLocation);
    onShowNotice(chapterActions?.isLoved ? 'Chapter love removed.' : 'Chapter loved.');
  }

  function handleToggleChapterBookmark() {
    onToggleChapterBookmark(activeReaderLocation);
    onShowNotice(chapterActions?.isBookmarked ? 'Chapter bookmark removed.' : 'Chapter bookmarked.');
  }

  function handleSaveCurrentChapterNote() {
    onSaveChapterNote(activeReaderLocation, chapterNoteDraft);
    onShowNotice(chapterNoteDraft.trim() ? 'Chapter note saved.' : 'Chapter note cleared.');
    setChapterNoteOpen(false);
  }

  function handleToggleAudio() {
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      onShowNotice('Read-aloud is not supported in this browser.');
      return;
    }
    if (audioPlaying) {
      window.speechSynthesis.cancel();
      speechRef.current = null;
      setAudioPlaying(false);
      onShowNotice('Read-aloud stopped.');
      return;
    }
    const utterance = new window.SpeechSynthesisUtterance(
      verses.map(item => `${currentBook.name} ${activeTab.chapter}:${item.verse}. ${item.content}`).join(' '),
    );
    utterance.rate = 0.92;
    utterance.onend = () => {
      speechRef.current = null;
      setAudioPlaying(false);
    };
    speechRef.current = utterance;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setAudioPlaying(true);
    onShowNotice('Reading chapter aloud.');
  }

  function handlePrevNext(delta) {
    const target = getChapterNavTarget(books, currentBook, activeTab.chapter, delta);
    if (!target) {
      return;
    }

    onUpdateLocation({
      bookValue: target.book.value,
      chapter: target.chapter,
      verse: 1,
    });
  }

  function handleScrollToTop() {
    const scroller = readerScrollRef.current;
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleShareChapter() {
    if (!verses.length) {
      return;
    }
    const payload = [
      `${currentBook.name} ${activeTab.chapter} (${currentVersion.name})`,
      ...verses.map(item => `${item.verse}. ${item.content}`),
    ].join('\n');
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${currentBook.name} ${activeTab.chapter}`,
          text: payload,
        });
        onShowNotice('Chapter shared.');
        return;
      } catch (error) {
        // Fall back to copy.
      }
    }
    const ok = await copyText(payload);
    onShowNotice(ok ? 'Chapter copied to clipboard.' : 'Share is not available in this browser.');
  }

  function clearVerseSelection() {
    const selection = window.getSelection();
    if (selection?.anchorNode && readerScrollRef.current?.contains(selection.anchorNode)) {
      selection.removeAllRanges();
    }
    setSelectedVerses([]);
    setNoteEditorOpen(false);
    setHighlightPaletteOpen(false);
  }

  function handleReaderHistoryStep(delta) {
    const nextIndex = readerHistoryState.index + delta;
    const nextLocation = readerHistoryState.items[nextIndex];
    if (!nextLocation) {
      return;
    }
    skipHistoryCaptureRef.current = true;
    setReaderHistoryState(prev => ({ ...prev, index: nextIndex }));
    onOpenLocation(nextLocation);
  }

  const canGoBack = readerHistoryState.index > 0;
  const canGoForward = readerHistoryState.index < readerHistoryState.items.length - 1;
  const readerChapterActionsHidden = false;

  function handleToggleChromeLock() {
    const next = !chromeLocked;
    toggleChromeLock();
    onShowNotice(next
      ? 'Navigation locked hidden. Tap the lock again to bring it back.'
      : 'Navigation will follow your scrolling again.');
  }

  function handleToggleSplitView() {
    const next = !splitView;
    const other = tabs.find(tab => tab.id !== activeTab.id);
    setSplitView(next);
    setPartnerTabId(next ? (other?.id || null) : null);
    if (next) {
      // Snapshot the partner location so the two panes are independent from
      // the first frame, even when the partner is an auto-derived tab.
      const nextVersion = versions.find(version => version.value !== activeTab.version && version.hasWebData !== false);
      setPartnerLocation(other
        ? { bookValue: other.bookValue, chapter: other.chapter, version: other.version }
        : { bookValue: activeTab.bookValue, chapter: activeTab.chapter, version: nextVersion?.value || activeTab.version });
    } else {
      setPartnerLocation(null);
    }
  }

  function handlePartnerChapter(delta) {
    if (!partnerLocationResolved || !partnerBook) return;
    const nextChapter = Number(partnerLocationResolved.chapter) + delta;
    if (nextChapter < 1 || nextChapter > partnerBook.total) return;
    setPartnerLocation({ ...partnerLocationResolved, chapter: nextChapter });
  }

  useEffect(() => {
    if (!railResizing) return undefined;
    function onMove(event) {
      setRailWidth(Math.max(140, Math.min(260, window.innerWidth - event.clientX)));
    }
    function onUp() {
      setRailResizing(false);
    }
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [railResizing]);

  return (
    <section
      className={`reader-workspace reader-clean-reading ${cleanChromeVisible ? 'reader-clean-chrome-visible' : ''} ${readerChapterActionsHidden ? 'reader-actions-hidden' : 'reader-actions-visible'} ${atChapterEnd ? 'reader-at-chapter-end' : ''}`}
      style={{ '--reader-rail-width': `${railWidth}px` }}
    >
      <div className='reader-mobile-header'>
        <button type='button' className='reader-mobile-back' onClick={() => handlePrevNext(-1)} aria-label='Previous chapter'>
          <ChevronLeft size={24} aria-hidden='true' />
        </button>
        <div className='reader-mobile-heading'>
          <strong>Bible Reader</strong>
          <span>{`${currentBook.name} ${activeTab.chapter}`}</span>
        </div>
        <div className='reader-mobile-header-icons'>
          <BookOpen size={25} aria-hidden='true' />
        </div>
      </div>

      <button
        type='button'
        className={`reader-phone-split-btn ${splitView ? 'active' : ''}`}
        onClick={handleToggleSplitView}
        aria-pressed={splitView}
        title='Split view — read two translations side by side'
      >
        <Columns2 size={18} aria-hidden='true' />
        <span>{splitView ? 'Exit split' : 'Split view'}</span>
      </button>

      <button
        type='button'
        className={`reader-phone-lock-btn ${chromeLocked ? 'is-locked' : ''}`}
        onClick={handleToggleChromeLock}
        aria-pressed={chromeLocked}
        aria-label={chromeLocked ? 'Unlock reading navigation' : 'Lock reading navigation hidden'}
        title={chromeLocked ? 'Unlock navigation' : 'Keep navigation hidden while reading'}
      >
        {chromeLocked ? <LockOpen size={17} aria-hidden='true' /> : <Lock size={17} aria-hidden='true' />}
        <span>{chromeLocked ? 'Unlock' : 'Lock reading'}</span>
      </button>

      <div
        className='reader-top-chrome is-visible'
      >
        <div className='reader-top-strip'>
          <div className='reader-tabs-bar'>
            <div className='reader-tabs-nav' aria-label='Reader history'>
              <button
                type='button'
                className='reader-tabs-nav-btn'
                disabled={!canGoBack}
                onClick={() => handleReaderHistoryStep(-1)}
                title='Go back'
                aria-label='Go back'
              >
                <ChevronLeft size={16} aria-hidden='true' />
              </button>
              <button
                type='button'
                className='reader-tabs-nav-btn'
                disabled={!canGoForward}
                onClick={() => handleReaderHistoryStep(1)}
                title='Go forward'
                aria-label='Go forward'
              >
                <ChevronRight size={16} aria-hidden='true' />
              </button>
              <button
                type='button'
                className={`reader-split-toggle ${splitView ? 'active' : ''}`}
                onClick={handleToggleSplitView}
                title='Split view — read two translations side by side'
                aria-label='Split view — read two translations side by side'
                aria-pressed={splitView}
              >
                <Columns2 size={16} aria-hidden='true' />
                <span>Split</span>
              </button>
            </div>
            <div className='reader-tabs-list'>
              {tabs.map(tab => (
                <div
                  key={tab.id}
                  className={`reader-tab-btn ${tab.id === activeTab.id ? 'active' : ''} ${splitView && partnerTab?.id === tab.id ? 'reader-tab-partner' : ''} ${tabBookMenuOpenFor === tab.id ? 'menu-open' : ''}`}
                >
                  <button
                    type='button'
                    className='reader-tab-main'
                    aria-current={tab.id === activeTab.id ? 'true' : undefined}
                    onClick={() => onSelectTab(tab.id)}
                  >
                    <span>{`${getTabBookName(books, tab.bookValue)} ${tab.chapter}`}</span>
                  </button>
                  <button
                    type='button'
                    className='reader-tab-book'
                    onClick={event => {
                      const isOpen = tabBookMenuOpenFor === tab.id;
                      if (isOpen) {
                        setTabBookMenuOpenFor(null);
                        setTabBookMenuAnchor(null);
                        return;
                      }
                      const rect = event.currentTarget.getBoundingClientRect();
                      const menuWidth = 240;
                      const rail = event.currentTarget.closest('.reader-tabs-bar');
                      const railRect = rail?.getBoundingClientRect();
                      const preferredLeft = railRect && railRect.left > menuWidth + 16
                        ? railRect.left - menuWidth - 8
                        : rect.right - menuWidth;
                      setTabBookMenuAnchor({
                        left: Math.max(8, Math.min(preferredLeft, window.innerWidth - menuWidth - 8)),
                        top: rect.bottom + 6,
                        width: menuWidth,
                      });
                      setTabBookMenuOpenFor(tab.id);
                    }}
                    aria-expanded={tabBookMenuOpenFor === tab.id}
                    aria-haspopup='listbox'
                    title='Change book'
                    aria-label={`Change book for ${getTabBookName(books, tab.bookValue)}`}
                  >
                    <ChevronDown size={12} aria-hidden='true' />
                  </button>
                  {tabBookMenuOpenFor === tab.id
                    ? createPortal(
                        <div
                          className='reader-custom-menu__panel reader-tab-book-menu'
                          style={{
                            position: 'fixed',
                            left: Math.max(8, Math.min(tabBookMenuAnchor?.left || 0, window.innerWidth - (tabBookMenuAnchor?.width || 240) - 8)),
                            top: Math.max(8, Math.min(
                              tabBookMenuAnchor?.top || 0,
                              window.innerHeight - Math.min(440, window.innerHeight * 0.6) - 8,
                            )),
                            width: tabBookMenuAnchor?.width || 240,
                          }}
                          role='listbox'
                          aria-label='Bible books'
                        >
                          <div className='reader-custom-menu__panel-title'>Books</div>
                          <div className='reader-custom-menu__list'>
                            {[
                              { label: 'Old Testament', type: 'old' },
                              { label: 'New Testament', type: 'new' },
                            ].map(section => {
                              const sectionBooks = books.filter(book => book.type === section.type);
                              if (!sectionBooks.length) {
                                return null;
                              }
                              return (
                                <div key={section.type} className={`reader-custom-menu__group ${section.type === 'old' ? 'is-old' : 'is-new'}`}>
                                  <button
                                    type='button'
                                    className='reader-custom-menu__group-label reader-custom-menu__group-toggle'
                                    aria-expanded={!collapsedTestaments[section.type]}
                                    onClick={() => setCollapsedTestaments(prev => ({ ...prev, [section.type]: !prev[section.type] }))}
                                  >
                                    <span>{section.label}</span>
                                    <ChevronDown size={13} className={collapsedTestaments[section.type] ? 'reader-custom-menu__group-caret is-collapsed' : 'reader-custom-menu__group-caret'} aria-hidden='true' />
                                  </button>
                                  {collapsedTestaments[section.type] ? null : sectionBooks.map(book => (
                                    <button
                                      key={book.value}
                                      type='button'
                                      role='option'
                                      aria-selected={book.value === tab.bookValue}
                                      className={`reader-custom-menu__option ${book.value === tab.bookValue ? 'is-active' : ''}`}
                                      onClick={() => {
                                        onSelectTab(tab.id);
                                        onUpdateLocation({ bookValue: book.value, chapter: 1, verse: 1 });
                                        setTabBookMenuOpenFor(null);
                                        setTabBookMenuAnchor(null);
                                      }}
                                    >
                                      <span className='reader-custom-menu__option-label'>{book.name}</span>
                                      <span className='reader-custom-menu__option-hint'>{book.total}</span>
                                      {book.value === tab.bookValue ? (
                                        <Check size={14} className='reader-custom-menu__option-check' aria-hidden='true' />
                                      ) : null}
                                    </button>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        </div>,
                        document.body,
                      )
                    : null}
                  {tabs.length > 1 ? (
                    <button
                      type='button'
                      className='reader-tab-close'
                      onClick={() => onCloseTab(tab.id)}
                      aria-label={`Close ${tab.bookValue} ${tab.chapter} tab`}
                    >
                      <X size={12} aria-hidden='true' />
                    </button>
                  ) : null}
                </div>
              ))}
              <button type='button' className='reader-tab-add' onClick={() => setNewTabId(onAddTab())}>
                <span>New tab</span>
                <Plus size={14} aria-hidden='true' />
              </button>
            </div>
            <div
              className={`reader-rail-resizer ${railResizing ? 'is-resizing' : ''}`}
              role='separator'
              aria-orientation='vertical'
              aria-label='Resize reader rail'
              title='Drag to resize'
              onMouseDown={event => {
                event.preventDefault();
                setRailResizing(true);
              }}
            />
          </div>
        </div>

        <ReaderNavigation
          activeTab={activeTab}
          newTabId={newTabId}
          versions={versions}
          books={books}
          verses={verses}
          chapterOptions={chapterOptions}
          audioPlaying={audioPlaying}
          searchText={searchText}
          bibleSearchResults={readerSearchState.results}
          bibleSearchLoading={readerSearchState.loading}
          bibleSearchError={readerSearchState.error}
          fontSize={fontSize}
          fontFamily={fontFamily}
          fontChoices={fontChoices}
          readerTheme={readerTheme}
          readerThemes={readerThemes}
          onUpdateLocation={onUpdateLocation}
          onSelectVerse={selectVerse}
          onToggleAudio={handleToggleAudio}
          onSearchText={setSearchText}
          onOpenSearchResult={result => {
            onUpdateLocation({
              bookValue: result.book,
              chapter: result.chapter,
              verse: result.verse,
            });
          }}
          onFontSize={onFontSize}
          onFontFamily={onFontFamily}
          onReaderTheme={onReaderTheme}
          onToggleSidebar={onToggleSidebar}
          onToggleMore={() => setChapterMoreOpen(open => !open)}
          moreOpen={chapterMoreOpen}
        />
      </div>

      <div className={`reader-layout ${splitView && partnerTab ? 'is-split' : ''}`}>
        <div
          className={`reader-panel ${splitView && activeSplitPane === 'main' ? 'is-active-pane' : ''}`}
          tabIndex={splitView ? 0 : undefined}
          onFocus={() => splitView && setActiveSplitPane('main')}
          onPointerDown={() => splitView && setActiveSplitPane('main')}
        >
          {splitView && partnerTab ? (
            <div className='reader-split-side-nav' aria-label='Main pane navigation'>
              <button
                type='button'
                className='reader-split-side-btn is-prev'
                onClick={() => handlePrevNext(-1)}
                disabled={!previousChapterTarget}
                aria-label='Previous chapter for main pane'
                title='Previous chapter'
              >
                <ChevronLeft size={16} aria-hidden='true' />
              </button>
              <button
                type='button'
                className='reader-split-side-btn is-next'
                onClick={() => handlePrevNext(1)}
                disabled={!nextChapterTarget}
                aria-label='Next chapter for main pane'
                title='Next chapter'
              >
                <ChevronRight size={16} aria-hidden='true' />
              </button>
            </div>
          ) : null}
          {splitView && partnerTab ? (
            <div className='reader-split-header reader-main-split-header'>
              <span className='reader-split-tag'>Main</span>
              <span className='reader-split-title'>{`${currentBook.name} ${activeTab.chapter}`}</span>
              <span className='reader-split-version'>{currentVersion.label}</span>
              <div className='reader-split-controls'>
                <select
                  value={activeTab.bookValue}
                  aria-label='Book for main pane'
                  title='Book'
                  onChange={event => onUpdateLocation({ bookValue: event.target.value, chapter: 1, verse: 1 })}
                >
                  {books.map(book => (
                    <option key={book.value} value={book.value}>{book.name}</option>
                  ))}
                </select>
                <select
                  value={activeTab.chapter}
                  aria-label='Chapter for main pane'
                  title='Chapter'
                  onChange={event => onUpdateLocation({ chapter: Number(event.target.value), verse: 1 })}
                >
                  {chapterOptions.map(chapter => (
                    <option key={chapter} value={chapter}>{chapter}</option>
                  ))}
                </select>
                <select
                  value={activeTab.version}
                  aria-label='Translation for main pane'
                  title='Translation'
                  onChange={event => onUpdateLocation({ version: event.target.value, verse: 1 })}
                >
                  {sortVersionsForMenu(versions).filter(version => version.hasWebData !== false).map(version => (
                    <option key={version.value} value={version.value}>{version.label || version.value}</option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}
          <div className='reader-panel-header'>
            <div>
              <div className='reader-panel-eyebrow'>{currentVersion.name}</div>
              <h2 className='reader-panel-title'>{`${currentBook.name} ${activeTab.chapter}`}</h2>
            </div>
            <div className='reader-panel-nav'>
              <button
                type='button'
                className='reader-nav-btn'
                onClick={() => handlePrevNext(-1)}
                disabled={!previousChapterTarget}
              >
                <ChevronLeft size={20} aria-hidden='true' />
                <span>Previous</span>
              </button>
              <button
                type='button'
                className='reader-nav-btn'
                onClick={() => handlePrevNext(1)}
                disabled={!nextChapterTarget}
              >
                <span>Next</span>
                <ChevronRight size={20} aria-hidden='true' />
              </button>
            </div>
          </div>

          <div
            ref={readerScrollRef}
            className='reader-verse-list'
            style={{
              '--reader-current-font-size': `${fontSize}px`,
              '--reader-current-font-family': fontFamily,
            }}
            aria-live='polite'
            onClick={event => {
              if (!event.target.closest?.('.reader-verse-card')) {
                clearVerseSelection();
              }
            }}
          >
            <div key={createLocationKey(activeReaderLocation)} className='reader-phone-content'>
            <div className='reader-mobile-chapter-title'>
              <div
                className='reader-mobile-chapter-title-head'
                role='button'
                tabIndex={0}
                onClick={event => {
                  if (event.target.closest?.('.reader-chapter-float-actions')) {
                    return;
                  }
                  setChapterFloatOpen(open => !open);
                }}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setChapterFloatOpen(open => !open);
                  }
                }}
                aria-expanded={chapterFloatOpen}
                aria-label='Chapter title and actions'
                title='Tap to show chapter actions'
              >
                <h1>{`${currentBook.name} ${activeTab.chapter}`}</h1>
                <div className='reader-chapter-float-actions' aria-label='Chapter actions'>
                  {chapterFloatOpen ? (
                    <>
                      <button
                        type='button'
                        className={`reader-chapter-float-btn ${chapterActions?.isLoved ? 'is-active' : ''}`}
                        onClick={handleToggleChapterLove}
                        aria-pressed={Boolean(chapterActions?.isLoved)}
                        aria-label={chapterActions?.isLoved ? 'Remove love from chapter' : 'Love this chapter'}
                        title={chapterActions?.isLoved ? 'Remove love' : 'Love chapter'}
                      >
                        <Heart size={18} aria-hidden='true' />
                      </button>
                      <button
                        type='button'
                        className={`reader-chapter-float-btn ${chapterActions?.isBookmarked ? 'is-active' : ''}`}
                        onClick={handleToggleChapterBookmark}
                        aria-pressed={Boolean(chapterActions?.isBookmarked)}
                        aria-label={chapterActions?.isBookmarked ? 'Remove chapter bookmark' : 'Bookmark this chapter'}
                        title={chapterActions?.isBookmarked ? 'Remove bookmark' : 'Bookmark chapter'}
                      >
                        <Bookmark size={18} aria-hidden='true' />
                      </button>
                      <button
                        type='button'
                        className={`reader-chapter-float-btn ${chapterActions?.note ? 'is-active' : ''}`}
                        onClick={() => setChapterNoteOpen(open => !open)}
                        aria-expanded={chapterNoteOpen}
                        aria-label='Note for this chapter'
                        title='Chapter note'
                      >
                        <StickyNote size={18} aria-hidden='true' />
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
              <span>{currentVersion.name}</span>
            </div>
            {loading ? (
              <div className='reader-state reader-state-loading'>
                <div className='reader-spinner' aria-hidden='true' />
                <strong>Loading chapter...</strong>
                <span>Preparing {currentBook.name} {activeTab.chapter}.</span>
              </div>
            ) : error ? (
              <div className='reader-state reader-state-error' role='alert'>
                <strong>Chapter unavailable</strong>
                <span>{error}</span>
              </div>
            ) : verses.length ? (
              verses.map(verse => {
                const location = locationForVerse(activeTab, verse.verse);
                const key = createLocationKey(location);
                const highlight = highlights[key]?.color;
                const note = notes[key]?.text;
                const isSelected = selectedVerseNumbers.includes(verse.verse);
                const textColor = highlight ? getReadableTextColor(highlight) : undefined;
                const isBookmarked = Boolean(bookmarks[key]);

                return (
                  <VerseItem
                    key={key}
                    verse={verse}
                    bookName={currentBook.name}
                    chapter={activeTab.chapter}
                    location={location}
                    locationKey={key}
                    isSelected={isSelected}
                    showTools={isMultiSelection ? verse.verse === selectionEnd : isSelected}
                    isInSelection={isMultiSelection && selectedVerseNumbers.includes(verse.verse)}
                    selectionCount={isMultiSelection ? selectedVerseNumbers.length : 0}
                    selectionReference={selectionReference}
                    selectionBookmarked={isMultiSelection ? allSelectedBookmarked : undefined}
                    selectionUnderlined={isMultiSelection ? allSelectedUnderlined : undefined}
                    onUnderlineSelection={isMultiSelection ? handleSelectionUnderline : undefined}
                    isBookmarked={isBookmarked}
                    highlight={highlight}
                    highlightColors={highlightColors}
                    underlines={underlines[key]}
                    note={note}
                    noteDraft={noteDraft}
                    noteEditorOpen={noteEditorOpen}
                    highlightPaletteOpen={highlightPaletteOpen}
                    fontSize={fontSize}
                    fontFamily={fontFamily}
                    textColor={textColor}
                    setRef={element => {
                      verseRefs.current[verse.verse] = element;
                    }}
                    onSelect={selectVerse}
                    onToggleHighlightPalette={() => {
                      setHighlightPaletteOpen(open => !open);
                      setNoteEditorOpen(false);
                    }}
                    onHighlight={handleSelectionHighlight}
                    onUnderline={(targetLocation, ranges) => {
                      setVerseUnderlines(createLocationKey(targetLocation), ranges);
                      onShowNotice(ranges ? 'Text underlined and saved.' : 'Underline removed.');
                    }}
                    onCustomHighlight={(targetLocation, color) => handleSelectionHighlight(targetLocation, color, true)}
                    onNotice={onShowNotice}
                    onBookmark={handleBookmarkVerse}
                    onToggleNoteEditor={() => {
                      setNoteEditorOpen(open => !open);
                      setHighlightPaletteOpen(false);
                    }}
                    onNoteDraft={setNoteDraft}
                    onSaveNote={handleSaveCurrentNote}
                    onCancelNote={() => setNoteEditorOpen(false)}
                    onCopy={handleCopyVerse}
                    onShare={handleShareVerse}
                  />
                );
              })
            ) : (
              <div className='reader-state reader-state-empty'>
                <strong>No verses to display</strong>
                <span>
                  {`${currentBook.name} ${activeTab.chapter} did not return verse text.`}
                </span>
              </div>
            )}
            </div>

          </div>
          {!loading && !error ? (
            <footer
              className={`reader-chapter-footer ${readerChapterActionsHidden ? 'is-hidden' : 'is-visible'}`}
              aria-label='Chapter actions and navigation'
            >
              <button
                type='button'
                className='reader-chapter-nav-btn'
                onClick={() => handlePrevNext(-1)}
                disabled={!previousChapterTarget}
              >
                <ChevronLeft size={18} aria-hidden='true' />
                <span>{previousChapterTarget ? `${previousChapterTarget.book.name} ${previousChapterTarget.chapter}` : 'Start'}</span>
              </button>

              <div className='reader-chapter-actions' aria-label={`${currentBook.name} ${activeTab.chapter} actions`}>
                <button
                  type='button'
                  className={`reader-chapter-action-btn ${chapterActions?.isLoved ? 'is-active' : ''}`}
                  onClick={handleToggleChapterLove}
                  aria-pressed={Boolean(chapterActions?.isLoved)}
                >
                  <Heart size={17} aria-hidden='true' />
                  <span>{chapterActions?.isLoved ? 'Loved' : 'Love'}</span>
                </button>
                <button
                  type='button'
                  className={`reader-chapter-action-btn ${chapterActions?.isBookmarked ? 'is-active' : ''}`}
                  onClick={handleToggleChapterBookmark}
                  aria-pressed={Boolean(chapterActions?.isBookmarked)}
                >
                  <Bookmark size={17} aria-hidden='true' />
                  <span>{chapterActions?.isBookmarked ? 'Saved' : 'Bookmark'}</span>
                </button>
                <button
                  type='button'
                  className={`reader-chapter-action-btn ${chapterActions?.note ? 'is-active' : ''}`}
                  onClick={() => setChapterNoteOpen(open => !open)}
                  aria-expanded={chapterNoteOpen}
                >
                  <StickyNote size={17} aria-hidden='true' />
                  <span>{chapterActions?.note ? 'Edit note' : 'Note'}</span>
                </button>
                <button
                  type='button'
                  className={`reader-chapter-action-btn reader-mobile-more-btn ${chapterMoreOpen ? 'is-active' : ''}`}
                  onClick={() => setChapterMoreOpen(open => !open)}
                  aria-expanded={chapterMoreOpen}
                  aria-label='More reader controls'
                >
                  <MoreHorizontal size={18} aria-hidden='true' />
                  <span>More</span>
                </button>
              </div>

              <button
                type='button'
                className='reader-scroll-top-btn'
                onClick={handleScrollToTop}
                aria-label='Scroll to top'
                title='Scroll to top'
              >
                <ArrowUp size={18} aria-hidden='true' />
              </button>

              <button
                type='button'
                className='reader-chapter-nav-btn is-next'
                onClick={() => handlePrevNext(1)}
                disabled={!nextChapterTarget}
              >
                <span>{nextChapterTarget ? `${nextChapterTarget.book.name} ${nextChapterTarget.chapter}` : 'End'}</span>
                <ChevronRight size={18} aria-hidden='true' />
              </button>
            </footer>
          ) : null}
        </div>

        {splitView && partnerTab && partnerLocationResolved ? (
          <div
            className={`reader-split-pane ${activeSplitPane === 'partner' ? 'is-active-pane' : ''}`}
            aria-label='Split view partner pane'
            tabIndex={0}
            onFocus={() => setActiveSplitPane('partner')}
            onPointerDown={() => setActiveSplitPane('partner')}
          >
            <div className='reader-split-side-nav' aria-label='Partner pane navigation'>
              <button
                type='button'
                className='reader-split-side-btn is-prev'
                onClick={() => handlePartnerChapter(-1)}
                disabled={partnerLocationResolved.chapter <= 1}
                aria-label='Previous chapter for partner pane'
                title='Previous chapter'
              >
                <ChevronLeft size={16} aria-hidden='true' />
              </button>
              <button
                type='button'
                className='reader-split-side-btn is-next'
                onClick={() => handlePartnerChapter(1)}
                disabled={partnerLocationResolved.chapter >= (partnerBook?.total || 1)}
                aria-label='Next chapter for partner pane'
                title='Next chapter'
              >
                <ChevronRight size={16} aria-hidden='true' />
              </button>
            </div>
            <div className='reader-split-header'>
              <span className='reader-split-tag'>Partner</span>
              <span className='reader-split-title'>
                {`${partnerBook?.name || ''} ${partnerLocationResolved.chapter}`}
              </span>
              <span className='reader-split-version'>
                {versions.find(version => version.value === partnerLocationResolved.version)?.label || partnerLocationResolved.version}
              </span>
              <div className='reader-split-controls'>
                <select
                  value={partnerLocationResolved.bookValue}
                  aria-label='Book for partner pane'
                  title='Book'
                  onChange={event => setPartnerLocation({ ...partnerLocationResolved, bookValue: event.target.value, chapter: 1 })}
                >
                  {books.map(book => (
                    <option key={book.value} value={book.value}>{book.name}</option>
                  ))}
                </select>
                <select
                  value={partnerLocationResolved.chapter}
                  aria-label='Chapter for partner pane'
                  title='Chapter'
                  onChange={event => setPartnerLocation({ ...partnerLocationResolved, chapter: Number(event.target.value) })}
                >
                  {Array.from({ length: partnerBook?.total || 1 }, (_, index) => index + 1).map(chapter => (
                    <option key={chapter} value={chapter}>{chapter}</option>
                  ))}
                </select>
                <select
                  value={partnerLocationResolved.version}
                  aria-label='Translation for partner pane'
                  title='Translation'
                  onChange={event => setPartnerLocation({ ...partnerLocationResolved, version: event.target.value })}
                >
                  {sortVersionsForMenu(versions).filter(version => version.hasWebData !== false).map(version => (
                    <option key={version.value} value={version.value}>{version.label || version.value}</option>
                  ))}
                </select>
              </div>
            </div>
            <div
              className='reader-split-verse-list'
              style={{
                '--reader-current-font-size': `${fontSize}px`,
                '--reader-current-font-family': fontFamily,
              }}
            >
              {partnerState.loading ? (
                <div className='reader-split-state'>Loading partner translation…</div>
              ) : partnerState.error ? (
                <div className='reader-split-state'>{partnerState.error}</div>
              ) : partnerState.verses.length ? (
                partnerState.verses.map(verse => (
                  <div key={`${partnerLocationResolved.version}-${verse.verse}`} className='reader-split-verse'>
                    <span className='reader-split-verse-num'>{verse.verse}</span>
                    <span className='reader-split-verse-text'>{verse.content}</span>
                  </div>
                ))
              ) : (
                <div className='reader-split-state'>No verses available for this translation.</div>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {chapterMoreOpen ? (
        <div className='reader-mobile-more-panel' aria-label='More reader controls'>
                  <div className='reader-mobile-more-row reader-mobile-mode-row' aria-label='Reader audio and focus controls'>
                    <span className='reader-mobile-more-icon' aria-hidden='true'>
                      {audioPlaying ? <VolumeX size={16} aria-hidden='true' /> : <Volume2 size={16} aria-hidden='true' />}
                    </span>
                    <span className='reader-mobile-more-label'>Reading</span>
                    <div className='reader-mobile-mode-segment reader-mobile-action-segment' role='group' aria-label='Audio'>
                      <button
                        type='button'
                        className={audioPlaying ? 'is-active' : ''}
                        onClick={() => {
                          handleToggleAudio();
                          setChapterMoreOpen(false);
                        }}
                        aria-pressed={audioPlaying}
                      >
                        Audio
                      </button>
                    </div>
                  </div>

                  <div className='reader-mobile-more-row reader-mobile-font-row' aria-label='Reader font size'>
                    <span className='reader-mobile-more-icon' aria-hidden='true'>
                      <Type size={16} aria-hidden='true' />
                    </span>
                    <span className='reader-mobile-more-label'>Text size</span>
                    <div className='reader-mobile-font-inline'>
                      <button
                        type='button'
                        className='reader-mobile-more-control'
                        onClick={() => onFontSize(Math.max(15, Number(fontSize || 19) - 2))}
                        disabled={fontSize <= 15}
                        aria-label='Decrease reader font size'
                      >
                        <Minus size={15} aria-hidden='true' />
                      </button>
                      <span className='reader-mobile-font-value' aria-hidden='true'>
                        {Number(fontSize || 19)}px
                      </span>
                      <button
                        type='button'
                        className='reader-mobile-more-control'
                        onClick={() => onFontSize(Math.min(30, Number(fontSize || 19) + 2))}
                        disabled={fontSize >= 30}
                        aria-label='Increase reader font size'
                      >
                        <Plus size={15} aria-hidden='true' />
                      </button>
                    </div>
                  </div>

                  <div className='reader-mobile-more-row reader-mobile-font-family-row' aria-label='Reader font family'>
                    <span className='reader-mobile-more-icon' aria-hidden='true'>
                      <Type size={16} aria-hidden='true' />
                    </span>
                    <span className='reader-mobile-more-label'>Font</span>
                    <label className='reader-mobile-more-control reader-mobile-font-choice reader-mobile-font-select'>
                      <span>{fontChoices.find(choice => choice.family === fontFamily)?.label || 'Font'}</span>
                      <select
                        value={fontFamily}
                        onChange={event => onFontFamily(event.target.value)}
                        aria-label='Reader font'
                      >
                        {fontChoices.map(choice => (
                          <option key={choice.id} value={choice.family}>
                            {choice.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className='reader-mobile-more-row reader-mobile-theme-row' aria-label='Reader themes'>
                    <span className='reader-mobile-more-icon' aria-hidden='true'>
                      <Palette size={16} aria-hidden='true' />
                    </span>
                    <span className='reader-mobile-more-label'>Theme</span>
                    <div className='reader-mobile-theme-swatches'>
                      {readerThemes.map(theme => (
                        <button
                          key={theme.id}
                          type='button'
                          className={`reader-mobile-theme-swatch ${readerTheme === theme.id ? 'is-active' : ''}`}
                          style={{ background: theme.background, color: theme.text }}
                          onClick={() => onReaderTheme(theme.id)}
                          aria-label={theme.name}
                          title={theme.name}
                        />
                      ))}
                    </div>
                  </div>

                  {onThemeMode ? (
                    <div className='reader-mobile-more-row reader-mobile-mode-row' aria-label='Display mode'>
                      <span className='reader-mobile-more-icon' aria-hidden='true'>
                        {themeMode === 'dark' ? <Moon size={16} aria-hidden='true' /> : <Sun size={16} aria-hidden='true' />}
                      </span>
                      <span className='reader-mobile-more-label'>Mode</span>
                      <div className='reader-mobile-mode-segment' role='group' aria-label='Light or dark mode'>
                        <button
                          type='button'
                          className={themeMode === 'light' ? 'is-active' : ''}
                          onClick={() => onThemeMode('light')}
                          aria-pressed={themeMode === 'light'}
                        >
                          Light
                        </button>
                        <button
                          type='button'
                          className={themeMode === 'dark' ? 'is-active' : ''}
                          onClick={() => onThemeMode('dark')}
                          aria-pressed={themeMode === 'dark'}
                        >
                          Dark
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <div className='reader-mobile-more-row reader-mobile-link-row' aria-label='Share'>
                    <span className='reader-mobile-more-icon' aria-hidden='true'>
                      <Share2 size={16} aria-hidden='true' />
                    </span>
                    <span className='reader-mobile-more-label'>Share</span>
                    <button type='button' className='reader-mobile-more-link' onClick={handleShareChapter}>
                      Share chapter
                    </button>
                  </div>
                </div>
              ) : null}

              {chapterNoteOpen || chapterActions?.note ? (
                <div className='reader-chapter-note-panel'>
                  {chapterNoteOpen ? (
                    <>
                      <label className='reader-chapter-note-field'>
                        <span>{`Note for ${currentBook.name} ${activeTab.chapter}`}</span>
                        <textarea
                          rows={4}
                          value={chapterNoteDraft}
                          spellCheck
                          placeholder='Write a note for this chapter'
                          onChange={event => setChapterNoteDraft(event.target.value)}
                        />
                      </label>
                      <div className='reader-chapter-note-actions'>
                        <button type='button' className='reader-chapter-action-btn is-active' onClick={handleSaveCurrentChapterNote}>
                          Save note
                        </button>
                        <button type='button' className='reader-chapter-action-btn' onClick={() => setChapterNoteOpen(false)}>
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <button type='button' className='reader-chapter-note-display' onClick={() => setChapterNoteOpen(true)}>
                      <StickyNote size={16} aria-hidden='true' />
                      <span>{chapterActions.note}</span>
                    </button>
                  )}
                </div>
              ) : null}
    </section>
  );
}
