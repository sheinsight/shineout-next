import { util } from '@sheinx/hooks';
import { utils } from 'shineout';

type Item = { id: number; nodes?: Item[] };

function chain() {
  let root: Item = { id: 10000 };
  for (let id = 9999; id > 0; id--) root = { id, nodes: [root] };
  return [root];
}

it('emits only the complete leaf path on a long branch', () => {
  const paths = utils.tree.getFlattenTree(chain(), 'nodes');
  expect(paths).toHaveLength(1);
  expect(paths[0]).toHaveLength(10000);
  expect(paths[0][0].id).toBe(1);
  expect(paths[0][4999].id).toBe(5000);
  expect(paths[0][9999].id).toBe(10000);
});

it('returns independent paths in pre-order, including repeated branches and sparse siblings', () => {
  const shared: Item = { id: 2, nodes: [{ id: 3 }] };
  const forest: Item[] = [{ id: 1, nodes: [shared] }];
  forest[2] = { id: 4, nodes: [shared] };
  const paths = utils.tree.getFlattenTree(forest, 'nodes', true);
  expect(paths.map((path) => path.map((item) => item.id))).toEqual([
    [1],
    [1, 2],
    [1, 2, 3],
    [4],
    [4, 2],
    [4, 2, 3],
  ]);
  expect(paths[4][1]).toBe(shared);
  paths[1].pop();
  expect(paths[2]).toHaveLength(3);
});

it('filters deep data and expands ancestors in post-order', () => {
  const keys: number[] = [];
  const roots = utils.tree.getFilterTree(
    chain(),
    (item) => item.id === 10000,
    keys,
    (item: Item) => item.id,
    'nodes',
    false,
  );
  expect(roots).toHaveLength(1);
  expect(roots[0]?.id).toBe(1);
  expect(keys).toHaveLength(9999);
  expect(keys[0]).toBe(9999);
  expect(keys[9998]).toBe(1);
  let cursor = roots[0];
  while (cursor?.nodes) cursor = cursor.nodes[0];
  expect(cursor?.id).toBe(10000);
});

it('calls predicates before descendants and key callbacks when retaining a node', () => {
  const log: string[] = [];
  const keys: number[] = [];
  const leaf = { id: 3 };
  const siblings = [leaf, { id: 4 }];
  const root: Item = {
    id: 1,
    nodes: [
      { id: 2, nodes: siblings },
      { id: 5, nodes: [] },
    ],
  };
  const result = util.getFilterTree(
    [root],
    (item) => {
      log.push('visit' + item.id);
      return item.id === 2 || item.id === 3 || item.id === 5;
    },
    keys,
    (item) => {
      log.push('key' + item.id);
      return item.id;
    },
    'nodes',
    true,
    (item) => log.push('hit' + item.id),
    { advanced: true },
  );
  expect(log).toEqual([
    'visit1',
    'visit2',
    'hit2',
    'visit3',
    'hit3',
    'key3',
    'visit4',
    'key2',
    'visit5',
    'hit5',
    'key5',
    'key1',
  ]);
  expect(keys).toEqual([2, 1]);
  expect(result).toEqual([
    {
      id: 1,
      nodes: [
        { id: 2, nodes: [{ id: 3 }] },
        { id: 5, nodes: [] },
      ],
    },
  ]);
  expect(result[0]?.nodes?.[0].nodes?.[0]).toBe(leaf);
  expect(result[0]?.nodes?.[1]).not.toBe(root.nodes?.[1]);
  expect(siblings).toHaveLength(2);
  const full = utils.tree.getFilterTree(
    [root],
    (item) => item.id === 2,
    undefined,
    (item: Item) => item.id,
    'nodes',
    true,
  );
  expect(full[0]?.nodes?.[0].nodes).toBe(siblings);
});

it('keeps the hooks predicate optional and ignores holes and late additions', () => {
  const data: Item[] = [{ id: 1 }];
  data[2] = { id: 3 };
  const key = (item: Item) => item.id;
  expect(util.getFilterTree(data, undefined, undefined, key, 'nodes', false)).toEqual([]);
  const result = utils.tree.getFilterTree(
    data,
    (item) => {
      if (item.id === 1) data.push({ id: 4 });
      return true;
    },
    undefined,
    key,
    'nodes',
    false,
  );
  expect(result).toEqual([{ id: 1 }, { id: 3 }]);
});

it('rejects cycles on the current path without excluding shared siblings', () => {
  let reads = 0;
  const cycle: Item = {
    id: 1,
    get nodes(): Item[] {
      if (++reads > 5) throw new Error('cycle was not detected');
      return [cycle];
    },
  };
  expect(() => utils.tree.getFlattenTree([cycle], 'nodes')).toThrow(RangeError);
  const filter = (data: Item[]) =>
    utils.tree.getFilterTree(
      data,
      () => true,
      undefined,
      (node: Item) => node.id,
      'nodes',
      false,
    );
  reads = 0;
  expect(() => filter([cycle])).toThrow(RangeError);
  const shared: Item = { id: 8, nodes: [{ id: 9 }] };
  expect(filter([shared, shared])).toEqual([
    { id: 8, nodes: [{ id: 9 }] },
    { id: 8, nodes: [{ id: 9 }] },
  ]);
});

it('fails on malformed children before asking for a key', () => {
  const key = jest.fn(() => 1);
  const nodes = [{ nodes: true }];
  expect(() => utils.tree.getFilterTree(nodes, () => true, [], key, 'nodes', false)).toThrow(
    TypeError,
  );
  expect(key).not.toHaveBeenCalled();
});
