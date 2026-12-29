import { renderHook } from '@testing-library/react-hooks';
import { useListSelectMultiple } from '.';

interface Row {
  id: number;
  children?: Row[];
  locked?: boolean;
}

const match = (value: number, row: Row) => row.id === value;

function select(data: Row[], value: number[], prediction?: typeof match) {
  const onChange = jest.fn();
  const { result } = renderHook(() =>
    useListSelectMultiple<Row, number[]>({
      data,
      value,
      onChange,
      format: 'id',
      disabled: (row) => !!row.locked,
      prediction,
    }),
  );
  return { datum: result.current, onChange };
}

test.each([false, true])(
  'preserves locked and unrelated values when removing a subtree (custom match %s)',
  (custom) => {
    const branch = { id: 1, children: [{ id: 2, locked: true, children: [{ id: 3 }] }] };
    const { datum, onChange } = select(
      [branch, { id: 4 }],
      [1, 2, 3, 4, 5, 3],
      custom ? match : undefined,
    );
    datum.remove(branch, { childrenKey: 'children' });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith([2, 4, 5], branch, false);
  },
);

test('visits the tree once when matching many selected values', () => {
  let reads = 0;
  const data = [
    {
      id: 1,
      get children() {
        reads++;
        return [{ id: 2 }];
      },
    },
  ];
  const { datum, onChange } = select(data, [0, 1, 2, 3, 4, 5, 6, 7, 8], match);
  datum.remove(data, { childrenKey: 'children' });
  expect(onChange).toHaveBeenCalledWith([0, 3, 4, 5, 6, 7, 8], data, false);
  expect(reads).toBe(1);
});

test('keeps depth-first order, including descendants of a locked row', () => {
  const rows = [
    { id: 1, children: [{ id: 2, locked: true, children: [{ id: 3 }] }, { id: 4 }] },
    { id: 5 },
  ];
  const { datum, onChange } = select(rows, [0]);
  datum.add(rows, { childrenKey: 'children' });
  expect(onChange).toHaveBeenCalledWith([0, 1, 3, 4, 5], rows, true);
  datum.add(rows, { unshift: true });
  expect(onChange).toHaveBeenLastCalledWith([1, 5, 0], rows, true);
});

test('handles a wide subtree without spreading its children into arguments', () => {
  const data = [{ id: 0, children: Array.from({ length: 150000 }, (_, i) => ({ id: i + 1 })) }];
  const { datum, onChange } = select(data, [150000, 150001]);
  datum.remove(data, { childrenKey: 'children' });
  expect(onChange.mock.calls[0][0]).toEqual([150001]);
  const found = datum.getDataByValues([1, 150000], { childrenKey: 'children' });
  expect(found).toEqual([{ id: 1 }, { id: 150000 }]);
});

test('remote selections can be removed by their exact value without passing a placeholder to prediction', () => {
  const prediction = jest.fn(match);
  const { datum, onChange } = select([], [1, 2, 1], prediction);
  datum.remove({ IS_NOT_MATCHED_VALUE: true, value: 1 });
  expect(onChange.mock.calls[0][0]).toEqual([2]);
  expect(prediction).not.toHaveBeenCalled();
});

test('matches by id across pages when the formatted value is an object', () => {
  const selected = [{ id: 1 }, { id: 2 }];
  const onChange = jest.fn();
  const first = { id: 1, label: 'First' };
  const second = { id: 2, label: 'Second' };
  const { result, rerender } = renderHook(
    (data: typeof first[]) =>
      useListSelectMultiple<typeof first, Row[]>({
        data,
        value: selected,
        onChange,
        keepCache: true,
        format: (row) => ({ id: row.id }),
        prediction: (value, row) => value.id === row.id,
      }),
    { initialProps: [first] },
  );
  expect(result.current.getDataByValues([{ id: 1 }])).toEqual([{ id: 1, label: 'First' }]);
  rerender([second]);
  const items = result.current.getDataByValues(selected);
  expect(items).toEqual([
    { id: 1, label: 'First' },
    { id: 2, label: 'Second' },
  ]);
  result.current.remove(items[0]);
  expect(onChange.mock.calls[0][0]).toEqual([{ id: 2 }]);
  expect(selected).toEqual([{ id: 1 }, { id: 2 }]);
});
