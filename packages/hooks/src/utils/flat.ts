import { isEmpty } from './is';
export type insertObject = {
  [x: string]: any;
};

export function insertPoint(name: string) {
  const reg = /(\[\d+\])/gi;
  return name.replace(reg, (s, m, i) => s.replace(m, i === 0 ? m : `.${m}`));
}

export type Result = {
  [x: string]: any;
};

export function flatten(data: Result, skipArray?: boolean) {
  if (isEmpty(data)) return data;
  const result: Result = {};
  function recurse(cur: any, prop: keyof Result) {
    if (
      Object(cur) !== cur ||
      typeof cur === 'function' ||
      cur instanceof Date ||
      cur instanceof Error ||
      (skipArray && Array.isArray(cur))
    ) {
      if (!(cur === undefined && /\[\d+\]$/.test(prop as string))) {
        result[prop] = cur;
      }
    } else if (Array.isArray(cur)) {
      if (cur.length === 0) {
        result[prop] = [];
      } else {
        for (let i = 0, l = cur.length; i < l; i++) {
          recurse(cur[i], prop ? `${prop}[${i}]` : `[${i}]`);
        }
      }
    } else {
      let empty = true;
      if (typeof cur === 'object') {
        // eslint-disable-next-line
        for (const p in cur) {
          empty = false;
          recurse(cur[p as keyof typeof cur], prop ? `${prop}.${p}` : p);
        }

        if (empty) {
          result[prop] = {};
        }
      }
    }
  }
  recurse(data, '');
  return result;
}

// Collect destinations before deleting any keys. A lexical sort moves row 9
// across row 10 in the wrong order and can overwrite a value before it is read.
function shiftRows(obj: Result, name: string, index: number, step: 1 | -1, moved: Result = {}) {
  const prefix = name + '[';
  const remove: string[] = [];
  let rows: unknown[] | undefined;
  Object.keys(obj).forEach((key) => {
    if (step < 0 && key === name) {
      const value = obj[key];
      if (Array.isArray(value)) rows = value;
      return;
    }
    if (!key.startsWith(prefix)) return;
    const match = /^(0|[1-9]\d*)\](?=$|[.[])/.exec(key.slice(prefix.length));
    if (!match) return;
    const row = Number(match[1]);
    if (row < index || !Number.isSafeInteger(row)) return;
    if (!Number.isSafeInteger(row + step)) throw new RangeError('Invalid row index');
    if (step > 0 || row !== index) {
      const rest = key.slice(prefix.length + match[0].length);
      moved[prefix + (row + step) + ']' + rest] = obj[key];
    }
    remove.push(key);
  });
  // Check ordinary property restrictions before mutating either representation.
  const stale = remove.filter((key) => !(key in moved));
  const extensible = Object.isExtensible(obj);
  if (
    stale.some((key) => !Object.getOwnPropertyDescriptor(obj, key)?.configurable) ||
    Object.keys(moved).some((key) => {
      const prop = Object.getOwnPropertyDescriptor(obj, key);
      if (prop) return !prop.writable;
      if (!extensible) return true;
      let parent = Object.getPrototypeOf(obj);
      while (parent && key in parent) {
        const inherited = Object.getOwnPropertyDescriptor(parent, key);
        if (inherited) return !inherited.writable;
        parent = Object.getPrototypeOf(parent);
      }
      return false;
    })
  )
    throw new TypeError('Cannot shift read-only rows');
  rows?.splice(index, 1);
  stale.forEach((key) => delete obj[key]);
  Object.assign(obj, moved);
}

export function insertValue(obj: insertObject, name: string, index: number, value: any) {
  const newValue = flatten({ [`${name}[${index}]`]: value });
  Object.keys(newValue).forEach((k) => {
    if (newValue[k] === undefined) delete newValue[k];
  });
  shiftRows(obj, name, index, 1, newValue);
}

export type SpliceValue = {
  [x: string]: any;
};

export function spliceValue(obj: SpliceValue, name: keyof SpliceValue & string, index: number) {
  shiftRows(obj, name, index, -1);
}
