import { escape } from '../lib/format';
import { isDark } from '../lib/theme';
import { icon } from '../components/icons';

export type WorkspaceTab = 'planner' | 'dataset' | 'method';

interface LayoutOptions {
  tab: WorkspaceTab;
  source: string;
  recordCount: number;
  canExport: boolean;
  content: string;
}

const logo = `
  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M9 7h13l5 9-6 10H10L5 17" stroke="currentColor" stroke-width="2.5"/>
    <path d="M5 8v9h9M21 21l-5-5 5-5" stroke="currentColor" stroke-width="2.5"/>
  </svg>
`;

export function workspaceLayout(options: LayoutOptions): string {
  const { tab, source, recordCount, canExport, content } = options;
  const tabs = [
    { id: 'planner', label: 'Planner' },
    { id: 'dataset', label: `Data <span>${recordCount}</span>` },
    { id: 'method', label: 'Method' },
  ];
  const navigation = tabs
    .map(
      (item) => `
    <button data-tab="${item.id}" aria-current="${tab === item.id ? 'page' : 'false'}" class="${tab === item.id ? 'active' : ''}">${icon(item.id as WorkspaceTab)}${item.label}</button>
  `,
    )
    .join('');

  return `
    <header class="topbar">
      <a class="brand" href="#" aria-label="Circuit home">${logo}<span>Circuit</span></a>
      <span class="brand-description">E-waste planning</span>
      <div class="header-actions">
        <a class="text-link" href="/data/README.md" target="_blank" rel="noopener">Data notes</a>
        <button class="theme-toggle" id="theme-toggle" aria-label="Dark mode" aria-pressed="${isDark()}" title="${isDark() ? 'Switch to light mode' : 'Switch to dark mode'}">
          <svg class="moon-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20.5 13.2A8.5 8.5 0 0 1 10.8 3.5 8.5 8.5 0 1 0 20.5 13.2Z"/></svg>
          <svg class="sun-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>
        </button>
      </div>
    </header>
    <div class="shell">
      <div class="heading">
        <div><h1>Collection planner</h1><p>Cover every area with fewer sites or lower cost.</p></div>
        <button class="secondary export-button" id="export" ${canExport ? '' : 'disabled'}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M10 2v10m-4-4 4 4 4-4M3 13v4h14v-4"/></svg>Export CSV
        </button>
      </div>
      <nav class="tabs" aria-label="Workspace">
        ${navigation}
        <div class="dataset-tag">${source === 'Chennai demonstration' ? 'Chennai / Sample data' : escape(source)}</div>
      </nav>
      ${content}
      <footer>
        <span>Set cover / E-waste collection</span>
        <a href="/data/README.md" target="_blank" rel="noopener">${source === 'Chennai demonstration' ? 'Sample data' : 'Dataset notes'} / Straight-line coverage</a>
      </footer>
    </div>
  `;
}
