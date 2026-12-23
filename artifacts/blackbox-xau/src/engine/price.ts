import { BASE_VOL, SPIKE_DRIFT, SPIKE_VOL, START_PRICE } from "./constants";

/** mulberry32: tiny seeded PRNG so a run is reproducible from its seed. */
export function nextRandom(seed: number): [number, number] {
  let t = (seed + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [r, (seed + 0x6d2b79f5) | 0];
}

/** Approximate standard normal using the sum of uniforms (Irwin-Hall). */
function gaussian(seed: number): [number, number] {
  let s = seed;
  let sum = 0;
  for (let i = 0; i < 6; i++) {
    const [r, n] = nextRandom(s);
    sum += r;
    s = n;
  }
  return [(sum - 3) / Math.sqrt(0.5), s];
}

export interface PriceStep {
  price: number;
  rng: number;
}

/**
 * Next mid price: random walk with weak mean reversion toward the start price.
 * During a news spike, volatility jumps and a directional drift is applied,
 * decaying over the spike window.
 */
export function nextPrice(
  price: number,
  rng: number,
  spikeTicksLeft: number,
  spikeDir: 1 | -1,
  spikeTotal: number,
): PriceStep {
  const [z, s] = gaussian(rng);
  const reversion = (START_PRICE - price) * 0.002;
  let delta = z * BASE_VOL + reversion;
  if (spikeTicksLeft > 0) {
    const decay = spikeTicksLeft / spikeTotal;
    delta = z * SPIKE_VOL * (0.5 + decay) + spikeDir * SPIKE_DRIFT * decay * 1.4;
  }
  return { price: Math.round((price + delta) * 100) / 100, rng: s };
}
