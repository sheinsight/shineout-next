import { renderHook, act } from '@testing-library/react';
import { useTreeVirtualNode, useTreeNode } from '..';

describe('useTreeVirtualNode', () => {
  const createDatum = (status?: { active: boolean; expanded: boolean; fetching: boolean }) => {
    const dataFlatStatusMap = new Map();
    if (status) dataFlatStatusMap.set('1', status);
    return { dataFlatStatusMap } as any;
  };

  it('initializes state from dataFlatStatusMap and updates via bindNode callback', () => {
    const datum = createDatum({ active: false, expanded: false, fetching: false });
    const bindNode = jest.fn();
    const { result } = renderHook(() =>
      useTreeVirtualNode({
        id: '1',
        data: { id: '1', children: [{ id: '1-1' }] },
        childrenKey: 'children',
        bindNode,
        datum,
      } as any),
    );

    expect(bindNode).toHaveBeenCalledTimes(1);
    expect(result.current.active).toBe(false);
    expect(result.current.expanded).toBe(false);
    expect(result.current.fetching).toBe(false);
    expect(result.current.isLeaf()).toBe(false);

    act(() => {
      result.current.update('active', true);
      result.current.update('expanded', true);
      result.current.update('fetching', true);
    });
    expect(result.current.active).toBe(true);
    expect(result.current.expanded).toBe(true);
    expect(result.current.fetching).toBe(true);
  });

  it('updates dataFlatStatusMap on setExpanded and setFetching', () => {
    const datum = createDatum({ active: true, expanded: false, fetching: false });
    const { result } = renderHook(() =>
      useTreeVirtualNode({
        id: '1',
        data: { id: '1' },
        childrenKey: 'children',
        bindNode: jest.fn(),
        datum,
      } as any),
    );

    act(() => {
      result.current.setExpanded(true);
    });
    expect(result.current.expanded).toBe(true);
    expect(datum.dataFlatStatusMap.get('1').expanded).toBe(true);

    act(() => {
      result.current.setFetching(true);
    });
    expect(result.current.fetching).toBe(true);
    expect(datum.dataFlatStatusMap.get('1').fetching).toBe(true);

    expect(() => result.current.onToggle()).not.toThrow();
  });

  it('evaluates isLeaf across array, null, fetching, and loader cases', () => {
    const renderLeaf = (data: any, loader?: any) =>
      renderHook(() =>
        useTreeVirtualNode({
          id: '1',
          data,
          childrenKey: 'children',
          bindNode: jest.fn(),
          loader,
          datum: createDatum(),
        } as any),
      );

    expect(renderLeaf({ id: '1', children: [] }).result.current.isLeaf()).toBe(true);
    expect(renderLeaf({ id: '1', children: null }).result.current.isLeaf()).toBe(true);
    expect(renderLeaf({ id: '1' }, jest.fn()).result.current.isLeaf()).toBe(false);
    expect(renderLeaf({ id: '1' }).result.current.isLeaf()).toBe(true);

    const asyncLeaf = renderLeaf({ id: '1' });
    act(() => {
      asyncLeaf.result.current.setFetching(true);
    });
    expect(asyncLeaf.result.current.isLeaf()).toBe(false);
  });
});

describe('useTreeNode', () => {
  it('supports bindNode state, get query, active/expanded/fetching updates, and onTriggered', () => {
    let registeredUpdate: any;
    const bindNode = jest.fn((_id, update) => {
      registeredUpdate = update;
      return { active: false, expanded: true };
    });

    const { result } = renderHook(() =>
      useTreeNode({
        id: '1',
        data: { id: '1' },
        childrenKey: 'children',
        bindNode,
        loader: jest.fn(),
      } as any),
    );

    expect(result.current.expanded).toBe(true);
    expect(result.current.isLeaf()).toBe(false);

    act(() => {
      result.current.onTriggered();
      registeredUpdate('active', true);
      registeredUpdate('fetching', true);
    });
    expect(result.current.active).toBe(true);
    expect(result.current.fetching).toBe(true);
    expect(registeredUpdate('get', true)).toEqual({
      active: true,
      expanded: true,
      fetching: true,
      hasTriggered: true,
    });
  });
});
