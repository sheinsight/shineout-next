import { produce } from '../utils/immer';
import { KeygenResult } from '../common/type';
import { deepClone } from './clone';

// Visit each occurrence, including a subtree shared by different parents.
// Each frame remembers the original sibling count, like Array#map/forEach.
function walkTree<T>(roots: T[], enter: (node: T) => T[] | undefined, leave: (node: T) => void) {
  if (!Array.isArray(roots)) throw new TypeError('Expected an array of nodes');
  const stack: { list: T[]; index: number; end: number; node: T }[] = [];
  const active = new Set<T>();
  let list = roots;
  let index = 0;
  let end = list.length;
  for (;;) {
    if (index >= end) {
      const parent = stack.pop();
      if (!parent) return;
      active.delete(parent.node);
      leave(parent.node);
      ({ list, index, end } = parent);
      continue;
    }
    const current = index++;
    if (!(current in list)) continue;
    const node = list[current];
    const children = enter(node);
    if (!children?.length) continue;
    if (active.has(node)) throw new RangeError('Cyclic tree');
    active.add(node);
    stack.push({ list, index, end, node });
    list = children;
    index = 0;
    end = list.length;
  }
}

export const getFlattenTree = <T>(
  data: T[],
  childrenKey = 'children' as keyof T,
  wide?: boolean,
) => {
  const paths: T[][] = [];
  const path: T[] = [];
  walkTree(
    data,
    (node) => {
      const children = node[childrenKey] as T[] | undefined;
      path.push(node);
      if (wide || !children?.length) paths.push(path.slice());
      if (!children?.length) {
        path.pop();
        return;
      }
      if (!Array.isArray(children)) throw new TypeError('Expected an array of children');
      return children;
    },
    () => path.pop(),
  );
  return paths;
};

export const getFilterTree = <DataItem, K extends (node: DataItem) => KeygenResult>(
  treeNodes: DataItem[] | undefined,
  filterFunc: undefined | void | ((data: DataItem) => boolean),
  filterExpandKeys: KeygenResult[] | undefined,
  keyFunc: K,
  childrenKey = 'children' as keyof DataItem,
  showHitDescendants: boolean,
  firstMatchNode?: (node: DataItem) => void,
  {
    advanced,
  }: {
    advanced?: boolean;
  } = {},
): (DataItem | null)[] => {
  const parents: { result: DataItem[]; match: boolean }[] = [];
  let result: DataItem[] = [];
  const retain = (node: DataItem, match: boolean, children: DataItem[]) => {
    if (!children.length && !match) return;
    const key = keyFunc(node);
    if (children.length && filterExpandKeys) filterExpandKeys.push(key);
    if (!node[childrenKey]) {
      result.push(node);
      return;
    }
    let next = showHitDescendants && match ? node[childrenKey] || [] : children;
    if (advanced && children.length) next = children;
    result.push({ ...node, [childrenKey]: next });
  };

  walkTree(
    treeNodes!,
    (node) => {
      if (!node) return;
      const match = !!(filterFunc && filterFunc(node));
      if (match && firstMatchNode) firstMatchNode(node);
      const children = node[childrenKey] as DataItem[] | undefined;
      if (children && !Array.isArray(children))
        throw new TypeError('Expected an array of children');
      if (children?.length) {
        parents.push({ result, match });
        result = [];
      } else if (match) {
        retain(node, true, []);
      }
      return children;
    },
    (node) => {
      const children = result;
      const parent = parents.pop()!;
      result = parent.result;
      retain(node, parent.match, children);
    },
  );
  return result;
};

type FilterDatum<DataItem> = {
  data: DataItem[];
  childrenKey: any;
  getKey: (node: DataItem) => KeygenResult;
  getDataById: (id: KeygenResult) => DataItem;
};

export const mergeFilteredTree = (
  filterData: any,
  rawDatum: FilterDatum<any>,
  tiledId: KeygenResult[],
) => {
  const { childrenKey } = rawDatum;
  if (tiledId.length === 0) return filterData;
  const recursion = (node: { [x: string]: any }) => {
    const nodeKey = rawDatum.getKey(node);
    if (tiledId.indexOf(nodeKey) >= 0) {
      node[childrenKey] = deepClone(rawDatum.getDataById(nodeKey)[childrenKey] || []);
    }
    const children = node[childrenKey] || [];
    children.map(recursion);
  };
  return produce(filterData, (draft) => {
    draft.map(recursion);
  });
};
