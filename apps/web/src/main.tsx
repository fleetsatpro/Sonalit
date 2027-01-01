import './index.css';
import { installImageryAiMapLibreProtocol } from './lib/imageryAiMapLibre.js';
// Fonts are shared, while the public and authenticated style systems are split
// so a marketing visit does not download dashboard, intelligence or SJM CSS.
import '@fontsource/archivo/400.css';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/700.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
// Public website styles, scoped to `.site`. The prerendered pages inline these
// same files; importing them here covers client-side renders and `pnpm dev`.
import './styles/site/base.css';
import './styles/site/chrome.css';
import './styles/site/pages.css';
import './i18n/index.js';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { router } from './router.js';
import { initOtel } from './lib/otel.js';
import { initSentry, Sentry } from './lib/sentry.js';
import { getAccessToken, setAccessToken, useAuthStore } from './stores/auth.js';
import { restoreAccessToken } from './lib/api.js';
import OfflineGuard from './components/OfflineGuard.js';
import UpdateAvailableToast from './components/UpdateAvailableToast.js';

installImageryAiMapLibreProtocol();
initOtel();
initSentry();

if ('serviceWorker' in navigator) {
  let reloading = false;
  const reloadOnce = () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    const el = document.activeElement as HTMLElement | null;
    const isTyping = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    if (document.visibilityState === 'visible' && isTyping) {
      const onHide = () => {
        if (document.visibilityState === 'hidden') {
          document.removeEventListener('visibilitychange', onHide);
          reloadOnce();
        }
      };
      document.addEventListener('visibilitychange', onHide);
    } else {
      reloadOnce();
    }
  });

  navigator.serviceWorker.ready
    .then((registration) => {
      const check = () => { void registration.update().catch(() => undefined); };
      check();
      window.setInterval(check, 60_000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
    })
    .catch(() => undefined);
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 2 },
    mutations: { retry: 0 },
  },
});

let lastTenantId = useAuthStore.getState().user?.org_id ?? null;

// Tenant boundary is also a browser-cache boundary. Clear all TanStack Query
// state when authentication changes organization so data fetched under tenant A
// can never remain visible while tenant B is mounted, even briefly.
useAuthStore.subscribe((state) => {
  const nextTenantId = state.user?.org_id ?? null;
  if (nextTenantId === lastTenantId) return;
  lastTenantId = nextTenantId;
  queryClient.clear();
});

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element not found');

async function mount() {
  await new Promise<void>((resolve) => {
    const unsub = useAuthStore.persist.onFinishHydration(() => {
      unsub();
      resolve();
    });
    if (useAuthStore.persist.hasHydrated()) resolve();
  });

  // The profile is persisted while the access token is memory-only. Restore the
  // session before routing so authenticated deep-links never start with a
  // persisted profile and an empty Authorization header.
  const persistedUser = useAuthStore.getState().user;
  const e2eBoot = import.meta.env.DEV && import.meta.env['VITE_E2E_BOOT'] === '1';
  if (persistedUser && !getAccessToken() && !e2eBoot) {
    try {
      await restoreAccessToken();
    } catch {
      // A persisted profile is still useful to the router when the refresh
      // cookie is unavailable (for example, a seeded E2E session). Protected
      // requests will use the shared 401 refresh path and clear auth only if
      // that authenticated session genuinely cannot be restored.
    }
  }

  const publicMarketingPaths = new Set([
    '/',
    '/fleet-management',
    '/convoy-management',
    '/container-delivery',
    '/security-operations',
    '/technology',
    '/about',
    '/contact',
  ]);
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const isPublicMarketingPage =
    publicMarketingPaths.has(currentPath) &&
    !(currentPath === '/' && (getAccessToken() || useAuthStore.getState().user));

  // Application styles load only for authenticated/operational routes. Public
  // marketing routes are already styled by the statically linked redesign CSS.
  if (!isPublicMarketingPage) {
    await import('./styles/application.css');
  }

  ReactDOM.createRoot(rootEl!).render(
    <React.StrictMode>
      <Sentry.ErrorBoundary fallback={<p>An unexpected error occurred.</p>}>
        <OfflineGuard>
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
          </QueryClientProvider>
          <UpdateAvailableToast />
        </OfflineGuard>
      </Sentry.ErrorBoundary>
    </React.StrictMode>,
  );
}

mount();
