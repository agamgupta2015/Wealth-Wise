import { HorizonRisk, PortfolioMix } from "@/types";

/**
 * In-house Monte Carlo risk engine.
 *
 * Answers the question a first-time investor actually asks, "how much can I lose, and for
 * how long?", by simulating thousands of possible futures for a mix of assets and reading
 * the answer off the distribution. Runs fully locally: no model API is involved.
 *
 * The return and volatility figures below are stated planning assumptions, NOT a fit to
 * historical market data. Assets are simulated independently (no correlation model).
 */
export const ASSET_ASSUMPTIONS = {
  equity: { label: "Diversified equity index fund", expectedReturnPct: 12, volatilityPct: 18 },
  debt: { label: "Liquid / short-duration debt fund", expectedReturnPct: 6.8, volatilityPct: 1.2 },
  gold: { label: "Gold", expectedReturnPct: 8, volatilityPct: 14 },
  fd: { label: "Bank fixed deposit", expectedReturnPct: 7, volatilityPct: 0 },
} as const;

export type AssetKey = keyof typeof ASSET_ASSUMPTIONS;

const ASSET_KEYS: AssetKey[] = ["equity", "debt", "gold", "fd"];
export const DEFAULT_HORIZONS = [1, 3, 5, 7, 10];
export const DEFAULT_PATHS = 2000;
const DEFAULT_SEED = 20260;

/** Small seeded PRNG so the same inputs always give the same answer. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNormal(rand: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const v = spare;
      spare = null;
      return v;
    }
    let u = 0;
    while (u === 0) u = rand();
    const v = rand();
    const mag = Math.sqrt(-2 * Math.log(u));
    spare = mag * Math.sin(2 * Math.PI * v);
    return mag * Math.cos(2 * Math.PI * v);
  };
}

function percentile(sorted: Float64Array, p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
  return sorted[idx];
}

export function normalizeMix(mix: Partial<PortfolioMix>): PortfolioMix {
  const raw = {
    equity: Math.max(0, mix.equity ?? 0),
    debt: Math.max(0, mix.debt ?? 0),
    gold: Math.max(0, mix.gold ?? 0),
    fd: Math.max(0, mix.fd ?? 0),
  };
  const total = raw.equity + raw.debt + raw.gold + raw.fd;
  if (total <= 0) return { equity: 0, debt: 0, gold: 0, fd: 1 };
  return {
    equity: raw.equity / total,
    debt: raw.debt / total,
    gold: raw.gold / total,
    fd: raw.fd / total,
  };
}

export interface SimulationInput {
  amount: number;
  monthlySip?: number;
  mix: Partial<PortfolioMix>;
  horizons?: number[];
  paths?: number;
  seed?: number;
}

/**
 * Simulates `paths` futures month by month (geometric Brownian motion per asset, portfolio
 * rebalanced monthly) and summarises the outcome at each horizon.
 */
export function simulatePortfolio(input: SimulationInput): HorizonRisk[] {
  const amount = Math.max(0, input.amount);
  const sip = Math.max(0, input.monthlySip ?? 0);
  const mix = normalizeMix(input.mix);
  const horizons = [...(input.horizons ?? DEFAULT_HORIZONS)].sort((a, b) => a - b);
  const paths = Math.min(10000, Math.max(200, Math.round(input.paths ?? DEFAULT_PATHS)));
  const maxMonths = Math.round(horizons[horizons.length - 1] * 12);
  const normal = makeNormal(mulberry32(input.seed ?? DEFAULT_SEED));

  // Monthly log-return drift and volatility for each asset.
  const drift: Record<AssetKey, number> = { equity: 0, debt: 0, gold: 0, fd: 0 };
  const vol: Record<AssetKey, number> = { equity: 0, debt: 0, gold: 0, fd: 0 };
  for (const key of ASSET_KEYS) {
    const mean = ASSET_ASSUMPTIONS[key].expectedReturnPct / 100;
    const sigma = ASSET_ASSUMPTIONS[key].volatilityPct / 100;
    drift[key] = (Math.log(1 + mean) - (sigma * sigma) / 2) / 12;
    vol[key] = sigma / Math.sqrt(12);
  }

  const endValues = horizons.map(() => new Float64Array(paths));
  const worstDips = horizons.map(() => new Float64Array(paths));
  const horizonMonths = horizons.map((y) => Math.round(y * 12));

  for (let p = 0; p < paths; p++) {
    let value = amount;
    let invested = amount;
    let worstDip = 0;
    let h = 0;
    for (let m = 1; m <= maxMonths; m++) {
      let growth = 0;
      for (const key of ASSET_KEYS) {
        const w = mix[key];
        if (w === 0) continue;
        const shock = vol[key] > 0 ? vol[key] * normal() : 0;
        growth += w * Math.exp(drift[key] + shock);
      }
      value *= growth;
      const dip = invested - value;
      if (dip > worstDip) worstDip = dip;
      if (sip > 0 && m < maxMonths) {
        value += sip;
        invested += sip;
      }
      while (h < horizons.length && horizonMonths[h] === m) {
        endValues[h][p] = value;
        worstDips[h][p] = worstDip;
        h++;
      }
    }
  }

  const fdMonthly = Math.pow(1 + ASSET_ASSUMPTIONS.fd.expectedReturnPct / 100, 1 / 12);

  return horizons.map((years, i) => {
    const months = horizonMonths[i];
    let fdValue = amount;
    let invested = amount;
    for (let m = 1; m <= months; m++) {
      fdValue *= fdMonthly;
      if (sip > 0 && m < months) {
        fdValue += sip;
        invested += sip;
      }
    }

    const ends = endValues[i];
    let losses = 0;
    let beatFd = 0;
    for (let p = 0; p < paths; p++) {
      if (ends[p] < invested) losses++;
      if (ends[p] > fdValue) beatFd++;
    }
    const sortedEnds = Float64Array.from(ends).sort();
    const sortedDips = Float64Array.from(worstDips[i]).sort();

    return {
      years,
      invested: Math.round(invested),
      lossChancePct: Number(((losses / paths) * 100).toFixed(1)),
      beatFdChancePct: Number(((beatFd / paths) * 100).toFixed(1)),
      badCase: Math.round(percentile(sortedEnds, 5)),
      typical: Math.round(percentile(sortedEnds, 50)),
      goodCase: Math.round(percentile(sortedEnds, 95)),
      fdValue: Math.round(fdValue),
      badCaseDipInr: Math.round(percentile(sortedDips, 95)),
    };
  });
}

export interface SleepWellResult {
  equityPct: number;
  debtPct: number;
  badCaseDipInr: number;
  curve: Array<{ equityPct: number; badCaseDipInr: number }>;
}

/**
 * Risk budgeting from the user's own comfort limit: finds the highest equity share whose
 * bad-case (1-in-20) temporary fall during the first year stays inside the amount the user
 * says they can watch drop without panicking.
 */
export function solveSleepWellMix(params: {
  amount: number;
  sleepWellInr: number;
  maxEquityPct?: number;
  paths?: number;
}): SleepWellResult {
  const amount = Math.max(0, params.amount);
  const limit = Math.max(0, params.sleepWellInr);
  const maxEquity = Math.min(100, Math.max(0, params.maxEquityPct ?? 80));

  const curve: SleepWellResult["curve"] = [];
  let chosen = { equityPct: 0, badCaseDipInr: 0 };

  for (let equityPct = 0; equityPct <= maxEquity; equityPct += 5) {
    const [oneYear] = simulatePortfolio({
      amount,
      mix: { equity: equityPct, debt: 100 - equityPct },
      horizons: [1],
      paths: params.paths ?? DEFAULT_PATHS,
    });
    curve.push({ equityPct, badCaseDipInr: oneYear.badCaseDipInr });
    if (equityPct === 0) chosen = { equityPct, badCaseDipInr: oneYear.badCaseDipInr };
    if (oneYear.badCaseDipInr <= limit) chosen = { equityPct, badCaseDipInr: oneYear.badCaseDipInr };
  }

  return {
    equityPct: chosen.equityPct,
    debtPct: 100 - chosen.equityPct,
    badCaseDipInr: chosen.badCaseDipInr,
    curve,
  };
}

export function riskAssumptionNotes(paths = DEFAULT_PATHS): string[] {
  return [
    `${paths.toLocaleString("en-IN")} simulated futures per scenario, stepped month by month.`,
    ...ASSET_KEYS.map(
      (k) =>
        `${ASSET_ASSUMPTIONS[k].label}: ${ASSET_ASSUMPTIONS[k].expectedReturnPct}% expected yearly return, ${ASSET_ASSUMPTIONS[k].volatilityPct}% yearly swing.`
    ),
    "These are planning assumptions, not a fit to past market data, and assets are simulated independently.",
    '"Bad case" means the worst 1 in 20 simulated futures; real markets can do worse than any model.',
  ];
}
