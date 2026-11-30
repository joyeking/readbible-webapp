import type { BibleLocation } from '../types/bible';

export const appPaths = {
  // The approved landing page IS the app's front door. The old dashboard that
  // used to live at /home has been retired: '/' serves the landing page, and
  // /home is kept only as a redirect so old bookmarks still land correctly.
  home: '/',
  landing: '/',
  landingAlias: '/welcome',
  bible: '/bible',
  search: '/search',
  notes: '/notes',
  bookmarks: '/bookmarks',
  settings: '/settings',
  prayer: '/prayer',
  help: '/help',
  studyTools: '/study-tools',
  compare: '/compare',
  plans: '/plans',
  auth: '/auth',
  bibleChapter(location: Pick<BibleLocation, 'bookValue' | 'chapter'>) {
    return `/bible/${location.bookValue}/${location.chapter}`;
  },
};
