import { mapView } from '../../components/map';
import { money } from '../../lib/format';
import { summarizePlan, type PlannerState } from './model';
import { resultsView, selectionStepsView } from './results-view';
import { icon } from '../../components/icons';

function setupView(state: PlannerState): string {
  const { data, source, objective, scale, busy } = state;
  const { result, selected, coveredAreas, kg, totalKg, cost } = summarizePlan(state);

  return `
    <aside class="settings">
      <div class="panel-heading">${icon('settings')}<h2>Plan settings</h2></div>
      <div class="scenario">
        ${icon('location')}
        <div><strong>${source === 'Chennai demonstration' ? 'Central Chennai' : 'Custom dataset'}</strong>
        <small>${data.areas.length} areas / ${data.sites.length} sites</small></div>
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
        <button class="primary" id="run">${busy ? '' : icon('play')}${busy ? 'Cancel' : 'Run comparison'}</button>
        <p class="config-foot">Greedy + exact set cover</p>
      </div>
      <section class="plan-summary" aria-label="Current plan summary">
        <h3>Current plan</h3>
        <dl class="metrics">
          <div><dt>Area coverage</dt><dd>${result ? Math.round((coveredAreas.length / data.areas.length) * 100) + '%' : '—'}</dd></div>
          <div><dt>Selected sites</dt><dd>${result ? selected.length : '—'}<small> / ${data.sites.length}</small></dd></div>
          <div><dt>Monthly cost</dt><dd>${result ? money(cost) : '—'}</dd></div>
          <div><dt>Covered demand</dt><dd>${result ? kg.toLocaleString('en-IN') : '—'}<small> kg</small></dd></div>
        </dl>
        <p class="summary-note">${coveredAreas.length} of ${data.areas.length} areas covered<br>${totalKg.toLocaleString('en-IN')} kg total demand</p>
      </section>
    </aside>
  `;
}

export function plannerView(state: PlannerState): string {
  const { data, masks, scale, showReach, mapFocus } = state;
  const { result, selected, coveredAreas } = summarizePlan(state);
  const coverageDescription = result
    ? `${selected.length} selected sites / ${coveredAreas.length} areas covered`
    : 'Run a comparison to view selected sites.';

  return `
    <div class="workspace">
      ${setupView(state)}
      <div class="planning-content">
      <section class="map-panel">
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
    ${resultsView(state)}
      </div>
    </div>
    ${selectionStepsView(state)}
  `;
}
