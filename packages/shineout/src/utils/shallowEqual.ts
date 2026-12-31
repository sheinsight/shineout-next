import { util } from '@sheinx/hooks';
// @ts-ignore
import deepEqual from 'deep-eql';

interface Column {
  group?: any;
  width?: number | string;
}

export function compareColumns(columns1?: Column[], columns2?: Column[]) {
  return util.compareColumns(columns1, columns2);
}

export default function (objA: any, objB?: any, options = {}) {
  return util.compareProps(objA, objB, options, deepEqual);
}
