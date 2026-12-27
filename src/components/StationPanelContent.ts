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
      <div role="status" class="mb-3 rounded-[24px] bg-[var(--md-warning-container)] text-[var(--md-on-warning-container)] p-4">
        <div class="flex items-center gap-2 text-sm font-bold">
          ${icons.wifiOff('w-4 h-4 shrink-0')}
          <span>Sin conexión Online</span>
        </div>
        <p class="mt-1.5 text-xs opacity-90 leading-relaxed">
          No se pudieron cargar las emisoras Online. Tus favoritas siguen disponibles.
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" data-action="retry-online" class="min-h-[40px] px-4 rounded-full text-xs font-semibold bg-[var(--md-primary)] text-[var(--md-on-primary)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition">
            Reintentar Online
          </button>
          <button type="button" data-action="use-offline-backup" class="min-h-[40px] px-4 rounded-full text-xs font-semibold bg-[var(--md-surface-container-lowest)] text-[var(--md-on-surface)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition">
            Ver respaldo Offline
          </button>
        </div>
      </div>
    `;
  }

  if (mode === 'offline-backup') {
    return `
      <div role="status" class="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-[var(--md-warning-container)] text-[var(--md-on-warning-container)] px-3.5 py-2.5 text-xs">
        <span class="flex items-center gap-2 font-medium min-w-0">
          ${icons.wifiOff('w-4 h-4 shrink-0')}
          <span class="truncate">Offline · Respaldo local</span>
        </span>
        <button type="button" data-action="retry-online" class="min-h-[36px] px-3 rounded-full font-semibold bg-[var(--md-surface-container-lowest)] text-[var(--md-on-surface)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition shrink-0">
          Reintentar
        </button>
      </div>
    `;
  }

  if (mode === 'recent-cache') {
    return `
      <div role="status" class="mb-3 flex items-center justify-between gap-2 rounded-2xl bg-[var(--md-warning-container)] text-[var(--md-on-warning-container)] px-3.5 py-2.5 text-xs">
        <span class="flex items-center gap-2 font-medium min-w-0">
          ${icons.wifiOff('w-4 h-4 shrink-0')}
          <span class="truncate">Offline · Últimos datos</span>
        </span>
        <button type="button" data-action="retry-online" class="min-h-[36px] px-3 rounded-full font-semibold bg-[var(--md-surface-container-lowest)] text-[var(--md-on-surface)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition shrink-0">
          Reintentar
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
    ? `<span class="text-[var(--md-tertiary)] shrink-0" title="${escapeHtml(fav.tag || 'Favorita')}">${icons.heart('w-3.5 h-3.5', true)}</span>`
    : '';

  return `
    <div class="min-h-[64px] flex items-center gap-2.5 py-2.5 md-transition ${
      isSelected ? 'bg-[var(--md-primary-container)]/50 -mx-2 px-2 rounded-2xl' : ''
    }">
      ${extraLeftHtml}
      <button type="button" data-select-station="${st.stationuuid}" class="min-h-[44px] flex items-center gap-3 min-w-0 flex-1 text-left rounded-2xl p-1 -m-1 hover:bg-[var(--md-surface-container-high)]/70 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition">
        ${renderStationAvatar(st, 'w-10 h-10')}
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5">
            <span class="text-sm font-semibold ${isPlaying ? 'text-[var(--md-tertiary)]' : 'text-[var(--md-on-surface)]'} truncate">${escapeHtml(st.name)}</span>
            ${favMark}
          </div>
          <div class="text-xs text-[var(--md-on-surface-variant)] truncate mt-0.5 font-mono-num">
            ${escapeHtml(metaParts.join(' · ') || 'Emisora en directo')}
          </div>
        </div>
      </button>

      <button
        type="button"
        data-play-station="${st.stationuuid}"
        aria-label="${isPlaying ? 'Pausar' : 'Reproducir'} ${escapeHtml(st.name)}"
        class="h-11 w-11 rounded-full flex items-center justify-center active:scale-[0.96] md-transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
          isPlaying
            ? 'bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] hover:opacity-90'
            : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] hover:bg-[var(--md-tertiary-container)] hover:text-[var(--md-on-tertiary-container)]'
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
          class="min-h-[44px] px-3 -ml-2 rounded-full inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition"
        >
          ${icons.arrowLeft('w-4 h-4')}
          <span>Volver</span>
        </button>

        ${
          fav
            ? `<button type="button" data-action="remove-favorite" data-uuid="${st.stationuuid}" class="min-h-[40px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-on-tertiary-container)] bg-[var(--md-tertiary-container)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition">
                ${icons.heart('w-4 h-4', true)}
                <span>Quitar favorita</span>
              </button>`
            : ''
        }
      </div>

      <div class="flex items-center gap-3.5 p-4 rounded-[24px] bg-[var(--md-surface-container)]">
        ${renderStationAvatar(st, 'w-14 h-14', true)}
        <div class="min-w-0 flex-1">
          <h2 class="text-lg font-bold text-[var(--md-on-surface)] leading-snug break-words">${escapeHtml(st.name)}</h2>
          <p class="text-xs text-[var(--md-on-surface-variant)] mt-0.5">
            ${escapeHtml([st.state, st.country].filter(Boolean).join(' · ') || 'Emisión internacional')}
          </p>
        </div>
      </div>

      <div class="space-y-2.5">
        <button
          type="button"
          data-play-station="${st.stationuuid}"
          class="w-full min-h-[48px] px-5 rounded-full flex items-center justify-center gap-2 text-sm font-semibold active:scale-[0.98] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--md-primary)] ${
            isPlaying
              ? 'bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] hover:opacity-90'
              : 'bg-[var(--md-tertiary)] text-[var(--md-on-tertiary)] hover:opacity-90'
          }"
        >
          ${isPlaying ? icons.pause('w-5 h-5') : icons.play('w-5 h-5')}
          <span>${isPlaying ? 'Pausar emisión' : 'Escuchar en directo'}</span>
        </button>

        <button
          type="button"
          data-action="cast-station"
          class="w-full min-h-[44px] px-4 rounded-full flex items-center justify-center gap-2 text-xs font-semibold active:scale-[0.98] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
            isCastingThis
              ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
              : 'border border-[color-mix(in_srgb,var(--md-outline-variant)_55%,transparent)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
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
            ? `<div class="flex items-center justify-between gap-2 rounded-2xl bg-[var(--md-tertiary-container)] text-[var(--md-on-tertiary-container)] px-3.5 py-2 text-xs">
                <span class="leading-snug">${escapeHtml(state.castHint)}</span>
                <button type="button" data-action="dismiss-cast-hint" aria-label="Cerrar aviso" class="h-10 w-10 -mr-1.5 shrink-0 flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition">
                  ${icons.x('w-4 h-4')}
                </button>
              </div>`
            : ''
        }
      </div>

      <!-- Favorite quick tags -->
      <div class="pt-4 border-t border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)] space-y-2.5">
        <div class="text-xs font-semibold text-[var(--md-on-surface-variant)]">Guardar en Favoritas con etiqueta</div>
        <div class="flex flex-wrap gap-2">
          ${QUICK_FAVORITE_TAGS.map((tag) => {
            const active = Boolean(fav && currentTag === tag);
            return `
              <button
                type="button"
                data-quick-tag="${escapeHtml(tag)}"
                class="min-h-[40px] px-3.5 py-2 rounded-full text-xs font-semibold active:scale-[0.98] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                  active
                    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                    : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]'
                }"
              >
                <span>${escapeHtml(tag)}</span>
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
            class="flex-1 min-w-0 min-h-[44px] px-4 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_55%,transparent)] bg-[var(--md-surface-container-low)] text-xs text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)] md-transition"
          />
          <button
            type="submit"
            class="min-h-[44px] px-4 rounded-full text-xs font-semibold bg-[var(--md-primary)] text-[var(--md-on-primary)] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition shrink-0"
          >
            Guardar
          </button>
        </form>
      </div>

      <!-- Technical details -->
      <div class="rounded-[24px] bg-[var(--md-surface-container-low)] px-4">
        <dl class="md-divider-list text-xs">
          <div class="flex items-center justify-between gap-4 py-3">
            <dt class="text-[var(--md-on-surface-variant)]">Ciudad / Región</dt>
            <dd class="font-medium text-[var(--md-on-surface)] text-right">${escapeHtml(st.state || st.country || 'No especificada')}</dd>
          </div>
          <div class="flex items-center justify-between gap-4 py-3">
            <dt class="text-[var(--md-on-surface-variant)]">Idioma</dt>
            <dd class="font-medium text-[var(--md-on-surface)] text-right capitalize">${escapeHtml(st.language || 'Multilingüe')}</dd>
          </div>
          <div class="flex items-start justify-between gap-4 py-3">
            <dt class="text-[var(--md-on-surface-variant)] shrink-0">Géneros</dt>
            <dd class="font-medium text-[var(--md-on-surface)] text-right">${escapeHtml(tagsList.join(' · ') || 'General')}</dd>
          </div>
          <div class="flex items-center justify-between gap-4 py-3">
            <dt class="text-[var(--md-on-surface-variant)]">Códec y calidad</dt>
            <dd class="font-mono-num font-medium text-[var(--md-on-surface)] text-right">
              ${escapeHtml(formatCodec(st.codec))}${st.bitrate > 0 ? ` · ${st.bitrate} kbps` : ''}
            </dd>
          </div>
          ${
            safeHomepage
              ? `<div class="flex items-center justify-between gap-4 py-2">
                  <dt class="text-[var(--md-on-surface-variant)]">Web oficial</dt>
                  <dd class="text-right min-w-0">
                    <a href="${escapeHtml(safeHomepage)}" target="_blank" rel="noopener noreferrer" class="min-h-[40px] inline-flex items-center gap-1 font-semibold text-[var(--md-primary)] hover:underline truncate max-w-[200px]">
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
          class="min-h-[44px] px-4 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_50%,transparent)] bg-[var(--md-surface-container-high)] text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)] active:scale-[0.98] flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition"
        >
          ${icons.share('w-4 h-4')}
          <span>WhatsApp</span>
        </a>
        <button
          type="button"
          data-action="copy-link"
          class="min-h-[44px] px-4 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_50%,transparent)] text-xs font-semibold active:scale-[0.98] flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] md-transition ${
            state.copiedFeedback
              ? 'bg-[var(--md-success-container)] text-[var(--md-on-success-container)]'
              : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)]'
          }"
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
        <span class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--md-on-surface-variant)]">${icons.search('w-4 h-4')}</span>
        <input
          type="search"
          data-station-search
          autocomplete="off"
          value="${escapeHtml(state.searchQuery)}"
          placeholder="Buscar emisora, ciudad, idioma o género..."
          class="w-full min-h-[44px] pl-11 pr-4 rounded-full border border-[color-mix(in_srgb,var(--md-outline-variant)_55%,transparent)] bg-[var(--md-surface-container-low)] text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)] focus:outline-none focus:ring-2 focus:ring-[var(--md-primary)] focus:bg-[var(--md-surface-container-lowest)] md-transition"
        />
      </div>

      ${
        state.userLocation
          ? `<div class="flex items-center gap-1 p-1 rounded-full bg-[var(--md-surface-container-low)] md-border-subtle">
              <button type="button" data-sort="popular" class="flex-1 min-h-[40px] px-3 py-1.5 rounded-full text-xs font-semibold active:scale-[0.98] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                state.sortMode === 'popular'
                  ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                  : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
              }">Más populares</button>
              <button type="button" data-sort="nearby" class="flex-1 min-h-[40px] px-3 py-1.5 rounded-full text-xs font-semibold active:scale-[0.98] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                state.sortMode === 'nearby'
                  ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                  : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
              }">Más cercanas</button>
            </div>`
          : ''
      }

      <div class="md-divider-list">
        ${
          list.length === 0
            ? `<div class="py-10 text-center text-sm text-[var(--md-on-surface-variant)]">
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
      <div class="flex items-center justify-between text-xs text-[var(--md-on-surface-variant)] pb-1">
        <span>Ranking por popularidad y calidad</span>
        <span class="font-mono-num">${topList.length} emisoras</span>
      </div>
      ${
        topList.length === 0
          ? `<div class="py-10 text-center text-sm text-[var(--md-on-surface-variant)]">Sin emisoras en el ranking actual.</div>`
          : `<div class="md-divider-list">${topList
              .map((st, idx) => {
                const rankHtml = `<span class="w-6 text-center font-mono-num text-xs font-semibold ${
                  idx < 3 ? 'text-[var(--md-tertiary)]' : 'text-[var(--md-on-surface-variant)]'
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
        <div class="flex items-center justify-between mb-2.5">
          <h3 class="text-sm font-bold text-[var(--md-on-surface)]">Emisoras favoritas</h3>
          <span class="font-mono-num text-xs text-[var(--md-on-surface-variant)]">${entries.length}</span>
        </div>

        ${
          availableTags.length > 0
            ? `<div class="flex flex-wrap gap-1.5 mb-3">
                <button type="button" data-fav-filter="ALL" class="min-h-[40px] px-3.5 py-2 rounded-full text-xs font-semibold active:scale-[0.98] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                  state.favoriteTagFilter === 'ALL'
                    ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                    : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]'
                }">Todas</button>
                ${availableTags
                  .map(
                    (tag) => `
                  <button type="button" data-fav-filter="${escapeHtml(tag)}" class="min-h-[40px] px-3.5 py-2 rounded-full text-xs font-semibold active:scale-[0.98] md-transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
                    state.favoriteTagFilter === tag
                      ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
                      : 'bg-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]'
                  }">${escapeHtml(tag)}</button>
                `
                  )
                  .join('')}
              </div>`
            : ''
        }

        ${
          filteredEntries.length === 0
            ? `<div class="rounded-[24px] bg-[var(--md-surface-container-low)] md-border-subtle p-5 text-center text-xs text-[var(--md-on-surface-variant)] leading-relaxed">
                Todavía no tienes favoritas guardadas${state.favoriteTagFilter !== 'ALL' ? ' en esta etiqueta' : ''}. Pulsa una emisora para guardarla con Casa, Coche o Trabajo.
              </div>`
            : `<div class="md-divider-list">${filteredEntries
                .map((e) => renderStationRow(e.station, state, '', e.tag))
                .join('')}</div>`
        }
      </div>

      ${
        state.recents.length > 0
          ? `<div class="pt-4 border-t border-[color-mix(in_srgb,var(--md-outline-variant)_45%,transparent)]">
              <div class="flex items-center gap-1.5 text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2">
                ${icons.clock('w-3.5 h-3.5')}
                <span>Escuchadas recientemente</span>
              </div>
              <div class="md-divider-list">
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
