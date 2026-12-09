import type { Dataset } from '../lib/types';
import { escape } from '../lib/format';
import { mapInspector, mapToolbar } from './map-inspector';

export function mapView(
  data: Dataset,
  masks: bigint[],
  selected: number[],
  scale: number,
  showReach: boolean,
  focus: number | null = null,
  hasResult = false,
) {
  const all = [...data.areas, ...data.sites];
  const minLat = Math.min(...all.map((a) => a.lat)) - 0.008,
    maxLat = Math.max(...all.map((a) => a.lat)) + 0.008;
  const aspect = Math.max(0.01, Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180));
  const minLon = Math.min(...all.map((a) => a.lon)) - 0.012,
    maxLon = Math.max(...all.map((a) => a.lon)) + 0.012;
  const unit = Math.min(760 / ((maxLon - minLon) * aspect), 470 / (maxLat - minLat));
  const x = (lon: number) =>
    40 + (760 - (maxLon - minLon) * aspect * unit) / 2 + (lon - minLon) * aspect * unit;
  const y = (lat: number) => 30 + (470 - (maxLat - minLat) * unit) / 2 + (maxLat - lat) * unit;
  const covered = selected.reduce((m, i) => m | masks[i], 0n);
  const inspected = focus === null ? null : data.sites[focus];
  const shown = focus === null ? selected : [focus];
  const areas = inspected
    ? data.areas.filter((_, i) => Boolean(masks[focus!] & (1n << BigInt(i))))
    : [];
  // Labels are placed in a non-overlapping screen-space grid. All names remain
  // available through marker tooltips and the site details list.
  const boxes = data.sites.map((site) => ({
    x: x(site.lon) - 16,
    y: y(site.lat) - 16,
    w: 32,
    h: 32,
  }));
  const labels = data.areas
    .map((a, i) => {
      if (focus !== null && !(masks[focus] & (1n << BigInt(i)))) return '';
      const w = a.name.length * 8,
        h = 20;
      for (const [dx, dy] of [
        [14, -14],
        [14, 26],
        [-w - 14, -14],
        [-w - 14, 26],
      ]) {
        const b = { x: x(a.lon) + dx, y: y(a.lat) + dy - h, w, h };
        if (
          b.x < 8 ||
          b.x + w > 820 ||
          b.y < 8 ||
          b.y + h > 480 ||
          boxes.some(
            (o) =>
              b.x < o.x + o.w + 5 && b.x + w + 5 > o.x && b.y < o.y + o.h + 4 && b.y + h + 4 > o.y,
          )
        )
          continue;
        boxes.push(b);
        return `<text x="${b.x}" y="${b.y + 16}" class="map-label area-label">${escape(a.name)}</text>`;
      }
      return '';
    })
    .join('');
  const svg = `<svg viewBox="0 0 840 530" role="group" aria-label="Collection coverage diagram. Select a numbered square to inspect a site.">
    <defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8"/></pattern></defs>
    <rect width="840" height="530"/><rect width="840" height="530" fill="url(#grid)"/>
    ${showReach ? shown.map((i) => `<circle cx="${x(data.sites[i].lon)}" cy="${y(data.sites[i].lat)}" r="${((data.sites[i].radius * scale) / 111.195) * unit}" class="reach ${focus !== null ? 'focused-reach' : ''}"/>`).join('') : ''}
    ${focus === null ? '' : areas.map((a) => `<path class="connection" d="M${x(a.lon)},${y(a.lat)} L${x(inspected!.lon)},${y(inspected!.lat)}"/>`).join('')}
    ${labels}
    ${data.areas
      .map((a, i) => {
        const served = Boolean(covered & (1n << BigInt(i)));
        const inFocus = focus === null || Boolean(masks[focus] & (1n << BigInt(i)));
        const state = hasResult ? (served ? 'covered' : 'unserved') : 'pending';
        return `<g class="${inFocus ? '' : 'map-dim'}"><title>${escape(a.name)}: ${a.kg} kg; ${hasResult ? (served ? 'covered by plan' : 'not covered by plan') : 'not calculated'}</title><circle cx="${x(a.lon)}" cy="${y(a.lat)}" r="6" class="demand ${state}"/>${state === 'unserved' ? `<path class="unserved-cross" d="M${x(a.lon) - 2},${y(a.lat) - 2}l4 4m-4 0l4-4"/>` : ''}</g>`;
      })
      .join('')}
    ${data.sites.map((s, i) => `<g class="map-site ${focus === i ? 'is-focused' : ''}" data-map-site="${i}" role="button" tabindex="0" aria-pressed="${focus === i}" aria-label="Site ${i + 1}: ${escape(s.name)}, ${selected.includes(i) ? 'selected' : 'candidate'}. Show details."><title>${escape(s.name)}</title><rect class="site-hit" x="${x(s.lon) - 15}" y="${y(s.lat) - 15}" width="30" height="30" fill="transparent"/><rect x="${x(s.lon) - 11}" y="${y(s.lat) - 11}" width="22" height="22" rx="4" class="site ${selected.includes(i) ? 'selected' : ''}"/><text x="${x(s.lon)}" y="${y(s.lat) + 4}" class="site-number">${i + 1}</text></g>`).join('')}
    <g transform="translate(800 30)"><path d="M0 28V0M-5 7L0 0L5 7" fill="none"/><text y="43" text-anchor="middle" class="map-label">N</text></g>
    <g transform="translate(30 500)"><path d="M0 -4V0H${unit / 111.195}V-4" fill="none"/><text y="-10" class="map-label">1 km</text></g>
  </svg>`;
  return `
    <div class="map-explorer">
      ${mapToolbar(data, focus)}
      <div class="map-drawing">${svg}</div>
      ${mapInspector(data, focus, selected, areas, scale)}
    </div>
  `;
}
