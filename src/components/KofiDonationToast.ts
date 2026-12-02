import {KOFI_DONATION_LABEL, KOFI_DONATION_URL} from '../constants';
import {icons} from '../utils/icons';

const INITIAL_DELAY_MS = 120_000; // 2 minutos
const REPEAT_DELAY_MS = 600_000; // 10 minutos

export function renderKofiFooterBar(compact = false): string {
  const padCls = compact ? 'px-4 py-2' : 'px-4 py-2.5';
  return `
    <footer class="${padCls} border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/90 dark:bg-[#141414] shrink-0 flex items-center justify-between gap-2">
      <span class="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate">
        Radio by XivIoT
      </span>
      <a
        href="${KOFI_DONATION_URL}"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="${KOFI_DONATION_LABEL} en Ko-fi (se abre en una nueva pestaña)"
        class="min-h-[44px] px-3.5 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] text-neutral-950 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 whitespace-nowrap shrink-0 select-none"
      >
        ${icons.kofiCup('w-4 h-4')}
        <span>${KOFI_DONATION_LABEL}</span>
      </a>
    </footer>
  `;
}

export class KofiDonationToast {
  private container: HTMLElement;
  private visible = false;
  private timerId: number | null = null;
  private nextShowAt = 0;

  private readonly handleVisibilityChange = (): void => {
    if (document.visibilityState !== 'visible' || this.visible) return;
    const remaining = this.nextShowAt - Date.now();
    if (remaining <= 0) {
      this.show();
    } else {
      this.armTimer(remaining);
    }
  };

  constructor(container: HTMLElement) {
    this.container = container;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.scheduleNext(INITIAL_DELAY_MS);
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private armTimer(delayMs: number): void {
    this.clearTimer();
    const safeDelay = Math.max(0, delayMs);
    this.timerId = window.setTimeout(() => {
      this.timerId = null;
      if (this.visible) return;
      if (document.visibilityState === 'hidden') return;
      this.show();
    }, safeDelay);
  }

  private scheduleNext(delayMs: number): void {
    this.nextShowAt = Date.now() + delayMs;
    this.armTimer(delayMs);
  }

  private show(): void {
    this.clearTimer();
    this.visible = true;
    this.render();
  }

  private dismissAndReschedule(): void {
    this.visible = false;
    this.render();
    this.scheduleNext(REPEAT_DELAY_MS);
  }

  private render(): void {
    if (!this.visible) {
      this.container.className = 'hidden';
      this.container.innerHTML = '';
      return;
    }

    this.container.className =
      'pointer-events-none fixed inset-x-3 bottom-[calc(72px+env(safe-area-inset-bottom,0px))] lg:inset-x-auto lg:absolute lg:left-6 lg:bottom-6 lg:w-[360px] z-[45]';

    this.container.innerHTML = `
      <aside
        role="region"
        aria-live="polite"
        aria-label="Apoya a Radio by XivIoT"
        class="pointer-events-auto rounded-2xl bg-white/95 dark:bg-[#171717]/95 backdrop-blur-xl border border-neutral-200 dark:border-neutral-800 shadow-2xl ring-1 ring-black/5 dark:ring-white/10 p-4 transition-all duration-200"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-start gap-3 min-w-0">
            <div class="h-10 w-10 rounded-xl bg-neutral-100 dark:bg-[#1c1c1c] border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-neutral-950 dark:text-white shrink-0">
              ${icons.kofiCup('w-5 h-5')}
            </div>
            <div class="min-w-0">
              <p class="text-sm font-bold text-neutral-950 dark:text-white leading-snug">
                ¿Te gusta Radio by XivIoT?
              </p>
              <p class="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                Tu apoyo nos ayuda a mantener el proyecto gratuito, rápido y sin publicidad.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-kofi-close
            aria-label="Cerrar aviso de donación"
            class="h-11 w-11 min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-xl flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 shrink-0"
          >
            ${icons.x('w-5 h-5')}
          </button>
        </div>

        <div class="mt-3 flex items-center gap-2">
          <a
            href="${KOFI_DONATION_URL}"
            target="_blank"
            rel="noopener noreferrer"
            data-kofi-donate
            class="flex-1 min-h-[44px] px-4 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 whitespace-nowrap select-none"
          >
            ${icons.kofiCup('w-4 h-4')}
            <span>${KOFI_DONATION_LABEL}</span>
          </a>

          <button
            type="button"
            data-kofi-later
            class="min-h-[44px] px-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1c1c1c] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 whitespace-nowrap shrink-0 select-none"
          >
            Ahora no
          </button>
        </div>
      </aside>
    `;

    this.container.querySelector('[data-kofi-close]')?.addEventListener('click', () => {
      this.dismissAndReschedule();
    });
    this.container.querySelector('[data-kofi-later]')?.addEventListener('click', () => {
      this.dismissAndReschedule();
    });
    this.container.querySelector('[data-kofi-donate]')?.addEventListener('click', () => {
      this.dismissAndReschedule();
    });
  }

  public destroy(): void {
    this.clearTimer();
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }
}
