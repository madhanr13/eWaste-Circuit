import '../styles/main.css';
import { coverage } from '../lib/coverage';
import { escape } from '../lib/format';
import { toggleTheme } from '../lib/theme';
import { workspaceLayout, type WorkspaceTab } from './layout';
import { datasetView } from '../features/dataset/view';
import { methodView } from '../features/method/view';
import { plannerView } from '../features/planner/view';
import type { Algorithm, Objective, PlannerState } from '../features/planner/model';
import {
  loadSampleDataset,
  importDatasetFile,
  exportAreas,
  exportSites,
  exportCoverage,
  exportPlan,
} from '../features/dataset/files';
import type { SolverMessage } from '../lib/types';

const app = document.querySelector<HTMLDivElement>('#app')!;
let state: PlannerState;
let tab: WorkspaceTab = 'planner';
let worker: Worker | undefined;

async function loadSample(): Promise<void> {
  stopSolver();
  const data = await loadSampleDataset();

  // Keep the current objective, active algorithm, and radius visibility on reset.
  state = {
    ...state,
    data,
    masks: [],
    scale: 1,
    objective: state?.objective ?? 'cost',
    active: state?.active ?? 'greedy',
    results: {},
    busy: false,
    showReach: state?.showReach ?? true,
    source: 'Chennai demonstration',
    step: Infinity,
    message: '',
    mapFocus: null,
  };

  invalidateResults();
  render();
}

function stopSolver(): void {
  worker?.terminate();
  worker = undefined;
  if (state) state.busy = false;
}

function invalidateResults(): void {
  stopSolver();
  state.results = {};
  state.step = Infinity;
  state.mapFocus = null;
  state.masks = coverage(state.data, state.scale);
  state.message = '';
}

function runComparison(): void {
  stopSolver();
  state.results = {};
  state.step = Infinity;
  state.busy = true;
  state.message = 'Running both algorithms…';

  worker = new Worker(new URL('../workers/solver.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (event: MessageEvent<SolverMessage>) => {
    const payload = event.data;
    if (payload.kind === 'error') {
      state.message = payload.message;
      stopSolver();
    } else {
      state.results[payload.kind] = payload.result;
      if (payload.kind === 'exact') {
        stopSolver();
        if (payload.result.infeasible) {
          state.message = 'Uncovered areas remain. Increase the radius or add sites.';
        } else if (payload.result.timedOut) {
          state.message = '4-second limit reached. Exact result is not proven optimal.';
        } else {
          state.message = 'Complete. Exact optimum verified.';
        }
      }
    }
    render();
  };

  worker.onerror = () => {
    stopSolver();
    state.message = 'Calculation failed. Try a smaller dataset or reload the page.';
    render();
  };

  worker.postMessage({
    masks: state.masks,
    costs: state.data.sites.map((site) => (state.objective === 'cost' ? site.cost : 1)),
    count: state.data.areas.length,
    limitMs: 4000,
  });
  render();
}

function render(): void {
  const content =
    tab === 'planner'
      ? plannerView(state)
      : tab === 'dataset'
        ? datasetView(state.data, state.message)
        : methodView();

  app.innerHTML = workspaceLayout({
    tab,
    source: state.source,
    recordCount: state.data.areas.length + state.data.sites.length,
    canExport: Boolean(state.results[state.active]),
    content,
  });

  bindNavigation();
  bindPlannerControls();
  bindMapControls();
  bindDatasetControls();
}

function onClick(id: string, handler: () => void): void {
  document.getElementById(id)?.addEventListener('click', handler);
}

function bindNavigation(): void {
  onClick('theme-toggle', toggleTheme);
  document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((button) => {
    button.onclick = () => {
      tab = button.dataset.tab as WorkspaceTab;
      render();
    };
  });
}

function bindPlannerControls(): void {
  onClick('run', () => {
    if (state.busy) {
      stopSolver();
      state.message = 'Calculation cancelled. Any completed greedy result is retained.';
      render();
    } else {
      runComparison();
    }
  });

  document.getElementById('objective')?.addEventListener('change', (event) => {
    state.objective = (event.target as HTMLSelectElement).value as Objective;
    invalidateResults();
    render();
  });
  document.getElementById('reach')?.addEventListener('change', (event) => {
    state.scale = Number((event.target as HTMLInputElement).value);
    invalidateResults();
    render();
  });
  document.getElementById('reach')?.addEventListener('input', (event) => {
    const value = Number((event.target as HTMLInputElement).value);
    document.getElementById('reach-value')!.textContent = value.toFixed(2) + '×';
  });
  document.getElementById('show-reach')?.addEventListener('change', (event) => {
    state.showReach = (event.target as HTMLInputElement).checked;
    render();
  });

  document.querySelectorAll<HTMLInputElement>('input[name="algorithm"]').forEach((input) => {
    input.onchange = () => {
      state.active = input.value as Algorithm;
      state.step = Infinity;
      render();
    };
  });

  onClick('next-step', () => {
    state.step =
      state.step === Infinity
        ? 1
        : Math.min(state.step + 1, state.results[state.active]!.selected.length);
    render();
  });
  onClick('all-steps', () => {
    state.step = Infinity;
    render();
  });
}

function inspectSite(index: number | null): void {
  state.mapFocus = index;
  render();
  document.getElementById('inspect-site')?.focus({ preventScroll: true });
}

function bindMapControls(): void {
  document.getElementById('inspect-site')?.addEventListener('change', (event) => {
    const value = (event.target as HTMLSelectElement).value;
    inspectSite(value === '' ? null : Number(value));
  });
  onClick('clear-map-focus', () => inspectSite(null));

  document.querySelectorAll<SVGGElement>('[data-map-site]').forEach((marker) => {
    marker.addEventListener('click', () => inspectSite(Number(marker.dataset.mapSite)));
    marker.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        inspectSite(Number(marker.dataset.mapSite));
      }
    });
  });
}

function bindDatasetControls(): void {
  onClick('reset', () => void loadSample().catch(showError));
  onClick('download-areas', () => exportAreas(state.data));
  onClick('download-sites', () => exportSites(state.data));
  onClick('download-coverage', () => exportCoverage(state.data, state.masks, state.scale));
  onClick('export', () => {
    const result = state.results[state.active];
    if (result) exportPlan(state.data, result, state.active, state.objective, state.scale);
  });

  for (const kind of ['areas', 'sites'] as const) {
    document.getElementById(`${kind}-file`)?.addEventListener('change', async (event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        await importDatasetFile(state.data, kind, file);
        state.source = 'Custom dataset';
        invalidateResults();
        state.message = `Imported ${kind} from ${file.name}. Review both tables before solving.`;
        render();
      } catch (error) {
        showError(error);
      }
    });
  }
}

function showError(error: unknown): void {
  const message = error instanceof Error ? error.message : 'Something went wrong.';
  if (state) {
    state.message = message;
    render();
  } else {
    app.innerHTML = `
      <main class="load-error">
        <h1>Unable to load the planner</h1>
        <p>${escape(message)}</p>
        <button onclick="location.reload()">Try again</button>
      </main>
    `;
  }
}

app.innerHTML = '<main class="load-error"><h1>Preparing your planning workspace…</h1></main>';
void loadSample().catch(showError);
