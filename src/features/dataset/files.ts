import { csv, download, loadCSV } from '../../lib/csv';
import type { Dataset, Result } from '../../lib/types';

export async function loadSampleDataset(): Promise<Dataset> {
  const paths = ['/data/demand_areas.csv', '/data/collection_sites.csv'];
  const [areas, sites] = await Promise.all(
    paths.map(async (path) => {
      const response = await fetch(path);
      if (!response.ok) throw new Error('Could not load sample dataset.');
      return response.text();
    }),
  );

  return {
    areas: loadCSV(areas, 'areas'),
    sites: loadCSV(sites, 'sites'),
  };
}

export async function importDatasetFile(
  data: Dataset,
  kind: 'areas' | 'sites',
  file: File,
): Promise<void> {
  if (file.size > 1_000_000) {
    throw new Error('CSV exceeds 1 MB. Use a smaller file.');
  }

  const text = await file.text();
  if (kind === 'areas') data.areas = loadCSV(text, 'areas');
  else data.sites = loadCSV(text, 'sites');
}

export function exportAreas(data: Dataset): void {
  download(
    'demand_areas.csv',
    csv([
      ['id', 'name', 'lat', 'lon', 'kg'],
      ...data.areas.map((area) => [area.id, area.name, area.lat, area.lon, area.kg]),
    ]),
  );
}

export function exportSites(data: Dataset): void {
  download(
    'collection_sites.csv',
    csv([
      ['id', 'name', 'lat', 'lon', 'radius', 'cost'],
      ...data.sites.map((site) => [site.id, site.name, site.lat, site.lon, site.radius, site.cost]),
    ]),
  );
}

export function exportCoverage(data: Dataset, masks: bigint[], scale: number): void {
  const rows = data.sites.flatMap((site, siteIndex) =>
    data.areas.flatMap((area, areaIndex) =>
      masks[siteIndex] & (1n << BigInt(areaIndex)) ? [[site.id, area.id, scale]] : [],
    ),
  );

  download('coverage.csv', csv([['site_id', 'area_id', 'reach_multiplier'], ...rows]));
}

export function exportPlan(
  data: Dataset,
  result: Result,
  algorithm: string,
  objective: string,
  scale: number,
): void {
  const rows = result.selected.map((index) => {
    const site = data.sites[index];
    return [
      site.id,
      site.name,
      site.cost,
      site.radius,
      algorithm,
      objective,
      String(result.optimal),
      String(result.infeasible),
      scale,
    ];
  });

  download(
    'collection_plan.csv',
    csv([
      [
        'site_id',
        'site_name',
        'monthly_cost_inr',
        'radius_km',
        'algorithm',
        'objective',
        'optimal',
        'infeasible',
        'reach_multiplier',
      ],
      ...rows,
    ]),
  );
}
