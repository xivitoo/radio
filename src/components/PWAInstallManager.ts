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
        class="h-11 w-11 sm:w-auto sm:px-3.5 rounded-xl bg-white/92 dark:bg-[#171717]/92 backdrop-blur-md shadow-md ring-1 ring-black/10 dark:ring-white/15 flex items-center justify-center gap-1.5 text-xs font-semibold text-neutral-950 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 whitespace-nowrap shrink-0 select-none"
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
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-neutral-50/98 dark:bg-[#0f0f0f]/98 backdrop-blur-md p-4" role="dialog" aria-modal="true" aria-labelledby="ios-install-title">
        <div class="w-full max-w-sm rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] p-6 shadow-2xl">
          <div class="flex items-start justify-between gap-3">
            <h2 id="ios-install-title" class="text-lg font-bold text-neutral-950 dark:text-white">Instalar en iPhone o iPad</h2>
            <button type="button" data-action="close-ios" aria-label="Cerrar" class="h-11 w-11 -mr-2 -mt-2 rounded-xl flex items-center justify-center text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150">
              ${icons.x('w-5 h-5')}
            </button>
          </div>
          <ol class="mt-4 space-y-3 text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            <li class="flex gap-2.5">
              <span class="font-mono-num font-semibold text-neutral-950 dark:text-white">1.</span>
              <span>Pulsa el botón <strong>Compartir</strong> en la barra inferior o superior de Safari.</span>
            </li>
            <li class="flex gap-2.5">
              <span class="font-mono-num font-semibold text-neutral-950 dark:text-white">2.</span>
              <span>Desliza hacia abajo y selecciona <strong>Añadir a pantalla de inicio</strong>.</span>
            </li>
          </ol>
          <button type="button" data-action="close-ios" class="mt-5 w-full min-h-[44px] rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 active:scale-[0.98] dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white">
            Entendido
          </button>
        </div>
      </div>
    `;

    this.modalRoot.querySelectorAll('[data-action="close-ios"]').forEach((el) => {
      el.addEventListener('click', () => {
        this.showIOSGuide = false;
        this.renderIOSModal();
      });
    });
  }
}
