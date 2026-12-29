import React from 'react';
import { act, cleanup, fireEvent, render, renderHook } from '@testing-library/react';
import useTableVirtualExternal from '../use-table-virtual-external';

function viewport() {
  const outer = document.createElement('div');
  const table = document.createElement('div');
  outer.appendChild(table);
  Object.defineProperty(outer, 'clientHeight', { value: 200 });
  outer.getBoundingClientRect = () => ({ top: 100 } as DOMRect);
  table.getBoundingClientRect = () => ({ top: 140 - outer.scrollTop } as DOMRect);
  const options = {
    virtualScrollContainer: () => outer,
    tableRef: { current: table },
    dataLength: 25,
    theadHeight: 40,
    tfootHeight: 0,
    getContentHeight: () => 1040,
    scrollHeight: 1040,
    setScrollHeight: jest.fn(),
    updateIndexAndTopFromTop: jest.fn(),
  };
  return { outer, table, options };
}

type Options = Parameters<typeof useTableVirtualExternal>[0];
function StickyPane(props: Options) {
  const { externalStickyRef } = useTableVirtualExternal(props);
  return <div ref={externalStickyRef} />;
}

const originalObserver = window.ResizeObserver;
let resize: () => void;
const disconnect = jest.fn();

beforeEach(() => {
  disconnect.mockClear();
  jest.useFakeTimers();
  window.ResizeObserver = class {
    constructor(cb: ResizeObserverCallback) {
      resize = () => cb([], this);
    }
    observe() {}
    unobserve() {}
    disconnect = disconnect;
  };
});

afterEach(() => {
  cleanup();
  window.ResizeObserver = originalObserver;
  jest.useRealTimers();
});

it('consumes the space before the table and then the header before moving rows', () => {
  const { outer, options } = viewport();
  const move = options.updateIndexAndTopFromTop;
  const { result, unmount } = renderHook(() => useTableVirtualExternal(options));
  expect(result.current.tableOffsetRef.current).toBe(40);
  expect(move).toHaveBeenLastCalledWith(0);
  fireEvent.scroll(outer, { target: { scrollTop: 55 } });
  expect(result.current.headerOffset).toBe(15);
  expect(move).toHaveBeenLastCalledWith(0);
  fireEvent.scroll(outer, { target: { scrollTop: 220 } });
  expect(result.current.headerOffset).toBe(40);
  expect(move).toHaveBeenLastCalledWith(140);
  fireEvent.scroll(outer, { target: { scrollTop: 2000 } });
  expect(move).toHaveBeenLastCalledWith(800);
  unmount();
  move.mockClear();
  fireEvent.scroll(outer, { target: { scrollTop: 40 } });
  expect(move).not.toHaveBeenCalled();
});

it('tracks page scroll for a document root and stops when disabled', () => {
  const { options, table } = viewport();
  let top = 10;
  table.getBoundingClientRect = () => ({ top } as DOMRect);
  const { rerender } = renderHook(
    (disabled) =>
      useTableVirtualExternal({
        ...options,
        disabled,
        virtualScrollContainer: () => document.documentElement,
      }),
    { initialProps: false },
  );
  top = -110;
  fireEvent.scroll(window);
  expect(options.updateIndexAndTopFromTop).toHaveBeenLastCalledWith(70);
  rerender(true);
  options.updateIndexAndTopFromTop.mockClear();
  fireEvent.scroll(window);
  expect(options.updateIndexAndTopFromTop).not.toHaveBeenCalled();
});

it('defers measured height changes until scroll settles and cancels pending work on unmount', () => {
  const { options, outer } = viewport();
  let measured = 1040;
  const { unmount } = renderHook(() =>
    useTableVirtualExternal({ ...options, getContentHeight: () => measured }),
  );
  measured = 1240;
  fireEvent.scroll(outer, { target: { scrollTop: 480 } });
  expect(options.updateIndexAndTopFromTop).toHaveBeenLastCalledWith(500);
  act(() => {
    jest.advanceTimersByTime(150);
  });
  measured = 1440;
  fireEvent.scroll(outer);
  act(() => {
    jest.advanceTimersByTime(100);
  });
  expect(options.setScrollHeight).not.toHaveBeenCalled();
  act(() => {
    jest.advanceTimersByTime(100);
  });
  expect(options.setScrollHeight).toHaveBeenCalledTimes(1);
  expect(options.setScrollHeight).toHaveBeenCalledWith(1440);
  fireEvent.scroll(outer);
  unmount();
  act(() => {
    jest.advanceTimersByTime(250);
  });
  expect(options.setScrollHeight).toHaveBeenCalledTimes(1);
});

it('compensates a sticky header beyond its lower boundary and removes compensation on reverse scroll', () => {
  const { options, outer } = viewport();
  const { container, unmount } = render(<StickyPane {...options} externalStickyHeader />);
  const pane = container.firstElementChild as HTMLElement;
  Object.defineProperties(pane, {
    clientHeight: { value: 200 },
    offsetHeight: { value: 240 },
  });
  const compensation = () => pane.style.getPropertyValue('--sticky-compensation');
  fireEvent.scroll(outer, { target: { scrollTop: 860 } });
  expect(compensation()).toBe('0px');
  expect(options.updateIndexAndTopFromTop).toHaveBeenLastCalledWith(820);
  act(() => {
    jest.advanceTimersByTime(160);
  });
  expect(compensation()).toBe('20px');

  fireEvent.scroll(outer, { target: { scrollTop: 870 } });
  fireEvent.scroll(outer, { target: { scrollTop: 160 } });
  act(() => {
    jest.advanceTimersByTime(160);
  });
  expect(compensation()).toBe('0px');
  expect(options.updateIndexAndTopFromTop).toHaveBeenLastCalledWith(120);
  unmount();
  expect(disconnect).toHaveBeenCalledTimes(1);
});

it('suppresses one pixel of rounding overflow but allows real horizontal scrolling after a resize', () => {
  const { options } = viewport();
  const { container } = render(<StickyPane {...options} />);
  const pane = container.firstElementChild as HTMLElement;
  let width = 599;
  Object.defineProperties(pane, {
    clientWidth: { get: () => width },
    scrollWidth: { value: 600 },
  });
  resize();
  expect(pane.style.overflowX).toBe('hidden');
  width = 450;
  resize();
  expect(pane.style.overflowX).toBe('auto');
  width = 610;
  resize();
  expect(pane.style.overflowX).toBe('hidden');
});
