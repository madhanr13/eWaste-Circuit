import { escape, money } from '../../lib/format';
import type { Result } from '../../lib/types';
import type { PlannerState } from './model';

function resultStatus(result: Result | undefined, busy: boolean): string {
  if (!result) return busy ? 'Running' : 'Not run';
  if (result.infeasible) return 'Incomplete';
  if (result.optimal) return 'Optimal';
  if (result.timedOut) return 'Time limit';
  return 'Approximate';
}

export function resultsView(state: PlannerState): string {
  const { data, active, results, busy, objective, message } = state;
  const rows = (['greedy', 'exact'] as const)
    .map((algorithm) => {
      const result = results[algorithm];
      const cost = result?.selected.reduce((total, index) => total + data.sites[index].cost, 0);

      return `
      <tr class="${active === algorithm ? 'chosen' : ''}">
        <td>
          <label>
            <input type="radio" name="algorithm" value="${algorithm}" ${active === algorithm ? 'checked' : ''}/>
            <strong>${algorithm === 'greedy' ? 'Greedy' : 'Exact'}</strong>
            <span class="algorithm-detail">${algorithm === 'greedy' ? 'Approximation' : 'Branch & bound'}</span>
          </label>
        </td>
        <td>${result ? result.selected.length : '—'}</td>
        <td>${cost !== undefined ? money(cost) : '—'}</td>
        <td>${result ? result.ms.toFixed(1) + ' ms' : '—'}</td>
        <td><span class="status ${result?.infeasible ? 'warn' : ''}">${resultStatus(result, busy)}</span></td>
      </tr>
    `;
    })
    .join('');

  let comparison = '';
  if (results.exact?.optimal && results.greedy) {
    const overhead = results.exact.cost
      ? ((results.greedy.cost / results.exact.cost - 1) * 100).toFixed(1)
      : '0';

    comparison = `<div class="result-summary">Greedy uses <strong>${overhead}% more ${objective === 'cost' ? 'budget' : 'sites'}</strong> than the exact solution.</div>`;
  }

  return `
    <section class="panel comparison">
      <div class="section-title">
        <div><h2>Results</h2><p>Select an algorithm to view its plan.</p></div>
        <span class="subtle-chip">${objective === 'cost' ? 'Minimum cost' : 'Minimum sites'}</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Algorithm</th><th>Sites</th><th>Monthly cost</th><th>Runtime</th><th>Status</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${comparison}
      <div class="status-line" role="status" aria-live="polite">${escape(message)}</div>
    </section>
  `;
}

export function selectionStepsView(state: PlannerState): string {
  const { data, results, active, objective, step } = state;
  const result = results[active];
  if (!result) return '';

  const displayedCount = result.selected.slice(0, step).length;
  const description =
    active === 'greedy'
      ? 'Lowest cost per newly covered area at each step.'
      : 'Optimal set when verified; order shown is for display.';
  const progress =
    step !== Infinity ? ` Showing ${displayedCount} of ${result.selected.length} sites.` : '';

  const rows = result.steps
    .map((selection, index) => {
      const site = data.sites[selection.site];
      const costPerArea = selection.cost / Math.max(1, selection.added);
      return `
      <div class="step-item ${index < displayedCount ? 'visible-step' : ''}">
        <span class="step-index">${index + 1}</span>
        <div>
          <strong>${escape(site.name)}</strong>
          <small>${selection.added} new areas / ${money(site.cost)}</small>
        </div>
        <span class="step-cost">${objective === 'cost' ? money(costPerArea) : costPerArea.toFixed(2)}<small> / area</small></span>
      </div>
    `;
    })
    .join('');

  return `
    <section class="panel steps">
      <div class="section-title">
        <div>
          <h2>${active === 'greedy' ? 'Selection steps' : 'Selected sites'}</h2>
          <p>${description}${progress}</p>
        </div>
        <div class="step-controls">
          <button class="secondary" id="next-step" ${step !== Infinity && step >= result.selected.length ? 'disabled' : ''}>${step === Infinity ? 'Replay' : 'Next site'}</button>
          <button class="text-button" id="all-steps">Show all</button>
        </div>
      </div>
      <div class="step-list">${rows}</div>
    </section>
  `;
}
