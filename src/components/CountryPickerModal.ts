import type {CountryItem} from '../types';
import {escapeHtml} from '../utils/geo';
import {icons} from '../utils/icons';
import {renderAppLogo, renderBackToSuiteLink} from '../utils/logo';

export interface CountryPickerOptions {
  root: HTMLElement;
  onSelectCountry: (country: CountryItem) => void;
  onClose?: () => void;
}

export class CountryPickerModal {
  private root: HTMLElement;
  private countries: CountryItem[] = [];
  private selectedCode: string | null = null;
  private query = '';
  private open = false;
  private allowDismiss = false;
  private onSelectCountry: (country: CountryItem) => void;
  private onClose?: () => void;

  constructor(options: CountryPickerOptions) {
    this.root = options.root;
    this.onSelectCountry = options.onSelectCountry;
    this.onClose = options.onClose;
  }

  public setCountries(countries: CountryItem[]): void {
    this.countries = countries;
    if (this.open) this.renderListOnly();
  }

  public show(selectedCode: string | null, allowDismiss: boolean): void {
    this.selectedCode = selectedCode;
    this.allowDismiss = allowDismiss;
    this.open = true;
    this.query = '';
    this.render();
    window.setTimeout(() => {
      const input = this.root.querySelector<HTMLInputElement>('[data-country-search]');
      input?.focus();
    }, 50);
  }

  public hide(): void {
    this.open = false;
    this.root.innerHTML = '';
    this.root.classList.add('hidden');
  }

  public isOpen(): boolean {
    return this.open;
  }

  private getFiltered(): {featured: CountryItem[]; others: CountryItem[]} {
    const q = this.query.trim().toLowerCase();
    const matches = this.countries.filter((c) => {
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
    });
    return {
      featured: matches.filter((c) => c.featured),
      others: matches.filter((c) => !c.featured),
    };
  }

  private render(): void {
    this.root.classList.remove('hidden');
    this.root.innerHTML = `
      <div
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--md-scrim)] backdrop-blur-sm sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label="Seleccionar país"
        data-country-backdrop
      >
        <div class="w-full sm:max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[84dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-[var(--md-surface-container-low)] md-border-subtle pb-safe overflow-hidden">
          <div class="sm:hidden flex justify-center pt-3 pb-1 shrink-0">
            <span class="h-1 w-10 rounded-full bg-[var(--md-outline-variant)]"></span>
          </div>

          <!-- Header: logo + Back to Suite + optional close button -->
          <div class="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              ${renderAppLogo('h-10 w-10', 40)}
              <span class="text-sm font-bold text-[var(--md-on-surface)] truncate">Radio by XivIoT</span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              ${renderBackToSuiteLink('compact')}
              ${
                this.allowDismiss
                  ? `<button type="button" data-action="close-modal" aria-label="Cerrar selector de país" class="h-10 w-10 rounded-full flex items-center justify-center border border-[color-mix(in_srgb,var(--md-outline-variant)_50%,transparent)] bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition shrink-0">
                      ${icons.x('w-5 h-5')}
                    </button>`
                  : ''
              }
            </div>
          </div>

          <!-- Clean top search -->
          <div class="px-5 py-4 border-b border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] shrink-0">
            <label for="country-search-input" class="block text-sm font-semibold text-[var(--md-on-surface)] mb-2.5">
              Elige un país para explorar sus emisoras
            </label>
            <div class="relative">
              <span class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--md-on-surface-variant)]">
                ${icons.search('w-4 h-4')}
              </span>
              <input
                id="country-search-input"
                type="search"
                data-country-search
                autocomplete="off"
                placeholder="Buscar país (España, México, Argentina...)"
                value="${escapeHtml(this.query)}"
                class="w-full min-h-[46px] pl-11 pr-4 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_55%,transparent)] bg-[var(--md-surface-container-lowest)] text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)] md-transition"
              />
            </div>
          </div>

          <!-- Country results -->
          <div data-country-list class="flex-1 min-h-0 native-scroll md-scrollbar px-5 py-4 space-y-5"></div>
        </div>
      </div>
    `;

    this.root.querySelector('[data-country-backdrop]')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget && this.allowDismiss) {
        this.hide();
        this.onClose?.();
      }
    });

    this.root.querySelector('[data-action="close-modal"]')?.addEventListener('click', () => {
      this.hide();
      this.onClose?.();
    });

    const input = this.root.querySelector<HTMLInputElement>('[data-country-search]');
    input?.addEventListener('input', (e) => {
      this.query = (e.target as HTMLInputElement).value;
      this.renderListOnly();
    });

    this.renderListOnly();
  }

  private renderListOnly(): void {
    const listEl = this.root.querySelector('[data-country-list]');
    if (!listEl) return;

    const {featured, others} = this.getFiltered();
    if (featured.length === 0 && others.length === 0) {
      listEl.innerHTML = `
        <div class="py-12 text-center text-sm text-[var(--md-on-surface-variant)]">
          No encontramos ningún país con «${escapeHtml(this.query)}».
        </div>
      `;
      return;
    }

    const renderButton = (c: CountryItem) => {
      const active = c.code === this.selectedCode;
      return `
        <button
          type="button"
          data-country-code="${c.code}"
          class="min-h-[52px] w-full flex items-center justify-between gap-2.5 px-4 py-2.5 rounded-2xl text-left active:scale-[0.98] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
            active
              ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border border-[color-mix(in_srgb,var(--md-primary)_35%,transparent)]'
              : 'bg-[var(--md-surface-container-lowest)] text-[var(--md-on-surface)] border border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] hover:bg-[var(--md-surface-container-high)]'
          }"
        >
          <span class="flex items-center gap-2.5 min-w-0">
            <span class="text-lg leading-none shrink-0" aria-hidden="true">${c.flag}</span>
            <span class="text-sm font-semibold truncate">${escapeHtml(c.name)}</span>
          </span>
          <span class="font-mono-num text-xs shrink-0 ${
            active ? 'text-[var(--md-on-primary-container)] opacity-80' : 'text-[var(--md-on-surface-variant)]'
          }">${c.stationCount}</span>
        </button>
      `;
    };

    listEl.innerHTML = `
      ${
        featured.length > 0
          ? `<div>
              <h3 class="text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2.5">Destacados</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${featured.map(renderButton).join('')}
              </div>
            </div>`
          : ''
      }
      ${
        others.length > 0
          ? `<div>
              <h3 class="text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2.5">Más países</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${others.map(renderButton).join('')}
              </div>
            </div>`
          : ''
      }
    `;

    listEl.querySelectorAll<HTMLButtonElement>('[data-country-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.countryCode;
        const found = this.countries.find((c) => c.code === code);
        if (found) {
          this.hide();
          this.onSelectCountry(found);
        }
      });
    });
  }
}
