import type { Area, Dataset } from '../lib/types';
import { escape, money } from '../lib/format';

export function mapToolbar(data: Dataset, focus: number | null): string {
  const options = data.sites
    .map(
      (site, index) => `
    <option value="${index}" ${focus === index ? 'selected' : ''}>${index + 1}. ${escape(site.name)}</option>
  `,
    )
    .join('');

  return `
    <div class="map-toolbar">
      <label for="inspect-site">Inspect site</label>
      <select id="inspect-site"><option value="">All collection sites</option>${options}</select>
      <span>Geographic overview</span>
    </div>
  `;
}

export function mapInspector(
  data: Dataset,
  focus: number | null,
  selected: number[],
  areas: Area[],
  scale: number,
): string {
  if (focus === null) {
    return '<p class="map-instruction">Select a numbered site to explore its coverage.</p>';
  }

  const site = data.sites[focus];
  const rows = areas
    .map(
      (area) => `
    <li><span>${escape(area.name)}</span><small>${area.kg} kg</small></li>
  `,
    )
    .join('');

  return `
    <aside class="map-details" aria-label="Site details">
      <div class="site-overview">
        <div class="site-detail-heading">
          <span class="site-detail-number">${focus + 1}</span>
          <div>
            <h3>${escape(site.name)}</h3>
            <span class="detail-status">${selected.includes(focus) ? 'Selected in displayed plan' : 'Candidate site'}</span>
          </div>
        </div>
        <dl class="site-facts">
          <div><dt>Monthly cost</dt><dd>${money(site.cost)}</dd></div>
          <div><dt>Service radius</dt><dd>${(site.radius * scale).toFixed(2)} km</dd></div>
          <div><dt>Areas in reach</dt><dd>${areas.length}</dd></div>
        </dl>
        <button class="text-button" id="clear-map-focus">Show all sites</button>
      </div>
      <div class="site-coverage">
        <h3>Areas this site can serve</h3>
        <ul class="served-list">${rows || '<li>No areas in reach.</li>'}</ul>
        <p class="map-disclaimer">Straight-line coverage, not road routes.</p>
      </div>
    </aside>
  `;
}
