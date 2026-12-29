import React from 'react';
import { act, cleanup, fireEvent, render, within } from '@testing-library/react';
import { Table, TYPE } from 'shineout';

const data = [
  { id: 1, name: 'Alba', kind: 'a', price: 12 },
  { id: 2, name: 'Birch', kind: 'a', price: 18 },
  { id: 3, name: 'Cedar', kind: 'b', price: 6 },
];
type Item = typeof data[number];
type Column = TYPE.Table.ColumnItem<Item>;
const options = [
  { label: 'First', value: 'a' },
  { label: 'Second', value: 'b' },
];
const name: Column = { title: 'Name', render: 'name' };

function rowNames(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll('tbody tr td:first-child'),
    (cell) => cell.textContent,
  );
}

afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

describe('Table header filters', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  function openFilter(container: HTMLElement) {
    fireEvent.click(container.querySelector('thead button')!);
    // Commit the portal before the delayed input focus runs.
    act(() => {
      jest.advanceTimersByTime(50);
    });
    act(() => {
      jest.advanceTimersByTime(100);
    });
    return document.querySelector<HTMLElement>('.soui-table-filter-container')!;
  }

  it('focuses the search field, commits on Enter, and restores the rows on reset', () => {
    const columns: Column[] = [
      {
        ...name,
        filter: { mode: 'search', onFilter: (term, row) => row.name.includes(term) },
      },
    ];
    const { container } = render(<Table columns={columns} keygen='id' data={data} />);
    const input = openFilter(container).querySelector('input')!;
    expect(document.activeElement).toBe(input);
    fireEvent.change(input, { target: { value: 'Bir' } });
    expect(rowNames(container)).toEqual(['Alba', 'Birch', 'Cedar']);
    fireEvent.keyDown(input, { keyCode: 13, key: 'Enter' });
    fireEvent.keyUp(input, { keyCode: 13, key: 'Enter' });
    expect(rowNames(container)).toEqual(['Birch']);

    const panel = openFilter(container);
    expect(panel.querySelector('input')?.value).toBe('Bir');
    fireEvent.click(panel.querySelector('button[type=reset]')!);
    expect(rowNames(container)).toEqual(['Alba', 'Birch', 'Cedar']);
  });

  it('searches a single-choice filter and applies the choice when clicking outside', () => {
    const columns: Column[] = [
      name,
      {
        title: 'Kind',
        render: 'kind',
        filter: {
          mode: 'select',
          config: { data: options, search: true, renderItem: (option) => 'Kind ' + option.label },
          onFilter: (value, item) => value === item.kind,
        },
      },
    ];
    const { container } = render(<Table columns={columns} keygen='id' data={data} />);
    const panel = openFilter(container);
    const input = panel.querySelector('header input')!;
    fireEvent.change(input, { target: { value: 'Second' } });
    act(() => {
      jest.advanceTimersByTime(400);
    });
    expect(within(panel).queryByText('Kind First')).toBeNull();
    fireEvent.click(within(panel).getByText('Kind Second'));
    expect(rowNames(container)).toEqual(['Alba', 'Birch', 'Cedar']);
    fireEvent.mouseDown(document.body);
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(rowNames(container)).toEqual(['Cedar']);
    fireEvent.click(openFilter(container).querySelector('button[type=reset]')!);
    expect(rowNames(container)).toEqual(['Alba', 'Birch', 'Cedar']);
  });

  it('applies the selected options on confirmation and matches everything after clearing them', () => {
    const columns: Column[] = [
      name,
      {
        title: 'Kind',
        render: 'kind',
        filter: {
          mode: 'select',
          config: { data: options, multiple: true },
          onFilter: (value: string[], item) => value.includes(item.kind),
        },
      },
    ];
    const { container } = render(<Table columns={columns} keygen='id' data={data} />);
    const apply = () => {
      const panel = openFilter(container);
      fireEvent.click(within(panel).getByText('First'));
      fireEvent.click(panel.querySelector('footer button:last-child')!);
    };
    apply();
    expect(rowNames(container)).toEqual(['Alba', 'Birch']);
    apply();
    expect(rowNames(container)).toEqual(['Alba', 'Birch', 'Cedar']);
  });
});

it('cycles a sortable header through both directions and cancel, preserving source order', () => {
  const columns: Column[] = [
    name,
    { key: 'price', render: 'price', title: 'Price', sorter: 'cost' },
  ];
  const cancel = jest.fn();
  const sorter = jest.fn(
    (_field: string, direction: string) => (a: Item, b: Item) =>
      direction === 'asc' ? a.price - b.price : b.price - a.price,
  );
  const { container } = render(
    <Table
      columns={columns}
      keygen='id'
      data={data}
      cellSortable
      onSortCancel={cancel}
      sorter={sorter}
    />,
  );
  const header = container.querySelector('thead th:last-child')!;
  fireEvent.click(header);
  expect(rowNames(container)).toEqual(['Cedar', 'Alba', 'Birch']);
  fireEvent.click(header);
  expect(rowNames(container)).toEqual(['Birch', 'Alba', 'Cedar']);
  fireEvent.click(header);
  expect(rowNames(container)).toEqual(['Alba', 'Birch', 'Cedar']);
  expect(cancel).toHaveBeenCalledWith('desc', 'price', [], 'cost');
  expect(data.map((row) => row.id)).toEqual([1, 2, 3]);
});

it('preserves the other weighted sort rule when a programmatic sort is cancelled', () => {
  const primary = { rule: 'category', weight: 10 };
  const secondary = { rule: 'amount', weight: 1 };
  const columns: Column[] = [
    { ...name, key: 'kind', sorter: primary, defaultOrder: 'asc' },
    { key: 'price', title: 'Price', render: 'price', sorter: secondary },
  ];
  const tableRef = jest.fn();
  const sorter = jest.fn();
  const cancel = jest.fn();
  render(
    <Table
      columns={columns}
      keygen='id'
      data={data}
      sorter={sorter}
      tableRef={tableRef}
      onSortCancel={cancel}
    />,
  );
  const api = tableRef.mock.calls[0][0];
  act(() => api.sortByColumn({ columnKey: 'price', direction: 'desc', columnSorter: secondary }));
  expect(sorter).toHaveBeenLastCalledWith('amount', 'desc', [
    { key: 'price', order: 'desc', weight: 1, manual: true },
    { key: 'kind', order: 'asc', weight: 10, manual: false },
  ]);
  act(() => api.sortByColumn({ columnKey: 'price', direction: null, columnSorter: secondary }));
  expect(cancel).toHaveBeenCalledWith(
    'desc',
    'price',
    [{ key: 'kind', order: 'asc', weight: 10, manual: false }],
    'amount',
  );
});

it.each([false, true])('selects a merged group by its first row only, virtual=%s', (virtual) => {
  const columns: Column[] = [{ type: 'checkbox', rowSpan: (a, b) => a.kind === b.kind }, name];
  const onRowSelect = jest.fn();
  const { container } = render(
    <Table
      columns={columns}
      keygen='id'
      data={data}
      format='id'
      onRowSelect={onRowSelect}
      height={120}
      virtual={virtual}
    />,
  );
  const boxes = container.querySelectorAll('tbody input');
  expect(boxes).toHaveLength(2);
  fireEvent.click(boxes[0]);
  expect(onRowSelect.mock.calls[0][0]).toEqual([1]);
  expect(container.querySelectorAll('tbody .soui-table-row-checked')).toHaveLength(2);
  fireEvent.click(boxes[0]);
  expect(onRowSelect.mock.calls[1][0]).toEqual([]);
  expect(container.querySelectorAll('tbody .soui-table-row-checked')).toHaveLength(0);
});

it('waits for controlled expand keys before showing or removing the requested detail', () => {
  const onClick = jest.fn();
  const columns: Column[] = [
    name,
    { type: 'expand', render: (item) => () => 'Details for ' + item.name, onClick },
  ];
  const list = (keys: number[]) => (
    <Table
      keygen='id'
      data={data}
      columns={columns}
      expandKeys={keys}
      expandIcon={(item, _index, open, _icon, toggle) => (
        <button type='button' onClick={toggle}>
          {open ? 'Hide ' : 'Show '}
          {item.name}
        </button>
      )}
    />
  );
  const { getByText, queryByText, rerender } = render(list([]));
  fireEvent.click(getByText('Show Birch'));
  expect(onClick).toHaveBeenCalledWith(data[1], true);
  expect(queryByText('Details for Birch')).toBeNull();
  rerender(list([2]));
  expect(getByText('Details for Birch')).toBeTruthy();
  fireEvent.click(getByText('Hide Birch'));
  expect(onClick).toHaveBeenLastCalledWith(data[1], false);
  expect(getByText('Details for Birch')).toBeTruthy();
  rerender(list([]));
  expect(queryByText('Details for Birch')).toBeNull();
});

it('disables paging while loading and returns to the first page when the list shrinks', () => {
  const onChange = jest.fn();
  const list = (items: Item[], loading: boolean | React.ReactNode) => (
    <Table
      keygen='id'
      data={items}
      columns={[name]}
      loading={loading}
      pagination={{ pageSize: 2, onChange, layout: ['links'] }}
    />
  );
  const { container, getByText, queryByText, rerender } = render(list(data, true));
  expect(rowNames(container)).toEqual(['Alba', 'Birch']);
  expect(container.querySelector('.soui-table-loading')).toBeTruthy();
  fireEvent.click(getByText('2'));
  expect(onChange).not.toHaveBeenCalled();
  expect(rowNames(container)).toEqual(['Alba', 'Birch']);
  rerender(list(data, false));
  fireEvent.click(getByText('2'));
  expect(onChange.mock.calls[0].slice(0, 2)).toEqual([2, 2]);
  expect(rowNames(container)).toEqual(['Cedar']);
  rerender(list(data, <span>Fetching</span>));
  expect(getByText('Fetching')).toBeTruthy();
  expect(rowNames(container)).toEqual(['Cedar']);
  rerender(list(data.slice(0, 1), false));
  expect(queryByText('Fetching')).toBeNull();
  expect(rowNames(container)).toEqual(['Alba']);
});

it('toggles individual cells with a modifier and clears the remaining selection outside', () => {
  const { container } = render(<Table keygen='id' data={data} columns={[name]} cellSelectable />);
  const cells = container.querySelectorAll('tbody td');
  const selected = () =>
    Array.from(container.querySelectorAll('td[data-soui-table-selection]'), (td) => td.textContent);
  const toggle = (index: number) => {
    const keys = { ctrlKey: true };
    fireEvent.mouseDown(cells[index], keys);
    fireEvent.mouseUp(cells[index], keys);
    fireEvent.click(cells[index], keys);
  };
  toggle(0);
  toggle(1);
  expect(selected()).toEqual(['Alba', 'Birch']);
  toggle(0);
  expect(selected()).toEqual(['Birch']);
  fireEvent.click(document.body);
  expect(selected()).toEqual([]);
  expect(document.body.hasAttribute('data-soui-table-selection')).toBe(false);
});
