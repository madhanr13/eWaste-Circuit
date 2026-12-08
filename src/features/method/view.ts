export function methodView(): string {
  return `
    <section class="panel method">
      <div class="section-title">
        <div>
          <h2>How it works</h2>
          <p>Choose collection sites so every demand area has a site within reach.</p>
        </div>
      </div>
      <div class="method-grid">
        <article>
          <span class="method-number">1</span>
          <h3>Calculate coverage</h3>
          <p>Each area is a point. A site covers it when the straight-line distance is within the site's radius.</p>
          <code>distance(area, site) ≤ radius × multiplier</code>
        </article>
        <article>
          <span class="method-number">2</span>
          <h3>Choose sites</h3>
          <p>Greedy picks the best cost per new area. Exact search checks alternatives to find the lowest total cost.</p>
          <code>greedy score = cost ÷ new areas covered</code>
        </article>
        <article>
          <span class="method-number">3</span>
          <h3>Compare results</h3>
          <p>Review coverage, cost, site count, and runtime. Select a result to see its sites on the map.</p>
          <code>goal: cover all areas at minimum cost</code>
        </article>
      </div>
      <div class="method-details">
        <details open>
          <summary>Why set cover?</summary>
          <p>The areas form a universe of elements. Each site's coverage is a subset. Selecting subsets that cover the universe is the set-cover problem. “Minimum sites” assigns every site a cost of 1; “Minimum cost” uses the CSV costs.</p>
        </details>
        <details>
          <summary>Greedy vs. exact</summary>
          <p>Greedy is fast but may choose more expensive sites overall. For feasible positive-cost instances, its approximation factor is at most Hₙ ≤ 1 + ln(n). Exact branch-and-bound proves an optimum only if its search finishes. After four seconds, the best result is returned as time-limited.</p>
        </details>
        <details>
          <summary>Assumptions</summary>
          <p>Distance uses the haversine formula, not roads. Covered demand is potential access, not measured collection. The model excludes capacity, routing, and schedules. Sample quantities and costs are illustrative.</p>
        </details>
      </div>
    </section>
  `;
}
