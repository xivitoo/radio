import {SUITE_HOME_URL} from '../constants';
import {icons} from './icons';

const BASE_URL = (import.meta.env.BASE_URL as string | undefined) || '/';

export function renderAppLogo(sizeClass = 'h-11 w-11'): string {
  return `
    <div class="${sizeClass} rounded-xl bg-black border border-neutral-200 dark:border-neutral-800 flex items-center justify-center overflow-hidden shrink-0 select-none">
      <img
        src="${BASE_URL}logo.png"
        alt="Radio by XivIoT"
        class="w-full h-full object-contain p-1 mono-grayscale"
        decoding="async"
      />
    </div>
  `;
}

export function renderSplashIcon(): string {
  return `
    <div class="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl bg-black p-3 border border-neutral-200 dark:border-neutral-800 shadow-xl flex items-center justify-center overflow-hidden select-none">
      <img
        src="${BASE_URL}logo.png"
        alt="Radio by XivIoT"
        class="w-full h-full object-contain mono-grayscale"
        decoding="async"
      />
    </div>
  `;
}

export function renderBackToSuiteLink(variant: 'default' | 'compact' = 'default'): string {
  const sizeCls =
    variant === 'compact'
      ? 'min-h-[38px] px-2.5 py-1.5 text-xs gap-1.5'
      : 'min-h-[44px] px-3.5 py-2 text-xs gap-2';

  return `
    <a
      href="${SUITE_HOME_URL}"
      aria-label="Volver a la Suite"
      class="${sizeCls} rounded-xl border border-neutral-200 bg-neutral-50 text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700 inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 select-none"
    >
      ${icons.arrowLeft('w-4 h-4 shrink-0')}
      <span>Volver a la Suite</span>
    </a>
  `;
}
