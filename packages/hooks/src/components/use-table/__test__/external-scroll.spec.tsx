import React from 'react';
import { act, cleanup, fireEvent, render, renderHook } from '@testing-library/react';
import useTableVirtual from '../use-table-virtual';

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
    data: Array.from({ length: 25 }, (_, index) => index),
    columns: [],
    colgroup: [],
    rowsInView: 5,
    rowHeight: 40,
    scrollRef: { current: document.createElement('div') },
    innerRef: { current: document.createElement('div') },
    theadHeight: 40,
    tfootHeight: 0,
  };
  return { outer, table, options };
}

type Options = Parameters<typeof useTableVirtual>[0];
function StickyPane(props: Options) {
  const { externalStickyRef, startIndex } = useTableVirtual(props);
  return <div ref={externalStickyRef}>{startIndex}</div>;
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
  const remove = jest.spyOn(outer, 'removeEventListener');
  const { result, unmount } = renderHook(() => useTableVirtual(options));
  expect(result.current.tableOffsetRef.current).toBe(40);
  expect(result.current.data[0]).toBe(0);
  fireEvent.scroll(outer, { target: { scrollTop: 55 } });
  expect(result.current.headerOffset).toBe(15);
  expect(result.current.data[0]).toBe(0);
  fireEvent.scroll(outer, { target: { scrollTop: 220 } });
  expect(result.current.headerOffset).toBe(40);
  expect(result.current.data[0]).toBe(3);
  expect(result.current.translateStyle).toBe('translate3d(0, -20px, 0)');
  fireEvent.scroll(outer, { target: { scrollTop: 2000 } });
  expect(result.current.data).toEqual([20, 21, 22, 23, 24]);
  expect(result.current.translateStyle).toBe('translate3d(0, 0px, 0)');
  remove.mockClear();
  unmount();
  expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
});

it('tracks page scroll for a document root and stops when disabled', () => {
  const { options, table } = viewport();
  let top = 10;
  table.getBoundingClientRect = () => ({ top } as DOMRect);
  const { result, rerender } = renderHook(
    (disabled) =>
      useTableVirtual({
        ...options,
        disabled,
        virtualScrollContainer: () => document.documentElement,
      }),
    { initialProps: false },
  );
  top = -110;
  fireEvent.scroll(window);
  expect(result.current.data[0]).toBe(1);
  expect(result.current.translateStyle).toBe('translate3d(0, -30px, 0)');
  rerender(true);
  top = -300;
  fireEvent.scroll(window);
  expect(result.current.startIndex).toBe(1);
  expect(result.current.data).toHaveLength(25);
});

it('defers measured height changes until scroll settles and cancels pending work on unmount', () => {
  const { options, outer } = viewport();
  const { result, unmount } = renderHook(() => useTableVirtual(options));
  act(() => result.current.setRowHeight(0, 240));
  fireEvent.scroll(outer, { target: { scrollTop: 480 } });
  expect(result.current.data[0]).toBe(7);
  expect(result.current.translateStyle).toBe('translate3d(0, -20px, 0)');
  act(() => { jest.advanceTimersByTime(150); });
  act(() => result.current.setRowHeight(0, 440));
  fireEvent.scroll(outer);
  expect(result.current.data[0]).toBe(5);
  act(() => { jest.advanceTimersByTime(100); });
  expect(result.current.scrollHeight).toBe(1040);
  act(() => { jest.advanceTimersByTime(100); });
  expect(result.current.scrollHeight).toBe(1440);
  act(() => result.current.setRowHeight(0, 640));
  fireEvent.scroll(outer);
  expect(jest.getTimerCount()).toBeGreaterThan(0);
  unmount();
  expect(jest.getTimerCount()).toBe(0);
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
  expect(pane.textContent).toBe('20');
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
  expect(pane.textContent).toBe('3');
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
