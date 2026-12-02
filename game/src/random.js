// Sunny Acres — a tiny seeded random generator so a playthrough
// (and a screenshot staging) can be replayed exactly from one number.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return {
    // Next float in [0, 1).
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    // Whole number in [0, n).
    int(n) {
      return Math.floor(this.next() * n);
    },
    // True with probability p (0..1).
    chance(p) {
      return this.next() < p;
    },
    // One element of an array, uniformly.
    pick(list) {
      return list[this.int(list.length)];
    },
    // A shuffled copy of an array (Fisher-Yates).
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = this.int(i + 1);
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
  };
}

// Pick one entry of a weighted table like [{id, weight}].
export function weightedPick(rng, table) {
  let total = 0;
  for (const entry of table) total += entry.weight;
  let roll = rng.next() * total;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) return entry.id;
  }
  return table[table.length - 1].id;
}
