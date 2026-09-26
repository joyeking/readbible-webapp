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
