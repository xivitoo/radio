import './index.css';
import {AudioPlayerController} from './components/AudioPlayer';
import {CanvasMap} from './components/CanvasMap';
import {CountryPickerModal} from './components/CountryPickerModal';
import {KofiDonationToast, renderKofiFooterBar} from './components/KofiDonationToast';
import {PWAInstallManager} from './components/PWAInstallManager';
import {type PanelActions, type PanelViewState, renderPanelContent} from './components/StationPanelContent';
import {CANONICAL_APP_URL, COUNTRY_CENTROIDS, FEATURED_COUNTRIES, KOFI_DONATION_LABEL, KOFI_DONATION_URL, countryCodeToFlag} from './constants';
import {
  fetchStationByUuid,
  loadCountriesList,
  loadCountryStationsOnlineFirst,
  loadOfflineBackupStations,
} from './services/radioService';
import {
  getFavoritesMap,
  getRecentStations,
  getSavedCountry,
  getSavedTheme,
  pushRecentStation,
  saveFavoritesMap,
  saveSelectedCountry,
  saveTheme,
} from './services/storage';
import type {
  CategoryFilter,
  ConnectionMode,
  CountryItem,
  FavoriteEntry,
  PlayerStatus,
  SheetHeight,
  SortMode,
  Station,
  TabId,
  ThemeMode,
  UserLocation,
} from './types';
import {escapeHtml} from './utils/geo';
import {icons} from './utils/icons';
import {renderAppLogo, renderBackToSuiteLink, renderSplashIcon} from './utils/logo';

const BASE_URL = (import.meta.env.BASE_URL as string | undefined) || '/';

// Service Worker registration strictly in production; unregister in dev
if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(`${BASE_URL}radio-sw.js`, {scope: BASE_URL}).catch(() => undefined);
    });
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => undefined);
  }
}

class RadioApp {
  private root: HTMLElement;
  private theme: ThemeMode;
  private countries: CountryItem[] = [...FEATURED_COUNTRIES];
  private selectedCountryCode: string | null = getSavedCountry();

  private allStations: Station[] = [];
  private filteredStations: Station[] = [];
  private activeCategory: CategoryFilter = 'all';
  private searchQuery = '';
  private sortMode: SortMode = 'popular';

  private activeTab: TabId = 'explore';
  private selectedStation: Station | null = null;
  private favorites: Record<string, FavoriteEntry> = getFavoritesMap();
  private favoriteTagFilter = 'ALL';
  private recents: Station[] = getRecentStations();
  private connectionMode: ConnectionMode = 'online';
  private userLocation: UserLocation | null = null;
  private sheetHeight: SheetHeight = 'full';
  private copiedFeedback = false;

  private map!: CanvasMap;
  private player!: AudioPlayerController;
  private countryPicker!: CountryPickerModal;
  private pwaInstall!: PWAInstallManager;
  private kofiToast!: KofiDonationToast;

  // DOM refs
  private splashEl!: HTMLElement;
  private desktopContentEl!: HTMLElement;
  private mobileContentEl!: HTMLElement;
  private mobileSheetEl!: HTMLElement;
  private sheetTitleEl!: HTMLElement;
  private sheetCountEl!: HTMLElement;
  private mobileMiniSlot!: HTMLElement;
  private desktopMiniSlot!: HTMLElement;
  private countryBtnEl!: HTMLButtonElement;
  private statusLineEl!: HTMLElement;
  private gpsBtnEl!: HTMLButtonElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.theme = getSavedTheme();
    this.applyTheme(this.theme);
    this.buildShell();
    this.initSubsystems();
    this.bootstrap();
  }

  private applyTheme(theme: ThemeMode): void {
    this.theme = theme;
    saveTheme(theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0e1514' : '#f4fbf9');
    }
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <div class="relative h-[100dvh] w-full overflow-hidden lg:flex bg-[var(--md-surface)] text-[var(--md-on-surface)]">
        <!-- Desktop M3 Navigation Rail (lg+) -->
        <nav
          aria-label="Secciones principales"
          class="hidden lg:flex w-[88px] shrink-0 sticky top-0 h-dvh flex-col items-center justify-between py-4 px-2 bg-[var(--md-surface-container-low)] border-r border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] z-30"
        >
          <div class="flex flex-col items-center gap-6 w-full">
            ${renderAppLogo('h-11 w-11', 44)}
            <div data-rail-tabs class="flex flex-col items-center gap-2 w-full">
              ${this.renderRailTabButtons()}
            </div>
          </div>

          <div class="flex flex-col items-center gap-2">
            <button
              type="button"
              data-theme-btn
              aria-label="Cambiar tema claro u oscuro"
              title="Cambiar tema"
              class="h-11 w-11 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_50%,transparent)] bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] flex items-center justify-center active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition select-none"
            ></button>

            <a
              href="${KOFI_DONATION_URL}"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="${KOFI_DONATION_LABEL} en Ko-fi"
              title="${KOFI_DONATION_LABEL}"
              class="h-11 w-11 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_50%,transparent)] bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-secondary-container)] hover:text-[var(--md-on-secondary-container)] flex items-center justify-center active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition select-none"
            >
              ${icons.kofiCup('w-5 h-5')}
            </a>

            ${renderBackToSuiteLink('rail')}
          </div>
        </nav>

        <!-- Desktop Persistent Station Panel & Player -->
        <aside class="hidden lg:flex lg:w-[376px] xl:w-[400px] lg:shrink-0 lg:h-full flex-col border-r border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] bg-[var(--md-surface-container-lowest)] z-20">
          <div class="px-5 py-4 border-b border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] shrink-0 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <span class="block text-base font-bold text-[var(--md-on-surface)] truncate leading-tight">Radio by XivIoT</span>
              <span class="block text-xs text-[var(--md-on-surface-variant)] truncate mt-0.5">Emisoras en directo y mapa mundial</span>
            </div>
          </div>

          <div data-desktop-content class="flex-1 min-h-0 md-scrollbar px-5 py-4"></div>

          <div data-desktop-mini-player class="hidden px-4 pb-3.5 shrink-0"></div>

          ${renderKofiFooterBar(false)}
        </aside>

        <!-- Main Map & Floating Controls Area -->
        <main class="flex-1 relative h-full min-w-0 overflow-hidden">
          <h1 class="sr-only">Radio by XivIoT – Radio Online en Directo y Mapa Mundial</h1>
          <div data-map-container class="absolute inset-0"></div>

          <!-- Top Bar & Floating Controls -->
          <div class="pointer-events-none absolute top-0 left-0 right-0 z-20 flex flex-col">
            <!-- Mobile / Tablet Sticky Top App Bar (h-14) -->
            <header class="pointer-events-auto lg:hidden sticky top-0 h-14 px-3 sm:px-6 flex items-center justify-between gap-2 md-glass border-b border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)]">
              <div class="flex items-center gap-2.5 min-w-0">
                ${renderAppLogo('h-9 w-9', 36)}
                <span class="text-sm font-bold text-[var(--md-on-surface)] truncate">Radio by XivIoT</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${renderBackToSuiteLink('compact')}
                <button
                  type="button"
                  data-theme-btn
                  aria-label="Cambiar tema claro u oscuro"
                  title="Cambiar tema"
                  class="h-10 w-10 rounded-full bg-[var(--md-surface-container-high)] border border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)] flex items-center justify-center active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition select-none"
                ></button>
              </div>
            </header>

            <div class="px-3 sm:px-6 lg:px-6 pt-2.5 lg:pt-safe">
              <div class="mx-auto max-w-5xl flex flex-col gap-2">
                <!-- Row 1: Compact Country Selector (left) + GPS / PWA (right) -->
                <div class="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    data-country-btn
                    class="pointer-events-auto min-h-[44px] px-4 py-2 rounded-full md-glass md-border-subtle flex items-center gap-2 text-sm font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition whitespace-nowrap shrink-0 select-none"
                  >
                    <span data-country-flag aria-hidden="true">🌍</span>
                    <span data-country-label class="max-w-[140px] sm:max-w-[200px] truncate">Elegir país</span>
                    ${icons.chevronDown('w-4 h-4 text-[var(--md-on-surface-variant)]')}
                  </button>

                  <div class="pointer-events-auto flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-gps-btn
                      aria-label="Centrar en mi ubicación"
                      title="Mi ubicación"
                      class="h-11 w-11 rounded-full md-glass md-border-subtle flex items-center justify-center text-[var(--md-on-surface)] hover:bg-[var(--md-primary-container)] hover:text-[var(--md-on-primary-container)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition select-none"
                    >
                      ${icons.locate('w-5 h-5')}
                    </button>

                    <div data-pwa-slot class="hidden"></div>
                  </div>
                </div>

                <!-- Row 2: Single-Row Segmented Category Filter + Clean Status Line -->
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="group"
                    aria-label="Filtrar por categoría"
                    class="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-full md-glass md-border-subtle max-w-full overflow-x-auto native-scroll"
                  >
                    ${this.renderCategoryButtons()}
                  </div>

                  <div
                    data-status-line
                    class="pointer-events-auto hidden sm:block px-3.5 py-2 rounded-full md-glass md-border-subtle text-xs font-medium text-[var(--md-on-surface-variant)] font-mono-num whitespace-nowrap"
                  >
                    Cargando emisoras…
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Mobile / Tablet Bottom Sheet + Mini-Player (stacked cleanly above Bottom Navigation Bar) -->
          <div class="lg:hidden fixed inset-x-0 bottom-[calc(68px+env(safe-area-inset-bottom,0px))] z-30 flex flex-col pointer-events-none">
            <section
              data-mobile-sheet
              aria-label="Lista de emisoras"
              class="pointer-events-auto flex flex-col rounded-t-[28px] border-t border-x border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] bg-[var(--md-surface-container-low)]/96 backdrop-blur-xl sheet-spring overflow-hidden sm:mx-6"
              style="height: min(56dvh, calc(100dvh - 280px));"
            >
              <!-- Touch Drag Handle + Brief Title Left + Tabular Meta Right -->
              <div
                data-sheet-handle
                role="button"
                tabindex="0"
                aria-label="Cambiar altura del panel de emisoras"
                class="w-full px-5 pt-2.5 pb-2 flex flex-col gap-1.5 cursor-grab active:cursor-grabbing touch-none shrink-0 focus-visible:outline-none select-none"
              >
                <div class="flex justify-center">
                  <span class="h-1 w-10 rounded-full bg-[var(--md-outline-variant)]"></span>
                </div>
                <div class="flex items-center justify-between gap-3">
                  <span data-sheet-title class="text-xs font-semibold text-[var(--md-on-surface)] truncate">Emisoras</span>
                  <span data-sheet-count class="font-mono-num text-xs text-[var(--md-on-surface-variant)] shrink-0">0</span>
                </div>
              </div>

              <div data-mobile-content class="flex-1 min-h-0 native-scroll px-4 pb-3"></div>

              ${renderKofiFooterBar(true)}
            </section>

            <!-- Mobile Persistent Mini-Player -->
            <div data-mobile-mini-player class="pointer-events-auto hidden px-3 sm:px-6 py-2 md-glass border-t border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)]"></div>
          </div>

          <!-- Floating Non-Intrusive Ko-fi Donation Notification -->
          <div data-kofi-toast class="hidden"></div>

          <!-- Fixed Mobile / Tablet 3-Tab M3 Bottom Navigation Bar -->
          <nav
            aria-label="Navegación móvil"
            class="lg:hidden fixed inset-x-0 bottom-0 z-40 h-[calc(68px+env(safe-area-inset-bottom,0px))] pb-[env(safe-area-inset-bottom,0px)] grid grid-cols-3 gap-1 px-2 md-glass border-t border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)]"
          >
            ${this.renderMobileTabButtons()}
          </nav>
        </main>

        <!-- Clean Centered Splash Screen -->
        <div
          data-splash
          class="hidden fixed inset-0 z-50 flex flex-col items-center justify-between bg-[var(--md-surface)] pt-safe pb-safe p-4 sm:p-6"
        >
          <header class="w-full max-w-3xl flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              ${renderAppLogo('h-10 w-10', 40)}
              <span class="text-sm font-bold text-[var(--md-on-surface)] truncate">Radio by XivIoT</span>
            </div>
            ${renderBackToSuiteLink('default')}
          </header>
          <div class="flex flex-col items-center justify-center gap-5 my-auto">
            ${renderSplashIcon()}
            <div class="w-7 h-7 rounded-full border-[3px] border-[var(--md-surface-container-highest)] border-t-[var(--md-primary)] animate-spinner" role="status" aria-label="Cargando"></div>
          </div>
          <div class="h-11" aria-hidden="true"></div>
        </div>

        <!-- Country Picker & iOS Guide Modals -->
        <div data-country-modal class="hidden"></div>
        <div data-ios-modal></div>
      </div>
    `;

    this.splashEl = this.root.querySelector('[data-splash]')!;
    this.desktopContentEl = this.root.querySelector('[data-desktop-content]')!;
    this.mobileContentEl = this.root.querySelector('[data-mobile-content]')!;
    this.mobileSheetEl = this.root.querySelector('[data-mobile-sheet]')!;
    this.sheetTitleEl = this.root.querySelector('[data-sheet-title]')!;
    this.sheetCountEl = this.root.querySelector('[data-sheet-count]')!;
    this.mobileMiniSlot = this.root.querySelector('[data-mobile-mini-player]')!;
    this.desktopMiniSlot = this.root.querySelector('[data-desktop-mini-player]')!;
    this.countryBtnEl = this.root.querySelector('[data-country-btn]')!;
    this.statusLineEl = this.root.querySelector('[data-status-line]')!;
    this.gpsBtnEl = this.root.querySelector('[data-gps-btn]')!;

    this.updateThemeIcon();
    this.updateSheetHeaderMeta();
  }

  private renderCategoryButtons(): string {
    const categories: Array<{id: CategoryFilter; label: string}> = [
      {id: 'all', label: 'Todas'},
      {id: 'music', label: 'Música'},
      {id: 'news', label: 'Noticias'},
      {id: 'sports', label: 'Deportes'},
    ];
    return categories
      .map(
        (cat) => `
      <button
        type="button"
        data-category="${cat.id}"
        class="h-10 px-4 rounded-full text-xs font-semibold md-transition active:scale-[0.97] whitespace-nowrap shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
          this.activeCategory === cat.id
            ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
            : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]'
        }"
      >
        ${cat.label}
      </button>
    `
      )
      .join('');
  }

  private renderRailTabButtons(): string {
    const tabs: Array<{id: TabId; label: string; icon: (filled: boolean) => string}> = [
      {id: 'explore', label: 'Explorar', icon: () => icons.compass('w-5 h-5')},
      {id: 'top', label: 'Top', icon: () => icons.trending('w-5 h-5')},
      {id: 'favorites', label: 'Favoritas', icon: (f) => icons.heart('w-5 h-5', f)},
    ];
    return tabs
      .map((t) => {
        const active = this.activeTab === t.id;
        return `
        <button
          type="button"
          data-tab-desktop="${t.id}"
          aria-current="${active ? 'page' : 'false'}"
          class="w-full py-1.5 flex flex-col items-center justify-center gap-1 select-none group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] rounded-2xl"
        >
          <span class="h-8 w-14 rounded-full flex items-center justify-center md-transition group-active:scale-[0.95] ${
            active
              ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
              : 'text-[var(--md-on-surface-variant)] group-hover:bg-[var(--md-surface-container-highest)] group-hover:text-[var(--md-on-surface)]'
          }">
            ${t.icon(active)}
          </span>
          <span class="text-[11px] font-semibold whitespace-nowrap leading-none ${
            active ? 'text-[var(--md-on-surface)]' : 'text-[var(--md-on-surface-variant)]'
          }">${t.label}</span>
        </button>
      `;
      })
      .join('');
  }

  private renderMobileTabButtons(): string {
    const tabs: Array<{id: TabId; label: string; icon: (filled: boolean) => string}> = [
      {id: 'explore', label: 'Explorar', icon: () => icons.compass('w-5 h-5')},
      {id: 'top', label: 'Top', icon: () => icons.trending('w-5 h-5')},
      {id: 'favorites', label: 'Favoritas', icon: (f) => icons.heart('w-5 h-5', f)},
    ];
    return tabs
      .map((t) => {
        const active = this.activeTab === t.id;
        return `
        <button
          type="button"
          data-tab-mobile="${t.id}"
          aria-current="${active ? 'page' : 'false'}"
          class="min-h-[44px] w-full flex flex-col items-center justify-center gap-1 select-none group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--md-primary)] rounded-2xl"
        >
          <span class="h-8 w-16 rounded-full flex items-center justify-center md-transition group-active:scale-[0.95] ${
            active
              ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
              : 'text-[var(--md-on-surface-variant)] group-hover:bg-[var(--md-surface-container-highest)]'
          }">
            ${t.icon(active)}
          </span>
          <span class="text-[11px] font-semibold whitespace-nowrap leading-none ${
            active ? 'text-[var(--md-on-surface)]' : 'text-[var(--md-on-surface-variant)]'
          }">${t.label}</span>
        </button>
      `;
      })
      .join('');
  }

  private initSubsystems(): void {
    const mapContainer = this.root.querySelector<HTMLElement>('[data-map-container]')!;
    this.map = new CanvasMap({
      container: mapContainer,
      theme: this.theme,
      paused: !this.selectedCountryCode,
      onSelectStation: (station) => this.handleSelectStation(station, false),
      onInteract: () => {
        if (window.innerWidth < 1024 && this.sheetHeight !== 'min') {
          this.setSheetHeight('min');
        }
      },
    });

    const getMiniContainer = () => (window.innerWidth >= 1024 ? this.desktopMiniSlot : this.mobileMiniSlot);
    // Sync both slots cleanly via a shared wrapper callback
    this.player = new AudioPlayerController(getMiniContainer(), {
      onStatusChange: (status: PlayerStatus, station: Station | null) => {
        this.map.setPlayingStation(
          station && (status === 'playing' || status === 'connecting') ? station.stationuuid : null
        );
        this.syncMiniPlayerSlot();
        this.renderPanels();
      },
      onCastStateChange: () => {
        this.syncMiniPlayerSlot();
        this.renderPanels();
      },
      onTryAnotherStation: () => {
        const currentId = this.player.getCurrentStation()?.stationuuid;
        const pool = this.filteredStations.length > 1 ? this.filteredStations : this.allStations;
        const candidate = pool.find((s) => s.stationuuid !== currentId);
        if (candidate) {
          this.handlePlayStation(candidate);
        }
      },
      onSelectStation: (st) => this.handleSelectStation(st, true),
    });

    window.addEventListener('resize', () => this.syncMiniPlayerSlot());

    this.countryPicker = new CountryPickerModal({
      root: this.root.querySelector<HTMLElement>('[data-country-modal]')!,
      onSelectCountry: (country) => this.selectCountry(country),
      onClose: () => {
        this.map.setPaused(false);
      },
    });

    this.pwaInstall = new PWAInstallManager(
      this.root.querySelector<HTMLElement>('[data-pwa-slot]')!,
      this.root.querySelector<HTMLElement>('[data-ios-modal]')!
    );

    this.kofiToast = new KofiDonationToast(this.root.querySelector<HTMLElement>('[data-kofi-toast]')!);

    this.bindGlobalControls();
    this.bindSheetGestures();
  }

  private syncMiniPlayerSlot(): void {
    const isDesktop = window.innerWidth >= 1024;
    const activeSlot = isDesktop ? this.desktopMiniSlot : this.mobileMiniSlot;
    const inactiveSlot = isDesktop ? this.mobileMiniSlot : this.desktopMiniSlot;

    inactiveSlot.classList.add('hidden');
    inactiveSlot.innerHTML = '';

    // Point player controller to active slot if viewport switched
    (this.player as unknown as {miniRoot: HTMLElement}).miniRoot = activeSlot;
    this.player.renderMiniPlayer();
    if (!isDesktop && this.sheetHeight === 'full') {
      this.setSheetHeight('full');
    }
  }

  private bindGlobalControls(): void {
    this.countryBtnEl.addEventListener('click', () => {
      this.map.setPaused(true);
      this.countryPicker.show(this.selectedCountryCode, Boolean(this.selectedCountryCode));
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-theme-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next: ThemeMode = this.theme === 'dark' ? 'light' : 'dark';
        this.applyTheme(next);
        this.updateThemeIcon();
        this.map.setTheme(next);
        this.player.renderMiniPlayer();
      });
    });

    this.gpsBtnEl.addEventListener('click', () => this.requestGeolocation(true));

    this.root.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = (btn.dataset.category as CategoryFilter) || 'all';
        this.activeCategory = cat;
        this.refreshCategoryButtons();
        this.applyFilters();
      });
    });

    this.bindTabListeners();

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.countryPicker.isOpen() && this.selectedCountryCode) {
        this.countryPicker.hide();
        this.map.setPaused(false);
      }
    });
  }

  private bindTabListeners(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-tab-desktop], [data-tab-mobile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = (btn.dataset.tabDesktop || btn.dataset.tabMobile) as TabId;
        this.activeTab = tab;
        this.selectedStation = null;
        this.refreshTabButtons();
        this.renderPanels();
        if (window.innerWidth < 1024 && this.sheetHeight === 'min') {
          this.setSheetHeight('mid');
        }
      });
    });
  }

  private refreshCategoryButtons(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((btn) => {
      const active = btn.dataset.category === this.activeCategory;
      btn.className = `h-10 px-4 rounded-full text-xs font-semibold md-transition active:scale-[0.97] whitespace-nowrap shrink-0 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
        active
          ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
          : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]'
      }`;
    });
  }

  private refreshTabButtons(): void {
    const railTabs = this.root.querySelector('[data-rail-tabs]');
    const mobileNav = this.root.querySelector('main > nav');
    if (railTabs) railTabs.innerHTML = this.renderRailTabButtons();
    if (mobileNav) mobileNav.innerHTML = this.renderMobileTabButtons();
    this.bindTabListeners();
  }

  private updateThemeIcon(): void {
    const iconHtml = this.theme === 'dark' ? icons.sun('w-5 h-5') : icons.moon('w-5 h-5');
    this.root.querySelectorAll<HTMLButtonElement>('[data-theme-btn]').forEach((btn) => {
      btn.innerHTML = iconHtml;
    });
  }

  private bindSheetGestures(): void {
    const handle = this.root.querySelector<HTMLElement>('[data-sheet-handle]')!;
    let startY = 0;
    let startHeight = 0;
    let dragging = false;
    let moved = false;

    handle.addEventListener('pointerdown', (e) => {
      handle.setPointerCapture(e.pointerId);
      dragging = true;
      moved = false;
      startY = e.clientY;
      startHeight = this.mobileSheetEl.getBoundingClientRect().height;
      this.mobileSheetEl.style.transition = 'none';
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = startY - e.clientY;
      if (Math.abs(dy) > 4) moved = true;
      const maxH = window.innerHeight * 0.78;
      const minH = 56;
      const nextH = Math.max(minH, Math.min(maxH, startHeight + dy));
      this.mobileSheetEl.style.height = `${nextH}px`;
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      this.mobileSheetEl.style.transition = '';

      if (!moved) {
        const next: SheetHeight =
          this.sheetHeight === 'min' ? 'mid' : this.sheetHeight === 'mid' ? 'full' : 'min';
        this.setSheetHeight(next);
        return;
      }

      const currentH = this.mobileSheetEl.getBoundingClientRect().height;
      const ratio = currentH / window.innerHeight;
      if (ratio < 0.22) this.setSheetHeight('min');
      else if (ratio < 0.56) this.setSheetHeight('mid');
      else this.setSheetHeight('full');
    };

    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
    handle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const next: SheetHeight =
          this.sheetHeight === 'min' ? 'mid' : this.sheetHeight === 'mid' ? 'full' : 'min';
        this.setSheetHeight(next);
      }
    });
  }

  private updateSheetHeaderMeta(): void {
    if (!this.sheetTitleEl || !this.sheetCountEl) return;
    if (this.selectedStation) {
      this.sheetTitleEl.textContent = this.selectedStation.name;
      this.sheetCountEl.textContent =
        this.selectedStation.bitrate > 0 ? `${this.selectedStation.bitrate} kbps` : this.selectedStation.codec || 'FM';
      return;
    }
    if (this.activeTab === 'favorites') {
      const favCount = Object.keys(this.favorites).length;
      this.sheetTitleEl.textContent = 'Favoritas';
      this.sheetCountEl.textContent = String(favCount);
    } else if (this.activeTab === 'top') {
      this.sheetTitleEl.textContent = 'Ranking Top';
      this.sheetCountEl.textContent = String(Math.min(50, this.filteredStations.length));
    } else {
      this.sheetTitleEl.textContent = 'Emisoras';
      this.sheetCountEl.textContent = String(this.filteredStations.length);
    }
  }

  private setSheetHeight(height: SheetHeight): void {
    this.sheetHeight = height;
    const hasPlayer = Boolean(this.player?.getCurrentStation());
    const mapHeight: Record<SheetHeight, string> = {
      min: '56px',
      mid: '38dvh',
      full: hasPlayer ? 'min(50dvh, calc(100dvh - 350px))' : 'min(56dvh, calc(100dvh - 280px))',
    };
    this.mobileSheetEl.style.height = mapHeight[height];
    this.updateSheetHeaderMeta();
  }

  private async bootstrap(): Promise<void> {
    const deepUuid = new URLSearchParams(window.location.search).get('emisora');

    if (this.selectedCountryCode) {
      // Show clean centered splash screen while loading saved country
      this.splashEl.classList.remove('hidden');
      this.updateCountryButton(this.selectedCountryCode);

      const centroid = COUNTRY_CENTROIDS[this.selectedCountryCode];
      if (centroid) {
        this.map.jumpTo(centroid.lat, centroid.lng, centroid.zoom);
      }

      await this.loadStationsForCountry(this.selectedCountryCode);
      this.splashEl.classList.add('hidden');
      this.map.setPaused(false);
    } else {
      // No saved country -> keep map tiles paused and show CountryPicker
      this.map.setPaused(true);
      this.countryPicker.setCountries(this.countries);
      this.countryPicker.show(null, false);
    }

    // Load full countries directory in background
    loadCountriesList().then((list) => {
      this.countries = list;
      this.countryPicker.setCountries(list);
      if (this.selectedCountryCode) {
        this.updateCountryButton(this.selectedCountryCode);
      }
    });

    // Silent background geolocation if permission already granted
    this.checkSilentGeolocation();

    // Deep link ?emisora=UUID
    if (deepUuid) {
      await this.handleDeepLink(deepUuid);
    }
  }

  private async handleDeepLink(uuid: string): Promise<void> {
    let found = this.allStations.find((s) => s.stationuuid === uuid);
    if (!found) {
      found = (await fetchStationByUuid(uuid)) || undefined;
    }
    if (found) {
      if (!this.selectedCountryCode && found.countrycode) {
        this.selectedCountryCode = found.countrycode;
        saveSelectedCountry(found.countrycode);
        this.countryPicker.hide();
        this.map.setPaused(false);
        this.updateCountryButton(found.countrycode);
        await this.loadStationsForCountry(found.countrycode);
      }
      this.handleSelectStation(found, true);
      this.handlePlayStation(found);
    }
  }

  private async checkSilentGeolocation(): Promise<void> {
    if (!('geolocation' in navigator) || !('permissions' in navigator)) return;
    try {
      const perm = await navigator.permissions.query({name: 'geolocation'});
      if (perm.state === 'granted') {
        this.requestGeolocation(false);
      }
    } catch {
      // Ignore unsupported Permissions API
    }
  }

  private requestGeolocation(centerMap: boolean): void {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.userLocation = {lat: pos.coords.latitude, lng: pos.coords.longitude};
        this.map.setUserLocation(this.userLocation);
        if (centerMap) {
          this.map.flyTo(this.userLocation.lat, this.userLocation.lng, 9.5);
        }
        this.renderPanels();
      },
      () => undefined,
      {enableHighAccuracy: false, timeout: 8000, maximumAge: 300000}
    );
  }

  private updateCountryButton(code: string): void {
    const found = this.countries.find((c) => c.code === code);
    const flagEl = this.countryBtnEl.querySelector('[data-country-flag]');
    const labelEl = this.countryBtnEl.querySelector('[data-country-label]');
    if (flagEl) flagEl.textContent = found?.flag || countryCodeToFlag(code);
    if (labelEl) labelEl.textContent = found?.name || COUNTRY_CENTROIDS[code]?.name || code;
  }

  private async selectCountry(country: CountryItem): Promise<void> {
    this.selectedCountryCode = country.code;
    saveSelectedCountry(country.code);
    this.selectedStation = null;
    this.searchQuery = '';
    this.updateCountryButton(country.code);
    this.map.setPaused(false);
    this.map.flyTo(country.lat, country.lng, country.zoom);
    await this.loadStationsForCountry(country.code);
  }

  private async loadStationsForCountry(code: string): Promise<void> {
    this.statusLineEl.textContent = 'Cargando emisoras Online…';
    const result = await loadCountryStationsOnlineFirst(code);

    if (result.source === 'online') {
      this.connectionMode = 'online';
      this.allStations = result.stations;
    } else if (result.source === 'recent-cache') {
      this.connectionMode = 'recent-cache';
      this.allStations = result.stations;
    } else {
      this.connectionMode = 'offline-prompt';
      this.allStations = [];
    }

    this.applyFilters();
  }

  private async handleUseOfflineBackup(): Promise<void> {
    const code = this.selectedCountryCode || 'ES';
    const backup = await loadOfflineBackupStations(code);
    this.connectionMode = 'offline-backup';
    this.allStations = backup;
    this.applyFilters();
  }

  private applyFilters(): void {
    const q = this.searchQuery.trim().toLowerCase();
    this.filteredStations = this.allStations.filter((st) => {
      if (this.activeCategory !== 'all' && st.category !== this.activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.state.toLowerCase().includes(q) ||
        st.tags.toLowerCase().includes(q) ||
        st.language.toLowerCase().includes(q)
      );
    });

    this.map.setStations(this.filteredStations);
    this.updateStatusLine();
    this.renderPanels();
  }

  private updateStatusLine(): void {
    const count = this.filteredStations.length;
    if (this.connectionMode === 'online') {
      this.statusLineEl.textContent = `Online · ${count} emisoras disponibles`;
    } else if (this.connectionMode === 'recent-cache') {
      this.statusLineEl.textContent = `Offline · ${count} emisoras recientes`;
    } else if (this.connectionMode === 'offline-backup') {
      this.statusLineEl.textContent = `Offline · Respaldo local (${count} emisoras)`;
    } else {
      this.statusLineEl.textContent = 'Offline · Sin conexión';
    }
  }

  private updatePageSeo(station: Station | null): void {
    const defaultTitle = 'Radio by XivIoT – Radio Online en Directo y Mapa Mundial';
    const defaultDesc =
      'Escucha miles de emisoras en directo gratis con Radio by XivIoT, explora el mapa mundial interactivo, envía audio a Google Nest y guarda tus favoritas.';
    const title = station ? `${station.name} · Radio by XivIoT` : defaultTitle;
    const desc = station
      ? `Escucha ${station.name} en directo gratis en Radio by XivIoT${station.state || station.country ? ` (${[station.state, station.country].filter(Boolean).join(', ')})` : ''}.`
      : defaultDesc;

    const isCanonicalHost = window.location.hostname === 'xiviot.com' || window.location.hostname === 'www.xiviot.com';
    const baseCanonical = isCanonicalHost
      ? `${window.location.origin}${window.location.pathname}`
      : CANONICAL_APP_URL;
    const url = station ? `${baseCanonical}?emisora=${encodeURIComponent(station.stationuuid)}` : baseCanonical;

    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', desc);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', desc);
    document.querySelector('meta[name="twitter:url"]')?.setAttribute('content', url);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    document.querySelector('link[rel="alternate"][hreflang="es"]')?.setAttribute('href', url);
    document.querySelector('link[rel="alternate"][hreflang="x-default"]')?.setAttribute('href', url);
  }

  private handleSelectStation(station: Station, fromList: boolean): void {
    this.selectedStation = station;
    this.copiedFeedback = false;
    this.map.setSelectedStation(station.stationuuid);
    this.updatePageSeo(station);

    if (station.geo_lat !== null && station.geo_long !== null) {
      this.map.flyTo(station.geo_lat, station.geo_long, fromList ? 10 : undefined);
    }

    if (window.innerWidth < 1024 && this.sheetHeight === 'min') {
      this.setSheetHeight('mid');
    }

    this.renderPanels();
  }

  private handlePlayStation(station: Station): void {
    this.recents = pushRecentStation(station);
    this.updatePageSeo(station);
    this.player.playStation(station);
  }

  private renderPanels(): void {
    const castState = this.player.getCastState();
    const state: PanelViewState = {
      activeTab: this.activeTab,
      selectedStation: this.selectedStation,
      playingStation: this.player.getCurrentStation(),
      playerStatus: this.player.getStatus(),
      filteredStations: this.filteredStations,
      allCountryStations: this.allStations,
      searchQuery: this.searchQuery,
      sortMode: this.sortMode,
      userLocation: this.userLocation,
      favorites: this.favorites,
      favoriteTagFilter: this.favoriteTagFilter,
      recents: this.recents,
      connectionMode: this.connectionMode,
      copiedFeedback: this.copiedFeedback,
      castConnected: castState.connected,
      castDeviceName: castState.deviceName,
      castingStationId: castState.castingStationId,
      castHint: this.player.getCastHint(),
    };

    const actions: PanelActions = {
      onSearchChange: (q) => {
        this.searchQuery = q;
        this.applyFilters();
      },
      onSortModeChange: (mode) => {
        this.sortMode = mode;
        this.renderPanels();
      },
      onSelectStation: (st) => this.handleSelectStation(st, true),
      onPlayStation: (st) => this.handlePlayStation(st),
      onCastStation: (st) => {
        this.recents = pushRecentStation(st);
        this.updatePageSeo(st);
        void this.player.castStation(st);
      },
      onDismissCastHint: () => {
        this.player.clearCastHint();
      },
      onBackFromDetail: () => {
        this.selectedStation = null;
        this.map.setSelectedStation(null);
        this.updatePageSeo(this.player.getCurrentStation());
        this.renderPanels();
      },
      onToggleFavoriteWithTag: (st, tag) => {
        const existing = this.favorites[st.stationuuid];
        if (existing && existing.tag === tag) {
          delete this.favorites[st.stationuuid];
        } else {
          this.favorites[st.stationuuid] = {station: st, tag, savedAt: Date.now()};
        }
        saveFavoritesMap(this.favorites);
        this.renderPanels();
      },
      onSaveCustomTag: (st, tag) => {
        this.favorites[st.stationuuid] = {station: st, tag, savedAt: Date.now()};
        saveFavoritesMap(this.favorites);
        this.renderPanels();
      },
      onRemoveFavorite: (uuid) => {
        delete this.favorites[uuid];
        saveFavoritesMap(this.favorites);
        this.renderPanels();
      },
      onFavoriteTagFilterChange: (tag) => {
        this.favoriteTagFilter = tag;
        this.renderPanels();
      },
      onRetryOnline: () => {
        if (this.selectedCountryCode) {
          this.loadStationsForCountry(this.selectedCountryCode);
        }
      },
      onUseOfflineBackup: () => {
        this.handleUseOfflineBackup();
      },
      onCopyDeepLink: async (st) => {
        const url = `${window.location.origin}${window.location.pathname}?emisora=${encodeURIComponent(st.stationuuid)}`;
        try {
          await navigator.clipboard.writeText(url);
          this.copiedFeedback = true;
          this.renderPanels();
          window.setTimeout(() => {
            this.copiedFeedback = false;
            this.renderPanels();
          }, 2200);
        } catch {
          // Ignore clipboard errors
        }
      },
    };

    this.updateSheetHeaderMeta();
    renderPanelContent(this.desktopContentEl, state, actions);
    renderPanelContent(this.mobileContentEl, state, actions);
  }
}

const mount = document.getElementById('app');
if (mount) {
  new RadioApp(mount);
}
