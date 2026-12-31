// Estimate the change in DEFLATE cost if one character in a name changes.
// Use the gzip window but bound the search for matches at build time. We
// only need a ranking here. Zopfli still compresses the final script.
const windowSize = 32768;

// Index pairs of bytes. A three-byte match crossing the changed character
// always has two unchanged neighbors, adjacent or separated by one byte.
function pairs(bytes, gap, head, prev) {
  head.fill(-1);
  for (let i = 0; i + gap < bytes.length; i++) {
    const pair = bytes[i] * 256 + bytes[i + gap];
    prev[i] = head[pair];
    head[pair] = i;
  }
}

function costs(bytes, prev, literal, model) {
  const n = bytes.length;
  const { prefix, suffix, step, first, second, maxLength, chain, stride, distance, length } = model;
  prefix.fill(Infinity);
  first.fill(0);
  second.fill(0);
  prefix[0] = 0;

  // Keep the nearest two sources of each match. If we change an earlier
  // byte, the second source tells us what a later match would cost.
  for (let i = 0; i < n; i++) {
    if (prefix[i] + literal[bytes[i]] < prefix[i + 1]) {
      prefix[i + 1] = prefix[i] + literal[bytes[i]];
      step[i + 1] = 1;
    }
    const end = Math.min(n - i, maxLength);
    const lower = Math.max(0, i - windowSize);
    let longest = 2,
      backup = 2,
      count = 0;
    for (let j = prev[i]; j >= lower && count++ < chain && backup < end; j = prev[j]) {
      if (bytes[j + backup] !== bytes[i + backup]) continue;
      let size = 2;
      while (size < end && bytes[j + size] === bytes[i + size]) size++;
      while (backup < Math.min(longest, size)) second[i * stride + ++backup] = i - j;
      while (longest < size) {
        first[i * stride + ++longest] = i - j;
        const bits = prefix[i] + length[longest] + distance[i - j];
        if (bits < prefix[i + longest]) {
          prefix[i + longest] = bits;
          step[i + longest] = longest;
        }
      }
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    suffix[i] = literal[bytes[i]] + suffix[i + 1];
    for (let k = 3; k <= maxLength; k++) {
      const offset = first[i * stride + k];
      if (!offset) break;
      suffix[i] = Math.min(suffix[i], length[k] + distance[offset] + suffix[i + k]);
    }
  }
}

// For each selected match, charge its source for the cheapest alternative
// that still covers the affected byte, including a literal.
function reuseCost(bytes, slots, literal, model) {
  const { first, second, prefix, suffix, step, maxLength, stride, distance, length } = model;
  const penalty = model.penalty.fill(0);
  for (let end = bytes.length; end > 0; end -= step[end]) {
    const start = end - step[end];
    if (step[end] === 1) continue;
    const old = first[start * stride + step[end]];
    for (let pos = start; pos < end; pos++) {
      // A source and a copy of the same identifier byte change together.
      if (slots[pos - old] < 0 || slots[pos - old] === slots[pos]) continue;
      let best = prefix[pos] + literal[bytes[pos]] + suffix[pos + 1];
      for (let i = Math.max(0, pos - maxLength + 1); i <= pos; i++) {
        for (let k = Math.max(3, pos - i + 1); k <= maxLength; k++) {
          const key = i * stride + k;
          if (!first[key]) break;
          const offset = first[key] === old ? second[key] : first[key];
          if (offset)
            best = Math.min(best, prefix[i] + distance[offset] + length[k] + suffix[i + k]);
        }
      }
      penalty[pos - old] += best - prefix[bytes.length];
    }
  }
  return penalty;
}

module.exports = function nameCosts(bytes, slots, alphabet, short = slots, options = {}) {
  // DEFLATE block boundaries and symbol frequencies are unknown until
  // compression. Use two estimates for the costs of literals and matches.
  const { maxLength = 20, chain = 180, forward = 0, reuse = 0.85, near = false } = options;
  // Each selected match length must fit in the Uint8Array of steps.
  if (!Number.isInteger(maxLength) || maxLength < 3 || maxLength > 255)
    throw new RangeError('Expected a match length between 3 and 255');
  const stride = maxLength + 1;
  const distance = Float64Array.from({ length: windowSize + 1 }, (_, i) =>
    near ? 3 + 0.95 * Math.log2(Math.max(i, 24)) : 3.3 + 0.81 * Math.log2(i || 1),
  );
  const length = Float64Array.from({ length: stride }, (_, i) =>
    i < 3 ? 0 : near ? 3 + Math.log2(i - 2) : 3.55 + 1.4 * Math.log2(i - 2),
  );
  const n = bytes.length;
  const literal = new Float64Array(256);
  for (const byte of bytes) literal[byte]++;
  for (let i = 0; i < literal.length; i++) {
    const bits = Math.log2(n / (literal[i] + 1));
    literal[i] = near ? 0.6 * bits + 3.3 : 0.64 * bits + 3.55;
  }

  // Share the large tables across scoring passes. Every entry read by
  // a pass is either reset or overwritten for the current spelling.
  const model = {
    stride,
    maxLength,
    chain,
    distance,
    length,
    prefix: new Float64Array(n + 1),
    suffix: new Float64Array(n + 1),
    step: new Uint8Array(n + 1),
    first: new Uint16Array(n * stride),
    second: new Uint16Array(n * stride),
    penalty: new Float64Array(n),
  };
  const head = new Int32Array(65536);
  const prev = new Int32Array(n).fill(-1);
  const skip = new Int32Array(n).fill(-1);
  let credit;
  return function score(savings, swaps) {
    pairs(bytes, 1, head, prev);
    pairs(bytes, 2, head, skip);
    costs(bytes, prev, literal, model);
    const { prefix, suffix } = model;
    const penalty = swaps && reuseCost(bytes, slots, literal, model);
    const active = swaps ? slots : short;
    const best = new Float64Array(256);
    if (forward) {
      if (!credit || credit.length !== savings.length) credit = new Float32Array(savings.length);
      else credit.fill(0);
    }
    savings.fill(0);
    for (let p = 2; p < n - 2; p++) {
      if (active[p] < 0) continue;
      const scope = options.singleScopes?.[active[p]];
      const limit = prefix[n] - prefix[p] - suffix[p + 1];

      // The new character may still be copied from another occurrence
      // of this binding. Price that alternative once for all candidates.
      let retained = -Infinity;
      for (let i = Math.max(0, p - maxLength + 1); i <= p; i++) {
        for (let k = Math.max(3, p - i + 1); k <= maxLength; k++) {
          const key = i * stride + k;
          let offset = model.first[key];
          if (!offset) break;
          if (slots[p - offset] !== slots[p]) offset = model.second[key];
          if (!offset || slots[p - offset] !== slots[p]) continue;
          const gain = prefix[n] - prefix[i] - distance[offset] - length[k] - suffix[i + k];
          retained = Math.max(retained, gain);
        }
      }
      for (const c of alphabet) best[c] = Math.max(retained, limit - literal[c]);

      // Match on the preceding pair, the two surrounding bytes or the
      // following pair. Extend in both directions without crossing p.
      for (let after = 0; after <= 2; after++) {
        const index = after === 1 ? skip : prev;
        const shift = [2, 1, -1][after];
        let count = 0;
        for (
          let q = index[p - shift] + shift;
          q >= 2 && p - q <= windowSize && count++ < chain;
          q = index[q - shift] + shift
        ) {
          const c = bytes[q];
          if (c === bytes[p]) continue;
          // Distinct single-letter names in one scope cannot become
          // identical. Swapping them preserves the mismatch.
          if (scope && options.singleScopes[slots[q]] === scope) continue;
          if (
            after &&
            bytes[p - 1] === bytes[q - 1] &&
            (after === 2 || bytes[p - 2] === bytes[q - 2])
          )
            continue;
          let left = 2 - after,
            right = after;
          while (left < maxLength - 1 && left < q && bytes[p - left - 1] === bytes[q - left - 1])
            left++;
          while (
            right < maxLength - 1 &&
            p + right + 1 < n &&
            bytes[p + right + 1] === bytes[q + right + 1]
          )
            right++;
          let benefit = 0;
          const available = prefix[n] - distance[p - q];
          for (let a = 0; a <= left && a < p - q; a++) {
            const last = Math.min(maxLength - 1 - a, right, p - q - 1);
            for (let b = Math.max(0, 2 - a); b <= last; b++) {
              const gain = available - prefix[p - a] - length[a + 1 + b] - suffix[p + b + 1];
              if (gain > best[c]) best[c] = gain;
              if (gain > benefit) benefit = gain;
            }
          }
          // Changing the earlier local instead could enable the same
          // match. Count only its best use to avoid adding overlaps.
          if (credit && benefit > 0 && slots[q] >= 0) {
            const key = slots[q] * 128 + bytes[p];
            if (benefit > credit[key]) credit[key] = benefit;
          }
        }
      }
      const loss = penalty ? penalty[p] * reuse : 0;
      for (const c of alphabet) if (c !== bytes[p]) savings[active[p] * 128 + c] += best[c] - loss;
    }
    if (credit) {
      for (let i = 0; i < savings.length; i++) savings[i] += forward * credit[i];
    }
  };
};
