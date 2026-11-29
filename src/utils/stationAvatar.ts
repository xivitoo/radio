import type {Station} from '../types';
import {escapeHtml, sanitizeExternalUrl} from './geo';

const BLOCKED_FAVICON_HOSTS = [
  'clearbit.com',
  'fbcdn.net',
  'facebook.com',
  'radiovolna.net',
  'postimg.cc',
  'radio.es',
  'radioplayer.org',
  'cloudfront.net',
];

const failedFavicons = new Set<string>();

// Register global callback for inline onerror handlers
(window as unknown as {__markFaviconFailed?: (url: string) => void}).__markFaviconFailed = (url: string) => {
  if (url) failedFavicons.add(url);
};

export function isUsableFavicon(raw: string): string | null {
  const safe = sanitizeExternalUrl(raw);
  if (!safe || !safe.startsWith('https://')) return null;
  if (failedFavicons.has(safe)) return null;
  try {
    const host = new URL(safe).hostname.toLowerCase();
    if (BLOCKED_FAVICON_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`))) {
      return null;
    }
    return safe;
  } catch {
    return null;
  }
}

const AVATAR_TONES = [
  'bg-neutral-100 text-neutral-900 border-neutral-200 dark:bg-[#1c1c1c] dark:text-neutral-100 dark:border-neutral-800',
  'bg-neutral-200 text-neutral-950 border-neutral-300 dark:bg-neutral-800 dark:text-white dark:border-neutral-700',
  'bg-neutral-50 text-neutral-800 border-neutral-200 dark:bg-[#171717] dark:text-neutral-200 dark:border-neutral-800',
  'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-950 dark:border-white',
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function getInitials(name: string): string {
  const cleaned = (name || '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return 'FM';
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return `${cleaned[0][0]}${cleaned[1][0]}`.toUpperCase();
}

export function renderStationAvatar(station: Station, sizeClass = 'w-10 h-10', tryFavicon = false): string {
  const tone = AVATAR_TONES[hashName(station.name) % AVATAR_TONES.length];
  const initials = escapeHtml(getInitials(station.name));
  const textSize = sizeClass.includes('w-14') ? 'text-base' : 'text-xs';

  const fallbackBox = `<div class="${sizeClass} rounded-xl border ${tone} flex items-center justify-center font-mono-num font-semibold tracking-tight ${textSize} shrink-0 select-none">${initials}</div>`;

  if (!tryFavicon) {
    return fallbackBox;
  }

  const safeFav = isUsableFavicon(station.favicon);
  if (!safeFav) {
    return fallbackBox;
  }

  const escapedFav = escapeHtml(safeFav);
  return `<img src="${escapedFav}" alt="" loading="lazy" referrerpolicy="no-referrer" class="${sizeClass} rounded-xl object-cover bg-neutral-100 dark:bg-[#1c1c1c] border border-neutral-200 dark:border-neutral-800 mono-grayscale shrink-0" onerror="window.__markFaviconFailed && window.__markFaviconFailed(this.src);this.style.display='none';this.nextElementSibling.style.display='flex'" /><div style="display:none" class="${sizeClass} rounded-xl border ${tone} items-center justify-center font-mono-num font-semibold tracking-tight ${textSize} shrink-0 select-none">${initials}</div>`;
}
