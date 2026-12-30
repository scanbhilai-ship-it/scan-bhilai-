import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

function isPreviewOrDevHost(): boolean {
  if (import.meta.env.DEV) return true;
  const host = (window.location.hostname || '').toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.startsWith('ais-dev-') ||
    host.startsWith('ais-pre-')
  );
}

async function clearStaleCachesAndWorkers(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((r) => r.unregister().catch(() => false)));
    }
  } catch {
    // Ignore errors in restricted iframes
  }
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key).catch(() => false)));
    }
  } catch {
    // Ignore errors in restricted iframes
  }
}

// Keep preview/dev hosts completely free of stale Service Worker caches.
// Register the PWA Service Worker only on live custom production domains.
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (isPreviewOrDevHost()) {
    void clearStaleCachesAndWorkers();
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registration) => {
          void registration.update().catch(() => {});
        })
        .catch(() => {});
    });
  }
}

// Recover cleanly once if a stale lazy/module chunk fails to preload after a rebuild
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    const flag = 'sb_preload_reloaded';
    let alreadyReloaded = false;
    try {
      alreadyReloaded = Boolean(window.sessionStorage.getItem(flag));
      if (!alreadyReloaded) {
        window.sessionStorage.setItem(flag, '1');
      }
    } catch {
      alreadyReloaded = true;
    }
    if (!alreadyReloaded) {
      void clearStaleCachesAndWorkers().finally(() => {
        window.location.reload();
      });
    }
  });
}

function renderBootstrapFallback(rootEl: HTMLElement) {
  rootEl.innerHTML = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'min-h-screen bg-slate-50 flex items-center justify-center p-6';

  const card = document.createElement('div');
  card.className = 'max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-slate-200 text-center';

  const heading = document.createElement('h2');
  heading.className = 'text-xl font-black text-[#031B39] mb-2';
  heading.textContent = 'Scan Bhilai Reload Karein';

  const text = document.createElement('p');
  text.className = 'text-sm text-slate-600 mb-6';
  text.textContent = 'Cache refresh karke dobara kholne ke liye neeche button dabayein.';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'px-6 py-3 rounded-xl bg-[#008C44] text-white font-black text-xs uppercase tracking-wider';
  btn.textContent = 'Clear Cache & Reload';
  btn.addEventListener('click', () => {
    void clearStaleCachesAndWorkers().finally(() => {
      window.location.reload();
    });
  });

  card.appendChild(heading);
  card.appendChild(text);
  card.appendChild(btn);
  wrapper.appendChild(card);
  rootEl.appendChild(wrapper);
}

const rootEl = document.getElementById('root');
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <StrictMode>
        <App />
      </StrictMode>
    );
  } catch (err) {
    console.error('Fatal bootstrap render error:', err);
    renderBootstrapFallback(rootEl);
  }
}
