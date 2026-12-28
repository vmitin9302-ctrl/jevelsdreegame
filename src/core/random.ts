export function next(seed: number) {
  let n = seed | 0 || 0x6d2b79f5
  n ^= n << 13
  n ^= n >>> 17
  return (n ^ (n << 5)) >>> 0
}
