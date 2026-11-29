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
