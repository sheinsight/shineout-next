import { util } from '@sheinx/hooks';
import { produce as immer } from 'immer';
import { deepClone } from './clone';

type ExpandKeys = (string | number)[];
interface Conf {
  advanced?: boolean;
}
export const getFilterTree = <T, K extends (...args: any) => any>(
  treeNodes: T[] | undefined,
  filterFunc: (data: T) => boolean,
  filterExpandKeys: ExpandKeys | undefined,
  keyFunc: K,
  childrenKey = 'children' as keyof T,
  showHitDescendants: boolean,
  firstMatchNode?: (node: T) => void,
  { advanced }: Conf = {},
) =>
  util.getFilterTree<T, K>(
    treeNodes,
    (node) => filterFunc(node),
    filterExpandKeys,
    keyFunc,
    childrenKey,
    showHitDescendants,
    firstMatchNode,
    { advanced },
  );

export const getFlattenTree = util.getFlattenTree;

type FilterDatum<T> = {
  data: T[];
  childrenKey: string;
  getKey: (node: T) => string;
  getDataById: (id: string) => T;
};

export const mergeFilteredTree = (
  filterDatum: FilterDatum<any>,
  rawDatum: FilterDatum<any>,
  tiledId: string[],
) => {
  const filterData = filterDatum.data;
  const { childrenKey } = filterDatum;
  if (tiledId.length === 0) return filterData;
  const recursion = (node: { [x: string]: any }) => {
    const nodeKey = filterDatum.getKey(node);
    if (tiledId.indexOf(nodeKey) >= 0) {
      node[childrenKey] = deepClone(rawDatum.getDataById(nodeKey)[childrenKey] || []);
    } else {
      const item = filterDatum.getDataById(nodeKey);
      if (item && item[childrenKey]) {
        node[childrenKey] = deepClone(item[childrenKey] || []);
      }
    }
    const children = node[childrenKey] || [];
    children.map(recursion);
  };
  return immer(filterData, (draft) => {
    draft.map(recursion);
  });
};
