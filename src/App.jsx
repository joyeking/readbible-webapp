import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogIn, LogOut, Menu, Moon, RefreshCw, Settings, Sun, UserPlus, UserRound } from 'lucide-react';
import Sidebar from './components/Sidebar.jsx';
import SiteNav from './components/SiteNav.jsx';
import Reader from './components/Reader.jsx';
import LandingPage from './components/LandingPage.jsx';
import LibraryPage from './components/LibraryPage.jsx';
import SavedPage from './components/SavedPage.jsx';
import SearchOverlay from './components/SearchOverlay.jsx';
import VerseNotesPage from './components/VerseNotesPage.jsx';
import BlueprintPage from './components/BlueprintPage.jsx';
import PrayerPage from './components/PrayerPage.jsx';
import SettingsPage from './components/SettingsPage.jsx';
import StudyToolsPage from './components/StudyToolsPage.jsx';
import ComparePage from './components/ComparePage.jsx';
import PlansPage from './components/PlansPage.jsx';
import HelpPage from './components/HelpPage.jsx';
import AuthPage from './components/AuthPage.jsx';
import {
  BOOKS,
  DEFAULT_READING_PLANS,
  FONT_CHOICES,
  getBookByValue,
  getLocationLabel,
  getVersionByValue,
  READER_THEME_OPTIONS,
  createLocationKey,
  isVersionAvailable,
  VERSIONS,
  parseReference,
} from './data/catalog.js';
import {
  fetchDailyVerse,
  getCachedDailyVerse,
  getDailyVerse,
  loadChapterResult,
  prefetchChapterResult,
  saveDailyVerseCache,
  searchBible,
} from './data/scripture.js';
import { LIBRARY_CATALOG } from './data/libraryCatalog.js';
import { BLUEPRINT_SECTIONS } from './data/blueprint.js';
import { appPaths } from './routes/paths';
import { useReadingStore } from './stores/readingStore';
import { useReaderChromeStore } from './stores/readerChromeStore';
import { recordReadingDay } from './lib/streak.js';
import { useAuthStore } from './stores/authStore';
import { authRequest, getDesktopDownloadLinks } from './lib/authClient.js';
import { approveOAuthAuthorization, getOAuthAuthorizationDetails } from './lib/oauthClient';
import {
  bookValueFromApiName,
  deleteSavedItem,
  mergeCloudCollections,
  pullReadingProgress,
  pushReadingProgress,
  pushSavedItem,
  syncSavedCollections,
} from './lib/cloudSync.js';
import { getDateKey, getDayIndexForDate, getChapterRangeForDay, getTodayReading, isTimeDueNow, mergePlanLibraries, normalizePlan } from './lib/planUtils.js';
import {
  getNotificationPermission,
  hasNotificationFiredToday,
  markNotificationFired,
  requestNotificationPermission,
  showOsNotification,
} from './lib/notifications.js';
import readBibleLogo from './assets/read_bible_icon_production.png';
import { handleTapFeedback } from './lib/haptics.js';

const MAIN_MENU_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'read', label: 'Read' },
  { id: 'plans', label: 'Reading Plans' },
  { id: 'saved', label: 'Bookmarks / Highlights' },
  { id: 'notes', label: 'Notes' },
  { id: 'prayerList', label: 'Prayer List' },
  { id: 'studyTools', label: 'Study Tools' },
  { id: 'compare', label: 'Compare & Reference' },
];

const SETTINGS_EDIT_ITEMS = [
  { id: 'settings', label: 'Settings' },
];

const INITIAL_TAB = {
  id: 'tab-1',
  bookValue: 'Gen',
  chapter: 1,
  verse: 1,
  version: 'kjv',
};

const WEB_STATE_STORAGE_KEY = 'readbible.web-state.v1';
const SAVED_STATE_BACKUP_PREFIX = 'readbible.saved-state-backup.';
const MAX_SAVED_STATE_BACKUPS = 3;
const CLOUD_SAVED_SYNC_INTERVAL_MS = 30000;
const WEB_MEMORY_EXPORT_VERSION = 1;
const SIDEBAR_MIN_WIDTH = 204;
const SIDEBAR_MAX_WIDTH = 340;

function createTabId() {
  return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clampSidebarWidth(value) {
  const parsed = parseInt(value || 224, 10);
  return Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, Number.isFinite(parsed) ? parsed : 224));
}

function clampChapter(bookValue, chapter) {
  const book = getBookByValue(bookValue);
  return Math.min(book.total, Math.max(1, chapter));
}

function normalizeTab(tab, fallback = INITIAL_TAB) {
  const nextBook = getBookByValue(tab?.bookValue || fallback.bookValue);
  const nextVersion = getVersionByValue(tab?.version || fallback.version);
  return {
    id: tab?.id || createTabId(),
    bookValue: nextBook.value,
    chapter: clampChapter(nextBook.value, parseInt(tab?.chapter || fallback.chapter || 1, 10)),
    verse: Math.max(1, parseInt(tab?.verse || fallback.verse || 1, 10)),
    version: nextVersion.value,
  };
}

function withDefaults(location, fallback) {
  return {
    version: location.version || fallback.version,
    bookValue: location.bookValue || fallback.bookValue,
    chapter: clampChapter(location.bookValue || fallback.bookValue, location.chapter || fallback.chapter || 1),
    verse: Math.max(1, location.verse || fallback.verse || 1),
  };
}

function getDefaultSavedState(savedState = {}) {
  return {
    bookmarks: savedState.bookmarks || {},
    highlights: savedState.highlights || {},
    notes: savedState.notes || {},
    chapterLikes: savedState.chapterLikes || {},
    chapterBookmarks: savedState.chapterBookmarks || {},
    chapterNotes: savedState.chapterNotes || {},
  };
}

function createChapterKey(location) {
  return `${location.version}:${location.bookValue}:${location.chapter}:chapter`;
}

function normalizeRecentEntry(entry) {
  if (!entry || !entry.bookValue) {
    return null;
  }
  const book = getBookByValue(entry.bookValue);
  if (!book) {
    return null;
  }
  const chapter = clampChapter(book.value, parseInt(entry.chapter || 1, 10));
  const verse = Math.max(1, parseInt(entry.verse || 1, 10));
  return {
    key: `${book.value}:${chapter}:${verse}`,
    bookValue: book.value,
    chapter,
    verse,
    label: `${book.name} ${chapter}:${verse}`,
  };
}

function getChapterLabel(location) {
  const book = getBookByValue(location.bookValue);
  return `${book.name} ${location.chapter}`;
}

function loadPersistedWebState() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(WEB_STATE_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    const parsedTabs = Array.isArray(parsed.tabs) ? parsed.tabs.map(tab => normalizeTab(tab)).filter(Boolean) : [];
    const tabs = parsedTabs.length ? parsedTabs : [normalizeTab(INITIAL_TAB)];
    const activeTabId = tabs.find(tab => tab.id === parsed.activeTabId) ? parsed.activeTabId : tabs[0].id;
    return {
      themeMode: parsed.themeMode === 'dark' ? 'dark' : 'light',
      sidebarExpanded: typeof parsed.sidebarExpanded === 'boolean' ? parsed.sidebarExpanded : true,
      sidebarWidth: clampSidebarWidth(parsed.sidebarWidth),
      activePage: parsed.activePage === 'home' ? 'landing' : parsed.activePage || 'landing',
      activeSidebarPanel: parsed.activeSidebarPanel || 'home',
      libraryType: parsed.libraryType || 'study',
      fontSize: Math.max(15, Math.min(30, parseInt(parsed.fontSize || 19, 10))),
      fontFamily: parsed.fontFamily || FONT_CHOICES[0].family,
      readerTheme: READER_THEME_OPTIONS.some(theme => theme.id === parsed.readerTheme) ? parsed.readerTheme : 'original',
      tabs,
      activeTabId,
      plans: Array.isArray(parsed.plans) && parsed.plans.length ? parsed.plans.map(normalizePlan) : DEFAULT_READING_PLANS,
      savedState: getDefaultSavedState(parsed.savedState),
      recentLocations: (Array.isArray(parsed.recentLocations) ? parsed.recentLocations : [])
        .map(normalizeRecentEntry)
        .filter(Boolean)
        .slice(0, 12),
    };
  } catch (error) {
    return null;
  }
}

function persistWebState(state) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  window.localStorage.setItem(WEB_STATE_STORAGE_KEY, JSON.stringify(state));
}

function getSavedStateCount(savedState = {}) {
  return (
    Object.keys(savedState.bookmarks || {}).length +
    Object.keys(savedState.highlights || {}).length +
    Object.keys(savedState.notes || {}).length +
    Object.keys(savedState.chapterLikes || {}).length +
    Object.keys(savedState.chapterBookmarks || {}).length +
    Object.keys(savedState.chapterNotes || {}).length
  );
}

function createMemorySnapshot(state) {
  return {
    type: 'readbible-web-memory',
    version: WEB_MEMORY_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    syncTargets: ['web-localStorage', 'electron-import'],
    storageKey: WEB_STATE_STORAGE_KEY,
    data: state,
  };
}

// Keep a local, timestamped copy of every saved collection before a cloud
// merge. Merges are additive, but this guarantees a recovery point even if a
// browser storage issue ever loses the live copy.
function backupSavedState(savedState) {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const stamp = Date.now();
    window.localStorage.setItem(
      `${SAVED_STATE_BACKUP_PREFIX}${stamp}`,
      JSON.stringify({ backedUpAt: new Date(stamp).toISOString(), savedState }),
    );
    const keys = Object.keys(window.localStorage)
      .filter(key => key.startsWith(SAVED_STATE_BACKUP_PREFIX))
      .sort()
      .reverse();
    keys.slice(MAX_SAVED_STATE_BACKUPS).forEach(key => {
      try { window.localStorage.removeItem(key); } catch { /* ignore */ }
    });
  } catch {
    // A full/quota-limited localStorage must never block syncing.
  }
}

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function getTodayLabel() {
  return new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getAccountDisplayName(profileUser) {
  return profileUser?.user?.name || profileUser?.user?.email?.split('@')[0] || 'Friend';
}

function getAccountInitials(profileUser) {
  const name = getAccountDisplayName(profileUser);
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('') || 'F';
}

function getAccountAvatarUrl(profileUser) {
  const url = profileUser?.user?.avatarUrl;
  return typeof url === 'string' && url ? url : '';
}

function getChristWordsColor(backgroundColor) {
  const hex = String(backgroundColor || '').replace('#', '');
  if (hex.length !== 6) return '#b3261e';
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  return luminance < 0.45 ? '#ff8a80' : '#b3261e';
}

function getMutedReaderColor(textColor) {
  const hex = String(textColor || '').replace('#', '');
  if (hex.length !== 6) {
    return 'rgba(42, 36, 29, 0.7)';
  }

  const rgb = {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };

  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.68)`;
}

function getSavedVersePreview(location, verses) {
  const verse = verses.find(item => item.verse === location.verse);
  return verse?.content || '';
}

export default function App() {
  const routerLocation = useLocation();
  const navigate = useNavigate();
  const setReadingStoreTabs = useReadingStore(state => state.setTabs);
  const resetReaderChrome = useReaderChromeStore(state => state.reset);
  const authStatus = useAuthStore(state => state.status);
  const authUser = useAuthStore(state => state.user);
  const authBusy = useAuthStore(state => state.busy);
  const initAuth = useAuthStore(state => state.init);
  const signUpWithEmail = useAuthStore(state => state.signUp);
  const signInWithEmail = useAuthStore(state => state.signIn);
  const signInWithPasskey = useAuthStore(state => state.signInWithPasskey);
  const registerPasskey = useAuthStore(state => state.registerPasskey);
  const signOutFromStore = useAuthStore(state => state.signOut);
  const sendPasswordReset = useAuthStore(state => state.sendPasswordReset);
  const updatePassword = useAuthStore(state => state.updatePassword);
  useEffect(() => {
    if (authStatus !== 'authenticated' || routerLocation.pathname !== appPaths.auth) return;
    const query = new URLSearchParams(routerLocation.search);
    if (query.get('daily-verse-reminder') === '1' && !query.has('authorization_id') && !query.has('reset')) {
      navigate(appPaths.home, { replace: true });
    }
  }, [authStatus, navigate, routerLocation.pathname, routerLocation.search]);
  const persistedState = useMemo(() => loadPersistedWebState(), []);
  const [themeMode, setThemeMode] = useState(persistedState?.themeMode || 'light');
  const [sidebarExpanded, setSidebarExpanded] = useState(persistedState?.sidebarExpanded ?? true);
  const [sidebarWidth, setSidebarWidth] = useState(clampSidebarWidth(persistedState?.sidebarWidth));
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activePage, setActivePage] = useState(persistedState?.activePage || 'landing');
  const [activeSidebarPanel, setActiveSidebarPanel] = useState(persistedState?.activeSidebarPanel || 'home');
  const [libraryType, setLibraryType] = useState(persistedState?.libraryType || 'study');
  const [globalSearch, setGlobalSearch] = useState('');
  const [fontSize, setFontSize] = useState(persistedState?.fontSize || 19);
  const [fontFamily, setFontFamily] = useState(persistedState?.fontFamily || FONT_CHOICES[0].family);
  const [readerTheme, setReaderTheme] = useState(persistedState?.readerTheme || 'original');
  const [tabs, setTabs] = useState(() => {
    const persistedTabs = Array.isArray(persistedState?.tabs) ? persistedState.tabs.filter(Boolean) : [];
    return persistedTabs.length ? persistedTabs : [normalizeTab(INITIAL_TAB)];
  });
  const [activeTabId, setActiveTabId] = useState(() => persistedState?.activeTabId || tabs[0]?.id || INITIAL_TAB.id);
  const [plans, setPlans] = useState(() =>
    (persistedState?.plans && persistedState.plans.length ? persistedState.plans : DEFAULT_READING_PLANS).map(normalizePlan),
  );
  const [savedState, setSavedState] = useState(() => getDefaultSavedState(persistedState?.savedState));
  const [recentLocations, setRecentLocations] = useState(() => persistedState?.recentLocations || []);
  const [readerNotice, setReaderNotice] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileMode, setProfileMode] = useState('login');
  const [profileStatus, setProfileStatus] = useState('');
  const [savedSyncStatus, setSavedSyncStatus] = useState('');
  const [memoryBusy, setMemoryBusy] = useState(false);
  // Desktop OAuth sign-in: the desktop app opens the Supabase OAuth authorize
  // URL, and the browser lands on this app's consent page (/auth?authorization_id=...).
  // When the user is already signed in here we auto-approve so the desktop
  // finishes instantly with no email step; otherwise the auth form is shown and
  // approval runs right after sign-in.
  const [oauthConsentId, setOauthConsentId] = useState('');
  const [oauthConsentBusy, setOauthConsentBusy] = useState(false);
  const [oauthConsentError, setOauthConsentError] = useState('');
  const [oauthConsentDone, setOauthConsentDone] = useState(false);
  const oauthApprovalStartedRef = useRef(false);
  const profileMenuRef = useRef(null);
  const savedStateRef = useRef(savedState);
  savedStateRef.current = savedState;
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const plansRef = useRef(plans);
  plansRef.current = plans;
  const cloudSyncedUserIdRef = useRef(null);
  const cloudPullDoneRef = useRef(false);
  // Bumped when a cloud pull finishes so the debounced progress/memory push
  // effects also run for a user who signs in without touching the reader.
  const [cloudSyncTick, setCloudSyncTick] = useState(0);
  // A local reader action always wins over a late-arriving cloud pull.
  const userMovedRef = useRef(false);
  // Live mirror of activePage: the cloud-pull effect runs after an await, so it
  // must read the current page rather than the render-time closure value.
  const activePageRef = useRef(activePage);
  activePageRef.current = activePage;
  const savedSyncInFlightRef = useRef(null);
  const lastSavedBackupRef = useRef(0);

  // Additive cloud merge: cloud items fill gaps, the newer version of an
  // existing item wins, and nothing is ever removed from this browser. A
  // timestamped local backup is taken before the first merge in an hour.
  const mergeAndApplyCloudCollections = useCallback(cloud => {
    if (Date.now() - lastSavedBackupRef.current > 60 * 60 * 1000) {
      backupSavedState(savedStateRef.current);
      lastSavedBackupRef.current = Date.now();
    }
    const { merged, localOnly } = mergeCloudCollections(savedStateRef.current, cloud);
    if (JSON.stringify(merged) !== JSON.stringify(savedStateRef.current)) {
      setSavedState(merged);
    }
    return localOnly;
  }, []);

  const syncAccountSavedItems = useCallback(() => {
    const { user, status } = useAuthStore.getState();
    if (!user || status !== 'authenticated') {
      return Promise.reject(new Error('Sign in to sync saved items.'));
    }
    if (savedSyncInFlightRef.current?.userId === user.id) {
      return savedSyncInFlightRef.current.promise;
    }
    const promise = syncSavedCollections(cloud => {
      const account = useAuthStore.getState();
      if (account.status !== 'authenticated' || account.user?.id !== user.id) {
        throw new Error('The signed-in account changed during sync.');
      }
      return mergeAndApplyCloudCollections(cloud);
    }).finally(() => {
      if (savedSyncInFlightRef.current?.promise === promise) savedSyncInFlightRef.current = null;
    });
    savedSyncInFlightRef.current = { userId: user.id, promise };
    return promise;
  }, [mergeAndApplyCloudCollections]);

  const [chapterState, setChapterState] = useState({
    verses: [],
    loading: true,
    error: null,
  });

  const activeTab = useMemo(() => tabs.find(tab => tab.id === activeTabId) || tabs[0] || normalizeTab(INITIAL_TAB), [tabs, activeTabId]);
  // Supabase session mapped onto the profileUser shape the existing UI expects.
  const profileUser = useMemo(
    () => (authUser ? { user: { id: authUser.id, name: authUser.name, email: authUser.email, avatarUrl: authUser.avatarUrl } } : null),
    [authUser],
  );
  const profileBusy = memoryBusy || authBusy;
  const activeBook = useMemo(() => getBookByValue(activeTab.bookValue), [activeTab.bookValue]);
  const activeVersion = useMemo(() => getVersionByValue(activeTab.version), [activeTab.version]);
  const activeLocation = useMemo(
    () => ({
      bookValue: activeTab.bookValue,
      chapter: activeTab.chapter,
      verse: activeTab.verse,
      version: activeTab.version,
    }),
    [activeTab],
  );
  const activeChapterLocation = useMemo(
    () => ({
      bookValue: activeTab.bookValue,
      chapter: activeTab.chapter,
      verse: 1,
      version: activeTab.version,
    }),
    [activeTab.bookValue, activeTab.chapter, activeTab.version],
  );
  const currentVerses = chapterState.verses;
  const todayKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  }, []);
  const [dailyVerse, setDailyVerse] = useState(
    () => getCachedDailyVerse(todayKey) || getDailyVerse(new Date(todayKey)),
  );
  useEffect(() => {
    let active = true;
    fetchDailyVerse()
      .then(verse => {
        if (!active) return;
        setDailyVerse(verse);
        saveDailyVerseCache(todayKey, verse);
      })
      .catch(() => {
        // Keep the offline verse when the daily feed is unreachable.
      });
    return () => {
      active = false;
    };
  }, [todayKey]);
  const dateLabel = useMemo(() => getTodayLabel(), []);
  const activeReaderTheme = useMemo(
    () => READER_THEME_OPTIONS.find(theme => theme.id === readerTheme) || READER_THEME_OPTIONS[0],
    [readerTheme],
  );
  const activeChapterKey = useMemo(() => createChapterKey(activeLocation), [activeLocation]);
  const chapterActions = useMemo(
    () => ({
      isLoved: Boolean(savedState.chapterLikes[activeChapterKey]),
      isBookmarked: Boolean(savedState.chapterBookmarks[activeChapterKey]),
      note: savedState.chapterNotes[activeChapterKey]?.text || '',
    }),
    [activeChapterKey, savedState.chapterBookmarks, savedState.chapterLikes, savedState.chapterNotes],
  );
  const displayModeLabel = themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  const cleanReadingActive = activePage === 'reader';
  const memoryPayload = useMemo(
    () => ({
      themeMode,
      sidebarExpanded,
      sidebarWidth,
      activePage,
      activeSidebarPanel,
      libraryType,
      fontSize,
      fontFamily,
      readerTheme,
      tabs,
      activeTabId,
      plans,
      savedState,
      recentLocations,
    }),
    [
      themeMode,
      sidebarExpanded,
      sidebarWidth,
      activePage,
      activeSidebarPanel,
      libraryType,
      fontSize,
      fontFamily,
      readerTheme,
      tabs,
      activeTabId,
      plans,
      savedState,
      recentLocations,
    ],
  );
  const memoryStatus = useMemo(() => {
    const serialized = JSON.stringify(memoryPayload);
    return {
      enabled: true,
      storageKey: WEB_STATE_STORAGE_KEY,
      savedItemCount: getSavedStateCount(savedState),
      tabCount: tabs.length,
      estimatedBytes: new Blob([serialized]).size,
      lastSavedLabel: 'Autosaved in this browser',
      syncFormat: `ReadBible memory v${WEB_MEMORY_EXPORT_VERSION}`,
    };
  }, [memoryPayload, savedState, tabs.length]);

  useEffect(() => {
    // Prevent the main page from scrolling in the background while the mobile
    // sidebar drawer is open.
    document.body.style.overflow = mobileSidebarOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileSidebarOpen]);

  useEffect(() => {
    const parts = routerLocation.pathname.split('/').filter(Boolean);
    // An empty path is the public root, which serves the approved landing page.
    const route = parts[0] || 'welcome';

    if (route === 'bible') {
      const routeBook = parts[1];
      const routeChapter = parseInt(parts[2] || '1', 10);
      const book = routeBook ? getBookByValue(routeBook) : activeBook;
      const chapter = Math.max(1, Math.min(book.total, Number.isFinite(routeChapter) ? routeChapter : 1));

      setActivePage('reader');
      setActiveSidebarPanel('read');
      setTabs(prev =>
        prev.map(tab => {
          if (tab.id !== activeTabId) {
            return tab;
          }
          // Preserve the verse when the URL matches the tab's current book/chapter
          // so refreshing the reader keeps the exact position the reader was on.
          const verse = tab.bookValue === book.value && tab.chapter === chapter ? tab.verse : 1;
          return { ...tab, bookValue: book.value, chapter, verse };
        }),
      );
      return;
    }

    if (route === 'notes') {
      setActivePage('notes');
      setActiveSidebarPanel('notes');
      return;
    }

    if (route === 'bookmarks') {
      setActivePage('saved');
      setActiveSidebarPanel('saved');
      return;
    }

    if (route === 'settings') {
      setActivePage('settings');
      setActiveSidebarPanel('settings');
      return;
    }

    if (route === 'prayer') {
      setActivePage('prayerList');
      setActiveSidebarPanel('prayerList');
      return;
    }

    if (route === 'plans') {
      setActivePage('plans');
      setActiveSidebarPanel('plans');
      return;
    }

    if (route === 'study-tools') {
      setActivePage('studyTools');
      setActiveSidebarPanel('studyTools');
      return;
    }

    if (route === 'compare') {
      setActivePage('compare');
      setActiveSidebarPanel('compare');
      return;
    }

    if (route === 'search') {
      setActivePage('reader');
      setActiveSidebarPanel('studyTools');
      return;
    }

    if (route === 'auth') {
      const searchParams = new URLSearchParams(routerLocation.search || '');
      const authorizationId = searchParams.get('authorization_id');

      setActivePage('auth');
      setActiveSidebarPanel('');
      setProfileMenuOpen(false);

      if (authorizationId) {
        // The desktop's OAuth authorization request: show the consent page and
        // auto-approve once the user is signed in on the web app.
        setOauthConsentId(authorizationId);
        setOauthConsentDone(false);
        setOauthConsentError('');
        oauthApprovalStartedRef.current = false;
      } else {
        setOauthConsentId('');
      }
      // Supabase password-recovery links land on /auth?reset=1 after the PKCE
      // code exchange; deep links may also request the forgot-password mode.
      if (searchParams.get('reset') === '1') {
        setProfileMode('reset');
      } else if (searchParams.get('mode') === 'forgot') {
        setProfileMode('forgot');
      }
      return;
    }

    if (route === 'help') {
      setActivePage('help');
      setActiveSidebarPanel('help');
      return;
    }

    if (route === 'welcome' || route === 'home') {
      // The landing page is the app's front door. '/home' is retained purely as
      // a legacy alias so older bookmarks and links still resolve here.
      setActivePage('landing');
      setActiveSidebarPanel('home');
      return;
    }
  }, [routerLocation.pathname, routerLocation.search]);

  // OAuth consent auto-approval for desktop sign-in. Once the user is signed
  // in (either already, or just now via the auth form), fetch the authorization
  // details and approve it so the desktop completes instantly. When consent was
  // already given, getAuthorizationDetails returns a redirect_url and we skip
  // straight to it.
  useEffect(() => {
    if (!oauthConsentId || authStatus !== 'authenticated' || oauthApprovalStartedRef.current) {
      return;
    }
    oauthApprovalStartedRef.current = true;
    setOauthConsentBusy(true);
    setOauthConsentError('');
    (async () => {
      try {
        const details = await getOAuthAuthorizationDetails(oauthConsentId);
        let redirectUrl = '';
        if (details && details.redirect_url) {
          redirectUrl = details.redirect_url;
        } else {
          redirectUrl = await approveOAuthAuthorization(oauthConsentId);
        }
        if (!redirectUrl) {
          throw new Error('The authorization request did not complete.');
        }
        setOauthConsentDone(true);
        window.location.replace(redirectUrl);
      } catch (error) {
        setOauthConsentBusy(false);
        setOauthConsentError(
          error && error.message ? error.message : 'Could not complete the desktop sign-in. Please try again.',
        );
        oauthApprovalStartedRef.current = false;
      }
    })();
  }, [oauthConsentId, authStatus]);

  // Keep the URL in sync with the active reader location. Reader navigation
  // (book/chapter selects, prev/next, search jumps) updates the tab state
  // directly, so without this the URL keeps pointing at the entry chapter and
  // a refresh would override the saved reading position. The pathname guard
  // matters on cold loads: the persisted activePage can still read 'reader'
  // before the URL-routing effect applies the actual route, and syncing then
  // would hijack deep links like /plans back to the saved chapter. (StrictMode
  // double-invokes mount effects, so a skip-once ref cannot guard this.)
  useEffect(() => {
    if (activePage !== 'reader') {
      return;
    }
    if (!routerLocation.pathname.startsWith(appPaths.bible)) {
      return;
    }
    const targetPath = appPaths.bibleChapter(activeLocation);
    if (routerLocation.pathname !== targetPath) {
      navigate(targetPath, { replace: true });
    }
  }, [activePage, activeLocation.bookValue, activeLocation.chapter, routerLocation.pathname, navigate]);

  useEffect(() => {
    setReadingStoreTabs(tabs, activeTabId);
  }, [activeTabId, setReadingStoreTabs, tabs]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.className = '';
      document.body.classList.add(`theme-${themeMode}`);
    }
  }, [themeMode]);

  useEffect(() => {
    let active = true;
    setChapterState(prev => ({
      verses: prev.verses,
      loading: true,
      error: null,
    }));

    loadChapterResult(activeChapterLocation)
      .then(result => {
        if (active) {
          setChapterState(result);
        }
      })
      .catch(error => {
        if (active) {
          setChapterState({
            verses: [],
            loading: false,
            error: error?.message || 'Unable to load this chapter.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [activeChapterLocation]);

  useEffect(() => {
    const chapter = activeTab.chapter;
    const total = activeBook.total;
    const version = activeTab.version;

    const targets = [];
    if (chapter + 1 <= total) {
      targets.push({ bookValue: activeTab.bookValue, chapter: chapter + 1, verse: 1, version });
    }
    if (chapter - 1 >= 1) {
      targets.push({ bookValue: activeTab.bookValue, chapter: chapter - 1, verse: 1, version });
    }

    for (const target of targets) {
      prefetchChapterResult(target);
    }
  }, [activeTab.bookValue, activeTab.chapter, activeTab.version, activeBook.total]);

  useEffect(() => {
    persistWebState(memoryPayload);
  }, [memoryPayload]);

  // Leaving the reader clears a pinned-hidden nav lock so the next reading
  // session starts with the normal scroll-driven behaviour.
  useEffect(() => {
    resetReaderChrome();
  }, [activePage, resetReaderChrome]);

  // Recently-read memory: every book/chapter/verse the reader lands on is
  // moved to the front of a capped list (most recent first, no duplicates).
  useEffect(() => {
    recordReadingDay();
    setRecentLocations(prev => {
      const entry = normalizeRecentEntry(activeLocation);
      if (!entry) {
        return prev;
      }
      if (prev[0] && prev[0].key === entry.key) {
        return prev;
      }
      return [entry, ...prev.filter(item => item.key !== entry.key)].slice(0, 12);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLocation.bookValue, activeLocation.chapter, activeLocation.verse]);

  useEffect(() => {
    function checkDueReminders() {
      const now = new Date();
      plans.forEach(plan => {
        const normalized = normalizePlan(plan);
        if (!normalized.remindersEnabled) {
          return;
        }
        if (!isTimeDueNow(normalized.reminderTime, now)) {
          return;
        }
        const todayReading = getTodayReading(normalized);
        if (!todayReading) {
          return;
        }
        const fireKey = `plan:${normalized.id}:${getDateKey(now)}`;
        if (hasNotificationFiredToday(fireKey)) {
          return;
        }
        markNotificationFired(fireKey);
        const title = `${normalized.title} — time to read`;
        const body = `Today's reading: ${todayReading.label}`;
        const delivered = showOsNotification(title, {
          body,
          tag: fireKey,
          onClick: () => {
            handleOpenPlanDay(normalized, getDateKey(now));
          },
        });
        if (delivered) {
          setReaderNotice(`${normalized.title}: ${todayReading.label} is ready to read.`);
        } else {
          setReaderNotice(`${title}. ${body}`);
        }
      });
    }

    checkDueReminders();
    const timer = window.setInterval(checkDueReminders, 30000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans]);

  useEffect(() => {
    if (!readerNotice) {
      return undefined;
    }
    const timer = window.setTimeout(() => setReaderNotice(''), 2600);
    return () => window.clearTimeout(timer);
  }, [readerNotice]);

  useEffect(() => {
    if (!profileMenuOpen) {
      return undefined;
    }

    function handlePointerDown(event) {
      if (!profileMenuRef.current?.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    // Restores the persisted Supabase session once and keeps the listener
    // attached for token refreshes, OAuth callbacks, and sign-outs.
    initAuth();
  }, [initAuth]);

  // Pull the account's saved collections once per sign-in and merge them into
  // the local state (union: local wins on conflicts, cloud fills gaps), then
  // push any local-only items up so the account learns about them. Also
  // restores the reading position when this device hasn't been used yet.
  useEffect(() => {
    if (authStatus !== 'authenticated' || !authUser?.id) {
      cloudSyncedUserIdRef.current = null;
      cloudPullDoneRef.current = false;
      return undefined;
    }
    if (cloudSyncedUserIdRef.current === authUser.id) {
      return undefined;
    }
    // A new sign-in starts fresh: whatever the account has is the position
    // to resume from unless the user moves locally after this point.
    setSavedSyncStatus('');
    userMovedRef.current = false;
    cloudSyncedUserIdRef.current = authUser.id;
    cloudPullDoneRef.current = false;
    let cancelled = false;
    (async () => {
      try {
        const [progress] = await Promise.all([
          pullReadingProgress().catch(() => null),
          syncAccountSavedItems().catch(() => {}),
        ]);
        if (cancelled) return;
        // Whether this device still sits on the untouched starter tab. Used
        // below to decide if a cloud position may safely be restored.
        const first = tabsRef.current[0];
        const pristine =
          tabsRef.current.length === 1 &&
          first.id === INITIAL_TAB.id &&
          first.bookValue === INITIAL_TAB.bookValue &&
          first.chapter === INITIAL_TAB.chapter &&
          first.verse === INITIAL_TAB.verse &&
          first.version === INITIAL_TAB.version;
        // Settings, tabs, recent locations and plans all live in the shared
        // memory blob the desktop app writes. Loading them here makes phone,
        // desktop web and the desktop app converge on one reading setup.
        try {
          const payload = await authRequest('/api/memory');
          const envelope = (payload && payload.memory && payload.memory.data) || {};
          const cloudState =
            envelope && typeof envelope.data === 'object' && envelope.data ? envelope.data : {};
          const merged = mergePlanLibraries(
            plansRef.current,
            Array.isArray(cloudState.plans) ? cloudState.plans : [],
          );
          if (!cancelled) {
            // activePage is left alone on purpose: the landing page stays the
            // front door instead of being hijacked by a synced page value.
            applyCloudMemoryState(cloudState);
            setPlans(merged);
            // The progress endpoint wins over a stale tab snapshot. Applying
            // it here (instead of navigate()) also keeps the landing page put.
            if (
              progress &&
              !userMovedRef.current &&
              (activePageRef.current !== 'reader' || pristine)
            ) {
              const cloudTabs = Array.isArray(cloudState.tabs) && cloudState.tabs.length
                ? cloudState.tabs.map(tab => normalizeTab(tab)).filter(Boolean)
                : [];
              const targetId = cloudTabs.find(tab => tab.id === cloudState.activeTabId)?.id || cloudTabs[0]?.id;
              applyCloudReadingPosition(progress, targetId);
            }
          }
          await authRequest('/api/memory', {
            method: 'PATCH',
            body: JSON.stringify({ data: { ...envelope, data: { ...cloudState, plans: merged } } }),
          });
        } catch (memorySyncError) {
          // Memory sync is best-effort; the structured sync above already ran.
        }
      } catch (error) {
        // Pull failure is non-fatal: the local copy stays authoritative and
        // the next sign-in retries.
      } finally {
        if (!cancelled) {
          cloudPullDoneRef.current = true;
          // Wake the debounced push effects so a user who signs in without
          // touching the reader still uploads this device's state.
          setCloudSyncTick(tick => tick + 1);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authStatus, authUser?.id, syncAccountSavedItems]);

  // Auto-refresh saved items from the account so highlights, notes and
  // bookmarks saved in another browser/device show up here without a reload.
  // The merge is additive: local items are never removed, and anything the
  // account is missing is uploaded back on the same pass.
  useEffect(() => {
    if (authStatus !== 'authenticated' || !authUser?.id) return undefined;

    function runAutoSync() {
      syncAccountSavedItems().catch(() => {
        // Transient/offline failure: keep the local copy and retry later.
      });
    }

    const timer = window.setInterval(runAutoSync, CLOUD_SAVED_SYNC_INTERVAL_MS);
    function handleFocus() { runAutoSync(); }
    function handleVisibility() {
      if (document.visibilityState === 'visible') runAutoSync();
    }
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [authStatus, authUser?.id, syncAccountSavedItems]);

  // Debounced reading-progress push: a signed-in user's current location
  // follows them across devices.
  useEffect(() => {
    if (authStatus !== 'authenticated' || !cloudPullDoneRef.current) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      pushReadingProgress(activeLocation).catch(() => {});
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [authStatus, cloudSyncTick, activeLocation.bookValue, activeLocation.chapter, activeLocation.verse, activeLocation.version]);

  // Debounced full-memory push: settings, tabs, recent locations, themes and
  // plans travel through the same blob the desktop app uses, so every device
  // ends up with the same reading setup.
  useEffect(() => {
    if (authStatus !== 'authenticated' || !cloudPullDoneRef.current) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      pushMemoryToCloud(memoryPayload).catch(() => {});
    }, 1600);
    return () => window.clearTimeout(timer);
  }, [authStatus, cloudSyncTick, memoryPayload]);

  // When a backgrounded phone tab comes back, refresh the reading position so
  // progress made on the desktop shows up without a sign-out/sign-in cycle.
  // An open reader is never disturbed mid-chapter.
  useEffect(() => {
    function handleVisibility() {
      if (document.visibilityState !== 'visible') return;
      if (authStatus !== 'authenticated' || activePageRef.current === 'reader') return;
      authRequest('/api/progress')
        .then(result => {
          if (result?.progress) applyCloudReadingPosition(result.progress);
        })
        .catch(() => {});
    }
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [authStatus]);

  const savedCollections = useMemo(
    () => ({
      bookmarkItems: Object.values(savedState.bookmarks),
      highlightItems: Object.values(savedState.highlights),
      noteItems: Object.values(savedState.notes),
    }),
    [savedState],
  );

  const pageLabel = useMemo(() => {
    if (activePage === 'reader') {
      return `${activeBook.name} ${activeLocation.chapter}`;
    }
    if (activePage === 'library') {
      return 'Library';
    }
    if (activePage === 'plans') {
      return 'Reading Plans';
    }
    if (activePage === 'saved') {
      return 'Saved';
    }
    if (activePage === 'notes') {
      return 'Notes';
    }
    if (activePage === 'blueprint') {
      return 'Bible Blueprint';
    }
    if (activePage === 'auth') {
      return 'Account';
    }
    if (activePage === 'help') {
      return 'Help & Support';
    }
    const item = [...MAIN_MENU_ITEMS, ...SETTINGS_EDIT_ITEMS].find(entry => entry.id === activeSidebarPanel);
    return item ? item.label : 'Home';
  }, [activeBook.name, activeLocation.chapter, activePage, activeSidebarPanel]);

  useEffect(() => {
    if (activePage !== 'reader') window.scrollTo(0, 0);
  }, [activePage]);

  const searchResults = useMemo(() => {
    const query = String(globalSearch || '').trim().toLowerCase();
    if (!query) {
      return [];
    }

    const results = [];

    DEFAULT_READING_PLANS.concat(plans)
      .filter((plan, index, list) => list.findIndex(item => item.id === plan.id) === index)
      .forEach(plan => {
        const haystack = `${plan.title} ${plan.subtitle}`.toLowerCase();
        if (haystack.includes(query)) {
          results.push({
            id: `plan-${plan.id}`,
            kind: 'plan',
            kindLabel: 'Reading plan',
            title: plan.title,
            meta: plan.subtitle,
            body: 'Open this reading plan in the reader.',
            payload: plan,
          });
        }
      });

    Object.values(savedState.bookmarks).forEach(item => {
      if (item.label.toLowerCase().includes(query)) {
        results.push({
          id: `bookmark-${item.key}`,
          kind: 'location',
          kindLabel: 'Bookmark',
          title: item.label,
          meta: 'Saved verse',
          body: 'Open this bookmarked verse.',
          payload: item,
        });
      }
    });

    Object.values(savedState.highlights).forEach(item => {
      if (item.label.toLowerCase().includes(query)) {
        results.push({
          id: `highlight-${item.key}`,
          kind: 'location',
          kindLabel: 'Highlight',
          title: item.label,
          meta: `Highlight ${item.color}`,
          body: 'Open this highlighted verse.',
          payload: item,
        });
      }
    });

    Object.values(savedState.notes).forEach(item => {
      const haystack = `${item.label} ${item.text}`.toLowerCase();
      if (haystack.includes(query)) {
        results.push({
          id: `verse-note-${item.key}`,
          kind: 'location',
          kindLabel: 'Verse note',
          title: item.label,
          meta: 'Reader note',
          body: item.text,
          payload: item,
        });
      }
    });

    Object.values(LIBRARY_CATALOG).forEach(category => {
      category.items.forEach(item => {
        const haystack = `${category.title} ${item.title} ${item.description}`.toLowerCase();
        if (haystack.includes(query)) {
          results.push({
            id: `library-${category.id}-${item.id}`,
            kind: 'library',
            kindLabel: 'Library',
            title: item.title,
            meta: category.title,
            body: item.description,
            payload: { libraryType: category.id },
          });
        }
      });
    });

    BLUEPRINT_SECTIONS.forEach(section => {
      const haystack = `${section.title} ${section.summary} ${section.emphasis}`.toLowerCase();
      if (haystack.includes(query)) {
        results.push({
          id: `blueprint-${section.id}`,
          kind: 'blueprint',
          kindLabel: 'Blueprint',
          title: section.title,
          meta: `${section.bookValue} ${section.chapter}:${section.verse}`,
          body: section.summary,
          payload: section,
        });
      }
    });

    return results.slice(0, 18);
  }, [globalSearch, plans, savedState.bookmarks, savedState.highlights, savedState.notes]);

  function updateActiveTab(updates) {
    userMovedRef.current = true;
    setTabs(prev =>
      prev.map(tab => {
        if (tab.id !== activeTabId) {
          return tab;
        }
        const next = { ...tab, ...updates };
        if (updates.bookValue && !updates.chapter) {
          next.chapter = 1;
        }
        next.chapter = clampChapter(next.bookValue, next.chapter);
        next.verse = Math.max(1, next.verse || 1);
        return next;
      }),
    );
  }

  function openReaderAt(location, options = {}) {
    userMovedRef.current = true;
    const normalized = withDefaults(location, activeLocation);
    setActivePage('reader');
    setActiveSidebarPanel('read');
    setMobileSidebarOpen(false);
    const nextPath = appPaths.bibleChapter(normalized);
    if (routerLocation.pathname !== nextPath) {
      navigate(nextPath);
    }
    if (options.newTab) {
      const nextTab = { id: createTabId(), ...normalized };
      setTabs(prev => [...prev, nextTab]);
      setActiveTabId(nextTab.id);
      return;
    }
    updateActiveTab(normalized);
  }

  // Apply a reading position pulled from the cloud without navigating away
  // from the page the visitor is on (the landing page stays the front door).
  function applyCloudReadingPosition(progress, tabId) {
    if (!progress) return;
    const bookValue = bookValueFromApiName(progress.book);
    if (!bookValue) return;
    const book = getBookByValue(bookValue);
    const restored = {
      bookValue: book.value,
      chapter: Math.min(book.total, Math.max(1, Number(progress.chapter) || 1)),
      verse: Math.max(1, Number(progress.verse) || 1),
      version: progress.translation || activeLocation.version,
    };
    const targetId = tabId || activeTabId;
    const current = tabsRef.current.find(tab => tab.id === targetId) || tabsRef.current[0];
    if (
      current &&
      current.bookValue === restored.bookValue &&
      current.chapter === restored.chapter &&
      current.verse === restored.verse &&
      current.version === restored.version
    ) {
      return;
    }
    setTabs(prev => prev.map(tab => (tab.id === targetId ? { ...tab, ...restored } : tab)));
  }

  // Settings, tabs and recent locations live in the shared memory blob that
  // the desktop app also writes. Pulling them here makes phone, desktop web
  // and the desktop app converge on one reading setup. activePage and the
  // saved collections are intentionally excluded: the landing page must stay
  // the front door, and saved items are merged through their own endpoints.
  function applyCloudMemoryState(nextState) {
    if (!nextState || typeof nextState !== 'object') return;
    if (nextState.themeMode === 'dark' || nextState.themeMode === 'light') setThemeMode(nextState.themeMode);
    if (typeof nextState.sidebarExpanded === 'boolean') setSidebarExpanded(nextState.sidebarExpanded);
    if (nextState.sidebarWidth) setSidebarWidth(clampSidebarWidth(nextState.sidebarWidth));
    if (nextState.libraryType) setLibraryType(nextState.libraryType);
    if (nextState.fontSize) setFontSize(Math.max(15, Math.min(30, parseInt(nextState.fontSize, 10))));
    if (nextState.fontFamily) setFontFamily(nextState.fontFamily);
    if (READER_THEME_OPTIONS.some(theme => theme.id === nextState.readerTheme)) setReaderTheme(nextState.readerTheme);

    const cloudTabs = Array.isArray(nextState.tabs) && nextState.tabs.length
      ? nextState.tabs.map(tab => normalizeTab(tab)).filter(Boolean)
      : null;
    if (cloudTabs && cloudTabs.length && !userMovedRef.current) {
      setTabs(cloudTabs);
      setActiveTabId(cloudTabs.find(tab => tab.id === nextState.activeTabId)?.id || cloudTabs[0].id);
    }

    if (Array.isArray(nextState.recentLocations)) {
      setRecentLocations(
        nextState.recentLocations.map(normalizeRecentEntry).filter(Boolean).slice(0, 12),
      );
    }
  }

  // Merge-push the whole memory snapshot while preserving any keys another
  // device owns, so a phone write never drops desktop settings (or vice versa).
  async function pushMemoryToCloud(localState) {
    const response = await authRequest('/api/memory');
    const envelope = (response && response.memory && response.memory.data) || {};
    const cloudState =
      envelope && typeof envelope.data === 'object' && envelope.data ? envelope.data : {};
    const cloudPlans = Array.isArray(cloudState.plans) ? cloudState.plans : [];
    const mergedPlans = mergePlanLibraries(
      Array.isArray(localState.plans) ? localState.plans : [],
      cloudPlans,
    );
    // Saved items have their own endpoints; never overwrite the account's
    // notes/highlights/bookmarks with a possibly stale memory snapshot.
    const memoryState = { ...localState };
    delete memoryState.savedState;
    const nextState = { ...cloudState, ...memoryState, plans: mergedPlans };
    await authRequest('/api/memory', {
      method: 'PATCH',
      body: JSON.stringify({ data: { ...envelope, data: nextState } }),
    });
    return mergedPlans;
  }

  function handleTabSelect(tabId) {
    userMovedRef.current = true;
    setActiveTabId(tabId);
    setActivePage('reader');
  }

  function handleTabAdd() {
    userMovedRef.current = true;
    const nextTab = { id: createTabId(), ...activeLocation };
    setTabs(prev => [...prev, nextTab]);
    setActiveTabId(nextTab.id);
    setActivePage('reader');
    return nextTab.id;
  }

  function handleTabClose(tabId) {
    setTabs(prev => {
      if (prev.length <= 1) {
        return prev;
      }
      const index = prev.findIndex(tab => tab.id === tabId);
      const nextTabs = prev.filter(tab => tab.id !== tabId);
      if (tabId === activeTabId) {
        const fallback = nextTabs[index - 1] || nextTabs[0];
        setActiveTabId(fallback.id);
      }
      return nextTabs;
    });
  }

  function handleSidebarAction(id) {
    if (id === 'menu') {
      // Below 1024px the sidebar is a drawer everywhere; from 1024 to 1360
      // the reader is immersive (drawer) while other pages keep the
      // persistent sidebar. In drawer contexts the collapse control closes
      // the drawer instead of toggling the desktop rail state.
      const isDrawerContext =
        (typeof window !== 'undefined' && window.innerWidth <= 1023) ||
        (activePage === 'reader' && typeof window !== 'undefined' && window.innerWidth <= 1360);
      if (isDrawerContext) {
        setMobileSidebarOpen(false);
      } else {
        setSidebarExpanded(prev => !prev);
      }
      return;
    }
    if (id === 'mode') {
      setThemeMode(prev => (prev === 'dark' ? 'light' : 'dark'));
      return;
    }
    if (id === 'home') {
      setActivePage('landing');
      setActiveSidebarPanel('home');
      setMobileSidebarOpen(false);
      navigate(appPaths.home);
      return;
    }
    if (id === 'read') {
      setActivePage('reader');
      setActiveSidebarPanel(prev => (prev === 'read' ? '' : 'read'));
      setMobileSidebarOpen(false);
      navigate(appPaths.bibleChapter(activeLocation));
      return;
    }
    if (id === 'plans') {
      setActivePage('plans');
      setActiveSidebarPanel('plans');
      setMobileSidebarOpen(false);
      navigate(appPaths.plans);
      return;
    }
    if (id === 'saved') {
      setActivePage('saved');
      setActiveSidebarPanel('saved');
      setMobileSidebarOpen(false);
      navigate(appPaths.bookmarks);
      return;
    }
    if (id === 'notes') {
      setActivePage('notes');
      setActiveSidebarPanel('notes');
      setMobileSidebarOpen(false);
      navigate(appPaths.notes);
      return;
    }
    if (id === 'prayerList') {
      setActivePage('prayerList');
      setActiveSidebarPanel('prayerList');
      setMobileSidebarOpen(false);
      navigate(appPaths.prayer);
      return;
    }
    if (id === 'studyTools') {
      setActivePage('studyTools');
      setActiveSidebarPanel('studyTools');
      setMobileSidebarOpen(false);
      navigate(appPaths.studyTools);
      return;
    }
    if (id === 'compare') {
      setActivePage('compare');
      setActiveSidebarPanel('compare');
      setMobileSidebarOpen(false);
      navigate(appPaths.compare);
      return;
    }
    if (id === 'settings') {
      setActivePage('settings');
      setActiveSidebarPanel('settings');
      setMobileSidebarOpen(false);
      navigate(appPaths.settings);
      return;
    }
    if (id === 'help') {
      setActivePage('help');
      setActiveSidebarPanel('help');
      setMobileSidebarOpen(false);
      navigate(appPaths.help);
      return;
    }
    setActiveSidebarPanel(prev => (prev === id ? '' : id));
  }

  function openLibrary(type) {
    setLibraryType(type);
    setActivePage('library');
    setActiveSidebarPanel('studyTools');
    setMobileSidebarOpen(false);
  }

  function handleCreatePlan({ bookValue, dayLimit, startDate, reminderTime, remindersEnabled, title }) {
    const book = getBookByValue(bookValue);
    const safeDayLimit = Math.max(1, Math.min(365, dayLimit));
    const safeStartDate = startDate || getDateKey();
    const safeReminderTime = reminderTime || '08:00';
    setPlans(prev => [
      ...prev,
      normalizePlan({
        id: `custom-${Date.now()}`,
        title: title || `${book.name} Journey`,
        subtitle: `${safeDayLimit} days - ${book.name} 1`,
        bookValue,
        chapter: 1,
        verse: 1,
        dayLimit: safeDayLimit,
        color: '#837627',
        builtIn: false,
        startDate: safeStartDate,
        reminderTime: safeReminderTime,
        remindersEnabled: Boolean(remindersEnabled),
        updatedAt: new Date().toISOString(),
      }),
    ]);
  }

  function handleDeletePlan(planId) {
    setPlans(prev => prev.filter(plan => plan.id !== planId));
  }

  function handleFinishPlan(planId) {
    setPlans(prev =>
      prev.map(plan => (plan.id === planId ? normalizePlan({ ...plan, finished: !plan.finished, updatedAt: new Date().toISOString() }) : plan)),
    );
  }

  function handleUpdatePlan(planId, updates) {
    setPlans(prev => prev.map(plan => (plan.id === planId ? normalizePlan({ ...plan, ...updates, updatedAt: new Date().toISOString() }) : plan)));
  }

  function handleMarkPlanDay(planId, dateKey, done) {
    setPlans(prev =>
      prev.map(plan => {
        if (plan.id !== planId) {
          return plan;
        }
        const completedDays = { ...(plan.completedDays || {}) };
        if (done) {
          completedDays[dateKey] = true;
        } else {
          delete completedDays[dateKey];
        }
        return normalizePlan({
          ...plan,
          completedDays,
          lastCompletedDate: done ? dateKey : plan.lastCompletedDate,
          updatedAt: new Date().toISOString(),
        });
      }),
    );
  }

  function handleSavePlanNote(planId, dateKey, text) {
    setPlans(prev =>
      prev.map(plan => {
        if (plan.id !== planId) {
          return plan;
        }
        const notes = { ...(plan.notes || {}) };
        const trimmed = String(text || '').trim();
        if (trimmed) {
          notes[dateKey] = trimmed;
        } else {
          delete notes[dateKey];
        }
        return normalizePlan({ ...plan, notes, updatedAt: new Date().toISOString() });
      }),
    );
  }

  function handleUpdatePlanReminder(planId, updates) {
    setPlans(prev =>
      prev.map(plan =>
        plan.id === planId ? normalizePlan({ ...plan, ...updates, updatedAt: new Date().toISOString() }) : plan,
      ),
    );
  }

  function handleOpenPlanDay(plan, dateKey) {
    const normalized = normalizePlan(plan);
    const targetDate = dateKey ? new Date(`${dateKey}T00:00:00`) : new Date();
    const range = getChapterRangeForDay(normalized, getDayIndexForDate(normalized, targetDate));
    if (!range) { setReaderNotice('No reading is scheduled for this date.'); return; }
    const chapter = range.start;
    openReaderAt({
      bookValue: normalized.bookValue,
      chapter,
      verse: 1,
      version: activeLocation.version,
    });
  }

  async function handleEnableNotifications() {
    const permission = await requestNotificationPermission();
    if (permission === 'granted') {
      setReaderNotice('Notifications enabled. Reading reminders can now reach your system.');
    } else if (permission === 'denied') {
      setReaderNotice('Notifications are blocked. Enable them in your browser settings to get reading reminders.');
    } else {
      setReaderNotice('Notification permission was not granted.');
    }
    return permission;
  }

  function handlePlanColor(planId, color) {
    setPlans(prev => prev.map(plan => (plan.id === planId ? { ...plan, color, updatedAt: new Date().toISOString() } : plan)));
  }

  function handleSearchResultOpen(result) {
    setGlobalSearch('');
    if (result.kind === 'plan') {
      openReaderAt({ ...result.payload, version: activeLocation.version });
      return;
    }
    if (result.kind === 'location') {
      onOpenLocationFromSearch(result.payload);
      return;
    }
    if (result.kind === 'library') {
      openLibrary(result.payload.libraryType);
      return;
    }
    if (result.kind === 'blueprint') {
      setActivePage('blueprint');
      setActiveSidebarPanel('studyTools');
      return;
    }
  }

  function onOpenLocationFromSearch(location) {
    openReaderAt(location);
  }

  function handleBookmarkToggle(location, preview = getSavedVersePreview(location, currentVerses)) {
    const key = createLocationKey(location);
    const item = savedState.bookmarks[key]
      ? null
      : {
          key,
          ...location,
          label: getLocationLabel(location),
          preview,
          savedAt: new Date().toISOString(),
        };
    setSavedState(prev => {
      const nextBookmarks = { ...prev.bookmarks };
      if (item) {
        nextBookmarks[key] = item;
      } else {
        delete nextBookmarks[key];
      }
      return {
        ...prev,
        bookmarks: nextBookmarks,
      };
    });
    if (authStatus === 'authenticated') {
      const sync = item ? pushSavedItem('bookmarks', item) : deleteSavedItem('bookmarks', location);
      sync.catch(() => {});
    }
  }

  function handleHighlight(location, color) {
    const key = createLocationKey(location);
    const now = new Date().toISOString();
    const item = color
      ? {
          key,
          ...location,
          color,
          label: getLocationLabel(location),
          preview: getSavedVersePreview(location, currentVerses),
          savedAt: savedState.highlights[key]?.savedAt || now,
          updatedAt: now,
        }
      : null;
    setSavedState(prev => {
      const nextHighlights = { ...prev.highlights };
      if (item) {
        nextHighlights[key] = item;
      } else {
        delete nextHighlights[key];
      }
      return {
        ...prev,
        highlights: nextHighlights,
      };
    });
    if (authStatus === 'authenticated') {
      const sync = item ? pushSavedItem('highlights', item) : deleteSavedItem('highlights', location);
      sync.catch(() => {
        if (item) setReaderNotice('Highlight saved on this device. Use Sync now in Saved to retry the upload.');
      });
    }
  }

  function handleSaveNote(location, text) {
    const key = createLocationKey(location);
    const trimmed = String(text || '').trim();
    const item = trimmed
      ? { key, ...location, text: trimmed, label: getLocationLabel(location), savedAt: new Date().toISOString() }
      : null;
    setSavedState(prev => {
      const nextNotes = { ...prev.notes };
      if (item) {
        nextNotes[key] = item;
      } else {
        delete nextNotes[key];
      }
      return {
        ...prev,
        notes: nextNotes,
      };
    });
    if (authStatus === 'authenticated') {
      const sync = item ? pushSavedItem('notes', item) : deleteSavedItem('notes', location);
      sync.catch(() => {});
    }
  }

  function handleToggleChapterLove(location) {
    const key = createChapterKey(location);
    setSavedState(prev => {
      const nextChapterLikes = { ...prev.chapterLikes };
      if (nextChapterLikes[key]) {
        delete nextChapterLikes[key];
      } else {
        nextChapterLikes[key] = {
          key,
          ...location,
          verse: 1,
          label: getChapterLabel(location),
          preview: 'Loved chapter saved for quick return.',
          savedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        chapterLikes: nextChapterLikes,
      };
    });
  }

  function handleToggleChapterBookmark(location) {
    const key = createChapterKey(location);
    const item = savedState.chapterBookmarks[key]
      ? null
      : { key, ...location, label: getChapterLabel(location), savedAt: new Date().toISOString() };
    setSavedState(prev => {
      const nextChapterBookmarks = { ...prev.chapterBookmarks };
      if (item) {
        nextChapterBookmarks[key] = item;
      } else {
        delete nextChapterBookmarks[key];
      }
      return {
        ...prev,
        chapterBookmarks: nextChapterBookmarks,
      };
    });
    if (authStatus === 'authenticated') {
      const sync = item
        ? pushSavedItem('bookmarks', item, { chapterScope: true })
        : deleteSavedItem('bookmarks', location, { chapterScope: true });
      sync.catch(() => {});
    }
  }

  function handleSaveChapterNote(location, text) {
    const key = createChapterKey(location);
    const trimmed = String(text || '').trim();
    const item = trimmed
      ? { key, ...location, text: trimmed, label: getChapterLabel(location), savedAt: new Date().toISOString() }
      : null;
    setSavedState(prev => {
      const nextChapterNotes = { ...prev.chapterNotes };
      if (item) {
        nextChapterNotes[key] = item;
      } else {
        delete nextChapterNotes[key];
      }
      return {
        ...prev,
        chapterNotes: nextChapterNotes,
      };
    });
    if (authStatus === 'authenticated') {
      const sync = item
        ? pushSavedItem('notes', item, { chapterScope: true })
        : deleteSavedItem('notes', location, { chapterScope: true });
      sync.catch(() => {});
    }
  }

  function handleExportMemory() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJson(`readbible-memory-${stamp}.json`, createMemorySnapshot(memoryPayload));
    setReaderNotice('Memory backup exported for web or Electron import.');
  }

  function handleImportMemory(file) {
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const nextState = parsed?.type === 'readbible-web-memory' ? parsed.data : parsed;
        const normalizedTabs = Array.isArray(nextState.tabs) && nextState.tabs.length
          ? nextState.tabs.map(tab => normalizeTab(tab))
          : [normalizeTab(INITIAL_TAB)];
        const nextActiveTabId = normalizedTabs.find(tab => tab.id === nextState.activeTabId)?.id || normalizedTabs[0].id;

        setThemeMode(nextState.themeMode === 'dark' ? 'dark' : 'light');
        setSidebarExpanded(typeof nextState.sidebarExpanded === 'boolean' ? nextState.sidebarExpanded : true);
        setSidebarWidth(clampSidebarWidth(nextState.sidebarWidth));
        setActivePage(nextState.activePage || 'reader');
        setActiveSidebarPanel(nextState.activeSidebarPanel || 'read');
        setLibraryType(nextState.libraryType || 'study');
        setFontSize(Math.max(15, Math.min(30, parseInt(nextState.fontSize || 19, 10))));
        setFontFamily(nextState.fontFamily || FONT_CHOICES[0].family);
        setReaderTheme(READER_THEME_OPTIONS.some(theme => theme.id === nextState.readerTheme) ? nextState.readerTheme : 'original');
        setTabs(normalizedTabs);
        setActiveTabId(nextActiveTabId);
        setPlans(Array.isArray(nextState.plans) && nextState.plans.length ? nextState.plans.map(normalizePlan) : DEFAULT_READING_PLANS);
        setSavedState(getDefaultSavedState(nextState.savedState));
        setRecentLocations((Array.isArray(nextState.recentLocations) ? nextState.recentLocations : []).map(normalizeRecentEntry).filter(Boolean));
        setReaderNotice('Memory imported and saved in this browser.');
      } catch (error) {
        setReaderNotice('Could not import that memory file.');
      }
    };
    reader.readAsText(file);
  }

  async function handlePasskeySignIn() {
    const result = await signInWithPasskey();
    if (!result.ok) {
      setProfileStatus(result.error || 'Passkey sign-in failed.');
    } else {
      setProfileStatus('Signed in with your passkey.');
      setReaderNotice('Signed in with your passkey. Cloud sync is on.');
    }
  }

  async function handleRegisterPasskey() {
    const result = await registerPasskey();
    if (!result.ok) {
      setProfileStatus(result.error || 'Could not add the passkey.');
    } else {
      setProfileStatus('Passkey added. You can now sign in with it on this device.');
    }
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');
    const name = String(data.get('name') || '').trim() || email.split('@')[0] || 'Reader';

    if (profileMode === 'forgot') {
      if (!email) {
        setProfileStatus('Enter the email address you signed up with.');
        return;
      }
      const ok = await sendPasswordReset(email);
      setProfileStatus(ok ? 'If that account exists, a password reset email is on its way.' : useAuthStore.getState().error);
      if (ok) {
        setProfileMode('login');
      }
      return;
    }

    if (profileMode === 'reset') {
      const confirmPassword = String(data.get('confirmPassword') || '');
      if (!password || password.length < 6) {
        setProfileStatus('Enter a new password with at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setProfileStatus('The new passwords do not match.');
        return;
      }
      const ok = await updatePassword(password);
      setProfileStatus(ok ? 'Password updated.' : useAuthStore.getState().error);
      if (ok) {
        setProfileMode('login');
        setReaderNotice('Password updated. You are signed in.');
        navigate(appPaths.home);
      }
      return;
    }

    if (!email || !password) {
      setProfileStatus('Email and password are required.');
      return;
    }

    if (profileMode === 'signup') {
      const ok = await signUpWithEmail(email, password, name);
      if (!ok) {
        setProfileStatus(useAuthStore.getState().error);
        return;
      }
      if (useAuthStore.getState().status !== 'authenticated') {
        // Email verification is enabled in Supabase: the account exists but
        // must be confirmed before signing in.
        setProfileStatus('Account created. Check your inbox for a confirmation email, then log in.');
        setProfileMode('login');
        return;
      }
      setProfileStatus('Account created and signed in.');
      setReaderNotice('Account created. You can now sync memory.');
      return;
    }

    const ok = await signInWithEmail(email, password);
    if (!ok) {
      setProfileStatus(useAuthStore.getState().error);
      return;
    }
    setProfileStatus('Signed in.');
    setReaderNotice('Signed in. You can now sync memory.');
  }

  async function handleProfileLogout() {
    const ok = await signOutFromStore();
    setProfileStatus(ok ? 'Signed out.' : useAuthStore.getState().error || 'Could not sign out.');
    if (ok) {
      setReaderNotice('Signed out. Local reading remains available.');
    }
  }

  async function handleSavedSyncNow() {
    if (!profileUser || memoryBusy) return;
    setMemoryBusy(true);
    setSavedSyncStatus('Syncing saved items…');
    try {
      await syncAccountSavedItems();
      setSavedSyncStatus('Saved items synced with your account.');
    } catch {
      setSavedSyncStatus('Could not sync saved items. Your changes are still on this device.');
    } finally {
      setMemoryBusy(false);
    }
  }

  async function handleProfileSyncNow() {
    if (!profileUser || memoryBusy) {
      return;
    }
    setMemoryBusy(true);
    setProfileStatus('Syncing…');
    try {
      await syncAccountSavedItems();
      const mergedPlans = await pushPlanLibraryToCloud(plansRef.current);
      setPlans(mergedPlans);
      try {
        const memoryResponse = await authRequest('/api/memory');
        const cloudState = memoryResponse?.memory?.data?.data;
        if (cloudState && typeof cloudState === 'object') applyCloudMemoryState(cloudState);
        const progress = await pullReadingProgress();
        if (progress) applyCloudReadingPosition(progress);
      } catch (error) {
        // A missing memory blob is not fatal; structured data already synced.
      }
      await pushMemoryToCloud(memoryPayload);
      setCloudSyncTick(tick => tick + 1);
      setProfileStatus('Synced with your desktop.');
      setReaderNotice('Synced with your desktop.');
    } catch (error) {
      setProfileStatus(error?.message || 'Could not sync right now.');
    } finally {
      setMemoryBusy(false);
    }
  }

  // Merge-push the plan library into the account memory blob without touching
  // any other memory keys (theme/tabs/saved state) — mirrors the desktop app's
  // syncPlanLibraryToCloud so both apps converge on the newest plan per id.
  async function pushPlanLibraryToCloud(localPlans) {
    const payload = await authRequest('/api/memory');
    const envelope = (payload && payload.memory && payload.memory.data) || {};
    const state = envelope && typeof envelope.data === 'object' && envelope.data ? envelope.data : {};
    const cloudPlans = Array.isArray(state.plans) ? state.plans : [];
    const merged = mergePlanLibraries(Array.isArray(localPlans) ? localPlans : [], cloudPlans);
    await authRequest('/api/memory', {
      method: 'PATCH',
      body: JSON.stringify({ data: { ...envelope, data: { ...state, plans: merged } } }),
    });
    return merged;
  }

  async function handleSaveCloudMemory() {
    setMemoryBusy(true);
    setProfileStatus('');
    try {
      // Merge the plan library with whatever the account already holds (the
      // desktop app writes plans into the same blob) so saving memory here
      // never drops plans created or updated on the desktop.
      let plansToSave = plans;
      try {
        const existing = await authRequest('/api/memory');
        const cloudPlans = existing?.memory?.data?.data?.plans;
        if (Array.isArray(cloudPlans) && cloudPlans.length) {
          plansToSave = mergePlanLibraries(plans, cloudPlans);
          setPlans(plansToSave);
        }
      } catch (error) {
        // No cloud memory yet (or unreachable): save the local library as-is.
      }
      await pushMemoryToCloud({ ...memoryPayload, plans: plansToSave });
      setProfileStatus('Memory synced to your account.');
      setReaderNotice('Memory synced to your account.');
    } catch (error) {
      setProfileStatus(error?.message || 'Could not sync memory.');
    } finally {
      setMemoryBusy(false);
    }
  }

  async function handleLoadCloudMemory() {
    setMemoryBusy(true);
    setProfileStatus('');
    try {
      const payload = await authRequest('/api/memory');
      const nextState = payload?.memory?.data?.data;
      if (!nextState) {
        setProfileStatus('No cloud memory has been saved yet.');
        return;
      }
      const normalizedTabs = Array.isArray(nextState.tabs) && nextState.tabs.length
        ? nextState.tabs.map(tab => normalizeTab(tab))
        : [normalizeTab(INITIAL_TAB)];
      const nextActiveTabId = normalizedTabs.find(tab => tab.id === nextState.activeTabId)?.id || normalizedTabs[0].id;
      setThemeMode(nextState.themeMode === 'dark' ? 'dark' : 'light');
      setSidebarExpanded(typeof nextState.sidebarExpanded === 'boolean' ? nextState.sidebarExpanded : true);
      setSidebarWidth(clampSidebarWidth(nextState.sidebarWidth));
      setActivePage(nextState.activePage || 'reader');
      setActiveSidebarPanel(nextState.activeSidebarPanel || 'read');
      setLibraryType(nextState.libraryType || 'study');
      setFontSize(Math.max(15, Math.min(30, parseInt(nextState.fontSize || 19, 10))));
      setFontFamily(nextState.fontFamily || FONT_CHOICES[0].family);
      setReaderTheme(READER_THEME_OPTIONS.some(theme => theme.id === nextState.readerTheme) ? nextState.readerTheme : 'original');
      setTabs(normalizedTabs);
      setActiveTabId(nextActiveTabId);
      // Merge rather than replace: a plan created locally but not yet synced
      // must survive a cloud-memory load (newest updatedAt wins per id).
      const cloudPlanLibrary =
        Array.isArray(nextState.plans) && nextState.plans.length ? nextState.plans.map(normalizePlan) : [];
      setPlans(cloudPlanLibrary.length ? mergePlanLibraries(plansRef.current, cloudPlanLibrary) : plansRef.current);
      setSavedState(getDefaultSavedState(nextState.savedState));
      setRecentLocations((Array.isArray(nextState.recentLocations) ? nextState.recentLocations : []).map(normalizeRecentEntry).filter(Boolean));
      setProfileStatus('Cloud memory loaded.');
      setReaderNotice('Cloud memory loaded.');
    } catch (error) {
      setProfileStatus(error?.message || 'Could not load cloud memory.');
    } finally {
      setMemoryBusy(false);
    }
  }

  function handleDesktopDownload(platform = 'windows') {
    const links = getDesktopDownloadLinks();
    // Never silently fall back to another platform's installer: a visitor who
    // asked for Mac must not be handed a Windows .exe.
    const downloadUrl = links[platform] || '';
    if (downloadUrl) {
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    } else {
      const envKey = platform === 'mac' ? 'VITE_DESKTOP_DOWNLOAD_MAC_URL' : 'VITE_DESKTOP_DOWNLOAD_WINDOWS_URL';
      setReaderNotice(`The ${platform === 'mac' ? 'Mac' : 'Windows'} download is not available yet. Set ${envKey} to enable it.`);
    }
  }

  // The landing page is a standalone public surface: it renders without the
  // dashboard sidebar, floating profile controls, or reader chrome.
  if (activePage === 'landing') {
    return (
      <div className={`app-root theme-${themeMode} page-landing`} onClickCapture={handleTapFeedback}>
        <SiteNav
          themeMode={themeMode}
          onToggleTheme={() => setThemeMode(prev => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenSignIn={() => {
            setProfileMode('login');
            setActivePage('auth');
            setActiveSidebarPanel('');
            navigate(appPaths.auth);
          }}
          onNavigate={id => handleSidebarAction(id)}
          accountLabel={profileUser ? getAccountDisplayName(profileUser) : 'Sign In'}
          activePanel={activeSidebarPanel}
        />
        <LandingPage
          dailyVerse={dailyVerse}
          bookmarks={savedState.bookmarks}
          onToggleBookmark={handleBookmarkToggle}
          versionCount={VERSIONS.filter(isVersionAvailable).length}
          downloadLinks={getDesktopDownloadLinks()}
          themeMode={themeMode}
          onToggleTheme={() => setThemeMode(prev => (prev === 'dark' ? 'light' : 'dark'))}
          onStartReading={() => openReaderAt(activeLocation)}
          onReadVerse={location => openReaderAt(location)}
          recentLocations={recentLocations}
          onOpenPlans={() => handleSidebarAction('plans')}
          onDownload={handleDesktopDownload}
          onOpenPrayer={() => handleSidebarAction('prayerList')}
          onOpenSignIn={options => {
            setProfileMode('login');
            setActivePage('auth');
            setActiveSidebarPanel('');
            navigate(options?.dailyVerseReminder ? `${appPaths.auth}?daily-verse-reminder=1` : appPaths.auth);
          }}
          isSignedIn={Boolean(profileUser)}
          authLoading={authStatus === 'loading'}
          accountName={getAccountDisplayName(profileUser)}
        />
      </div>
    );
  }

  return (
    <div
      className={`app-root theme-${themeMode} page-${activePage} reader-theme-${readerTheme} ${sidebarExpanded ? 'sidebar-expanded' : 'sidebar-collapsed'} ${cleanReadingActive ? 'reader-clean-mode' : ''}`}
      onClickCapture={handleTapFeedback}
      style={{
        '--sidebar-expanded-width': `${sidebarWidth}px`,
        '--reader-bg': activeReaderTheme.background,
        '--reader-text': activeReaderTheme.text,
        '--reader-muted': getMutedReaderColor(activeReaderTheme.text),
        '--reader-christ-color': getChristWordsColor(activeReaderTheme.background),
        '--reader-weight': activeReaderTheme.weight,
      }}
    >
      <button
        type='button'
        className='app-mobile-logo'
        onClick={() => setMobileSidebarOpen(prev => !prev)}
        aria-label='Open navigation menu'
        title='Open menu'
        aria-expanded={mobileSidebarOpen}
      >
        <Menu size={22} aria-hidden='true' />
      </button>
      <div className='app-floating-controls' aria-label='Global profile and display controls'>
        <div className='app-floating-profile-wrap' ref={profileMenuRef}>
          <button
            type='button'
            className='app-floating-profile has-tooltip'
            aria-label={profileUser ? 'Account profile' : 'Guest profile'}
            aria-expanded={profileMenuOpen}
            title={profileUser ? 'Account profile' : 'Guest profile'}
            data-tooltip={profileUser ? 'Account profile' : 'Guest profile'}
            onClick={() => setProfileMenuOpen(open => !open)}
          >
            <UserRound size={17} aria-hidden='true' />
            <ChevronDown size={12} aria-hidden='true' />
          </button>
          {profileMenuOpen ? (
            <div className='app-profile-menu' role='dialog' aria-label='Profile menu'>
              <div className='app-profile-menu__header'>
                <span className='app-profile-avatar'>
                  {profileUser?.user?.avatarUrl ? (
                    <img
                      className='app-profile-photo'
                      src={profileUser.user.avatarUrl}
                      alt=''
                      referrerPolicy='no-referrer'
                    />
                  ) : (
                    <span className='app-profile-initials'>{getAccountInitials(profileUser)}</span>
                  )}
                </span>
                <div>
                  <strong>{profileUser ? getAccountDisplayName(profileUser) : 'Guest profile'}</strong>
                  <span>{profileUser ? 'Cloud sync available' : 'Reading locally on this device'}</span>
                </div>
              </div>
              {profileUser ? (
                <div className='app-profile-account'>
                  <span className='app-profile-account__email'>{profileUser?.user?.email || ''}</span>
                  <div className='app-profile-providers' aria-label='Profile shortcuts'>
                    <button
                      type='button'
                      onClick={() => {
                        setActivePage('settings');
                        setActiveSidebarPanel('settings');
                        navigate(appPaths.settings);
                        setProfileMenuOpen(false);
                      }}
                    >
                      <Settings size={14} aria-hidden='true' />
                      Settings
                    </button>
                    <button type='button' onClick={handleProfileLogout} disabled={profileBusy}>
                      <LogOut size={14} aria-hidden='true' />
                      Sign out
                    </button>
                  </div>
                  <button
                    type='button'
                    className='app-profile-sync-btn'
                    onClick={handleProfileSyncNow}
                    disabled={memoryBusy}
                    title='Sync with desktop'
                    aria-label='Sync with desktop'
                  >
                    <RefreshCw className={`ui-icon ${memoryBusy ? 'is-spinning' : ''}`} size={14} aria-hidden='true' />
                    {memoryBusy ? 'Syncing…' : 'Sync'}
                  </button>
                </div>
              ) : (
                <>
                  <p className='app-profile-menu__hint'>
                    Sign in to sync notes, highlights, and reading progress across devices.
                  </p>
                  <div className='app-profile-providers' aria-label='Profile shortcuts'>
                    <button
                      type='button'
                      onClick={() => {
                        navigate(appPaths.auth);
                        setProfileMenuOpen(false);
                      }}
                    >
                      <UserPlus size={14} aria-hidden='true' />
                      Log in / Sign up
                    </button>
                    <button
                      type='button'
                      onClick={() => {
                        setActivePage('settings');
                        setActiveSidebarPanel('settings');
                        navigate(appPaths.settings);
                        setProfileMenuOpen(false);
                      }}
                    >
                      <Settings size={14} aria-hidden='true' />
                      Settings
                    </button>
                  </div>
                </>
              )}
              {profileStatus ? <p className='app-profile-status'>{profileStatus}</p> : null}
            </div>
          ) : null}
        </div>
        <button
          type='button'
          className='app-floating-icon-btn has-tooltip'
          onClick={() => setThemeMode(prev => (prev === 'dark' ? 'light' : 'dark'))}
          aria-label={displayModeLabel}
          title={displayModeLabel}
          data-tooltip={displayModeLabel}
        >
          {themeMode === 'dark' ? <Sun size={17} aria-hidden='true' /> : <Moon size={17} aria-hidden='true' />}
        </button>
      </div>

      <SiteNav
        themeMode={themeMode}
        onToggleTheme={() => setThemeMode(prev => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenSignIn={() => {
          setProfileMode('login');
          setActivePage('auth');
          setActiveSidebarPanel('');
          navigate(appPaths.auth);
        }}
        onNavigate={id => handleSidebarAction(id)}
        accountLabel='Account'
        activePanel={activeSidebarPanel}
      />

      <div className='app-shell'>
        <Sidebar
          mainItems={MAIN_MENU_ITEMS}
          settingsItems={SETTINGS_EDIT_ITEMS}
          activePanel={activeSidebarPanel}
          activePage={activePage}
          expanded={sidebarExpanded || mobileSidebarOpen}
          sidebarWidth={sidebarWidth}
          mobileOpen={mobileSidebarOpen}
          themeMode={themeMode}
          books={BOOKS}
          plans={plans}
          savedCollections={savedCollections}
          readerLocation={activeLocation}
          readerBook={activeBook}
          fontSize={fontSize}
          fontFamily={fontFamily}
          fontChoices={FONT_CHOICES}
          readerTheme={readerTheme}
          readerThemes={READER_THEME_OPTIONS}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onAction={handleSidebarAction}
          onSidebarWidth={value => setSidebarWidth(clampSidebarWidth(value))}
          onJumpToReference={location => openReaderAt(location)}
          onOpenPlan={plan => openReaderAt({ ...plan, version: activeLocation.version })}
          onOpenLibrary={openLibrary}
          onOpenBlueprint={() => {
            setActivePage('blueprint');
            setActiveSidebarPanel('studyTools');
            setMobileSidebarOpen(false);
          }}
          onPlanColor={handlePlanColor}
          onFontSize={setFontSize}
          onFontFamily={setFontFamily}
          onReaderTheme={setReaderTheme}
        />

        <main className='app-main'>
          {activePage !== 'reader' ? (
            <header className='app-mobile-masthead'>
              <button
                type='button'
                className='app-mobile-masthead__brand'
                onClick={() => handleSidebarAction('home')}
                aria-label='ReadBible home'
              >
                <img src={readBibleLogo} alt='' />
              </button>
              <div className='app-mobile-masthead__copy'>
                <strong>{pageLabel}</strong>
                <span>ReadBible</span>
              </div>
            </header>
          ) : null}
          {readerNotice ? <div className='reader-toast'>{readerNotice}</div> : null}
          {activePage !== 'reader' && activePage !== 'landing' ? (
            <SearchOverlay
              query={globalSearch}
              results={searchResults}
              onClose={() => setGlobalSearch('')}
              onOpenResult={handleSearchResultOpen}
            />
          ) : null}

          {activePage === 'library' ? (
            <LibraryPage
              libraryType={libraryType}
              onBackHome={() => {
                setActivePage('landing');
                setActiveSidebarPanel('home');
              }}
              onOpenReader={version => {
                openReaderAt({ ...activeLocation, version });
                setReaderNotice(`Opened ${version.toUpperCase()} in the reader.`);
              }}
              onShowNotice={setReaderNotice}
            />
          ) : activePage === 'plans' ? (
            <PlansPage
              books={BOOKS}
              plans={plans}
              notificationPermission={getNotificationPermission()}
              onCreatePlan={handleCreatePlan}
              onPlanColor={handlePlanColor}
              onOpenPlan={plan => openReaderAt({ ...plan, version: activeLocation.version })}
              onOpenPlanDay={handleOpenPlanDay}
              onFinishPlan={handleFinishPlan}
              onUpdatePlan={handleUpdatePlan}
              onMarkPlanDay={handleMarkPlanDay}
              onSavePlanNote={handleSavePlanNote}
              onUpdatePlanReminder={handleUpdatePlanReminder}
              onEnableNotifications={handleEnableNotifications}
              onShowNotice={setReaderNotice}
            />
          ) : activePage === 'saved' ? (
            <SavedPage
              savedCollections={savedCollections}
              onOpenLocation={openReaderAt}
              onSync={handleSavedSyncNow}
              syncStatus={savedSyncStatus}
              syncing={memoryBusy}
              signedIn={Boolean(profileUser)}
            />
          ) : activePage === 'notes' ? (
            <VerseNotesPage noteItems={savedCollections.noteItems} onOpenLocation={openReaderAt} onSaveNote={handleSaveNote} />
          ) : activePage === 'blueprint' ? (
            <BlueprintPage
              onOpenLocation={location => openReaderAt(location)}
              onShowNotice={setReaderNotice}
              onCreateLinkedNote={section => {
                openReaderAt({
                  bookValue: section.bookValue,
                  chapter: section.chapter,
                  verse: section.verse,
                  version: activeLocation.version,
                });
                setReaderNotice('Use the verse Note button to save a note for this passage.');
              }}
            />
          ) : activePage === 'prayerList' ? (
            <PrayerPage />
          ) : activePage === 'studyTools' ? (
            <StudyToolsPage
              onOpenLibrary={openLibrary}
              onOpenBlueprint={() => {
                setActivePage('blueprint');
                setActiveSidebarPanel('studyTools');
                setMobileSidebarOpen(false);
              }}
            />
          ) : activePage === 'auth' ? (
            oauthConsentId ? (
              oauthConsentError ? (
                <div className='desktop-auth-handoff'>
                  <img src={readBibleLogo} alt='' className='desktop-auth-handoff__logo' />
                  <p>{oauthConsentError}</p>
                  <button
                    type='button'
                    className='page-secondary-btn'
                    onClick={() => {
                      oauthApprovalStartedRef.current = false;
                      setOauthConsentError('');
                    }}
                  >
                    Try again
                  </button>
                </div>
              ) : authStatus === 'loading' || authStatus === 'unconfigured' ? (
                <div className='desktop-auth-handoff'>
                  <img src={readBibleLogo} alt='' className='desktop-auth-handoff__logo' />
                  <p>
                    {authStatus === 'unconfigured'
                      ? 'Cloud accounts are not configured yet. Add the Supabase project values first.'
                      : 'Checking your sign-in…'}
                  </p>
                </div>
              ) : authStatus === 'authenticated' || oauthConsentDone ? (
                <div className='desktop-auth-handoff'>
                  <img src={readBibleLogo} alt='' className='desktop-auth-handoff__logo' />
                  <p>Completing sign-in for ReadBible Desktop…</p>
                </div>
              ) : (
                <div className='oauth-consent-page'>
                  <div className='oauth-consent-banner'>
                    <img src={readBibleLogo} alt='' className='desktop-auth-handoff__logo' />
                    <div>
                      <h2>Approve ReadBible Desktop</h2>
                      <p>
                        Sign in (or create an account) to approve the ReadBible Desktop app. Your bookmarks, highlights,
                        notes and reading progress will sync to this computer.
                      </p>
                    </div>
                  </div>
                  <AuthPage
                    profileUser={profileUser}
                    profileBusy={profileBusy}
                    profileStatus={profileStatus}
                    profileMode={profileMode}
                    authConfigured={authStatus !== 'unconfigured'}
                    onModeChange={setProfileMode}
                    onSubmit={handleProfileSubmit}
                    onPasskeySignIn={handlePasskeySignIn}
                    onRegisterPasskey={handleRegisterPasskey}
                    onOpenSettings={() => {
                      setActivePage('settings');
                      setActiveSidebarPanel('settings');
                      navigate(appPaths.settings);
                    }}
                    onBackHome={() => handleSidebarAction('home')}
                  />
                </div>
              )
            ) : (
              <AuthPage
                profileUser={profileUser}
                profileBusy={profileBusy}
                profileStatus={profileStatus}
                profileMode={profileMode}
                authConfigured={authStatus !== 'unconfigured'}
                onModeChange={setProfileMode}
                onSubmit={handleProfileSubmit}
                onPasskeySignIn={handlePasskeySignIn}
                onRegisterPasskey={handleRegisterPasskey}
                onOpenSettings={() => {
                  setActivePage('settings');
                  setActiveSidebarPanel('settings');
                  navigate(appPaths.settings);
                }}
                onBackHome={() => handleSidebarAction('home')}
              />
            )
          ) : activePage === 'settings' ? (
            <SettingsPage
              themeMode={themeMode}
              onThemeMode={setThemeMode}
              fontSize={fontSize}
              onFontSize={setFontSize}
              fontFamily={fontFamily}
              onFontFamily={setFontFamily}
              fontChoices={FONT_CHOICES}
              readerTheme={readerTheme}
              readerThemes={READER_THEME_OPTIONS}
              onReaderTheme={setReaderTheme}
              activeVersion={activeVersion}
              versions={VERSIONS}
              onVersion={version => updateActiveTab({ version })}
              memoryStatus={memoryStatus}
              profileUser={profileUser}
              profileBusy={profileBusy}
              onSync={handleProfileSyncNow}
              syncing={memoryBusy}
              signedIn={Boolean(profileUser)}
              activeLocation={activeLocation}
              onOpenReader={() => openReaderAt(activeLocation)}
              onExportMemory={handleExportMemory}
              onImportMemory={handleImportMemory}
              onSaveCloudMemory={handleSaveCloudMemory}
              onLoadCloudMemory={handleLoadCloudMemory}
              onDesktopDownload={handleDesktopDownload}
            />
          ) : activePage === 'compare' ? (
            <ComparePage
              books={BOOKS}
              versions={VERSIONS}
              location={activeLocation}
              onBack={() => openReaderAt(activeLocation)}
              onOpenLocation={openReaderAt}
              onShowNotice={setReaderNotice}
            />
          ) : activePage === 'help' ? (
            <HelpPage />
          ) : (
            <Reader
              activeTab={activeTab}
              tabs={tabs}
              currentBook={activeBook}
              currentVersion={activeVersion}
              verses={currentVerses}
              loading={chapterState.loading}
              error={chapterState.error}
              books={BOOKS}
              versions={VERSIONS}
              fontSize={fontSize}
              fontFamily={fontFamily}
              fontChoices={FONT_CHOICES}
              readerTheme={readerTheme}
              readerThemes={READER_THEME_OPTIONS}
              themeMode={themeMode}
              onFontSize={setFontSize}
              onFontFamily={setFontFamily}
              onReaderTheme={setReaderTheme}
              onThemeMode={setThemeMode}
              bookmarks={savedState.bookmarks}
              notes={savedState.notes}
              highlights={savedState.highlights}
              chapterActions={chapterActions}
              onSelectTab={handleTabSelect}
              onAddTab={handleTabAdd}
              onCloseTab={handleTabClose}
              onOpenLocation={openReaderAt}
              onUpdateLocation={updateActiveTab}
              onToggleBookmark={handleBookmarkToggle}
              onHighlight={handleHighlight}
              onSaveNote={handleSaveNote}
              onToggleChapterLove={handleToggleChapterLove}
              onToggleChapterBookmark={handleToggleChapterBookmark}
              onSaveChapterNote={handleSaveChapterNote}
              onShowNotice={setReaderNotice}
              dateLabel={dateLabel}
              onToggleSidebar={() => setMobileSidebarOpen(prev => !prev)}
              onDesktopDownload={handleDesktopDownload}
              onOpenSettings={() => handleSidebarAction('settings')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
