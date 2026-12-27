import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { AppErrorBoundary } from './app/AppErrorBoundary';
import App from './App.jsx';
import './styles/app.css';
import './styles/home.css';
import './styles/landing.css';
// Loaded last so the sidebar reference design wins over earlier revisions.
import './styles/sidebar.css';
// Loaded last of all: the plans page re-declares its whole layout so it can
// out-rank ~70 legacy `home-plan-*` rules that live in app.css.
import './styles/plans.css';
// New designs ported from the desktop build (split reader + original text).
import './styles/new-designs.css';
// Final on-top layer: global reading nav + reader-theme-aware split controls.
import './styles/reading-nav.css';
// Site-wide dropdown text colours (light/dark).
import './styles/dropdown-colors.css';
// Final phone-only layer: clean reader top chrome, scrollable tabs, no split.
import './styles/reader-phone-top-fix.css';
// Saved page book colours and the inline sync control.
import './styles/saved-colors.css';
import './styles/verse-notes.css';
// Settings alignment and UX finishing layer.
import './styles/settings.css';
// Dark-mode section layer plus final spacing/layout tuning.
import './styles/surface-layer.css';
// Desktop reader viewport lock (split panes scroll, page does not).
import './styles/reader-layout-fix.css';
// Landing page: phone-first hero rhythm + currently-reading chapter list.
import './styles/landing-currently-reading.css';
// Red-letter words, underlines and the left-aligned verse action strip.
import './styles/reader-annotations.css';
// Final reader spacing layer: text fills the reading box below the nav bar.
import './styles/reader-spacing-fix.css';
import './styles/phone/reader-interactions.css';
import './styles/interaction-feedback.css';
import './styles/workspace-pages.css';

const rootElement = document.getElementById('root');
const queryClient = new QueryClient();

if (!rootElement) {
  throw new Error('Root element #root was not found.');
}

document.body.dataset.reactMounted = 'true';

createRoot(rootElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppErrorBoundary>
          <App />
        </AppErrorBoundary>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);
