import {icons} from '../utils/icons';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export class PWAInstallManager {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private isInstalled = false;
  private isIOS = false;
  private buttonSlot: HTMLElement;
  private modalRoot: HTMLElement;
  private showIOSGuide = false;

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.showIOSGuide) {
      this.showIOSGuide = false;
      this.renderIOSModal();
    }
  };

  constructor(buttonSlot: HTMLElement, modalRoot: HTMLElement) {
    this.buttonSlot = buttonSlot;
    this.modalRoot = modalRoot;

    this.isInstalled =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;

    const ua = window.navigator.userAgent.toLowerCase();
    this.isIOS = /iphone|ipad|ipod/.test(ua);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.renderButton();
    });

    window.addEventListener('appinstalled', () => {
      this.isInstalled = true;
      this.deferredPrompt = null;
      this.renderButton();
    });

    window.addEventListener('keydown', this.handleKeyDown);
    this.renderButton();
  }

  public renderButton(): void {
    if (this.isInstalled || (!this.deferredPrompt && !this.isIOS)) {
      this.buttonSlot.innerHTML = '';
      this.buttonSlot.classList.add('hidden');
      return;
    }

    this.buttonSlot.classList.remove('hidden');
    this.buttonSlot.innerHTML = `
      <button
        type="button"
        data-action="pwa-install"
        aria-label="Instalar aplicación"
        title="${this.isIOS ? 'Instalar en iOS' : 'Instalar app'}"
        class="h-11 w-11 sm:w-auto sm:px-4 rounded-full md-glass md-border-subtle flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-primary-container)] hover:text-[var(--md-on-primary-container)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition whitespace-nowrap shrink-0 select-none"
      >
        ${icons.download('w-4 h-4')}
        <span class="hidden sm:inline">Instalar</span>
      </button>
    `;

    this.buttonSlot.querySelector('[data-action="pwa-install"]')?.addEventListener('click', () => {
      if (this.deferredPrompt) {
        this.promptInstall();
      } else if (this.isIOS) {
        this.showIOSGuide = true;
        this.renderIOSModal();
      }
    });
  }

  private async promptInstall(): Promise<void> {
    if (!this.deferredPrompt) return;
    await this.deferredPrompt.prompt();
    const {outcome} = await this.deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      this.isInstalled = true;
      this.deferredPrompt = null;
      this.renderButton();
    }
  }

  private renderIOSModal(): void {
    if (!this.showIOSGuide) {
      this.modalRoot.innerHTML = '';
      return;
    }

    this.modalRoot.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--md-scrim)] backdrop-blur-sm p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="ios-install-title" data-ios-backdrop>
        <div class="w-full sm:max-w-md rounded-t-[28px] sm:rounded-[28px] md-border-subtle bg-[var(--md-surface-container-low)] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:pb-6">
          <div class="sm:hidden flex justify-center mb-3">
            <span class="h-1 w-10 rounded-full bg-[var(--md-outline-variant)]"></span>
          </div>
          <div class="flex items-start justify-between gap-3">
            <h2 id="ios-install-title" class="text-lg font-bold text-[var(--md-on-surface)]">Instalar en iPhone o iPad</h2>
            <button type="button" data-action="close-ios" aria-label="Cerrar" class="h-11 w-11 -mr-2 -mt-2 rounded-full flex items-center justify-center text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition">
              ${icons.x('w-5 h-5')}
            </button>
          </div>
          <ol class="mt-4 space-y-3 text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
            <li class="flex gap-2.5">
              <span class="font-mono-num font-semibold text-[var(--md-primary)]">1.</span>
              <span>Pulsa el botón <strong class="text-[var(--md-on-surface)]">Compartir</strong> en la barra inferior o superior de Safari.</span>
            </li>
            <li class="flex gap-2.5">
              <span class="font-mono-num font-semibold text-[var(--md-primary)]">2.</span>
              <span>Desliza hacia abajo y selecciona <strong class="text-[var(--md-on-surface)]">Añadir a pantalla de inicio</strong>.</span>
            </li>
          </ol>
          <button type="button" data-action="close-ios" class="mt-5 w-full min-h-[44px] rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] hover:opacity-90 active:scale-[0.98] text-sm font-semibold md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--md-primary)]">
            Entendido
          </button>
        </div>
      </div>
    `;

    this.modalRoot.querySelector('[data-ios-backdrop]')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        this.showIOSGuide = false;
        this.renderIOSModal();
      }
    });

    this.modalRoot.querySelectorAll('[data-action="close-ios"]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showIOSGuide = false;
        this.renderIOSModal();
      });
    });
  }
}
