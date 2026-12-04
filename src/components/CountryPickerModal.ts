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
      <div class="fixed inset-0 z-50 flex flex-col bg-neutral-50/98 dark:bg-[#0f0f0f]/98 backdrop-blur-md pt-safe pb-safe" role="dialog" aria-modal="true" aria-label="Seleccionar país">
        <div class="w-full max-w-3xl mx-auto flex flex-col flex-1 min-h-0 px-4 sm:px-6">
          <!-- Header: logo + Back to Suite + optional close button -->
          <div class="flex items-center justify-between gap-3 py-4 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              ${renderAppLogo('h-11 w-11')}
              <span class="text-sm font-bold text-neutral-950 dark:text-white truncate">Radio by XivIoT</span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              ${renderBackToSuiteLink('default')}
              ${
                this.allowDismiss
                  ? `<button type="button" data-action="close-modal" aria-label="Cerrar selector de país" class="h-11 w-11 rounded-xl flex items-center justify-center border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] text-neutral-950 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 shrink-0">
                      ${icons.x('w-5 h-5')}
                    </button>`
                  : ''
              }
            </div>
          </div>

          <!-- Clean top search -->
          <div class="py-4 border-b border-neutral-200 dark:border-neutral-800 shrink-0">
            <label for="country-search-input" class="block text-sm font-semibold text-neutral-950 dark:text-neutral-100 mb-2.5">
              Elige un país para explorar sus emisoras
            </label>
            <div class="relative">
              <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 dark:text-neutral-400">
                ${icons.search('w-4 h-4')}
              </span>
              <input
                id="country-search-input"
                type="search"
                data-country-search
                autocomplete="off"
                placeholder="Buscar país (España, México, Argentina...)"
                value="${escapeHtml(this.query)}"
                class="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] text-sm text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-500 dark:placeholder:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition-colors duration-150"
              />
            </div>
          </div>

          <!-- Country results -->
          <div data-country-list class="flex-1 min-h-0 native-scroll py-4 space-y-6"></div>
        </div>
      </div>
    `;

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
        <div class="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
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
          class="min-h-[52px] w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-left active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
            active
              ? 'border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
              : 'border-neutral-200 bg-white text-neutral-950 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-100 dark:hover:bg-[#1c1c1c]'
          }"
        >
          <span class="flex items-center gap-2.5 min-w-0">
            <span class="text-lg leading-none shrink-0" aria-hidden="true">${c.flag}</span>
            <span class="text-sm font-semibold truncate">${escapeHtml(c.name)}</span>
          </span>
          <span class="font-mono-num text-xs shrink-0 ${
            active ? 'text-neutral-300 dark:text-neutral-600' : 'text-neutral-500 dark:text-neutral-400'
          }">${c.stationCount}</span>
        </button>
      `;
    };

    listEl.innerHTML = `
      ${
        featured.length > 0
          ? `<div>
              <h3 class="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2.5">Destacados</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                ${featured.map(renderButton).join('')}
              </div>
            </div>`
          : ''
      }
      ${
        others.length > 0
          ? `<div>
              <h3 class="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2.5">Más países</h3>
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
