import { createElement, useLayoutEffect } from 'react';
import { act, render, renderHook } from '@testing-library/react';
import useTableVirtual from '../use-table-virtual';

function tableProps() {
  const el = document.createElement('div');
  Object.defineProperties(el, {
    clientHeight: { value: 200 },
    scrollHeight: { value: 1600, writable: true },
  });
  const body = document.createElement('div');
  Object.defineProperty(body, 'clientHeight', { value: 320 });
  const props: Parameters<typeof useTableVirtual>[0] = {
    data: Array.from({ length: 40 }, (_, i) => i),
    columns: [],
    colgroup: [],
    scrollRef: { current: el },
    innerRef: { current: body },
    rowsInView: 8,
    rowHeight: 40,
    theadHeight: 0,
    tfootHeight: 0,
  };
  return props;
}

function mountTable() {
  const props = tableProps();
  const el = props.scrollRef.current!;
  const view = renderHook(useTableVirtual, { initialProps: props });
  function scroll(scrollTop: number, y: number, fromDrag = true) {
    el.scrollTop = scrollTop;
    act(() => {
      view.result.current.handleScroll({ scrollLeft: 0, scrollTop, y, height: 200, fromDrag });
    });
  }
  scroll(700, 0.5);
  return { ...view, props, el, scroll };
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test('accepts a late measurement after a drag with unchanged total height', () => {
  const { result, el } = mountTable();
  expect(result.current.startIndex).toBe(17);
  expect(result.current.data).toEqual([17, 18, 19, 20, 21, 22, 23, 24]);
  act(() => {
    jest.advanceTimersByTime(121);
  });
  act(() => result.current.setRowHeight(18, 80));
  expect(result.current.scrollHeight).toBe(1640);
  expect(el.scrollTop).toBe(700);
});

test('only the most recent drag may reposition the viewport after measurement', () => {
  const { scroll, el, result } = mountTable();
  act(() => result.current.setRowHeight(18, 80));
  act(() => {
    jest.advanceTimersByTime(80);
  });
  scroll(1050, 0.75);
  Object.assign(el, { scrollHeight: 1640 });
  act(() => {
    jest.advanceTimersByTime(80);
  });
  expect(el.scrollTop).toBe(1050);
  expect(result.current.scrollHeight).toBe(1600);
  act(() => {
    jest.advanceTimersByTime(41);
  });
  expect(el.scrollTop).toBe(1080);
  expect(result.current.scrollHeight).toBe(1640);
});

test.each([
  ['wheel', 755],
  ['scrollToIndex', 160],
  ['data', 700],
  ['disabled', 700],
] as const)('%s cancels the old drag without losing the measured height', (action, expected) => {
  const { scroll, el, result, rerender, props } = mountTable();
  act(() => result.current.setRowHeight(18, 80));
  Object.assign(el, { scrollHeight: 1640 });
  if (action === 'wheel') scroll(755, 755 / 1440, false);
  if (action === 'scrollToIndex') act(() => result.current.scrollToIndex(4));
  if (action === 'data') rerender({ ...props, data: props.data.slice() });
  if (action === 'disabled') {
    rerender({ ...props, disabled: true });
    rerender(props);
  }

  act(() => {
    jest.advanceTimersByTime(400);
  });
  expect(el.scrollTop).toBe(expected);
  expect(result.current.scrollHeight).toBe(1640);
});

test('unmount clears the pending drag timer', () => {
  const { unmount } = mountTable();
  expect(jest.getTimerCount()).toBe(1);
  unmount();
  expect(jest.getTimerCount()).toBe(0);
});

test('scrollToIndex waits for the requested window and runs its callback only once', () => {
  const props = tableProps();
  let rows: ReturnType<typeof useTableVirtual>;
  function Window() {
    rows = useTableVirtual(props);
    return createElement('div', null, rows.data.join(','));
  }
  const { container } = render(createElement(Window));
  const committed = jest.fn(() => container.textContent);
  act(() =>
    rows.handleScroll({ scrollTop: 700, scrollLeft: 0, y: 0.5, height: 200, fromDrag: true }),
  );
  act(() => rows.setRowHeight(18, 80));
  act(() => rows.scrollToIndex(30, committed));
  expect(props.scrollRef.current!.scrollTop).toBe(1240);
  expect(committed).not.toHaveBeenCalled();
  act(() =>
    rows.handleScroll({
      scrollTop: 1240,
      scrollLeft: 0,
      y: 1240 / 1440,
      height: 200,
      fromDrag: false,
    }),
  );
  expect(committed).toHaveReturnedWith('30,31,32,33,34,35,36,37');
  act(() => rows.setRowHeight(31, 60));
  act(() => {
    jest.advanceTimersByTime(400);
  });
  expect(committed).toHaveBeenCalledTimes(1);
  expect(props.scrollRef.current!.scrollTop).toBe(1240);
});

test('a new scroll cancels a pending jump before its target is committed', () => {
  const { result, scroll, el } = mountTable();
  const callback = jest.fn();
  act(() => result.current.scrollToIndex(30, callback));
  scroll(480, 480 / 1400, false);
  act(() => result.current.setRowHeight(12, 60));
  scroll(1220, 1220 / 1420, false);
  expect(callback).not.toHaveBeenCalled();
  expect(el.scrollTop).toBe(1220);
});

test('replacing the data keeps a new jump issued by the layout effect', () => {
  const props = tableProps();
  const old = jest.fn();
  const next = jest.fn();
  const { result, rerender } = renderHook(
    (data: number[]) => {
      const rows = useTableVirtual({ ...props, data });
      useLayoutEffect(() => {
        if (data !== props.data) rows.scrollToIndex(20, next);
      }, [data]);
      return rows;
    },
    { initialProps: props.data },
  );
  act(() => result.current.scrollToIndex(30, old));
  rerender(props.data.slice());
  act(() =>
    result.current.handleScroll({
      scrollTop: 800,
      scrollLeft: 0,
      y: 800 / 1400,
      height: 200,
      fromDrag: false,
    }),
  );
  expect(old).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledTimes(1);
  expect(result.current.data[0]).toBe(20);
});

function queueExternalMeasurement(firstHeight = 80) {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientHeight', { value: 200 });
  const props = {
    ...tableProps(),
    tableRef: { current: document.createElement('div') },
    virtualScrollContainer: () => container,
  };
  const { result, rerender } = renderHook(useTableVirtual, {
    initialProps: props as Parameters<typeof useTableVirtual>[0],
  });
  act(() => result.current.setRowHeight(4, firstHeight));
  act(() => {
    container.dispatchEvent(new Event('scroll'));
  });
  expect(result.current.scrollHeight).toBe(1600);
  return { result, rerender, props };
}

test('external height sync cannot overwrite the new fixed row height', () => {
  const { result, rerender, props } = queueExternalMeasurement();
  rerender({ ...props, strictRowHeight: 60 });
  expect(result.current.scrollHeight).toBe(2400);
  act(() => {
    jest.advanceTimersByTime(250);
  });
  expect(result.current.scrollHeight).toBe(2400);
});

test('external height sync uses the latest measurement after a same-length data replacement', () => {
  const { result, rerender, props } = queueExternalMeasurement();
  act(() => result.current.setRowHeight(4, 100));
  rerender({ ...props, data: props.data.slice() });
  expect(result.current.scrollHeight).toBe(1660);
  act(() => {
    jest.advanceTimersByTime(250);
  });
  expect(result.current.scrollHeight).toBe(1660);
});

test('external height sync includes changes during the idle delay', () => {
  const { result } = queueExternalMeasurement();
  act(() => result.current.setRowHeight(4, 100));
  act(() => {
    jest.advanceTimersByTime(199);
  });
  expect(result.current.scrollHeight).toBe(1600);
  act(() => {
    jest.advanceTimersByTime(1);
  });
  expect(result.current.scrollHeight).toBe(1660);
});

test('external scrolling accepts the first changed measurement even after scrolling has stopped', () => {
  const { result } = queueExternalMeasurement(40);
  act(() => {
    jest.advanceTimersByTime(400);
  });
  act(() => result.current.setRowHeight(4, 100));
  expect(result.current.scrollHeight).toBe(1600);
  act(() => {
    jest.advanceTimersByTime(200);
  });
  expect(result.current.scrollHeight).toBe(1660);
});

test('a second external scroll cannot reuse an earlier measurement deadline', () => {
  const { result, props } = queueExternalMeasurement(40);
  act(() => {
    jest.advanceTimersByTime(140);
    props.virtualScrollContainer().dispatchEvent(new Event('scroll'));
    jest.advanceTimersByTime(23);
    result.current.setRowHeight(4, 100);
  });
  act(() => {
    jest.advanceTimersByTime(112);
  });
  expect(result.current.scrollHeight).toBe(1600);
  act(() => {
    jest.advanceTimersByTime(100);
  });
  expect(result.current.scrollHeight).toBe(1660);
});

test('an external scroller reanchors after the new row height commits without another scroll', () => {
  const container = document.createElement('div');
  const table = document.createElement('div');
  Object.defineProperty(container, 'clientHeight', { value: 200 });
  container.scrollTop = 700;
  table.getBoundingClientRect = () => ({ top: -container.scrollTop } as DOMRect);
  const props = {
    ...tableProps(),
    tableRef: { current: table },
    virtualScrollContainer: () => container,
    strictRowHeight: 40,
  };
  const { result, rerender } = renderHook(useTableVirtual, { initialProps: props });
  expect(result.current.data[0]).toBe(17);
  expect(result.current.translateStyle).toBe('translate3d(0, -20px, 0)');
  rerender({ ...props, strictRowHeight: 80 });
  expect(result.current.scrollHeight).toBe(3200);
  expect(result.current.data[0]).toBe(8);
  expect(result.current.translateStyle).toBe('translate3d(0, -60px, 0)');
  rerender(props);
  expect(result.current.data[0]).toBe(17);
});
