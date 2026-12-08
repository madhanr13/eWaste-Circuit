import { mapView } from '../../components/map';
import { money } from '../../lib/format';
import { summarizePlan, type PlannerState } from './model';
import { resultsView, selectionStepsView } from './results-view';

function setupView(state: PlannerState): string {
  const { data, source, objective, scale, busy } = state;

  return `
    <aside class="panel settings">
      <div class="panel-heading"><h2>Setup</h2></div>
      <div class="scenario">
        <strong>${source === 'Chennai demonstration' ? 'Central Chennai' : 'Custom dataset'}</strong>
        <small>${data.areas.length} areas / ${data.sites.length} candidate sites</small>
      </div>
      <div class="setting-section">
        <label class="field-label" for="objective">Objective</label>
        <select id="objective">
          <option value="cost" ${objective === 'cost' ? 'selected' : ''}>Minimum cost</option>
          <option value="sites" ${objective === 'sites' ? 'selected' : ''}>Minimum sites</option>
        </select>
      </div>
      <div class="setting-section">
        <div class="label-row">
          <label class="field-label" for="reach">Radius multiplier</label>
          <output for="reach" id="reach-value">${scale.toFixed(2)}×</output>
        </div>
        <input id="reach" type="range" min=".5" max="1.8" step=".05" value="${scale}" aria-describedby="reach-note"/>
        <div class="range-label"><span>0.5×</span><span>1.8×</span></div>
        <p class="hint" id="reach-note">Scales each site's service radius.</p>
      </div>
      <div class="run-controls">
        <button class="primary" id="run">${busy ? 'Cancel' : 'Run comparison'}</button>
        <p class="config-foot">Greedy + exact set cover</p>
      </div>
    </aside>
  `;
}

export function plannerView(state: PlannerState): string {
  const { data, masks, scale, showReach, mapFocus } = state;
  const { result, selected, coveredAreas, kg, totalKg, cost } = summarizePlan(state);
  const coverageDescription = result
    ? `${selected.length} selected sites / ${coveredAreas.length} areas covered`
    : 'Run a comparison to view selected sites.';

  return `
    <div class="workspace">
      ${setupView(state)}
      <section class="panel map-panel">
        <div class="map-header">
          <div><h2>Coverage map</h2><p>${coverageDescription}</p></div>
          <label class="toggle">
            <input id="show-reach" type="checkbox" ${showReach ? 'checked' : ''}/>Show radius
          </label>
        </div>
        <div class="map-canvas">${mapView(data, masks, selected, scale, showReach, mapFocus, Boolean(result))}</div>
        <div class="map-footer">
          <div class="legend">
            <span><i class="legend-covered"></i>Covered area</span>
            <span><i class="legend-unserved">×</i>Uncovered area</span>
            <span><i class="legend-site"></i>Candidate site</span>
            <span><i class="legend-selected"></i>Selected site</span>
          </div>
          <span>${result ? 'Displayed plan' : 'Areas unassessed until run'}</span>
        </div>
      </section>
    </div>
    <div class="metrics">
      <div>
        <span>Coverage</span>
        <strong>${result ? Math.round((coveredAreas.length / data.areas.length) * 100) : '—'}<small>${result ? '%' : ''}</small></strong>
        <p>${coveredAreas.length} / ${data.areas.length} areas</p>
      </div>
      <div>
        <span>Selected sites</span>
        <strong>${result ? selected.length : '—'}<small> / ${data.sites.length}</small></strong>
      </div>
      <div>
        <span>Monthly cost</span>
        <strong>${result ? money(cost) : '—'}</strong>
        <p>INR / collection cycle</p>
      </div>
      <div>
        <span>Covered demand</span>
        <strong>${result ? kg.toLocaleString('en-IN') : '—'}<small> kg</small></strong>
        <p>Of ${totalKg.toLocaleString('en-IN')} kg in dataset</p>
      </div>
    </div>
    ${resultsView(state)}
    ${selectionStepsView(state)}
  `;
}
