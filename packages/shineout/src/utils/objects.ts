import { util } from '@sheinx/hooks';
import { isObject } from './is';
type ObjectType = { [x: string]: any };

interface deepOptions {
  clone?: boolean;
  forceSet?: boolean;
  strictMode?: boolean;
  defaultValue?: any;
  skipUndefined?: boolean;
  removeUndefined?: boolean;
}

export function filterProps<T extends ObjectType>(
  obj: T,
  props: (keyof T)[] | ((prop: any) => boolean) = [],
) {
  if (!isObject(obj)) return obj;

  const keys = typeof props === 'function' ? Object.keys(obj).filter((k) => props(obj[k])) : props;
  const newObj: Partial<T> = {};

  keys.forEach((k) => {
    const key = k as keyof T;
    newObj[key] = obj[key];
  });

  return newObj;
}

export const objectValues = util.objectValues;
export const deepMerge: (
  target: ObjectType | undefined,
  source: ObjectType,
  options?: deepOptions,
) => ObjectType = util.deepMerge;
export const pathGenerator = util.pathGenerator;
// Keep the existing public options type. The shared setter uses a subset.
export const deepSet: (
  target: ObjectType,
  path: string,
  value: any,
  options?: deepOptions,
) => ObjectType = util.deepSet;
export const deepGet: (target: ObjectType, path: string, options?: deepOptions) => unknown =
  util.deepGet;
export const deepRemove = util.deepRemove;
export const deepHas = util.deepHas;
export const entries = util.entries;
