/** Mulberry32: signed 32-bit Zobrist keys or a uniform fraction for move sampling. */
export function prng32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  };
}

export function mulberry32(seed: number) {
  const next = prng32(seed);
  return () => (next() >>> 0) / 4294967296;
}
