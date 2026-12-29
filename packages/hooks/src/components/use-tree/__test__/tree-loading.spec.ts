import { act, renderHook } from '@testing-library/react-hooks';
import { useTree, useTreeNode, useTreeVirtualNode } from '..';

const row = { id: 'x', children: undefined };
const props = {
  data: row,
  id: 'x',
  childrenKey: 'children',
  bindNode: () => ({ active: false, expanded: false }),
  element: { current: null },
  content: null,
  dragImageSelector: () => undefined,
} as const;

it('retains the setter for the same row and supports functional updates', () => {
  const { result, rerender } = renderHook(() => useTreeNode(props));
  const initial = result.current.setFetching;
  act(() => initial((pending) => !pending));
  rerender();
  expect(result.current.fetching).toBe(true);
  expect(result.current.setFetching).toBe(initial);
  act(() => initial(false));
  expect(result.current.fetching).toBe(false);
});

it('updates a virtual row even if a custom binder omits the subscriber', () => {
  const data = [row];
  const { result } = renderHook(() => {
    const { datum } = useTree({
      data,
      keygen: 'id',
      childrenKey: 'children',
      virtual: true,
      isControlled: false,
    });
    return useTreeVirtualNode({ ...props, datum });
  });
  act(() => result.current.setFetching(true));
  expect(result.current.fetching).toBe(true);
  act(() => result.current.setFetching(false));
  expect(result.current.fetching).toBe(false);
});
