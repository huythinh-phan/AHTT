/**
 * Circle-method schedule for players 1..n (docs/04 §7): a list of rounds, each a list of pairs.
 * With an odd n, one player rests each round.
 */
export function roundRobin(n: number): [number, number][][] {
  if (!Number.isInteger(n) || n < 2) throw new RangeError(`roundRobin: invalid size ${n}`);
  const BYE = 0;
  let ring = Array.from({ length: n }, (_, i) => i + 1);
  if (n % 2 === 1) ring.push(BYE);

  const rounds: [number, number][][] = [];
  for (let round = 1; round < ring.length; round++) {
    const pairs: [number, number][] = [];
    for (let i = 0; i < ring.length / 2; i++) {
      const a = ring[i]!;
      const b = ring[ring.length - 1 - i]!;
      if (a !== BYE && b !== BYE) pairs.push([a, b]);
    }
    rounds.push(pairs);
    // Keep the first player fixed; move the last one behind it.
    ring = [ring[0]!, ring.at(-1)!, ...ring.slice(1, -1)];
  }
  return rounds;
}
