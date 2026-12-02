// Sunny Acres — a tiny seeded random source so a screenshot seed always grows
// the same garden, and a play-test can replay the same weather and pests.
// One job only: deterministic numbers, never game rules.

// Mulberry32: a small fast seeded PRNG. The seed is a 32-bit unsigned number.
export function createRandom(seed) {
  let state = seed >>> 0;

  function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** A whole number from 0 up to (but not including) max. */
    int(max) {
      return Math.floor(next() * max);
    },
    /** A number in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** True with probability p (0..1). */
    chance(p) {
      return next() < p;
    },
    /** One element of the list, picked uniformly. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    /** A shuffled copy of the list (Fisher-Yates). */
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },
  };
}
