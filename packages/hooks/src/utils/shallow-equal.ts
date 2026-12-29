import deepEqual from 'react-fast-compare';
import { compareProps, bothEmpty } from './compare-props';

interface Column {
  group?: any;
  width?: number | string;
}
export function compareColumns(columns1?: Column[], columns2?: Column[]) {
  if (!columns1 || !columns2) return true;
  if (columns1.length !== columns2.length) return false;
  const simpleCompare = columns1.every(
    (c, i) =>
      c.width === columns2[i].width || (Number.isNaN(c.width) && Number.isNaN(columns2[i].width)),
  );
  if (!simpleCompare) return false;
  const complexCompare = columns1.every((c, i) => {
    if (Array.isArray(c.group) && Array.isArray(columns2[i].group))
      return c.group.every((d, index) => d === columns2[i].group[index]);
    return c.group === columns2[i].group;
  });
  return complexCompare;
}

export function shallowEqual(objA: any, objB?: any, options = {}) {
  return compareProps(objA, objB, options, deepEqual);
}

export function shallowEqualExceptFalsely(objA: any, objB?: any, options = {}) {
  return bothEmpty(objA, objB) || shallowEqual(objA, objB, options);
}

export default shallowEqual;
