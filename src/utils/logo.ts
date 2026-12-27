import {SUITE_HOME_URL} from '../constants';
import {icons} from './icons';

const BASE_URL = (import.meta.env.BASE_URL as string | undefined) || '/';

export function renderAppLogo(sizeClass = 'h-11 w-11', px = 44): string {
  return `
    <div class="${sizeClass} rounded-2xl bg-[var(--md-primary-container)] border border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] flex items-center justify-center overflow-hidden shrink-0 select-none">
      <img
        src="${BASE_URL}logo.png"
        alt="Radio by XivIoT"
        width="${px}"
        height="${px}"
        class="w-full h-full object-contain p-1 rounded-xl"
        decoding="async"
      />
    </div>
  `;
}

export function renderSplashIcon(): string {
  return `
    <div class="h-28 w-28 sm:h-32 sm:w-32 rounded-[28px] bg-[var(--md-surface-container-highest)] border border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] p-3 flex items-center justify-center overflow-hidden select-none">
      <img
        src="${BASE_URL}logo.png"
        alt="Radio by XivIoT"
        width="104"
        height="104"
        class="w-full h-full object-contain rounded-2xl"
        decoding="async"
      />
    </div>
  `;
}

export function renderBackToSuiteLink(variant: 'default' | 'compact' | 'rail' = 'default'): string {
  if (variant === 'rail') {
    return `
      <a
        href="${SUITE_HOME_URL}"
        aria-label="Volver a la Suite"
        title="Volver a la Suite"
        class="h-11 w-11 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_50%,transparent)] bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] inline-flex items-center justify-center active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition select-none"
      >
        ${icons.arrowLeft('w-5 h-5 shrink-0')}
      </a>
    `;
  }

  const sizeCls =
    variant === 'compact'
      ? 'h-9 px-3 text-xs gap-1.5'
      : 'min-h-[44px] px-4 py-2 text-xs gap-2';

  return `
    <a
      href="${SUITE_HOME_URL}"
      aria-label="Volver a la Suite"
      class="${sizeCls} rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_55%,transparent)] bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)] inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition select-none"
    >
      ${icons.arrowLeft('w-4 h-4 shrink-0')}
      <span>Volver a la Suite</span>
    </a>
  `;
}
