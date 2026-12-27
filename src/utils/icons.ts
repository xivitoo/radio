function svg(cls: string, body: string, strokeWidth = '2', fill = 'none'): string {
  return `<svg width="20" height="20" class="${cls}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const icons = {
  globe: (cls = 'w-4 h-4') =>
    svg(
      cls,
      '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
    ),
  chevronDown: (cls = 'w-4 h-4') => svg(cls, '<path d="m6 9 6 6 6-6"/>'),
  locate: (cls = 'w-4 h-4') =>
    svg(
      cls,
      '<line x1="2" x2="5" y1="12" y2="12"/><line x1="19" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="5"/><line x1="12" x2="12" y1="19" y2="22"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/>'
    ),
  sun: (cls = 'w-4 h-4') =>
    svg(
      cls,
      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>'
    ),
  moon: (cls = 'w-4 h-4') => svg(cls, '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
  download: (cls = 'w-4 h-4') =>
    svg(cls, '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>'),
  search: (cls = 'w-4 h-4') => svg(cls, '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
  play: (cls = 'w-4 h-4') => svg(cls, '<polygon points="6 3 20 12 6 21 6 3"/>', '1.8', 'currentColor'),
  pause: (cls = 'w-4 h-4') =>
    svg(cls, '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>', '1.8', 'currentColor'),
  volume: (cls = 'w-4 h-4') =>
    svg(cls, '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'),
  mute: (cls = 'w-4 h-4') =>
    svg(cls, '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>'),
  timer: (cls = 'w-4 h-4') =>
    svg(cls, '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M12 2v3"/>'),
  heart: (cls = 'w-4 h-4', filled = false) =>
    svg(
      cls,
      '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
      '2',
      filled ? 'currentColor' : 'none'
    ),
  compass: (cls = 'w-4 h-4') =>
    svg(cls, '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'),
  trending: (cls = 'w-4 h-4') => svg(cls, '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>'),
  arrowLeft: (cls = 'w-4 h-4') => svg(cls, '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>'),
  share: (cls = 'w-4 h-4') =>
    svg(cls, '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/>'),
  copy: (cls = 'w-4 h-4') =>
    svg(cls, '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'),
  check: (cls = 'w-4 h-4') => svg(cls, '<polyline points="20 6 9 17 4 12"/>', '2.2'),
  externalLink: (cls = 'w-4 h-4') =>
    svg(cls, '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'),
  plus: (cls = 'w-4 h-4') => svg(cls, '<path d="M5 12h14"/><path d="M12 5v14"/>', '2.2'),
  minus: (cls = 'w-4 h-4') => svg(cls, '<path d="M5 12h14"/>', '2.2'),
  refresh: (cls = 'w-4 h-4') =>
    svg(cls, '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
  radio: (cls = 'w-4 h-4') =>
    svg(
      cls,
      '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>'
    ),
  x: (cls = 'w-4 h-4') => svg(cls, '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
  clock: (cls = 'w-4 h-4') => svg(cls, '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'),
  cast: (cls = 'w-4 h-4') =>
    svg(
      cls,
      '<path d="M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/><path d="M2 12a9 9 0 0 1 8 8"/><path d="M2 16a5 5 0 0 1 4 4"/><line x1="2" x2="2.01" y1="20" y2="20"/>'
    ),
  alertTriangle: (cls = 'w-4 h-4') =>
    svg(cls, '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
  wifiOff: (cls = 'w-4 h-4') =>
    svg(
      cls,
      '<line x1="2" x2="22" y1="2" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M16.85 11.25a10 10 0 0 1 2.22 1.68"/><path d="M5 13a10 10 0 0 1 5.24-2.76"/><line x1="12" x2="12.01" y1="20" y2="20"/>'
    ),
  home: (cls = 'w-4 h-4') =>
    svg(cls, '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'),
  kofiCup: (cls = 'w-4 h-4') =>
    svg(
      cls,
      '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8Z"/><path d="M10 15.8s-2.5-1.5-2.5-3.2a1.4 1.4 0 0 1 2.5-.8 1.4 1.4 0 0 1 2.5.8c0 1.7-2.5 3.2-2.5 3.2Z" fill="currentColor" stroke="none"/>'
    ),
};
