import type { Dataset, Result } from '../../lib/types';

export type Algorithm = 'greedy' | 'exact';
export type Objective = 'cost' | 'sites';

export interface PlannerState {
  data: Dataset;
  masks: bigint[];
  scale: number;
  objective: Objective;
  active: Algorithm;
  results: Partial<Record<Algorithm, Result>>;
  busy: boolean;
  showReach: boolean;
  source: string;
  step: number;
  message: string;
  mapFocus: number | null;
}

/** Replay affects displayed coverage, never the stored result or exported plan. */
export function summarizePlan(state: PlannerState) {
  const { data, masks, results, active, step } = state;
  const result = results[active];
  const selected = result ? result.selected.slice(0, step) : [];
  const covered = selected.reduce((mask, index) => mask | masks[index], 0n);
  const coveredAreas = data.areas.filter((_, index) => Boolean(covered & (1n << BigInt(index))));

  return {
    result,
    selected,
    coveredAreas,
    kg: coveredAreas.reduce((total, area) => total + area.kg, 0),
    totalKg: data.areas.reduce((total, area) => total + area.kg, 0),
    cost: selected.reduce((total, index) => total + data.sites[index].cost, 0),
  };
}
