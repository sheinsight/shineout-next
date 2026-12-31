import { utils } from 'shineout';

type Item = { id: string; items?: Item[] };
const tree: Item[] = [
  { id: 'red', items: [{ id: 'red-1' }, { id: 'blue' }] },
  { id: 'green', items: [{ id: 'red-2' }] },
  { id: 'gray' },
];
const key = (node: Item) => node.id;
const match = (node: Item) => node.id.startsWith('red');

it('retains parents of matching leaves and only expands branches that have matches', () => {
  const expanded: string[] = [];
  const hit = jest.fn();
  const filtered = utils.tree.getFilterTree(tree, match, expanded, key, 'items', false, hit);
  expect(filtered).toEqual([
    { id: 'red', items: [{ id: 'red-1' }] },
    { id: 'green', items: [{ id: 'red-2' }] },
  ]);
  expect(expanded).toEqual(['red', 'green']);
  expect(hit.mock.calls.map(([item]) => item.id)).toEqual(['red', 'red-1', 'red-2']);
  expect(tree[0].items).toHaveLength(2);
});

it('distinguishes matching parents from explicitly matched descendants', () => {
  const all = utils.tree.getFilterTree(tree, match, undefined, key, 'items', true);
  const hits = utils.tree.getFilterTree(tree, match, undefined, key, 'items', true, undefined, {
    advanced: true,
  });
  expect(all[0]?.items).toEqual([{ id: 'red-1' }, { id: 'blue' }]);
  expect(hits[0]?.items).toEqual([{ id: 'red-1' }]);
  expect(utils.tree.getFlattenTree(tree, 'items').map((path) => path.map(key))).toEqual([
    ['red', 'red-1'],
    ['red', 'blue'],
    ['green', 'red-2'],
    ['gray'],
  ]);
  expect(utils.tree.getFlattenTree(tree, 'items', true).map((path) => path.map(key))).toEqual([
    ['red'],
    ['red', 'red-1'],
    ['red', 'blue'],
    ['green'],
    ['green', 'red-2'],
    ['gray'],
  ]);
});

it('restores only expanded search results and leaves the original filtered tree untouched', () => {
  const filtered: Item[] = [
    { id: 'red', items: [{ id: 'red-1' }] },
    { id: 'green', items: [] },
  ];
  const source = (data: Item[]) => ({
    data,
    childrenKey: 'items',
    getKey: key,
    getDataById: (id: string) => data.find((item) => item.id === id),
  });
  expect(utils.tree.mergeFilteredTree(source(filtered), source(tree), [])).toBe(filtered);
  const result = utils.tree.mergeFilteredTree(source(filtered), source(tree), ['red']);
  expect(result).toEqual([
    { id: 'red', items: [{ id: 'red-1' }, { id: 'blue' }] },
    { id: 'green', items: [] },
  ]);
  expect(filtered[0].items).toEqual([{ id: 'red-1' }]);
});
