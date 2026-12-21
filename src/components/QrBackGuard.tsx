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

/**
 * Safely inserts the main Scan Bhilai homepage ('/') behind any direct
 * external/QR deep-link entry so the first Back press brings visitors
 * to the main website instead of closing it immediately.
 * A second Back press from '/' exits normally (no back-button trap).
 */
export function hasExternalQrEntryState(): boolean {
  if (typeof window === 'undefined') return false;
  const state = window.history.state as Record<string, unknown> | null;
  return Boolean(state && state[FROM_QR_ENTRY_FLAG] === true);
}

const QrBackGuard = () => {
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current || typeof window === 'undefined') return;
    initializedRef.current = true;

    const { pathname, search, hash } = window.location;
    // Skip homepage (already main site) and admin console bookmarks
    if (pathname === '/' || pathname.startsWith('/admin')) return;

    const rawState = window.history.state as Record<string, unknown> | null;
    const idx = typeof rawState?.idx === 'number' ? rawState.idx : 0;

    // Only inject once when the visitor landed directly from outside (QR / shared link)
    if (
      idx !== 0 ||
      rawState?.[QR_HOME_ANCHOR_FLAG] === true ||
      rawState?.[FROM_QR_ENTRY_FLAG] === true ||
      isSameOriginReferrer()
    ) {
      return;
    }

    try {
      const currentUrl = `${pathname}${search}${hash}`;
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
  }, []);

  return null;
};

export default QrBackGuard;
