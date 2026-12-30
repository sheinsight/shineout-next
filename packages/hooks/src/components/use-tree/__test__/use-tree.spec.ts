import { renderHook, act } from '@testing-library/react';
import { useTree } from '..';
import { devUseWarning } from '../../../utils';

interface TreeNodeData {
  id: string | number;
  children?: TreeNodeData[];
  disabled?: boolean;
}

describe('useTree comprehensive tests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('selection modes and value回填', () => {
    const nestedData: TreeNodeData[] = [
      {
        id: '1',
        children: [
          {
            id: '1-1',
            children: [{ id: '1-1-1' }, { id: '1-1-2' }],
          },
          { id: '1-2' },
        ],
      },
      { id: '2' },
    ];

    it('mode 0 returns full checked ancestors and children, and corrects partial parent value on data update', async () => {
      jest.useFakeTimers();
      try {
        const { result, rerender } = renderHook(
          ({ data, value }: { data: TreeNodeData[]; value: (string | number)[] }) =>
            useTree({ data, value, keygen: 'id', mode: 0, isControlled: false }),
          { initialProps: { data: nestedData, value: ['1', '1-2'] } },
        );

        // On initial mount, mode 0 force-checks descendants of '1'; updateInnerCheckStatus only runs on subsequent data changes
        act(() => {
          jest.runAllTimers();
        });
        expect(result.current.datum.getChecked('1')).toBe(true);
        expect(result.current.datum.getChecked('1-1')).toBe(true);
        expect(result.current.datum.getChecked('1-2')).toBe(true);

        // Unchecking a child updates parent to indeterminate and returns only checked leaves
        act(() => {
          result.current.datum.set('1-1', 0);
        });
        expect(result.current.datum.getChecked('1')).toBe('indeterminate');
        expect(result.current.datum.getChecked('1-1')).toBe(false);
        expect(result.current.datum.getChecked('1-2')).toBe(true);
        expect(result.current.datum.getValue()).toEqual(['1-2']);

        // Selecting all children checks ancestors in mode 0
        act(() => {
          result.current.datum.set('1-1', 1);
        });
        expect(result.current.datum.getChecked('1')).toBe(true);
        expect(result.current.datum.getValue()).toEqual(
          expect.arrayContaining(['1', '1-1', '1-1-1', '1-1-2', '1-2']),
        );

        // Updating data while value has ['1', '1-2'] (missing '1-1') triggers updateInnerCheckStatus via setTimeout
        const nextData = [
          {
            id: '1',
            children: [{ id: '1-1' }, { id: '1-2' }],
          },
        ];
        rerender({ data: nextData, value: ['1', '1-2'] });
        act(() => {
          jest.runAllTimers();
        });
        expect(result.current.datum.getChecked('1')).toBe('indeterminate');
        expect(result.current.datum.getChecked('1-1')).toBe(false);
        expect(result.current.datum.getChecked('1-2')).toBe(true);
      } finally {
        jest.useRealTimers();
      }
    });

    it('mode 1 returns selected leaves and indeterminate/checked parents', () => {
      const { result } = renderHook(
        (value: string[]) => useTree({ data: nestedData, value, keygen: 'id', mode: 1, isControlled: false }),
        { initialProps: ['1-1-1'] },
      );

      expect(result.current.datum.getChecked('1-1-1')).toBe(true);
      expect(result.current.datum.getChecked('1-1')).toBe('indeterminate');
      expect(result.current.datum.getChecked('1')).toBe('indeterminate');
      // mode 1 includes checked >= 1 (both checked and indeterminate ancestors)
      expect(result.current.datum.getValue()).toEqual(
        expect.arrayContaining(['1-1-1', '1-1', '1']),
      );

      act(() => {
        result.current.datum.set('1-1-2', 1);
      });
      expect(result.current.datum.getChecked('1-1')).toBe(true);
      expect(result.current.datum.getValue()).toEqual(
        expect.arrayContaining(['1-1', '1-1-1', '1-1-2']),
      );
    });

    it('mode 2 returns only leaf nodes', () => {
      const { result, rerender } = renderHook(
        (value: string[]) => useTree({ data: nestedData, value, keygen: 'id', mode: 2, isControlled: false }),
        { initialProps: ['1-1'] },
      );

      expect(result.current.datum.getChecked('1-1-1')).toBe(true);
      expect(result.current.datum.getChecked('1-1-2')).toBe(true);
      expect(result.current.datum.getValue()).toEqual(expect.arrayContaining(['1-1-1', '1-1-2']));
      expect(result.current.datum.getValue()).not.toContain('1-1');

      rerender(['1']);
      expect(result.current.datum.getValue()).toEqual(
        expect.arrayContaining(['1-1-1', '1-1-2', '1-2']),
      );
      expect(result.current.datum.getValue()).not.toContain('1');
    });

    it('mode 3 returns highest fully checked nodes and supports numeric id 0', () => {
      const numericData: TreeNodeData[] = [
        { id: 0, children: [{ id: 1 }, { id: 2 }] },
      ];
      const { result, rerender } = renderHook(
        (value: number[]) => useTree({ data: numericData, value, keygen: 'id', mode: 3, isControlled: false }),
        { initialProps: [1, 2] },
      );

      expect(result.current.datum.getChecked(0)).toBe(true);
      expect(result.current.datum.getValue()).toEqual([0]);

      rerender([2]);
      expect(result.current.datum.getChecked(0)).toBe('indeterminate');
      expect(result.current.datum.getValue()).toEqual([2]);
    });

    it('mode 4 keeps selection strictly independent of parent/child relation', () => {
      const { result, rerender } = renderHook(
        (value: (string | number)[]) =>
          useTree({ data: nestedData, value, keygen: 'id', mode: 4, isControlled: false }),
        { initialProps: ['1'] },
      );

      expect(result.current.datum.getChecked('1')).toBe(true);
      expect(result.current.datum.getChecked('1-1')).toBe(false);
      expect(result.current.datum.getChecked('1-1-1')).toBe(false);
      expect(result.current.datum.getValue()).toEqual(['1']);

      act(() => {
        result.current.datum.set('1-1', 1);
      });
      expect(result.current.datum.getValue()).toEqual(expect.arrayContaining(['1', '1-1']));

      rerender(['1-1-1']);
      expect(result.current.datum.getChecked('1')).toBe(false);
      expect(result.current.datum.getChecked('1-1')).toBe(false);
      expect(result.current.datum.getChecked('1-1-1')).toBe(true);
    });

    it('handles strict key matching (0 vs "0" vs NaN) and unmatched values', () => {
      const data: TreeNodeData[] = [{ id: 0 }, { id: '0' }, { id: NaN }];
      const { result, rerender } = renderHook(
        ({ data, value }: { data: TreeNodeData[]; value: (string | number)[] }) =>
          useTree({ data, value, keygen: 'id', mode: 4, unmatch: true, isControlled: false }),
        { initialProps: { data, value: [0, NaN, 'missing'] as (string | number)[] } },
      );

      expect(result.current.datum.getChecked(0)).toBe(true);
      expect(result.current.datum.getChecked('0')).toBe(false);
      expect(result.current.datum.getChecked(NaN)).toBe(false);
      expect(result.current.datum.getValue()).toEqual(expect.arrayContaining([0, 'missing']));
      expect(result.current.datum.getValue()).not.toContain('0');

      const missingData = result.current.datum.getDataById('missing');
      expect(result.current.datum.isUnMatched(missingData)).toBe(true);
      expect(result.current.datum.getDataByValues(['0', 'missing'])).toHaveLength(2);
      expect(result.current.datum.getDataByValues('0')).toEqual({ id: '0' });

      // Toggling an unmatched value removes it from unmatchedValueMap
      act(() => {
        result.current.datum.set('missing', 0);
      });
      expect(result.current.datum.getValue()).not.toContain('missing');
      act(() => {
        result.current.datum.set('missing', 1);
      });
      expect(result.current.datum.getValue()).toContain('missing');

      rerender({ data: [...data, { id: 'missing' }], value: ['0', 'missing'] });
      expect(result.current.datum.getChecked(0)).toBe(false);
      expect(result.current.datum.getChecked('0')).toBe(true);
      expect(result.current.datum.getChecked('missing')).toBe(true);
      expect(result.current.datum.isUnMatched(result.current.datum.getDataById('missing'))).toBe(false);
    });

    it('handles non-array and falsy values via toArray', () => {
      const data: TreeNodeData[] = [{ id: 'a' }, { id: 'b' }];
      const { result, rerender } = renderHook(
        (value: any) => useTree({ data, value, keygen: 'id', mode: 1, isControlled: false }),
        { initialProps: 'a' as any },
      );

      expect(result.current.datum.getChecked('a')).toBe(true);
      expect(result.current.datum.getValue()).toEqual(['a']);

      rerender(undefined);
      expect(result.current.datum.getChecked('a')).toBe(false);
      expect(result.current.datum.getValue()).toEqual([]);
    });

    it('isolates cachedValue from external mutation of getValue()', () => {
      const data: TreeNodeData[] = [{ id: 'a' }, { id: 'b' }];
      const { result, rerender } = renderHook(
        (value: string[]) => useTree({ data, value, keygen: 'id', mode: 1, isControlled: false }),
        { initialProps: ['a', 'b'] },
      );

      const snapshot = result.current.datum.getValue();
      snapshot.pop(); // mutate returned array
      rerender(['a']);
      expect(result.current.datum.getChecked('a')).toBe(true);
      expect(result.current.datum.getChecked('b')).toBe(false);
    });

    it('preserves sortBySelect order across interactive selection, deselection, reorder, and clear', () => {
      const data: TreeNodeData[] = [{ id: 1 }, { id: 2 }, { id: 3 }];
      const { result, rerender } = renderHook(
        (value: number[]) =>
          useTree({ data, value, keygen: 'id', mode: 1, isControlled: false, sortBySelect: true }),
        { initialProps: [3, 1] },
      );

      expect(result.current.datum.getValue()).toEqual([3, 1]);

      act(() => {
        result.current.datum.set(2, 1);
      });
      expect(result.current.datum.getValue()).toEqual([3, 1, 2]);

      act(() => {
        result.current.datum.set(1, 0);
      });
      expect(result.current.datum.getValue()).toEqual([3, 2]);

      rerender([2, 3]);
      expect(result.current.datum.getValue()).toEqual([2, 3]);

      rerender([]);
      expect(result.current.datum.getValue()).toEqual([]);
    });
  });

  describe('keygen, duplicate keys, disabled, and node callbacks', () => {
    it('supports index fallback keygen and warns on duplicate keys', () => {
      const warnSpy = jest.spyOn(devUseWarning, 'error').mockImplementation(() => {});
      const dupData: TreeNodeData[] = [{ id: 'dup' }, { id: 'dup' }];

      const { result } = renderHook(() =>
        useTree({ data: dupData, keygen: 'id', mode: 1, isControlled: false }),
      );
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('dup'));
      expect(result.current.datum.getKey({ id: 'x' }, 'p', 2)).toBe('x');

      const { result: fallbackRes } = renderHook(() =>
        useTree({ data: [{ id: 'a', children: [{ id: 'b' }] }], keygen: false as any, mode: 1, isControlled: false }),
      );
      expect(fallbackRes.current.datum.getKey({ id: 'b' }, '0', 1)).toBe('0,1');
      expect(fallbackRes.current.datum.getKey({ id: 'a' }, '', 0)).toBe('0');
    });

    it('supports optional disabled object with isRealtime', () => {
      let dynamicDisabled = false;
      const data: TreeNodeData[] = [{ id: 'a' }, { id: 'b' }];

      const { result } = renderHook(() =>
        useTree({
          data,
          keygen: 'id',
          mode: 1,
          isControlled: false,
          disabled: {
            disabled: (item) => item.id === 'a' && dynamicDisabled,
            isRealtime: true,
          },
        }),
      );

      expect(result.current.datum.isDisabled('a')).toBe(false);
      dynamicDisabled = true;
      expect(result.current.datum.isDisabled('a')).toBe(true);
      expect(result.current.datum.isDisabled('missing')).toBe(false);
    });

    it('invokes bindUpdate / unBindUpdate listeners on setValueMap and keeps valueMap synced on data replace', () => {
      const data: TreeNodeData[] = [{ id: '1' }, { id: '2' }];
      const { result, rerender } = renderHook(
        ({ data, value }: { data: TreeNodeData[]; value: string[] }) =>
          useTree({ data, value, keygen: 'id', mode: 1, isControlled: false }),
        { initialProps: { data, value: ['1'] } },
      );

      const listener = jest.fn();
      act(() => {
        result.current.datum.bindUpdate('1', listener);
        result.current.datum.set('1', 0);
      });
      expect(listener).toHaveBeenCalledTimes(1);

      act(() => {
        result.current.datum.unBindUpdate('1');
        result.current.datum.set('1', 1);
      });
      expect(listener).toHaveBeenCalledTimes(1);

      // Re-bind and replace data while keeping value reference
      const keptValue = ['1'];
      rerender({ data, value: keptValue });
      const dataListener = jest.fn();
      act(() => {
        result.current.datum.bindUpdate('1', dataListener);
      });
      rerender({ data: [{ id: '1' }, { id: '3' }], value: keptValue });
      expect(result.current.datum.getChecked('1')).toBe(true);
      expect(dataListener).toHaveBeenCalled();
    });

    it('handles undefined data passed to setData', () => {
      const { result } = renderHook(() =>
        useTree({ data: [{ id: '1' }], keygen: 'id', mode: 1, isControlled: false }),
      );
      act(() => {
        result.current.datum.setData(undefined);
      });
      expect(result.current.datum.getFlatData()).toEqual([]);
    });

    it('updates expanded state on data change when defaultExpandAll is true', () => {
      const initialData: TreeNodeData[] = [{ id: '1', children: [{ id: '1-1' }] }];
      const nextData: TreeNodeData[] = [
        { id: '1', children: [{ id: '1-1' }] },
        { id: '2', children: [{ id: '2-1' }] },
      ];
      const onExpand = jest.fn();
      const { result, rerender } = renderHook(
        ({ data }) =>
          useTree({ data, keygen: 'id', defaultExpandAll: true, isControlled: false, onExpand }),
        { initialProps: { data: initialData } },
      );

      rerender({ data: nextData });
      expect(onExpand).toHaveBeenCalledWith(['1', '2']);
      expect(result.current.expanded).toEqual(['1', '2']);
    });

    it('syncs expanded prop changes on data update when defaultExpandAll is false', () => {
      const initialData: TreeNodeData[] = [{ id: '1', children: [{ id: '1-1' }] }];
      const nextData: TreeNodeData[] = [
        { id: '1', children: [{ id: '1-1' }] },
        { id: '2', children: [{ id: '2-1' }] },
      ];
      const onExpand = jest.fn();
      const { result, rerender } = renderHook(
        ({ data, defaultExpanded }: { data: TreeNodeData[]; defaultExpanded: string[] }) =>
          useTree({ data, keygen: 'id', defaultExpanded, isControlled: false, onExpand }),
        { initialProps: { data: initialData, defaultExpanded: ['1'] } },
      );

      const nodeUpdate = jest.fn((action: string) => {
        if (action === 'get') return { hasTriggered: false };
        return undefined;
      });
      act(() => {
        result.current.datum.bindNode('2', nodeUpdate, { id: '2', children: [{ id: '2-1' }] });
      });
      rerender({ data: nextData, defaultExpanded: ['2'] });
      expect(onExpand).toHaveBeenCalledWith(['2']);
      expect(nodeUpdate).toHaveBeenCalledWith('expanded', true);
    });
  });

  describe('virtual tree flat data operations', () => {
    const virtualData: TreeNodeData[] = [
      {
        id: '1',
        children: [
          { id: '1-1', children: [{ id: '1-1-1' }] },
          { id: '1-2' },
        ],
      },
      { id: '2' },
    ];

    it('initializes flat data with defaultExpandAll and expanded', () => {
      const { result: allRes } = renderHook(() =>
        useTree({ data: virtualData, keygen: 'id', virtual: true, defaultExpandAll: true, isControlled: false }),
      );
      expect(allRes.current.datum.getFlatData().map((n) => n.id)).toEqual([
        '1',
        '1-1',
        '1-1-1',
        '1-2',
        '2',
      ]);

      const { result: expRes } = renderHook(() =>
        useTree({
          data: virtualData,
          keygen: 'id',
          virtual: true,
          defaultExpanded: ['1'],
          isControlled: false,
        }),
      );
      expect(expRes.current.datum.getFlatData().map((n) => n.id)).toEqual(['1', '1-1', '1-2', '2']);
    });

    it('supports bindVirtualNode, insertFlat, removeFlat, and expandedFlat', () => {
      const { result } = renderHook(() =>
        useTree({
          data: virtualData,
          keygen: 'id',
          virtual: true,
          active: '1',
          isControlled: false,
        }),
      );

      const virtualUpdate = jest.fn();
      act(() => {
        const state = result.current.datum.bindVirtualNode('1', virtualUpdate);
        expect(state.active).toBe(true);
      });
      expect(virtualUpdate).toHaveBeenCalledWith('active', true);

      // Expand node '1' via insertFlat
      act(() => {
        result.current.datum.insertFlat('1');
      });
      expect(result.current.datum.dataFlat.map((n) => n.id)).toEqual(['1', '1-1', '1-2', '2']);

      // Collapse node '1' via removeFlat
      act(() => {
        result.current.datum.removeFlat('1');
      });
      expect(result.current.datum.dataFlat.map((n) => n.id)).toEqual(['1', '2']);

      // Expand via expandedFlat
      act(() => {
        result.current.datum.expandedFlat(['1', '1-1']);
      });
      expect(result.current.datum.dataFlat.map((n) => n.id)).toEqual([
        '1',
        '1-1',
        '1-1-1',
        '1-2',
        '2',
      ]);

      // Ignore unmatched id in insertFlat / removeFlat
      act(() => {
        result.current.datum.insertFlat('nonexistent');
        result.current.datum.removeFlat('nonexistent');
      });
      expect(result.current.datum.dataFlat).toHaveLength(5);
    });

    it('supports virtual tree with tiledData updates', () => {
      const tiledData: TreeNodeData[] = [
        { id: '1', children: [{ id: '1-1' }, { id: '1-2' }] },
        { id: '2' },
      ];
      const { result, rerender } = renderHook(
        ({ tiled }: { tiled: TreeNodeData[] }) =>
          useTree({
            data: virtualData,
            tiledData: tiled,
            keygen: 'id',
            virtual: true,
            defaultExpanded: ['1'],
            isControlled: false,
          }),
        { initialProps: { tiled: tiledData } },
      );

      expect(result.current.datum.dataFlat.map((n) => n.id)).toEqual(['1', '1-1', '1-2', '2']);

      act(() => {
        result.current.datum.removeFlat('1');
      });
      expect(result.current.datum.dataFlat.map((n) => n.id)).toEqual(['1', '2']);

      act(() => {
        result.current.datum.insertFlat('1');
      });
      expect(result.current.datum.dataFlat.map((n) => n.id)).toEqual(['1', '1-1', '1-2', '2']);

      rerender({ tiled: [{ id: '1' }, { id: '2' }, { id: '3' }] });
      expect(result.current.datum.dataFlat.map((n) => n.id)).toEqual(['1', '2', '3']);
    });

    it('handles updateExpanded with virtual tree and ignores triggered nodes', () => {
      const { result } = renderHook(() =>
        useTree({
          data: virtualData,
          keygen: 'id',
          virtual: true,
          isControlled: false,
        }),
      );

      const triggeredUpdate = jest.fn((action: string) => {
        if (action === 'get') return { hasTriggered: true };
        return undefined;
      });
      const normalUpdate = jest.fn((action: string) => {
        if (action === 'get') return { hasTriggered: false };
        return undefined;
      });

      act(() => {
        result.current.datum.bindVirtualNode('1', triggeredUpdate);
        result.current.datum.bindVirtualNode('2', normalUpdate);
        result.current.datum.updateExpanded(['1', '2'], true);
      });

      expect(triggeredUpdate).not.toHaveBeenCalledWith('expanded', true);
      expect(normalUpdate).toHaveBeenCalledWith('expanded', true);
    });
  });
});
