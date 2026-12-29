import { act, cleanup, renderHook } from '@testing-library/react';
import useTableVirtual from '../use-table-virtual';

const rows = Array.from({ length: 10 }, (_, id) => ({ id }));

function createViewport() {
  const viewport = document.createElement('div');
  const content = document.createElement('div');
  Object.defineProperties(viewport, {
    clientWidth: { value: 300 },
    clientHeight: { value: 60 },
    scrollWidth: { value: 800 },
    scrollHeight: { value: 200, configurable: true },
  });
  Object.defineProperty(content, 'clientHeight', { value: 60 });
  const options = {
    virtual: true,
    data: rows,
    rowsInView: 3,
    rowHeight: 20,
    scrollRef: { current: viewport },
    innerRef: { current: content },
    columns: [
      { key: 'id', index: 0, fixed: 'left' as const },
      { key: 'name', index: 1 },
      { key: 'price', index: 2 },
      { key: 'actions', index: 3, fixed: 'right' as const },
    ],
    colgroup: [100, 200, 400, 100],
    theadHeight: 0,
    tfootHeight: 0,
  };
  return { viewport, options };
}

const scroll = (scrollTop: number) => ({
  scrollTop,
  scrollLeft: 0,
  height: 60,
  fromDrag: false,
  y: 0,
});

describe('Table virtual window', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    jest.useRealTimers();
  });

  it('uses measured heights for partial rows, exact boundaries and the last window', () => {
    const { options } = createViewport();
    const { result } = renderHook(() => useTableVirtual(options));
    expect(result.current.data.map((row) => row.id)).toEqual([0, 1, 2]);
    act(() => {
      result.current.setRowHeight(0, 35);
      result.current.setRowHeight(1, 15);
      result.current.setRowHeight(1, 15);
    });
    expect(result.current.scrollHeight).toBe(210);
    act(() => result.current.handleScroll(scroll(49)));
    expect(result.current.data.map((row) => row.id)).toEqual([1, 2, 3]);
    expect(result.current.translateStyle).toBe('translate3d(0, -14px, 0)');
    act(() => result.current.handleScroll(scroll(50)));
    expect(result.current.startIndex).toBe(2);
    expect(result.current.translateStyle).toBe('translate3d(0, 0px, 0)');
    act(() => result.current.handleScroll(scroll(500)));
    expect(result.current.data.map((row) => row.id)).toEqual([7, 8, 9]);
    act(() => result.current.handleScroll(scroll(-5)));
    expect(result.current.startIndex).toBe(0);
    expect(result.current.translateStyle).toBe('translate3d(0, 0px, 0)');
  });

  it('uses the strict height despite measurements and includes the header and footer', () => {
    const { options } = createViewport();
    const { result, rerender } = renderHook(
      (count) =>
        useTableVirtual({
          ...options,
          data: rows.slice(0, count),
          strictRowHeight: 30,
          theadHeight: 32,
          tfootHeight: 18,
        }),
      { initialProps: 10 },
    );
    act(() => result.current.setRowHeight(0, 85));
    expect(result.current.scrollHeight).toBe(350);
    act(() => result.current.handleScroll(scroll(65)));
    expect(result.current.startIndex).toBe(2);
    expect(result.current.translateStyle).toBe('translate3d(0, -5px, 0)');
    rerender(6);
    expect(result.current.scrollHeight).toBe(230);
    expect(result.current.data.map((row) => row.id)).toEqual([2, 3, 4]);
  });

  it('clamps navigation, reanchors after measurement and uses the latest callback', () => {
    const { viewport, options } = createViewport();
    const { result } = renderHook(() => useTableVirtual(options));
    act(() => result.current.scrollToIndex(100));
    expect(viewport.scrollTop).toBe(180);
    act(() => result.current.scrollToIndex(-10));
    expect(viewport.scrollTop).toBe(0);

    const first = jest.fn();
    const last = jest.fn();
    act(() => {
      result.current.scrollToIndex(5, first);
      result.current.scrollToIndex(3, last);
      result.current.setRowHeight(0, 45);
    });
    expect(viewport.scrollTop).toBe(85);
    act(() => result.current.handleScroll(scroll(85)));
    expect(result.current.startIndex).toBe(3);
    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(350));
    act(() => result.current.setRowHeight(0, 60));
    expect(last).toHaveBeenCalledTimes(1);
  });

  it('keeps the latest drag ratio while measurements change and commits on release', () => {
    const { viewport, options } = createViewport();
    const { result } = renderHook(() => useTableVirtual(options));
    act(() => {
      result.current.handleScroll({ ...scroll(35), y: 0.25, fromDrag: true });
      result.current.setRowHeight(0, 40);
    });
    expect(result.current.scrollHeight).toBe(200);
    Object.defineProperty(viewport, 'scrollHeight', { value: 220 });
    act(() => result.current.handleScroll({ ...scroll(70), y: 0.5, fromDrag: true }));
    expect(result.current.data.map((row) => row.id)).toEqual([3, 4, 5]);
    act(() => jest.advanceTimersByTime(100));
    expect(result.current.scrollHeight).toBe(200);
    act(() => jest.advanceTimersByTime(30));
    expect(result.current.scrollHeight).toBe(220);
    expect(viewport.scrollTop).toBe(80);
    act(() => result.current.handleScroll(scroll(80)));
    expect(result.current.startIndex).toBe(3);
  });

  it('scrolls by key past pinned columns and clamps explicit offsets to the right edge', () => {
    const { viewport, options } = createViewport();
    const { result, rerender } = renderHook(
      (scrollLeft) => useTableVirtual({ ...options, scrollLeft }),
      { initialProps: 55 },
    );
    expect(viewport.scrollLeft).toBe(55);
    act(() => {
      result.current.scrollColumnIntoView('id');
      result.current.scrollColumnIntoView('unknown');
      result.current.scrollColumnIntoView('actions');
      result.current.scrollColumnByLeft(-1);
    });
    expect(viewport.scrollLeft).toBe(55);
    act(() => result.current.scrollColumnIntoView('price'));
    expect(viewport.scrollLeft).toBe(200);
    act(() => result.current.scrollColumnIntoView('name'));
    expect(viewport.scrollLeft).toBe(0);
    rerender(700);
    expect(viewport.scrollLeft).toBe(500);
  });

  it('retains the merged cell anchor when the first visible row is part of its group', () => {
    const { options } = createViewport();
    const columns = [
      {
        key: 'id',
        index: 0,
        rowSpan: (a: { id: number }, b: { id: number }) => a.id < 3 && b.id < 3,
      },
    ];
    const { result } = renderHook(() => useTableVirtual({ ...options, columns }));
    act(() => result.current.handleScroll(scroll(45)));
    expect(result.current.rowSpanInfo?.maxRowSpan).toBe(3);
    expect(result.current.startIndex).toBe(0);
    expect(result.current.translateStyle).toBe('translate3d(0, -45px, 0)');
    expect(result.current.data.map((row) => row.id)).toEqual([0, 1, 2, 3, 4]);
    act(() => result.current.handleScroll(scroll(60)));
    expect(result.current.startIndex).toBe(3);
    act(() => jest.advanceTimersByTime(350));
    act(() => result.current.handleScroll(scroll(61)));
    expect(result.current.data.map((row) => row.id)).toEqual([3, 4, 5]);
  });

  it('supports an unwindowed list without moving the first row on scroll', () => {
    const { options, viewport } = createViewport();
    const { result, rerender } = renderHook(
      (disabled) => useTableVirtual({ ...options, rowsInView: 0, disabled }),
      { initialProps: false },
    );
    act(() => result.current.handleScroll(scroll(30)));
    expect(result.current.startIndex).toBe(0);
    expect(result.current.data).toHaveLength(10);
    rerender(true);
    act(() => {
      result.current.setRowHeight(0, 130);
      result.current.scrollToIndex(5);
    });
    expect(viewport.scrollTop).toBe(0);
    expect(result.current.scrollHeight).toBe(200);
    expect(result.current.data).toBe(rows);
  });
});
