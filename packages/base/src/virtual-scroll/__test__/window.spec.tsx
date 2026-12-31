import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { config, setConfig } from '../../config';
import Scroll from '../scroll';
import ScrollTable from '../scroll-table';
import VirtualList from '../virtual-scroll-list';
import type { VirtualListType } from '../virtual-scroll-list.type';

const originalDirection = config.direction;
const originalObserver = window.ResizeObserver;
let measure: (height: number) => void;

beforeEach(() => {
  jest.useFakeTimers();
  window.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      measure = (height) => {
        const contentRect = { height, width: 200 };
        this.callback([{ target, contentRect } as ResizeObserverEntry], this);
      };
    }
    unobserve() {}
    disconnect() {}
  };
});
afterEach(() => {
  cleanup();
  window.ResizeObserver = originalObserver;
  setConfig({ direction: originalDirection });
  jest.useRealTimers();
});

function size(container: HTMLElement) {
  const wrapper = container.querySelector<HTMLElement>('[data-soui-role="scroll"]')!;
  Object.defineProperties(wrapper, {
    clientHeight: { value: 60 },
    clientWidth: { value: 200 },
    scrollHeight: { value: 200, configurable: true },
    scrollWidth: { value: 500 },
  });
  act(() => {
    measure(60);
    jest.advanceTimersByTime(110);
  });
  return wrapper;
}

const data = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const settings = {
  height: 60,
  rowsInView: 3,
  lineHeight: 20,
  data,
  renderItem: (item: string) => <li>{item}</li>,
  tag: 'ul' as const,
};

it('preserves the within-row offset, scrolls by keyboard steps and resets after filtering', () => {
  const virtualRef = { current: {} as VirtualListType };
  const control = jest.fn();
  const list = (items: string[]) => (
    <VirtualList {...settings} data={items} virtualRef={virtualRef} onControlTypeChange={control} />
  );
  const { container, rerender } = render(list(data));
  const scroller = size(container);
  const labels = () => Array.from(container.querySelectorAll('li'), (li) => li.textContent);
  expect(labels()).toEqual(['A', 'B', 'C']);
  fireEvent.scroll(scroller, { target: { scrollTop: 65 } });
  expect(labels()).toEqual(['D', 'E', 'F']);
  expect(virtualRef.current.getCurrentIndex?.()).toBe(3);
  expect(virtualRef.current.getTop?.()).toBe(5);
  expect(container.querySelector('ul')!.style.transform).toBe('translate3d(0, -5px, 0)');

  scroller.scrollTo = jest.fn();
  virtualRef.current.scrollByStep?.(2, 5);
  expect(scroller.scrollTo).toHaveBeenCalledWith({ top: 105 });
  fireEvent.mouseMove(scroller);
  expect(control).toHaveBeenCalledWith('mouse');
  rerender(list(['X', 'Y']));
  expect(labels()).toEqual(['X', 'Y']);
  expect(virtualRef.current.getCurrentIndex?.()).toBe(0);
  expect(scroller.scrollTop).toBe(0);
});

it('respects measured row heights, keeps the current window on append and includes odd padding at the end', () => {
  let report: (index: number, height: number) => void;
  const list = (items: string[]) => (
    <VirtualList
      {...settings}
      data={items}
      keepScrollTop
      dynamicVirtual
      paddingY={3}
      renderItem={(item: string, index: number, _: number, setHeight: typeof report) => {
        report = setHeight;
        return (
          <li>
            {index}:{item}
          </li>
        );
      }}
    />
  );
  const { container, rerender } = render(list(data));
  const scroller = size(container);
  const padding = () => (scroller.lastElementChild as HTMLElement).style.paddingTop;
  expect(padding()).toBe('147px');
  act(() => {
    report(0, 40);
    report(0, 40);
  });
  expect(padding()).toBe('167px');
  fireEvent.scroll(scroller, { target: { scrollTop: 41 } });
  expect(container.querySelector('li')!.textContent).toBe('1:B');
  rerender(list([...data, 'K']));
  expect(scroller.scrollTop).toBe(41);
  expect(container.querySelector('li')!.textContent).toBe('1:B');
  expect(padding()).toBe('187px');
});

it('preserves the latest scrollbar ratio when a measured row grows during a drag', () => {
  let report: (index: number, height: number) => void;
  const { container } = render(
    <VirtualList
      {...settings}
      renderItem={(item: string, _i: number, _j: number, setHeight: typeof report) => {
        report = setHeight;
        return <li>{item}</li>;
      }}
    />,
  );
  const scroller = size(container);
  fireEvent.mouseDown(scroller);
  fireEvent.scroll(scroller, { target: { scrollTop: 35 } });
  act(() => {
    report(0, 40);
  });
  fireEvent.scroll(scroller, { target: { scrollTop: 70 } });
  fireEvent.mouseUp(scroller);
  Object.defineProperty(scroller, 'scrollHeight', { value: 220 });
  act(() => {
    jest.advanceTimersByTime(130);
  });
  expect(scroller.scrollTop).toBe(80);
  expect(container.querySelector('li')?.textContent).toBe('D');
});

const scrollers = [
  { name: 'Scroll', Component: Scroll },
  { name: 'ScrollTable', Component: ScrollTable },
];

it.each(scrollers)(
  '$name normalizes drag, overscroll, nested scroll and bottom events',
  ({ Component }) => {
    const onScroll = jest.fn();
    const onScrollToBottom = jest.fn();
    const tableRef = { current: document.createElement('div') };
    const { container } = render(
      <Component
        tableRef={tableRef}
        scrollWidth={500}
        scrollHeight={200}
        height='60px'
        onScroll={onScroll}
        onScrollToBottom={onScrollToBottom}
      >
        <span>row</span>
      </Component>,
    );
    const scroller = size(container);
    fireEvent.mouseDown(scroller);
    fireEvent.scroll(scroller, { target: { scrollLeft: 150, scrollTop: 70 } });
    expect(onScroll).toHaveBeenLastCalledWith({
      scrollLeft: 150,
      scrollTop: 70,
      x: 0.5,
      y: 0.5,
      height: 60,
      width: 200,
      fromDrag: true,
    });
    fireEvent.mouseUp(scroller);
    fireEvent.scroll(scroller, { target: { scrollLeft: 299.6, scrollTop: 140 } });
    expect(onScroll).toHaveBeenLastCalledWith(
      expect.objectContaining({ scrollLeft: 300, x: 1, y: 1, fromDrag: false }),
    );
    expect(onScrollToBottom).toHaveBeenCalledTimes(1);
    fireEvent.scroll(scroller, { target: { scrollTop: -3, scrollLeft: -1 } });
    expect(onScroll).toHaveBeenLastCalledWith(expect.objectContaining({ x: 0, y: 0 }));
    scroller.scrollTop = 20;
    const inner = scroller.querySelector('[data-soui-role="scroll-container"]')!;
    fireEvent.scroll(inner, { target: { scrollTop: 15 } });
    expect(scroller.scrollTop).toBe(35);
    expect(inner.scrollTop).toBe(0);
  },
);

it.each(scrollers)('$name reports positive progress for negative RTL offsets', ({ Component }) => {
  setConfig({ direction: 'rtl' });
  const onScroll = jest.fn();
  const tableRef = { current: document.createElement('div') };
  const { container } = render(
    <Component tableRef={tableRef} scrollWidth={500} scrollHeight={200} onScroll={onScroll}>
      <span>row</span>
    </Component>,
  );
  const scroller = size(container);
  fireEvent.scroll(scroller, { target: { scrollLeft: -150 } });
  expect(onScroll).toHaveBeenLastCalledWith(expect.objectContaining({ scrollLeft: -150, x: 0.5 }));
  fireEvent.scroll(scroller, { target: { scrollLeft: -299.8 } });
  expect(onScroll).toHaveBeenLastCalledWith(expect.objectContaining({ scrollLeft: -300, x: 1 }));
  fireEvent.scroll(scroller, { target: { scrollLeft: 3 } });
  expect(onScroll).toHaveBeenLastCalledWith(expect.objectContaining({ scrollLeft: 0, x: 0 }));
});

it('restores percentage height after the parent becomes visible again', () => {
  const table = document.createElement('div');
  table.style.height = '100%';
  let visible = true;
  Object.defineProperties(table, {
    clientHeight: { get: () => (visible ? 60 : 0) },
    offsetParent: { get: () => (visible ? document.body : null) },
  });
  const view = (height: number) => (
    <ScrollTable tableRef={{ current: table }} scrollHeight={height} scrollWidth={500}>
      <span>row</span>
    </ScrollTable>
  );
  const { container, rerender } = render(view(200));
  size(container);
  visible = false;
  rerender(view(220));
  expect(table.style.height).toBe('60px');
  visible = true;
  rerender(view(240));
  expect(table.style.height).toBe('100%');
  expect(table.hasAttribute('data-was-hidden')).toBe(false);
});

it('falls back to a full table only if an unconstrained viewport grows to its content', () => {
  const table = document.createElement('div');
  const fallback = jest.fn();
  const { container } = render(
    <ScrollTable
      tableRef={{ current: table }}
      scrollHeight={500}
      scrollWidth={400}
      setFakeVirtual={fallback}
    >
      <span>row</span>
    </ScrollTable>,
  );
  const inner = container.querySelector('[data-soui-role="scroll-container"]')!;
  Object.defineProperty(inner, 'offsetParent', { value: table });
  const scroller = size(container);
  expect(fallback).not.toHaveBeenCalled();
  Object.defineProperty(scroller, 'scrollHeight', { value: 60 });
  act(() => {
    measure(90);
    jest.advanceTimersByTime(110);
  });
  expect(fallback).toHaveBeenCalledWith(true);
});

it('compensates the scroll offset once when scrolling back reveals a taller item', () => {
  type Report = (index: number, height: number) => void;
  function MeasuredItem({ item, index, report }: { item: string; index: number; report: Report }) {
    React.useLayoutEffect(() => {
      report(index, item === 'E' ? 32 : 20);
    }, [item, index, report]);
    return <li>{item}</li>;
  }
  const { container } = render(
    <VirtualList
      {...settings}
      dynamicVirtual
      renderItem={(item: string, index: number, _i: number, report: Report) => (
        <MeasuredItem item={item} index={index} report={report} />
      )}
    />,
  );
  const scroller = size(container);
  fireEvent.scroll(scroller, { target: { scrollTop: 100 } });
  expect(container.querySelector('li')!.textContent).toBe('F');
  fireEvent.scroll(scroller, { target: { scrollTop: 83 } });
  expect(container.querySelector('li')!.textContent).toBe('E');
  expect(scroller.scrollTop).toBe(95);
  expect(container.querySelector('ul')!.style.transform).toBe('translate3d(0, -15px, 0)');
  fireEvent.scroll(scroller);
  expect(scroller.scrollTop).toBe(95);
});
