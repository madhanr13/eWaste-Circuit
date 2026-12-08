import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarizePlan, type PlannerState } from '../src/features/planner/model';
import { datasetView } from '../src/features/dataset/view';
import { resultsView } from '../src/features/planner/results-view';
import { mapView } from '../src/components/map';
import { greedy } from '../src/algorithms/set-cover';

function scenario(): PlannerState {
  const masks = [3n, 6n];
  return {
    data: {
      areas: [
        { id: 'A1', name: 'North', lat: 13, lon: 80, kg: 100 },
        { id: 'A2', name: 'Central', lat: 13.01, lon: 80, kg: 200 },
        { id: 'A3', name: 'South', lat: 13.02, lon: 80, kg: 300 },
      ],
      sites: [
        { id: 'S1', name: 'First site', lat: 13, lon: 80, radius: 2, cost: 50 },
        { id: 'S2', name: 'Second site', lat: 13.02, lon: 80, radius: 2, cost: 80 },
      ],
    },
    masks,
    scale: 1,
    objective: 'cost',
    active: 'greedy',
    results: { greedy: greedy({ masks, costs: [50, 80], count: 3 }) },
    busy: false,
    showReach: true,
    source: 'Custom dataset',
    step: Infinity,
    message: '',
    mapFocus: null,
  };
}

test('replay counts overlapping demand once and preserves the full solution', () => {
  const state = scenario();
  const original = structuredClone(state.results.greedy);
  const full = summarizePlan(state);
  assert.equal(full.kg, 600);
  assert.equal(full.cost, 130);
  assert.equal(full.coveredAreas.length, 3);

  state.step = 1;
  const replay = summarizePlan(state);
  assert.deepEqual(replay.selected, [0]);
  assert.equal(replay.kg, 300);
  assert.equal(replay.cost, 50);
  assert.deepEqual(state.results.greedy, original);
});

test('minimum-site results still display actual operating cost', () => {
  const state = scenario();
  state.objective = 'sites';
  state.results.greedy = greedy({ masks: state.masks, costs: [1, 1], count: 3 });

  assert.equal(state.results.greedy.cost, 2);
  assert.equal(summarizePlan(state).cost, 130);
  assert.match(resultsView(state), /₹130/);
});

test('imported names remain escaped in tables and site inspection', () => {
  const state = scenario();
  state.data.sites[0].name = '<img src=x onerror="alert(1)">';
  state.data.areas[0].name = '<script>alert(1)</script>';

  for (const html of [
    datasetView(state.data, '<script>message</script>'),
    mapView(state.data, state.masks, [0], 1, true, 0, true),
  ]) {
    assert.doesNotMatch(html, /<script>|<img src=x/);
    assert.match(html, /&lt;/);
  }
});

test('inspecting a candidate does not alter plan coverage', () => {
  const state = scenario();
  const html = mapView(state.data, state.masks, [0], 1, true, 1, true);

  assert.match(html, /Candidate site/);
  assert.match(html, /South: 300 kg; not covered by plan/);
  assert.match(html, /Second site/);
  assert.match(html, /Areas this site can serve/);
});
