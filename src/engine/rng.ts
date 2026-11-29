// Toda aleatoriedade do motor passa por Rng (mulberry32, estado uint32).
export interface Rng {
  float(): number;
  int(min: number, max: number): number;
  uniform(min: number, max: number): number;
  chance(p: number): boolean;
  state(): number;
}

function build(nextFloat: () => number, state: () => number): Rng {
  return {
    float: nextFloat,
    int: (min, max) => min + Math.floor(nextFloat() * (max - min + 1)),
    uniform: (min, max) => min + nextFloat() * (max - min),
    chance: (p) => nextFloat() < p,
    state,
  };
}

export function rngFrom(seed: number): Rng {
  let s = seed >>> 0;
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return build(next, () => s);
}

// Único lugar com fonte não determinística; o motor não o usa.
export function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

// Só para testes.
export function fixedRng(values: number[]): Rng {
  let i = 0;
  return build(() => values[i++ % values.length], () => 0);
}
