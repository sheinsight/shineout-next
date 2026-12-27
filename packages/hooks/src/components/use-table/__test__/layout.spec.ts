import { act, cleanup, fireEvent, renderHook } from '@testing-library/react';
import useTableLayout, { UseTableLayoutProps } from '../use-table-layout';

const originalObserver = window.ResizeObserver;
let resize: () => void;
const disconnect = jest.fn();

beforeEach(() => {
  disconnect.mockClear();
  jest.useFakeTimers();
  window.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe(el: Element) {
      resize = () => {
        const contentRect = { width: el.clientWidth, height: el.clientHeight };
        this.callback([{ target: el, contentRect } as ResizeObserverEntry], this);
      };
    }
    unobserve() {}
    disconnect = disconnect;
  };
});
afterEach(() => {
  cleanup();
  window.ResizeObserver = originalObserver;
  jest.useRealTimers();
});

function fixture(overrides: Partial<UseTableLayoutProps> = {}) {
  const panel = document.createElement('div');
  panel.style.position = 'fixed';
  const root = panel.appendChild(document.createElement('div'));
  const scroller = root.appendChild(document.createElement('div'));
  const table = scroller.appendChild(document.createElement('table'));
  const group = table.appendChild(document.createElement('colgroup'));
  const columns = [100, 80, 120].map((width) => {
    const col = group.appendChild(document.createElement('col'));
    col.style.width = width + 'px';
    return col;
  });
  const rect = { viewport: 200, table: 300, widths: [100, 80, 120] };
  Object.defineProperties(scroller, {
    clientWidth: { get: () => rect.viewport },
    offsetWidth: { get: () => rect.viewport + 12 },
    scrollWidth: { get: () => rect.table },
    clientHeight: { value: 100 },
    scrollHeight: { value: 250 },
    offsetParent: { value: root },
  });
  Object.defineProperty(table, 'offsetWidth', { get: () => rect.table });
  const row = table.insertRow();
  for (let i = 0; i < 3; i++) {
    Object.defineProperty(row.insertCell(), 'offsetWidth', { get: () => rect.widths[i] });
  }
  const options: UseTableLayoutProps = {
    data: [{ id: 1 }],
    columns: [
      { key: 'a', index: 0, width: 100, fixed: 'left', minWidth: 70, maxWidth: 130 },
      { key: 'b', index: 1, width: 80 },
      { key: 'c', index: 2, width: 120, fixed: 'right' },
    ],
    width: 300,
    columnResizable: true,
    theadRef: { current: null },
    tbodyRef: { current: table },
    scrollRef: { current: scroller },
    tableElRef: { current: root },
    ...overrides,
  };
  const mount = () =>
    renderHook(() => {
      const layout = useTableLayout(options);
      layout.registerFloatClass('left shadow-left', 'right shadow-right');
      return layout;
    });
  return { panel, root, scroller, columns, rect, row, mount, options };
}

it('reports clamped drag widths to the owner without mutating controlled columns', () => {
  const onColumnResize = jest.fn();
  const { mount, columns, options } = fixture({ onColumnResize });
  const { result } = mount();
  const drag = (index: number, delta: number) =>
    act(() => {
      result.current.func.dragCol(index, delta);
      result.current.func.resizeCol(index);
    });
  drag(0, -90);
  expect(columns[0].style.width).toBe('70px');
  expect(onColumnResize.mock.calls[0][0].map((c: { width: number }) => c.width)).toEqual([
    70, 80, 120,
  ]);
  drag(0, 200);
  expect(columns[0].style.width).toBe('130px');
  expect(options.columns[0].width).toBe(100);
  expect(result.current.width).toBe(300);
  columns[1].style.width = '';
  columns[1].getBoundingClientRect = () => ({ width: 80 } as DOMRect);
  drag(1, -100);
  expect(columns[1].style.width).toBe('20px');
});

it('reverses drag direction in RTL and keeps resized widths after refreshing the layout', () => {
  const { mount, rect } = fixture({ isRtl: true });
  const { result } = mount();
  rect.table = 330;
  rect.widths = [130, 80, 120];
  act(() => {
    result.current.func.dragCol(0, -30);
    result.current.func.resizeCol(0);
  });
  expect(result.current.width).toBe(330);
  expect(result.current.colgroup).toEqual([130, 80, 120]);
  act(() => result.current.func.resetColGroup());
  expect(result.current.colgroup).toEqual([130, 80, 120]);
});

it('measures merged cells proportionally and keeps fractional pixels within the table width', () => {
  const { mount, rect, row, options } = fixture();
  options.columns[0].width = 100;
  options.columns[1].width = 100;
  row.cells[0].colSpan = 2;
  row.deleteCell(1);
  rect.widths = [181, 0, 119];
  const { result } = mount();
  expect(result.current.colgroup).toEqual([90, 90, 120]);
});

it('remeasures a hidden table after showing it and corrects rounded excess after panel animation', () => {
  const { panel, mount, rect, options } = fixture({ width: '100%' });
  options.columns[1].width = undefined;
  rect.widths = [0, 0, 0];
  rect.table = 0;
  const { result, unmount } = mount();
  expect(result.current.width).toBe('100%');
  expect(result.current.colgroup).toEqual([100, undefined, 120]);
  rect.widths = [101, 80, 120];
  rect.table = 300;
  rect.viewport = 301;
  act(() => {
    resize();
    jest.advanceTimersByTime(20);
  });
  expect(result.current.colgroup).toEqual([101, 80, 119]);
  expect(result.current.isScrollX).toBe(false);
  expect(result.current.isScrollY).toBe(true);
  expect(result.current.scrollBarWidth).toBe(12);
  rect.widths = [91, 89, 120];
  fireEvent.animationEnd(panel);
  expect(result.current.colgroup).toEqual([91, 89, 120]);
  unmount();
  expect(disconnect).toHaveBeenCalledTimes(1);
});

it.each([false, true])(
  'updates both fixed shadows on a frame and cancels it on unmount, RTL=%s',
  (isRtl) => {
    const { root, scroller, mount } = fixture({ isRtl });
    const { result, unmount } = mount();
    expect(result.current.isScrollX).toBe(true);
    expect(root.className).toBe('right shadow-right');
    scroller.scrollLeft = isRtl ? -50 : 50;
    act(() => {
      result.current.func.scheduleCheckFloat();
      result.current.func.scheduleCheckFloat();
      jest.advanceTimersByTime(20);
    });
    expect(root.classList.contains('shadow-left')).toBe(true);
    expect(root.classList.contains('shadow-right')).toBe(true);
    scroller.scrollLeft = isRtl ? -99.5 : 99.5;
    act(() => result.current.func.checkFloat());
    expect(root.className).toBe('left shadow-left');
    scroller.scrollLeft = 0;
    result.current.func.scheduleCheckFloat();
    unmount();
    jest.advanceTimersByTime(20);
    expect(root.className).toBe('left shadow-left');
  },
);
