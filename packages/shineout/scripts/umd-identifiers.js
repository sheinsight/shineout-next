// Terser skips reserved words and names that would shadow live bindings.
const letters = 'etnroaisclupdfhmgyvbkwxzjq';
const single = letters + letters.toUpperCase() + '$_';
const leading = letters.slice(0, 18);
const suffix = single + '0123456789';
const pairCount = leading.length * suffix.length;
const common = letters.slice(0, 10);

module.exports = {
  singleCount: single.length,
  get(index) {
    if (index < single.length) return single[index];
    const offset = index - single.length;
    if (offset < pairCount) {
      return leading[offset % leading.length] + suffix[Math.floor(offset / leading.length)];
    }

    // Repeating short prefixes improves gzip for the many module-level
    // bindings, including theme variables. Keep all 64 suffix characters.
    const long = offset - pairCount;
    let name =
      common[long % common.length] + common[Math.floor(long / common.length) % common.length];
    let rest = Math.floor(long / (common.length * common.length));
    // Enumerate nonempty suffixes by length, without repeating a shorter name.
    do {
      name += suffix[rest % suffix.length];
      rest = Math.floor(rest / suffix.length) - 1;
    } while (rest >= 0);
    return name;
  },
};
