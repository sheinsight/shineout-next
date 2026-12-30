import { renderHook } from '@testing-library/react';
import { useTree } from '..';

describe('useTree selection updates', () => {
  it('does not rescan the selected keys for each node in a virtual tree', () => {
    const data = Array.from({ length: 128 }, (_, id) => ({ id }));
    const { result, rerender } = renderHook(
      (value: number[]) =>
        useTree({ data, value, keygen: 'id', mode: 1, virtual: true, isControlled: false }),
      { initialProps: [127] },
    );

    // Count array reads instead of measuring wall time on CI.
    let reads = 0;
    const selected = new Proxy(
      Array.from({ length: 64 }, (_, i) => i),
      {
        get(target, key, receiver) {
          if (typeof key === 'string' && /^\d+$/.test(key)) reads++;
          return Reflect.get(target, key, receiver);
        },
      },
    );
    rerender(selected);

    expect(result.current.datum.getChecked(0)).toBe(true);
    expect(result.current.datum.getChecked(63)).toBe(true);
    expect(result.current.datum.getChecked(64)).toBe(false);
    expect(result.current.datum.getChecked(127)).toBe(false);
    expect(reads).toBeLessThan(8 * data.length);
  });

  it('rebuilds selection on value and data changes, preserving strict key matching', () => {
    const data = [{ id: 0 }, { id: '0' }, { id: NaN }];
    const { result, rerender } = renderHook(
      ({ data, value }) => useTree({ data, value, keygen: 'id', mode: 4, isControlled: false }),
      { initialProps: { data, value: [0, NaN] as (string | number)[] } },
    );
    expect(result.current.datum.getValue()).toEqual([0]);

    const value = ['0', 'missing'];
    rerender({ data, value });
    expect(result.current.datum.getChecked(0)).toBe(false);
    expect(result.current.datum.getChecked('0')).toBe(true);
    expect(result.current.datum.getValue()).toEqual(['0', 'missing']);

    const update = jest.fn();
    result.current.datum.bindUpdate('0', update);
    rerender({ data: [...data, { id: 'missing' }], value });
    expect(result.current.datum.getChecked('missing')).toBe(true);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('keeps selection order when keys are reordered and cleared', () => {
    const data = [{ id: 1 }, { id: 2 }];
    const { result, rerender } = renderHook(
      (value: number[]) =>
        useTree({ data, value, keygen: 'id', mode: 1, isControlled: false, sortBySelect: true }),
      { initialProps: [2, 1] },
    );
    expect(result.current.datum.getValue()).toEqual([2, 1]);
    rerender([1, 2]);
    expect(result.current.datum.getValue()).toEqual([1, 2]);
    rerender([]);
    expect(result.current.datum.getValue()).toEqual([]);
  });

  it('applies parent selection to descendants and restores partial selection', () => {
    const data = [{ id: 1, children: [{ id: 2 }, { id: 3 }] }];
    const { result, rerender } = renderHook(
      (value: number[]) => useTree({ data, value, keygen: 'id', mode: 3, isControlled: false }),
      { initialProps: [1] },
    );
    expect(result.current.datum.getChecked(2)).toBe(true);
    expect(result.current.datum.getChecked(3)).toBe(true);
    expect(result.current.datum.getValue()).toEqual([1]);

    rerender([3]);
    expect(result.current.datum.getChecked(1)).toBe('indeterminate');
    expect(result.current.datum.getChecked(2)).toBe(false);
    expect(result.current.datum.getValue()).toEqual([3]);
  });
});
