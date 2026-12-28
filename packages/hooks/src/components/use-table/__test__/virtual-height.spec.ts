import { act, renderHook } from '@testing-library/react';
import useTableVirtual from '../use-table-virtual';

const data = Array.from({ length: 100 }, (_, id) => id);

function setup() {
  const scroll = document.createElement('div');
  Object.defineProperty(scroll, 'clientHeight', { value: 300 });
  const scrollRef = { current: scroll };
  const innerRef = { current: document.createElement('div') };
  const props: Parameters<typeof useTableVirtual>[0] = {
    data,
    scrollRef,
    innerRef,
    columns: [],
    colgroup: [],
    rowsInView: 20,
    rowHeight: 40,
    strictRowHeight: 50,
    theadHeight: 40,
    tfootHeight: 0,
  };
  const hook = renderHook(useTableVirtual, { initialProps: props });
  function scrollTo(top: number) {
    scroll.scrollTop = top;
    act(() =>
      hook.result.current.handleScroll({
        scrollLeft: 0,
        scrollTop: top,
        height: 300,
        y: 0,
        fromDrag: false,
      }),
    );
  }
  return { ...hook, props, scrollTo };
}

describe('virtual table height changes', () => {
  it('updates the spacer, first row and partial offset without a new scroll event', () => {
    const { result, rerender, props, scrollTo } = setup();
    scrollTo(1250);
    expect(result.current.startIndex).toBe(25);
    rerender({ ...props, strictRowHeight: 100 });
    expect(result.current.scrollHeight).toBe(10040);
    expect(result.current.data[0]).toBe(12);
    expect(result.current.translateStyle).toBe('translate3d(0, -50px, 0)');
    scrollTo(9740);
    expect(result.current.data[19]).toBe(99);
    rerender(props);
    expect(result.current.scrollHeight).toBe(5040);
    expect(result.current.startIndex).toBe(80);
    expect(result.current.translateStyle).toBe('translate3d(0, -740px, 0)');
  });

  it('updates unmeasured rows when switching to estimated heights', () => {
    const { result, rerender, props } = setup();
    rerender({ ...props, strictRowHeight: undefined });
    expect(result.current.scrollHeight).toBe(4040);
    act(() => result.current.setRowHeight(0, 60));
    rerender({ ...props, strictRowHeight: undefined, rowHeight: 45 });
    expect(result.current.scrollHeight).toBe(4555);
  });

  it('fills a resized viewport including any partly scrolled row, then releases extra rows', () => {
    const { result, scrollTo } = setup();
    act(() => result.current.setViewportHeight(1240));
    expect(result.current.data).toHaveLength(24);
    scrollTo(25);
    expect(result.current.data).toHaveLength(25);
    expect(result.current.data[24]).toBe(24);
    act(() => result.current.setViewportHeight(300));
    expect(result.current.data).toHaveLength(20);
  });

  it('does not mount all the intervening merged rows when the row height changes', () => {
    const { result, props, rerender, scrollTo } = setup();
    const columns = [
      { key: 'group', index: 0, rowSpan: (a: number, b: number) => a % 2 === 0 && b === a + 1 },
    ];
    rerender({ ...props, columns, strictRowHeight: 100 });
    scrollTo(3001);
    expect(result.current.startIndex).toBe(30);
    rerender({ ...props, columns });
    expect(result.current.startIndex).toBe(60);
    expect(result.current.data).toHaveLength(21);
  });

  it('does not replay an earlier scroll request after the height changes', () => {
    const { result, props, rerender, scrollTo } = setup();
    const callback = jest.fn();
    act(() => result.current.scrollToIndex(25, callback));
    scrollTo(800);
    callback.mockClear();
    rerender({ ...props, strictRowHeight: 100 });
    expect(callback).not.toHaveBeenCalled();
    expect(result.current.startIndex).toBe(8);
  });

  it('reads only the rendered window when jumping through fixed-height rows', () => {
    const { result, props, rerender, scrollTo } = setup();
    let reads = 0;
    const rows = new Proxy(
      Array.from({ length: 10000 }, (_, i) => i),
      {
        get(target, key, receiver) {
          if (typeof key === 'string' && /^\d+$/.test(key)) reads++;
          return Reflect.get(target, key, receiver);
        },
      },
    );
    rerender({ ...props, data: rows });
    reads = 0;
    scrollTo(450025);
    expect(result.current.data[0]).toBe(9000);
    expect(result.current.data[19]).toBe(9019);
    expect(result.current.translateStyle).toBe('translate3d(0, -25px, 0)');
    expect(reads).toBeLessThanOrEqual(20);
  });
});
