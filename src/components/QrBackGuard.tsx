import { useEffect, useRef } from 'react';

const QR_HOME_ANCHOR_FLAG = '__scanBhilaiHomeAnchor';
const FROM_QR_ENTRY_FLAG = '__scanBhilaiFromExternalEntry';

function isSameOriginReferrer(): boolean {
  if (typeof document === 'undefined' || !document.referrer) return false;
  try {
    return new URL(document.referrer).origin === window.location.origin;
  } catch {
    return false;
  }
}

function hasStickyUserActivation(): boolean {
  if (typeof navigator === 'undefined') return true;
  const nav = navigator as Navigator & {
    userActivation?: { hasBeenActive?: boolean };
  };
  if (!nav.userActivation || typeof nav.userActivation.hasBeenActive !== 'boolean') {
    return true;
  }
  return nav.userActivation.hasBeenActive;
}

function shouldInjectHomeAnchor(): boolean {
  if (typeof window === 'undefined') return false;
  const { pathname } = window.location;
  // Skip homepage (already main site) and admin console bookmarks
  if (pathname === '/' || pathname.startsWith('/admin')) return false;

  const rawState = window.history.state as Record<string, unknown> | null;
  const idx = typeof rawState?.idx === 'number' ? rawState.idx : 0;

  return !(
    idx !== 0 ||
    rawState?.[QR_HOME_ANCHOR_FLAG] === true ||
    rawState?.[FROM_QR_ENTRY_FLAG] === true ||
    isSameOriginReferrer()
  );
}

/**
 * Safely inserts the main Scan Bhilai homepage ('/') behind any direct
 * external/QR deep-link entry AFTER the first real user gesture so mobile
 * Chrome does not skip the anchor entry via its History Manipulation
 * Intervention. The first Back press after interaction brings visitors to
 * the main website instead of closing it immediately; a second Back press
 * from '/' exits normally (no back-button trap).
 */
export function hasExternalQrEntryState(): boolean {
  if (typeof window === 'undefined') return false;
  const state = window.history.state as Record<string, unknown> | null;
  return Boolean(state && state[FROM_QR_ENTRY_FLAG] === true);
}

const QrBackGuard = () => {
  const injectedRef = useRef(false);

  useEffect(() => {
    if (injectedRef.current || typeof window === 'undefined') return;
    if (!shouldInjectHomeAnchor()) return;

    const events: Array<keyof WindowEventMap> = [
      'touchend',
      'pointerup',
      'mousedown',
      'click',
      'keydown',
    ];

    const cleanup = () => {
      for (const evt of events) {
        window.removeEventListener(evt, handleUserGesture, true);
      }
    };

    const handleUserGesture = (event: Event) => {
      if (injectedRef.current) {
        cleanup();
        return;
      }
      if (!event.isTrusted) return;

      // Wait until the browser actually grants user activation (e.g., avoid
      // consuming our one-shot guard on an unactivated scroll touchend)
      if (!hasStickyUserActivation()) return;

      if (!shouldInjectHomeAnchor()) {
        cleanup();
        return;
      }

      injectedRef.current = true;
      cleanup();

      try {
        const { pathname, search, hash } = window.location;
        const currentUrl = `${pathname}${search}${hash}`;
        const rawState = window.history.state as Record<string, unknown> | null;
        const existingKey =
          typeof rawState?.key === 'string' && rawState.key
            ? rawState.key
            : 'qr-entry';

        // Step 1: Put main homepage at the bottom of this tab's history stack
        window.history.replaceState(
          {
            usr: null,
            key: 'qr-home-root',
            idx: 0,
            [QR_HOME_ANCHOR_FLAG]: true,
          },
          '',
          '/'
        );

        // Step 2: Keep the exact scanned QR page visibly open on top (idx: 1)
        window.history.pushState(
          {
            ...(rawState || {}),
            usr: rawState?.usr ?? null,
            key: existingKey,
            idx: 1,
            [FROM_QR_ENTRY_FLAG]: true,
          },
          '',
          currentUrl
        );
      } catch {
        // Non-fatal in restricted browser/sandbox contexts; on-page Back button still routes to '/'
      }
    };

    for (const evt of events) {
      window.addEventListener(evt, handleUserGesture, {
        capture: true,
        passive: true,
      });
    }

    return cleanup;
  }, []);

  return null;
};

export default QrBackGuard;
