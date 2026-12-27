import {KOFI_DONATION_LABEL, KOFI_DONATION_URL} from '../constants';
import {icons} from '../utils/icons';

const INITIAL_DELAY_MS = 120_000; // 2 minutos
const REPEAT_DELAY_MS = 600_000; // 10 minutos

export function renderKofiFooterBar(compact = false): string {
  const padCls = compact ? 'px-4 py-2' : 'px-4 py-2.5';
  return `
    <footer class="${padCls} border-t border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] bg-[var(--md-surface-container-low)] shrink-0 flex items-center justify-between gap-2">
      <span class="text-[11px] font-medium text-[var(--md-on-surface-variant)] truncate">
        Radio by XivIoT
      </span>
      <a
        href="${KOFI_DONATION_URL}"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="${KOFI_DONATION_LABEL} en Ko-fi (se abre en una nueva pestaña)"
        class="h-10 min-h-[40px] px-3.5 rounded-full inline-flex items-center justify-center gap-2 text-xs font-semibold border border-[color-mix(in_srgb,var(--md-outline-variant)_50%,transparent)] bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] hover:bg-[var(--md-secondary-container)] hover:text-[var(--md-on-secondary-container)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition whitespace-nowrap shrink-0 select-none"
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
      'pointer-events-none fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom,0px))] lg:inset-x-auto lg:absolute lg:left-6 lg:bottom-6 lg:w-[360px] z-[45]';

    this.container.innerHTML = `
      <aside
        role="region"
        aria-live="polite"
        aria-label="Apoya a Radio by XivIoT"
        class="pointer-events-auto rounded-[24px] bg-[var(--md-surface-container-high)] md-border-subtle p-4 shadow-lg md-transition"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-start gap-3 min-w-0">
            <div class="h-10 w-10 rounded-2xl bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] flex items-center justify-center shrink-0">
              ${icons.kofiCup('w-5 h-5')}
            </div>
            <div class="min-w-0">
              <p class="text-sm font-bold text-[var(--md-on-surface)] leading-snug">
                ¿Te gusta Radio by XivIoT?
              </p>
              <p class="mt-0.5 text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
                Tu apoyo nos ayuda a mantener el proyecto gratuito, rápido y sin publicidad.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-kofi-close
            aria-label="Cerrar aviso de donación"
            class="h-11 w-11 min-h-[44px] min-w-[44px] -mr-2 -mt-2 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition shrink-0"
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
            class="flex-1 min-h-[44px] px-4 rounded-full inline-flex items-center justify-center gap-2 text-xs font-semibold bg-[var(--md-primary)] text-[var(--md-on-primary)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--md-primary)] md-transition whitespace-nowrap select-none"
          >
            ${icons.kofiCup('w-4 h-4')}
            <span>${KOFI_DONATION_LABEL}</span>
          </a>

          <button
            type="button"
            data-kofi-later
            class="min-h-[44px] px-4 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_55%,transparent)] bg-[var(--md-surface-container-lowest)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] text-xs font-semibold active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition whitespace-nowrap shrink-0 select-none"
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
