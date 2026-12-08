import { escape, money } from '../../lib/format';
import type { Dataset } from '../../lib/types';

export function datasetView(data: Dataset, message: string): string {
  const areaRows = data.areas
    .map(
      (area) => `
    <tr>
      <td>${escape(area.id)}</td>
      <td>${escape(area.name)}</td>
      <td>${area.lat}</td>
      <td>${area.lon}</td>
      <td>${area.kg}</td>
    </tr>
  `,
    )
    .join('');

  const siteRows = data.sites
    .map(
      (site) => `
    <tr>
      <td>${escape(site.id)}</td>
      <td>${escape(site.name)}</td>
      <td>${site.lat}</td>
      <td>${site.lon}</td>
      <td>${site.radius}</td>
      <td>${money(site.cost)}</td>
    </tr>
  `,
    )
    .join('');

  return `
    <section class="panel data-panel">
      <div class="section-title">
        <div>
          <h2>Dataset</h2>
          <p>Import areas and candidate sites. Coverage is calculated automatically.</p>
        </div>
        <button class="secondary" id="reset">Reset sample</button>
      </div>
      <div class="notice">
        The Chennai sample uses hypothetical sites, quantities, and costs.
        <a href="/data/README.md" target="_blank" rel="noopener">View assumptions</a>
      </div>
      <div class="data-actions">
        <label class="upload">Import areas<input id="areas-file" type="file" accept=".csv,text/csv"/></label>
        <label class="upload">Import sites<input id="sites-file" type="file" accept=".csv,text/csv"/></label>
        <button class="secondary" id="download-areas">Areas CSV</button>
        <button class="secondary" id="download-sites">Sites CSV</button>
        <button class="secondary" id="download-coverage">Coverage CSV</button>
      </div>
      <p class="hint">CSV / 1 MB max / 500 areas / 200 sites. Each import replaces its table.</p>
      <p role="status" class="status-line">${escape(message)}</p>
      <h3>Demand areas <span class="muted">${data.areas.length}</span></h3>
      <div class="data-table table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Area</th><th>Latitude</th><th>Longitude</th><th>Demand (kg/month)</th></tr></thead>
          <tbody>${areaRows}</tbody>
        </table>
      </div>
      <h3>Candidate sites <span class="muted">${data.sites.length}</span></h3>
      <div class="data-table table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Site</th><th>Latitude</th><th>Longitude</th><th>Radius (km)</th><th>Cost (INR/month)</th></tr></thead>
          <tbody>${siteRows}</tbody>
        </table>
      </div>
    </section>
  `;
}
