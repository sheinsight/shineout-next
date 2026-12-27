import { act, cleanup, renderHook } from '@testing-library/react';
import useTableFilter from '../use-table-filter';
import type { TableColumnItem } from '../use-table.type';

interface Item {
  id: number;
  label: string;
  count: number;
  parts?: Item[];
}

const data: Item[] = [
  {
    id: 1,
    label: 'Set',
    count: 3,
    parts: [
      { id: 2, label: 'Blue', count: 0 },
      { id: 3, label: 'Blue', count: 1 },
      { id: 4, label: 'Gold', count: 0 },
    ],
  },
  { id: 5, label: 'Gold', count: 1 },
];

const label: TableColumnItem<Item> = {
  render: 'label',
  treeColumnsName: 'parts',
  filter: { mode: 'search', onFilter: (term, row) => row.label === term },
};
const count: TableColumnItem<Item> = {
  render: 'count',
  filter: { mode: 'search', onFilter: (value, row) => row.count === value },
};

afterEach(() => {
  cleanup();
});

it('combines filters on a child, keeps the parent path and can reset and reuse both predicates', () => {
  const columns = [label, count];
  const { result } = renderHook(() => useTableFilter({ data, columns, keygen: 'id' }));
  act(() => {
    result.current.onFilterChange('label', 'Blue');
    result.current.onFilterChange('count', 0);
  });
  expect(result.current.filteredData).toEqual([
    { id: 1, label: 'Set', count: 3, parts: [{ id: 2, label: 'Blue', count: 0 }] },
  ]);
  expect(data[0].parts).toHaveLength(3);
  // The exported hook exposes a reset command independently of the Table popover.
  act(() => result.current.onFilterChange('__reset__', undefined));
  expect(result.current.filteredData).toEqual(data);
  act(() => {
    result.current.onFilterChange('label', 'Gold');
    result.current.onFilterChange('count', 1);
  });
  expect(result.current.filteredData).toEqual([{ id: 5, label: 'Gold', count: 1 }]);
});

it('uses replacement records and drops a removed filter without losing the retained one', () => {
  const columns = [label, count];
  const { result, rerender } = renderHook((props) => useTableFilter({ ...props, keygen: 'id' }), {
    initialProps: { data, columns },
  });
  act(() => {
    result.current.onFilterChange('label', 'Blue');
    result.current.onFilterChange('count', 0);
  });
  const replacement = [
    { id: 6, label: 'Blue', count: 1 },
    { id: 7, label: 'Gold', count: 0 },
  ];
  rerender({ data: replacement, columns });
  expect(result.current.filteredData).toEqual([]);
  rerender({ data: replacement, columns: [label] });
  expect(result.current.filteredData).toEqual([{ id: 6, label: 'Blue', count: 1 }]);
  act(() => result.current.onFilterChange('label', undefined));
  expect(result.current.filteredData).toEqual(replacement);
});
