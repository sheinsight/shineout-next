import { isArray, isDate, isMap, isSet, isRegexp, isMergeable, isError } from './is';

export const fastClone = <U>(obj: U) => JSON.parse(JSON.stringify(obj)) as U;

// The hooks and public utilities use different prefixes for the same warning.
export function createClone(prefix: string) {
  const cloneObject = (source: { [x: string]: any }, error = false) => {
    let target = Object.create(Object.getPrototypeOf(source));
    /* File or Response (non-serializable data) will throw error */
    try {
      // eslint-disable-next-line guard-for-in
      for (const key in target) {
        // eslint-disable-next-line no-self-assign
        target[key] = target[key];
      }
    } catch (e) {
      console.error(prefix + 'should not pass non-serializable data', source);
      console.error(e);
      target = {};
    }
    const keys = Object.keys(source);
    if (error) keys.unshift('message');
    keys.forEach((k) => {
      // eslint-disable-next-line
      target[k] = deepClone(source[k]);
    });
    return target;
  };

  const shallowClone = (val: any) => {
    if (!val) return val;
    if (isDate(val)) return new Date(val);
    if (isMap(val)) return new Map(val);
    if (isSet(val)) return new Set(val);
    if (isRegexp(val)) return new RegExp(val);
    if (isError(val)) return cloneObject(val, true);
    return val;
  };

  const deepClone = (source: any): any => {
    if (isArray(source)) return Array.from(source, deepClone);
    if (isMergeable(source)) return cloneObject(source);
    return shallowClone(source);
  };

  return { shallowClone, deepClone };
}
export const { shallowClone, deepClone } = /* @__PURE__ */ createClone('');
