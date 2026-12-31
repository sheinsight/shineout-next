type Keys = string | string[];
type Options = { skip?: Keys; deep?: Keys };
type Compare = (a: unknown, b: unknown) => boolean;

const is = Object.is;
const { hasOwnProperty } = Object.prototype;

// The public APIs have historically checked the option before reading its
// value. Both reads can be observable when an option is an accessor.
function getOption(options: Options | undefined, key: keyof Options) {
  if (options === undefined || !options[key]) return;
  const value = options[key];
  return Array.isArray(value) ? value : [value];
}

// Internal comparisons only need skip. The two public utilities supply their
// own deep comparator, which keeps its dependency out of shallow-only callers.
export function compareProps(a: any, b?: any, options?: Pick<Options, 'skip'>): boolean;
export function compareProps(a: any, b: any, options: Options, compare: Compare): boolean;
export function compareProps(a: any, b?: any, options?: Options, compare?: Compare) {
  if (is(a, b)) return true;
  if (typeof a !== 'object' || !a || typeof b !== 'object' || !b) return false;

  const keys = Object.keys(a);
  const count = Object.keys(b).length;
  const skip = getOption(options, 'skip');
  const deep = getOption(options, 'deep');
  if (keys.length !== count) return false;

  // Check ordinary props before deep props, in the caller's specified order.
  if (deep) keys.sort((x, y) => deep.indexOf(x) - deep.indexOf(y));

  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (skip?.includes(key)) continue;
    if (hasOwnProperty.call(b, key) && is(a[key], b[key])) continue;
    if (a[key] instanceof Error && b[key] instanceof Error) {
      if (a[key].message !== b[key].message) return false;
    } else if (!compare || !deep?.includes(key) || !compare(a[key], b[key])) {
      return false;
    }
  }
  return true;
}

const emptyValues: readonly unknown[] = [false, 0, '', null, undefined, NaN];

export function bothEmpty(a: unknown, b: unknown) {
  return emptyValues.includes(a) && emptyValues.includes(b);
}

export function compareRangeValue(a: unknown, b: unknown) {
  return bothEmpty(a, b) || compareProps(a, b);
}
