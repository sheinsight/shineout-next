import { act, renderHook } from '@testing-library/react';
import useTableVirtual from '../use-table-virtual';

function table(data: number[], ...matches: ((a: number, b: number) => boolean)[]) {
  return {
    data,
    columns: matches.map((rowSpan, index) => ({ key: index, index, rowSpan })),
    scrollRef: { current: document.createElement('div') },
    innerRef: { current: document.createElement('div') },
    colgroup: [],
    rowsInView: 8,
    rowHeight: 40,
    strictRowHeight: 40,
    theadHeight: 0,
    tfootHeight: 0,
  };
}

test('compares adjacent rows once per column even for long runs', () => {
  const data = Array.from({ length: 1000 }, (_, i) => i);
  let calls = 0;
  const props = table(data, (a, b) => {
    calls++;
    return b === a + 1;
  });
  const { result, rerender } = renderHook(useTableVirtual, { initialProps: props });
  expect(result.current.rowSpanInfo?.maxRowSpan).toBe(1000);
  expect(result.current.rowSpanInfo?.rowSpanIndexArray[999]).toBe(0);
  expect(calls).toBe(999);
  rerender({ ...props, rowHeight: 45 });
  expect(calls).toBe(999);
});

test('overlapping column groups keep independent starts across data and column changes', () => {
  const data = [0, 1, 2, 3, 4, 5, 6, 7];
  const first = (a: number) => a === 0 || a === 1 || a === 5;
  const second = (a: number) => a === 2 || a === 3 || a === 4;
  const { result, rerender } = renderHook(useTableVirtual, {
    initialProps: table(data, first, second),
  });
  expect(result.current.rowSpanInfo).toEqual({
    rowSpanIndexArray: [0, 0, 0, 2, 2, 2, 5, 7],
    maxRowSpan: 4,
  });
  const next = table(data, second);
  rerender(next);
  expect(result.current.rowSpanInfo).toEqual({
    rowSpanIndexArray: [0, 1, 2, 2, 2, 2, 6, 7],
    maxRowSpan: 4,
  });
  rerender({ ...next, data: [0, 1] });
  expect(result.current.rowSpanInfo).toBeNull();
  rerender(table([], first));
  expect(result.current.rowSpanInfo).toBeNull();
  rerender(table(data));
  expect(result.current.rowSpanInfo).toBeNull();
});

test.each([false, true])(
  'keeps the anchor of the longer overlapping group until its last pixel (drag %s)',
  (fromDrag) => {
    const props = table(
      Array.from({ length: 48 }, (_, i) => i),
      (a) => a === 0 || a === 1 || a === 5,
      (a) => a >= 2 && a < 5,
    );
    const { result } = renderHook(useTableVirtual, { initialProps: props });
    const scroll = (scrollTop: number) => {
      act(() => {
        result.current.handleScroll({
          scrollTop,
          height: 200,
          scrollLeft: 0,
          y: scrollTop / 1720,
          fromDrag,
        });
      });
    };
    // The second column merges rows 2 to 5. Row 2 also ends the first column's group.
    scroll(199);
    expect(result.current.startIndex).toBe(2);
    scroll(200);
    expect(result.current.startIndex).toBe(2);
    expect(result.current.translateStyle).toBe('translate3d(0, -120px, 0)');
    scroll(239);
    expect(result.current.startIndex).toBe(2);
    scroll(240);
    // The first column still spans rows 5 and 6.
    expect(result.current.startIndex).toBe(5);
  },
);

test('limits the extra rows above the viewport when scrolling inside a large merged cell', () => {
  const props = table(
    Array.from({ length: 60 }, (_, i) => i),
    (a) => a < 40,
  );
  const { result } = renderHook(useTableVirtual, { initialProps: props });
  act(() => {
    result.current.handleScroll({
      scrollLeft: 0,
      scrollTop: 441,
      height: 200,
      y: 0,
      fromDrag: false,
    });
  });
  expect(result.current.startIndex).toBe(6);
  expect(result.current.data[0]).toBe(6);
  expect(result.current.translateStyle).toBe('translate3d(0, -201px, 0)');
});

test('handles a tall merged cell without overflowing the stack', () => {
  const long = table(
    Array.from({ length: 50000 }, (_, i) => i),
    () => true,
  );
  const { result } = renderHook(useTableVirtual, { initialProps: long });
  expect(result.current.rowSpanInfo?.maxRowSpan).toBe(50000);
  expect(result.current.rowSpanInfo?.rowSpanIndexArray[49999]).toBe(0);
});

test('handles many independent group starts without passing them as arguments', () => {
  const rows = table(
    Array.from({ length: 150000 }, (_, i) => i),
    () => false,
  );
  const { result } = renderHook(useTableVirtual, { initialProps: rows });
  expect(result.current.rowSpanInfo).toBeNull();
});

test('a long jump across merged rows does not render all rows along the way', () => {
  const props = table(
    Array.from({ length: 1000 }, (_, i) => i),
    (a) => a === 0,
  );
  const { result } = renderHook(useTableVirtual, { initialProps: props });
  act(() =>
    result.current.handleScroll({
      scrollTop: 20000,
      scrollLeft: 0,
      y: 0.5,
      height: 200,
      fromDrag: false,
    }),
  );
  expect(result.current.data).toEqual([500, 501, 502, 503, 504, 505, 506, 507]);
});
