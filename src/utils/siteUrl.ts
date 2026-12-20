export const PUBLIC_FALLBACK_ORIGIN = 'https://scan-bhilai.vercel.app';

/**
 * Returns the public origin used inside QR codes and share links.
 * Falls back to the live Vercel URL when previewed inside AI Studio or localhost
 * so scanned QR codes always open publicly without 403 errors.
 */
export function getPublicSiteOrigin(): string {
  if (typeof window === 'undefined') return PUBLIC_FALLBACK_ORIGIN;
  const host = window.location.hostname;
  if (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('run.app') ||
    host.includes('aistudio.google.com')
  ) {
    return PUBLIC_FALLBACK_ORIGIN;
  }
  return window.location.origin;
}

/**
 * Returns a clean uppercase-friendly display host label for the footer badge.
 */
export function getPublicDisplayHost(): string {
  const host = getPublicSiteOrigin()
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  if (
    host.endsWith('.vercel.app') ||
    host.endsWith('.web.app') ||
    host.endsWith('.firebaseapp.com') ||
    host.endsWith('.netlify.app')
  ) {
    return host;
  }
  return host.startsWith('www.') ? host : `www.${host}`;
}
