# Circuit — E-waste Collection Planner

Circuit helps choose **where to operate e-waste collection sites**. Given a list
of demand areas and possible collection sites, it selects sites that cover every
area while minimizing either the monthly operating cost or the number of sites.

The project demonstrates **sustainable e-waste collection planning using exact
set cover and a greedy approximation algorithm**. It compares their solutions,
shows coverage on a geographic diagram, and exports the selected sites as CSV.

## The problem in plain language

Suppose a city has 24 neighborhoods that need e-waste collection and 12 possible
collection points. Each point has a service radius and a monthly operating cost.
Opening all 12 may be unnecessary.

Circuit asks: **Which collection points should be opened so that every
neighborhood has a collection point within reach, at the lowest cost?**

This is a set-cover problem:

| Project concept | Set-cover equivalent |
| --- | --- |
| All demand areas | The universe of elements |
| Areas within one site's radius | A subset |
| Opening a collection site | Selecting a subset |
| Covering every area | Covering the universe |
| Monthly site operating cost | Subset weight |

The sustainability goal is to support access to e-waste collection with fewer
duplicated facilities or lower operating costs. The application does **not**
measure actual waste recovered, emissions avoided, or environmental impact.

## What the application does

- Loads demand areas and candidate sites from CSV.
- Computes which areas each site can serve using geographic coordinates.
- Lets users minimize **cost** or **site count**.
- Runs greedy approximation and exact branch-and-bound in a web worker.
- Compares selected sites, monthly cost, runtime, and solution status.
- Shows selected sites, service radii, and covered areas on a schematic map.
- Lets users inspect a site to see its cost, effective radius, and covered-area list.
- Replays greedy choices one at a time.
- Exports the selected plan, dataset tables, and coverage relationships.
- Supports light and dark themes, with a saved browser preference.

The map is a coordinate-based diagram, **not a street map**. Data is processed
locally in the browser; there is no upload service, account system, or backend.

## Run locally

Requires Node.js 22 or later.

```sh
npm install
npm run dev
```

Open the local address printed by Vite, normally `http://localhost:5173`.

```sh
npm test           # Algorithm, CSV validation, and geometry checks
npm run build     # Type-check and create dist/
npm run preview   # Preview the production build
```

Deploy `dist/` to a static host at its domain root. No API keys are required.
Typography uses Google Fonts, with system font fallbacks if unavailable.

## Using the planner

1. Start with the included Chennai sample, or open **Data** to import your CSVs.
2. In **Planner**, choose **Minimum cost** or **Minimum sites**.
3. Adjust **Radius multiplier** if needed. `1.00×` uses each CSV radius as supplied.
4. Click **Run comparison**.
5. Select **Greedy** or **Exact** in the results table to display its plan.
6. Use **Replay** to inspect site additions, or **Export CSV** to save the full
   selected algorithm's plan. Export always includes the full result, even during replay.

The theme button in the header switches light/dark mode. On first visit the
application follows the system preference; a manual choice is saved locally.
Uploaded datasets and solver results are not persisted across page reloads.

### Reading the coverage map

| Symbol | Meaning |
| --- | --- |
| Numbered, filled blue square | Site selected by the displayed algorithm |
| Numbered, outlined square | Candidate site not selected in the displayed plan |
| Green circle | Area covered by at least one displayed selected site |
| Amber circle with a cross | Area not covered by the displayed plan |
| Neutral outlined circle | Area not yet assessed; run the comparison first |
| Shaded boundary | Site service radius |

Click a numbered square, use Enter/Space on a focused marker, or choose an entry
in **Inspect a site**. The details panel shows the site's name, monthly cost,
effective service radius, and areas it can serve. Only that site's radius and
straight-line connections appear while it is inspected. **Show all sites**
returns to the overview.

Inspection does not select a site for the solution or rerun the algorithm.
A candidate site's reachable areas can therefore include areas that the current
plan does not cover. Area colors always describe the displayed plan; the details
list describes the inspected site's potential coverage.

During replay, the map shows only the first displayed selections. An amber area
may become covered in a later step. Connections are explanatory lines, not
collection routes. Labels are omitted where they would overlap; full names are
available in marker tooltips and the site's area list.

## Inputs and dataset

The sample in `public/data/` contains **24 demand areas and 12 hypothetical sites
in central Chennai**. It is a synthetic demonstration benchmark:

- Locality names are real, with approximate representative coordinates.
- Collection sites are hypothetical, not verified operational facilities.
- Quantities and costs are illustrative, not official survey or quotation data.

See [`public/data/README.md`](public/data/README.md) for provenance and assumptions.

### `demand_areas.csv`

```csv
id,name,lat,lon,kg
A01,Anna Nagar West,13.0920,80.2020,210
```

| Column | Meaning |
| --- | --- |
| `id` | Unique area identifier |
| `name` | Area name |
| `lat`, `lon` | WGS84 latitude and longitude |
| `kg` | Estimated available e-waste per monthly collection cycle |

### `collection_sites.csv`

```csv
id,name,lat,lon,radius,cost
S01,Anna Nagar collection point,13.0870,80.2140,2.2,3400
```

| Column | Meaning |
| --- | --- |
| `id` | Unique site identifier |
| `name` | Site name |
| `lat`, `lon` | WGS84 latitude and longitude |
| `radius` | Service radius in kilometers, greater than zero |
| `cost` | Monthly operating cost in INR, greater than zero |

Imports accept up to **500 areas**, **200 sites**, and **1 MB per file**.
Validation checks required fields, numeric values, coordinate ranges, duplicate
IDs, and row lengths. Demand must be nonnegative. Importing a file replaces its
corresponding table; import both files when changing the study area.

### Derived coverage

The haversine formula calculates straight-line distance using an Earth radius
of 6,371 km. Area `i` is covered by site `j` when:

```text
distance(area[i], site[j]) <= site[j].radius × radiusMultiplier
```

Use **Coverage CSV** in the Data tab to export all covered site-area pairs.
Coverage is recalculated when the dataset or radius multiplier changes.

## Algorithms

### Mathematical formulation

Let `n` be the number of demand areas and `m` the number of candidate sites.
Define `a[i,j] = 1` when site `j` can cover area `i`, and `0` otherwise.
The binary decision `x[j]` indicates whether site `j` is selected.

```text
Minimize:  Σ cost[j] × x[j]
Subject to:
           Σ a[i,j] × x[j] ≥ 1     for every demand area i
           x[j] ∈ {0,1}
```

For minimum-site planning, replace every `cost[j]` with `1`. Waste quantities
are displayed as a result metric but do not change the coverage constraints.

### Greedy approximation

At each step, select the site with the smallest:

```text
site cost / number of newly covered areas
```

Repeat until all areas are covered or no site can add coverage. Ties follow CSV
input order. For **Minimum sites**, every site's optimization cost is set to 1;
the interface still reports the actual INR operating cost.

This algorithm is fast, but not always optimal. For a feasible instance with
positive costs, its approximation factor is bounded by the harmonic number
`H_n ≤ 1 + ln(n)`, where `n` is the number of areas.

```text
covered = empty set
while some areas are uncovered:
    calculate new coverage for every candidate site
    choose the smallest cost / new-coverage ratio
    if no site adds coverage: return incomplete
    add the site to the plan
    merge its areas into covered
return plan
```

Every iteration adds at least one area and never needs to choose the same site
again. There are at most `min(n,m)` iterations and `m` site evaluations per
iteration. With `P(n)` representing the bitset/popcount cost, runtime is
`O(m × min(n,m) × P(n))`; the implemented popcount clears one set bit per loop.
JavaScript BigInt operations also depend on operand size.

### Exact branch-and-bound

The exact solver searches alternative site combinations. It uses:

- BigInt bitsets for compact coverage operations.
- A greedy solution as the initial upper bound.
- A cost-per-gain lower bound to prune uncompetitive branches.
- Branching on an uncovered area with few candidate sites.
- A state-cost cache capped at 200,000 entries.

Worst-case runtime is exponential. Search stops after approximately **4 seconds**:

| Status | Meaning |
| --- | --- |
| Optimal | Search finished and proved the minimum objective |
| Approximate | Greedy result; optimality is not claimed |
| Time limit | Best exact-search solution so far, without an optimality proof |
| Incomplete | At least one area is outside all candidate sites' reach |

Both algorithms run in a web worker to keep the interface responsive.
**Cancel** terminates the worker and preserves any completed greedy result.
No partial exact-search result is sent on manual cancellation.

#### How exact search prunes branches

1. Run greedy to establish a feasible incumbent solution. If greedy cannot cover
   all areas, no combination of the available sites can cover them; return incomplete.
2. Track the current coverage mask, accumulated cost, and selected site indices.
3. Stop a branch when its cost already reaches the incumbent cost.
4. Stop repeated coverage states previously reached at an equal or lower cost.
5. Compute the minimum `site cost / newly covered areas` among remaining useful
   sites. Multiply this ratio by the number of uncovered areas to get a lower
   bound on additional cost. If that bound cannot beat the incumbent, prune.
6. Choose an uncovered area with the fewest still-affordable candidate sites.
   Every valid completion must include at least one of those sites, so branch
   over them in increasing cost-per-new-area order.
7. When a cheaper full cover is found, replace the incumbent.

The lower bound is optimistic because it assumes all remaining areas could be
covered at the best available rate without overlap. This makes it safe for
pruning (with a `1e-9` numerical comparison tolerance). Positive site costs also
make it safe to discard a more expensive path to an identical coverage state.
Search remains exponential in the worst case; pruning improves practical
performance rather than providing a polynomial-time guarantee.

## How it works internally

### Data flow

```text
Sample CSV fetch or local file import
    ↓
CSV parsing and validation (lib/csv.ts)
    ↓
Typed Area[] and Site[] (lib/types.ts)
    ↓
Haversine coverage calculation (lib/coverage.ts)
    ↓
One BigInt coverage mask per candidate site
    ↓
Web worker receives masks, objective costs, area count, and time limit
    ├── Greedy result sent immediately after computation
    └── Exact result sent after search finishes or reaches its limit
    ↓
Workspace stores both results (app/main.ts)
    ↓
Active algorithm + replay step → displayed selected-site indices
    ↓
Coverage map, metrics, result table, and CSV export
```

### Coverage masks

Area positions in the imported array define bit positions. Bit `i` is set when
a site covers area `i`. For example, for areas A, B, C, D:

```text
Site 1 covers A and C: 0101
Site 2 covers B and C: 0110
Their combined cover: 0111     (bitwise OR)
Full coverage target: 1111
```

The code uses BigInt rather than 32-bit JavaScript integer masks, so datasets
with more than 32 areas are supported.

```text
newAreas = siteMask & ~coveredMask
coveredMask = coveredMask | siteMask
areaCount = popcount(coveredMask)
fullMask = (1n << BigInt(numberOfAreas)) - 1n
```

Coverage preprocessing performs `n × m` distance checks. Its masks are reused by
both solvers, map inspection, coverage export, and result calculations.

### Worker and UI state

`app/main.ts` owns the dataset, objective, radius multiplier, active result,
replay position, and inspected site. A new solve creates `workers/solver.ts`,
which imports the pure functions in `algorithms/set-cover.ts`.

The browser's structured-clone mechanism transfers BigInt masks to the worker.
Greedy and exact run sequentially there; the worker posts each result separately.
The exact solver builds its own greedy incumbent, so its reported time includes
that initialization. Geometry preprocessing and UI rendering are outside solver
timings.

Changing the dataset, objective, or radius terminates any running worker and
clears outdated results. Switching the active algorithm, inspecting a site,
replaying steps, or changing theme does not recompute the optimization.

### Map rendering

`components/map.ts` converts coordinates into a fitted SVG diagram. Longitude
is scaled by the cosine of the study area's midpoint latitude to reduce local
distortion. This is a local schematic projection; coverage itself is calculated
using the haversine formula, not SVG screen distance.

The union of displayed site masks determines each area's state. Site numbers
are one-based CSV row positions, not the source CSV IDs. Radius shading uses the
effective radius (`CSV radius × multiplier`). Inspection draws connections only
for the chosen site, avoiding an overview filled with crossing lines.

A screen-space bounding-box check avoids overlapping area labels. Site markers
and a dropdown expose the same inspection action for pointer and keyboard users.
Light and dark modes use shared CSS color tokens, including within the SVG.

### Exports

- **Areas CSV / Sites CSV:** The currently loaded input tables.
- **Coverage CSV:** Covered site-area ID pairs and the radius multiplier.
- **Export CSV:** All sites selected by the active algorithm, with actual costs,
  source radius, objective, optimal/incomplete flags, and radius multiplier.

Exports are generated in the browser as Blob downloads. Replay only changes the
displayed subset; it does not truncate the exported plan.

## Understanding the results

- **Coverage:** Percentage and count of areas served by selected sites.
- **Selected sites:** Number of selected candidate sites.
- **Monthly cost:** Sum of actual INR costs for those sites.
- **Covered demand:** Sum of `kg` for covered areas, counted once per area.
- **Runtime:** Computation time for each solver, excluding page rendering.

Demand quantities do not weight site selection: the objective is to cover
**every area**, regardless of its waste quantity. Covered kilograms represent
potential access, not measured waste collection.

At the default radius and minimum-cost objective, the included sample produces:

| Algorithm | Sites | Monthly cost | Area coverage |
| --- | ---: | ---: | ---: |
| Greedy | 9 | ₹27,400 | 100% |
| Exact | 6 | ₹20,800 | 100% |

Runtime varies by device. The exact solution costs ₹6,600 less in this scenario.

## Project structure

```text
src/
  app/
    main.ts                 Application state, worker lifecycle, and event handlers
    layout.ts               Header, navigation, and page shell
  features/
    dataset/
      files.ts              Sample loading, file imports, and CSV exports
      view.ts               Dataset tables and controls
    planner/
      model.ts              Typed planner state and derived display metrics
      view.ts               Setup, coverage panel, and metrics
      results-view.ts       Algorithm comparison and selection replay
    method/view.ts          Algorithm explanation page
  algorithms/set-cover.ts   Greedy and exact solvers
  components/map.ts         SVG geographic coverage diagram
  lib/
    coverage.ts             Geographic distance and coverage masks
    csv.ts                  CSV parsing, validation, and export
    format.ts               HTML escaping and INR formatting
    theme.ts                System and saved theme preferences
    types.ts                Dataset, result, and worker message contracts
  styles/main.css           Responsive layout and light/dark tokens
  workers/solver.ts          Background algorithm execution
public/data/                CSV benchmark and data documentation
tests/algorithms.test.ts    Solver, CSV, and distance tests
tests/planner.test.ts       Replay, display costs, escaping, and map inspection
```

Built with TypeScript and Vite, without a UI framework or mapping dependency.
Algorithm tests compare exact results against exhaustive subset enumeration on
100 deterministic small weighted instances.

### Code organization

The application entry point owns state and handles user actions. Feature views
receive that state as input and return markup; they do not start workers or
read files. `planner/model.ts` computes displayed metrics separately from the
stored solver results so replay cannot change a completed plan.

Dataset I/O is kept in `features/dataset/files.ts`, while the CSV parser and
solvers remain independent of page rendering. Shared formatting and worker
message types live in `lib/`. This keeps changes to one responsibility localized.

Run `npm run format` to apply the project's formatting rules, or
`npm run format:check` to check them without modifying files.

## Scope and limitations

This project is a facility-selection planning model, not a complete collection
operations system. It does not model road travel, traffic, site capacity,
vehicle routes, schedules, licensing, or actual waste processing.

Use verified demand, facility locations, costs, and service assumptions before
making operational decisions. Changing the radius changes the coverage model;
it does not change the costs supplied in the CSV.
