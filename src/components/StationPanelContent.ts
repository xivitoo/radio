import {QUICK_FAVORITE_TAGS} from '../constants';
import type {
  ConnectionMode,
  FavoriteEntry,
  PlayerStatus,
  SortMode,
  Station,
  TabId,
  UserLocation,
} from '../types';
import {distanceKm, escapeHtml, formatCodec, formatTags, sanitizeExternalUrl} from '../utils/geo';
import {icons} from '../utils/icons';
import {renderStationAvatar as renderAvatar} from '../utils/stationAvatar';

export interface PanelViewState {
  activeTab: TabId;
  selectedStation: Station | null;
  playingStation: Station | null;
  playerStatus: PlayerStatus;
  filteredStations: Station[];
  allCountryStations: Station[];
  searchQuery: string;
  sortMode: SortMode;
  userLocation: UserLocation | null;
  favorites: Record<string, FavoriteEntry>;
  favoriteTagFilter: string;
  recents: Station[];
  connectionMode: ConnectionMode;
  copiedFeedback: boolean;
  castConnected: boolean;
  castDeviceName: string | null;
  castingStationId: string | null;
  castHint: string;
}

export interface PanelActions {
  onSearchChange: (q: string) => void;
  onSortModeChange: (mode: SortMode) => void;
  onSelectStation: (station: Station) => void;
  onPlayStation: (station: Station) => void;
  onCastStation: (station: Station) => void;
  onDismissCastHint: () => void;
  onBackFromDetail: () => void;
  onToggleFavoriteWithTag: (station: Station, tag: string) => void;
  onSaveCustomTag: (station: Station, tag: string) => void;
  onRemoveFavorite: (uuid: string) => void;
  onFavoriteTagFilterChange: (tag: string) => void;
  onRetryOnline: () => void;
  onUseOfflineBackup: () => void;
  onCopyDeepLink: (station: Station) => void;
}

export function renderStationAvatar(station: Station, sizeClass = 'w-10 h-10', tryFavicon = false): string {
  return renderAvatar(station, sizeClass, tryFavicon);
}

function buildConnectionBanner(mode: ConnectionMode): string {
  if (mode === 'offline-prompt') {
    return `
      <div class="mb-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1c1c1c] p-4">
        <div class="text-sm font-semibold text-neutral-950 dark:text-white">Sin conexión Online</div>
        <p class="mt-1 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          No se pudieron cargar las emisoras Online. Tus favoritas siguen disponibles.
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" data-action="retry-online" class="min-h-[44px] px-4 rounded-xl text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-800 active:scale-[0.98] dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150">
            Reintentar Online
          </button>
          <button type="button" data-action="use-offline-backup" class="min-h-[44px] px-4 rounded-xl text-xs font-semibold border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] text-neutral-950 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150">
            Ver respaldo Offline
          </button>
        </div>
      </div>
    `;
  }

  if (mode === 'offline-backup') {
    return `
      <div class="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1c1c1c] px-3.5 py-2 text-xs">
        <span class="text-neutral-700 dark:text-neutral-300 font-medium">Modo Offline · Respaldo local</span>
        <button type="button" data-action="retry-online" class="min-h-[44px] px-3 rounded-xl font-semibold bg-white dark:bg-[#171717] text-neutral-950 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 shrink-0">
          Reintentar Online
        </button>
      </div>
    `;
  }

  if (mode === 'recent-cache') {
    return `
      <div class="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1c1c1c] px-3.5 py-2 text-xs">
        <span class="text-neutral-700 dark:text-neutral-300 font-medium">Offline · Últimos datos guardados</span>
        <button type="button" data-action="retry-online" class="min-h-[44px] px-3 rounded-xl font-semibold bg-white dark:bg-[#171717] text-neutral-950 dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 shrink-0">
          Reintentar Online
        </button>
      </div>
    `;
  }

  return '';
}

function renderStationRow(
  st: Station,
  state: PanelViewState,
  extraLeftHtml = '',
  distanceText = ''
): string {
  const isPlaying =
    state.playingStation?.stationuuid === st.stationuuid &&
    (state.playerStatus === 'playing' || state.playerStatus === 'connecting');
  const isSelected = state.selectedStation?.stationuuid === st.stationuuid;
  const fav = state.favorites[st.stationuuid];

  const metaParts: string[] = [];
  if (st.state) metaParts.push(st.state);
  else if (st.country) metaParts.push(st.country);
  const tagSlice = formatTags(st.tags, 2).join(', ');
  if (tagSlice) metaParts.push(tagSlice);
  if (st.bitrate > 0) metaParts.push(`${st.bitrate} kbps`);
  if (distanceText) metaParts.push(distanceText);

  const favMark = fav
    ? fav.tag
      ? `<span class="text-xs text-neutral-600 dark:text-neutral-300 mono-grayscale shrink-0" title="${escapeHtml(fav.tag)}">${escapeHtml(fav.tag.split(' ')[0])}</span>`
      : `<span class="text-neutral-950 dark:text-white shrink-0" title="Favorita">${icons.heart('w-3.5 h-3.5', true)}</span>`
    : '';

  return `
    <div class="min-h-[62px] flex items-center gap-2.5 py-2.5 ${
      isSelected ? 'bg-neutral-50 dark:bg-[#1c1c1c] -mx-2 px-2 rounded-xl' : ''
    }">
      ${extraLeftHtml}
      <button type="button" data-select-station="${st.stationuuid}" class="min-h-[44px] flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl p-1 -m-1 hover:bg-neutral-50 dark:hover:bg-[#1c1c1c] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150">
        ${renderStationAvatar(st, 'w-10 h-10')}
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-semibold text-neutral-950 dark:text-neutral-100 truncate">${escapeHtml(st.name)}</span>
            ${favMark}
          </div>
          <div class="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5 font-mono-num">
            ${escapeHtml(metaParts.join(' · ') || 'Emisora en directo')}
          </div>
        </div>
      </button>

      <button
        type="button"
        data-play-station="${st.stationuuid}"
        aria-label="${isPlaying ? 'Pausar' : 'Reproducir'} ${escapeHtml(st.name)}"
        class="h-11 w-11 rounded-xl flex items-center justify-center active:scale-[0.98] transition-all duration-150 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
          isPlaying
            ? 'bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
            : 'bg-neutral-100 text-neutral-950 hover:bg-neutral-200 dark:bg-[#1c1c1c] dark:text-neutral-100 dark:hover:bg-neutral-800'
        }"
      >
        ${isPlaying ? icons.pause('w-4 h-4') : icons.play('w-4 h-4')}
      </button>
    </div>
  `;
}

function renderDetailView(st: Station, state: PanelViewState): string {
  const isPlaying =
    state.playingStation?.stationuuid === st.stationuuid &&
    (state.playerStatus === 'playing' || state.playerStatus === 'connecting');
  const isCastingThis = state.castConnected && state.castingStationId === st.stationuuid;
  const fav = state.favorites[st.stationuuid];
  const currentTag = fav?.tag || '';
  const tagsList = formatTags(st.tags, 6);
  const safeHomepage = sanitizeExternalUrl(st.homepage);
  const shareUrl = `${window.location.origin}${window.location.pathname}?emisora=${encodeURIComponent(st.stationuuid)}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(`Escucha ${st.name} en directo en Radio by XivIoT: ${shareUrl}`)}`;

  return `
    <div class="space-y-5 pb-4">
      <div class="flex items-center justify-between gap-2">
        <button
          type="button"
          data-action="back-detail"
          class="min-h-[44px] px-3 -ml-2 rounded-xl inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-950 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150"
        >
          ${icons.arrowLeft('w-4 h-4')}
          <span>Volver</span>
        </button>

        ${
          fav
            ? `<button type="button" data-action="remove-favorite" data-uuid="${st.stationuuid}" class="min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-950 dark:text-neutral-100 bg-neutral-100 dark:bg-[#1c1c1c] border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150">
                ${icons.heart('w-4 h-4', true)}
                <span>Quitar de favoritas</span>
              </button>`
            : ''
        }
      </div>

      <div class="flex items-center gap-3.5">
        ${renderStationAvatar(st, 'w-14 h-14', true)}
        <div class="min-w-0 flex-1">
          <h2 class="text-lg font-bold text-neutral-950 dark:text-white leading-snug break-words">${escapeHtml(st.name)}</h2>
          <p class="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            ${escapeHtml([st.state, st.country].filter(Boolean).join(' · ') || 'Emisión internacional')}
          </p>
        </div>
      </div>

      <div class="space-y-2">
        <button
          type="button"
          data-play-station="${st.stationuuid}"
          class="w-full min-h-[48px] px-4 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
            isPlaying
              ? 'border border-neutral-900 bg-neutral-100 text-neutral-950 hover:bg-neutral-200 dark:border-white dark:bg-[#1c1c1c] dark:text-white dark:hover:bg-neutral-800'
              : 'bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
          }"
        >
          ${isPlaying ? icons.pause('w-5 h-5') : icons.play('w-5 h-5')}
          <span>${isPlaying ? 'Pausar emisión' : 'Escuchar en directo'}</span>
        </button>

        <button
          type="button"
          data-action="cast-station"
          class="w-full min-h-[44px] px-4 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
            isCastingThis
              ? 'border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
              : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] text-neutral-950 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-[#1c1c1c]'
          }"
        >
          ${icons.cast('w-4 h-4')}
          <span>${
            isCastingThis
              ? `En ${escapeHtml(state.castDeviceName || 'Google Nest / TV')}`
              : 'Enviar a Google Nest / TV'
          }</span>
        </button>

        ${
          state.castHint
            ? `<div class="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-[#1c1c1c] px-3 py-1.5 text-xs text-neutral-950 dark:text-neutral-100">
                <span class="leading-snug">${escapeHtml(state.castHint)}</span>
                <button type="button" data-action="dismiss-cast-hint" aria-label="Cerrar aviso" class="h-11 w-11 -mr-1.5 shrink-0 flex items-center justify-center rounded-xl hover:bg-neutral-200 dark:hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none transition-all duration-150">
                  ${icons.x('w-4 h-4')}
                </button>
              </div>`
            : ''
        }
      </div>

      <!-- Favorite quick tags -->
      <div class="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5">
        <div class="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Guardar en Favoritas con etiqueta</div>
        <div class="flex flex-wrap gap-2">
          ${QUICK_FAVORITE_TAGS.map((tag) => {
            const active = Boolean(fav && currentTag === tag);
            return `
              <button
                type="button"
                data-quick-tag="${escapeHtml(tag)}"
                class="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
                  active
                    ? 'border-neutral-900 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] text-neutral-950 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                }"
              >
                <span class="mono-grayscale">${escapeHtml(tag)}</span>
              </button>
            `;
          }).join('')}
        </div>

        <form data-custom-tag-form class="flex items-center gap-2 pt-1">
          <input
            type="text"
            name="customTag"
            maxlength="24"
            value="${escapeHtml(QUICK_FAVORITE_TAGS.includes(currentTag as (typeof QUICK_FAVORITE_TAGS)[number]) ? '' : currentTag)}"
            placeholder="Etiqueta personalizada (ej. Gym)"
            class="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0f0f0f] text-xs text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-500 dark:placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition-colors duration-150"
          />
          <button
            type="submit"
            class="min-h-[44px] px-4 rounded-xl text-xs font-semibold bg-neutral-900 text-white hover:bg-neutral-800 active:scale-[0.98] dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150 shrink-0"
          >
            Guardar
          </button>
        </form>
      </div>

      <!-- Technical details -->
      <div class="border-t border-b border-neutral-100 dark:border-neutral-800">
        <dl class="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
          <div class="flex items-center justify-between gap-4 py-3">
            <dt class="text-neutral-500 dark:text-neutral-400">Ciudad / Región</dt>
            <dd class="font-medium text-neutral-950 dark:text-neutral-100 text-right">${escapeHtml(st.state || st.country || 'No especificada')}</dd>
          </div>
          <div class="flex items-center justify-between gap-4 py-3">
            <dt class="text-neutral-500 dark:text-neutral-400">Idioma</dt>
            <dd class="font-medium text-neutral-950 dark:text-neutral-100 text-right capitalize">${escapeHtml(st.language || 'Multilingüe')}</dd>
          </div>
          <div class="flex items-start justify-between gap-4 py-3">
            <dt class="text-neutral-500 dark:text-neutral-400 shrink-0">Géneros</dt>
            <dd class="font-medium text-neutral-950 dark:text-neutral-100 text-right">${escapeHtml(tagsList.join(' · ') || 'General')}</dd>
          </div>
          <div class="flex items-center justify-between gap-4 py-3">
            <dt class="text-neutral-500 dark:text-neutral-400">Códec y calidad</dt>
            <dd class="font-mono-num font-medium text-neutral-950 dark:text-neutral-100 text-right">
              ${escapeHtml(formatCodec(st.codec))}${st.bitrate > 0 ? ` · ${st.bitrate} kbps` : ''}
            </dd>
          </div>
          ${
            safeHomepage
              ? `<div class="flex items-center justify-between gap-4 py-3">
                  <dt class="text-neutral-500 dark:text-neutral-400">Web oficial</dt>
                  <dd class="text-right min-w-0">
                    <a href="${escapeHtml(safeHomepage)}" target="_blank" rel="noopener noreferrer" class="min-h-[44px] inline-flex items-center gap-1 font-medium text-neutral-950 dark:text-white underline hover:no-underline truncate max-w-[200px]">
                      <span>Visitar web</span>
                      ${icons.externalLink('w-3.5 h-3.5 shrink-0')}
                    </a>
                  </dd>
                </div>`
              : ''
          }
        </dl>
      </div>

      <!-- Share buttons -->
      <div class="grid grid-cols-2 gap-2.5">
        <a
          href="${escapeHtml(waHref)}"
          target="_blank"
          rel="noopener noreferrer"
          class="min-h-[44px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] text-xs font-semibold text-neutral-950 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 active:scale-[0.98] flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150"
        >
          ${icons.share('w-4 h-4')}
          <span>WhatsApp</span>
        </a>
        <button
          type="button"
          data-action="copy-link"
          class="min-h-[44px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] text-xs font-semibold text-neutral-950 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800 active:scale-[0.98] flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white transition-all duration-150"
        >
          ${state.copiedFeedback ? icons.check('w-4 h-4') : icons.copy('w-4 h-4')}
          <span>${state.copiedFeedback ? '¡Copiado!' : 'Copiar enlace'}</span>
        </button>
      </div>
    </div>
  `;
}

function renderExploreTab(state: PanelViewState): string {
  const list = [...state.filteredStations];
  if (state.sortMode === 'nearby' && state.userLocation) {
    const loc = state.userLocation;
    list.sort((a, b) => {
      const da =
        a.geo_lat !== null && a.geo_long !== null ? distanceKm(loc.lat, loc.lng, a.geo_lat, a.geo_long) : 999999;
      const db =
        b.geo_lat !== null && b.geo_long !== null ? distanceKm(loc.lat, loc.lng, b.geo_lat, b.geo_long) : 999999;
      return da - db;
    });
  }

  return `
    <div class="space-y-3 pb-4">
      ${buildConnectionBanner(state.connectionMode)}
      <div class="relative">
        <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500 dark:text-neutral-400">${icons.search('w-4 h-4')}</span>
        <input
          type="search"
          data-station-search
          autocomplete="off"
          value="${escapeHtml(state.searchQuery)}"
          placeholder="Buscar emisora, ciudad, idioma o género..."
          class="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0f0f0f] text-sm text-neutral-950 dark:text-neutral-100 placeholder:text-neutral-500 dark:placeholder:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700 focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white focus:bg-white dark:focus:bg-[#1c1c1c] transition-colors duration-150"
        />
      </div>

      ${
        state.userLocation
          ? `<div class="flex items-center gap-1 p-1 rounded-2xl bg-neutral-100 dark:bg-[#0f0f0f] border border-neutral-200 dark:border-neutral-800">
              <button type="button" data-sort="popular" class="flex-1 min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
                state.sortMode === 'popular'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
              }">Más populares</button>
              <button type="button" data-sort="nearby" class="flex-1 min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
                state.sortMode === 'nearby'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
              }">Más cercanas</button>
            </div>`
          : ''
      }

      <div class="divide-y divide-neutral-100 dark:divide-neutral-800">
        ${
          list.length === 0
            ? `<div class="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
                ${
                  state.searchQuery
                    ? `No hay emisoras que coincidan con «${escapeHtml(state.searchQuery)}».`
                    : 'No hay emisoras disponibles en esta categoría.'
                }
              </div>`
            : list
                .slice(0, 120)
                .map((st) => {
                  let distLabel = '';
                  if (state.sortMode === 'nearby' && state.userLocation && st.geo_lat !== null && st.geo_long !== null) {
                    const km = Math.round(
                      distanceKm(state.userLocation.lat, state.userLocation.lng, st.geo_lat, st.geo_long)
                    );
                    distLabel = `~${km} km`;
                  }
                  return renderStationRow(st, state, '', distLabel);
                })
                .join('')
        }
      </div>
    </div>
  `;
}

function renderTopTab(state: PanelViewState): string {
  const topList = [...state.filteredStations]
    .sort((a, b) => b.clickcount + b.votes * 2 - (a.clickcount + a.votes * 2))
    .slice(0, 50);

  return `
    <div class="space-y-2 pb-4">
      ${buildConnectionBanner(state.connectionMode)}
      <div class="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 pb-1">
        <span>Ranking por popularidad y calidad</span>
        <span class="font-mono-num">${topList.length} emisoras</span>
      </div>
      ${
        topList.length === 0
          ? `<div class="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">Sin emisoras en el ranking actual.</div>`
          : `<div class="divide-y divide-neutral-100 dark:divide-neutral-800">${topList
              .map((st, idx) => {
                const rankHtml = `<span class="w-6 text-center font-mono-num text-xs font-semibold ${
                  idx < 3 ? 'text-neutral-950 dark:text-white' : 'text-neutral-400 dark:text-neutral-500'
                } shrink-0">${String(idx + 1).padStart(2, '0')}</span>`;
                const codecLabel = `${formatCodec(st.codec)}${st.bitrate > 0 ? ` · ${st.bitrate} kbps` : ''}`;
                return renderStationRow(st, state, rankHtml, codecLabel);
              })
              .join('')}</div>`
      }
    </div>
  `;
}

function renderFavoritesTab(state: PanelViewState): string {
  const entries = Object.values(state.favorites).sort((a, b) => b.savedAt - a.savedAt);
  const availableTags = Array.from(new Set(entries.map((e) => e.tag).filter(Boolean)));

  const filteredEntries =
    state.favoriteTagFilter === 'ALL'
      ? entries
      : entries.filter((e) => e.tag === state.favoriteTagFilter);

  return `
    <div class="space-y-5 pb-4">
      <div>
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-sm font-bold text-neutral-950 dark:text-white">Emisoras favoritas</h3>
          <span class="font-mono-num text-xs text-neutral-500 dark:text-neutral-400">${entries.length}</span>
        </div>

        ${
          availableTags.length > 0
            ? `<div class="flex flex-wrap gap-1.5 mb-3">
                <button type="button" data-fav-filter="ALL" class="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
                  state.favoriteTagFilter === 'ALL'
                    ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                    : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                }">Todas</button>
                ${availableTags
                  .map(
                    (tag) => `
                  <button type="button" data-fav-filter="${escapeHtml(tag)}" class="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white ${
                    state.favoriteTagFilter === tag
                      ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                      : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#1c1c1c] text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                  }"><span class="mono-grayscale">${escapeHtml(tag)}</span></button>
                `
                  )
                  .join('')}
              </div>`
            : ''
        }

        ${
          filteredEntries.length === 0
            ? `<div class="rounded-2xl border border-dashed border-neutral-200 dark:border-neutral-800 p-5 text-center text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                Todavía no tienes favoritas guardadas${state.favoriteTagFilter !== 'ALL' ? ' en esta etiqueta' : ''}. Pulsa una emisora para guardarla con Casa, Coche o Trabajo.
              </div>`
            : `<div class="divide-y divide-neutral-100 dark:divide-neutral-800">${filteredEntries
                .map((e) => renderStationRow(e.station, state, '', e.tag))
                .join('')}</div>`
        }
      </div>

      ${
        state.recents.length > 0
          ? `<div class="pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <div class="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-2">
                ${icons.clock('w-3.5 h-3.5')}
                <span>Escuchadas recientemente</span>
              </div>
              <div class="divide-y divide-neutral-100 dark:divide-neutral-800">
                ${state.recents.slice(0, 10).map((st) => renderStationRow(st, state)).join('')}
              </div>
            </div>`
          : ''
      }
    </div>
  `;
}

export function renderPanelContent(container: HTMLElement, state: PanelViewState, actions: PanelActions): void {
  const prevScroll = container.scrollTop;
  const activeSearch = document.activeElement?.hasAttribute('data-station-search');
  const selStart = activeSearch ? (document.activeElement as HTMLInputElement).selectionStart : null;

  if (state.selectedStation) {
    container.innerHTML = renderDetailView(state.selectedStation, state);
  } else if (state.activeTab === 'explore') {
    container.innerHTML = renderExploreTab(state);
  } else if (state.activeTab === 'top') {
    container.innerHTML = renderTopTab(state);
  } else {
    container.innerHTML = renderFavoritesTab(state);
  }

  container.scrollTop = prevScroll;

  if (activeSearch) {
    const input = container.querySelector<HTMLInputElement>('[data-station-search]');
    if (input) {
      input.focus();
      if (selStart !== null) {
        input.setSelectionRange(selStart, selStart);
      }
    }
  }

  // Bind events
  const stationById = new Map<string, Station>();
  for (const s of state.allCountryStations) stationById.set(s.stationuuid, s);
  for (const s of state.recents) stationById.set(s.stationuuid, s);
  for (const e of Object.values(state.favorites)) stationById.set(e.station.stationuuid, e.station);
  if (state.selectedStation) stationById.set(state.selectedStation.stationuuid, state.selectedStation);

  container.querySelector<HTMLInputElement>('[data-station-search]')?.addEventListener('input', (e) => {
    actions.onSearchChange((e.target as HTMLInputElement).value);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.sort === 'nearby' ? 'nearby' : 'popular';
      actions.onSortModeChange(mode);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-select-station]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uuid = btn.dataset.selectStation || '';
      const st = stationById.get(uuid);
      if (st) actions.onSelectStation(st);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-play-station]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uuid = btn.dataset.playStation || '';
      const st = stationById.get(uuid);
      if (st) actions.onPlayStation(st);
    });
  });

  container.querySelector('[data-action="back-detail"]')?.addEventListener('click', () => {
    actions.onBackFromDetail();
  });

  container.querySelectorAll<HTMLButtonElement>('[data-quick-tag]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (state.selectedStation) {
        actions.onToggleFavoriteWithTag(state.selectedStation, btn.dataset.quickTag || '');
      }
    });
  });

  container.querySelector<HTMLFormElement>('[data-custom-tag-form]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!state.selectedStation) return;
    const input = (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>('input[name="customTag"]');
    const val = (input?.value || '').trim() || 'Favorita';
    actions.onSaveCustomTag(state.selectedStation, val);
  });

  container.querySelector('[data-action="remove-favorite"]')?.addEventListener('click', (e) => {
    const uuid = (e.currentTarget as HTMLElement).dataset.uuid;
    if (uuid) actions.onRemoveFavorite(uuid);
  });

  container.querySelectorAll<HTMLButtonElement>('[data-fav-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      actions.onFavoriteTagFilterChange(btn.dataset.favFilter || 'ALL');
    });
  });

  container.querySelector('[data-action="cast-station"]')?.addEventListener('click', () => {
    if (state.selectedStation) actions.onCastStation(state.selectedStation);
  });

  container.querySelector('[data-action="dismiss-cast-hint"]')?.addEventListener('click', () => {
    actions.onDismissCastHint();
  });

  container.querySelector('[data-action="copy-link"]')?.addEventListener('click', () => {
    if (state.selectedStation) actions.onCopyDeepLink(state.selectedStation);
  });

  container.querySelectorAll('[data-action="retry-online"]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onRetryOnline());
  });

  container.querySelectorAll('[data-action="use-offline-backup"]').forEach((btn) => {
    btn.addEventListener('click', () => actions.onUseOfflineBackup());
  });
}
