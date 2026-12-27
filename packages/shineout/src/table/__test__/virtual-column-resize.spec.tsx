import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import Table from '..';

const originalResizeObserver = window.ResizeObserver;
const observers = new Map<Element, () => void>();

beforeEach(() => {
  jest.useFakeTimers();
  window.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      observers.set(target, () => {
        const contentRect = { width: target.clientWidth, height: target.clientHeight };
        this.callback([{ target, contentRect } as ResizeObserverEntry], this);
      });
    }
    unobserve(target: Element) {
      observers.delete(target);
    }
    disconnect() {}
  };
});

afterEach(() => {
  observers.clear();
  window.ResizeObserver = originalResizeObserver;
  jest.useRealTimers();
});

it.each([false, true])('updates virtual columns on container resize (virtual=%s)', (virtual) => {
  const columns = Array.from({ length: 12 }, (_, i) => ({
    title: `H${i + 1}`,
    width: 100,
    render: () => `C${i + 1}`,
  }));
  const onScroll = jest.fn();
  const { container } = render(
    <Table
      keygen='id'
      columns={columns}
      data={[{ id: 1 }]}
      width={1200}
      height={200}
      virtual={virtual}
      virtualColumn={{ overscan: 0 }}
      onScroll={onScroll}
    />,
  );
  const scroller = virtual
    ? container.querySelector<HTMLElement>('[data-soui-role="scroll"]')!
    : container.querySelector('table')!.parentElement!;
  let width = 300;
  Object.defineProperties(scroller, {
    clientWidth: { get: () => width },
    clientHeight: { value: 200 },
    scrollWidth: { value: 1200 },
  });
  const resize = (next: number) => {
    width = next;
    act(() => {
      observers.get(scroller)!();
      jest.advanceTimersByTime(20);
    });
  };
  const labels = (selector: string) =>
    Array.from(container.querySelectorAll(selector), (cell) => cell.textContent).filter(Boolean);

  fireEvent.scroll(scroller, { target: { scrollLeft: 400 } });
  expect(labels('tbody td')).toEqual(['C5', 'C6', 'C7']);
  onScroll.mockClear();

  resize(600);
  expect(labels('thead th')).toEqual(['H5', 'H6', 'H7', 'H8', 'H9', 'H10']);
  expect(labels('tbody td')).toEqual(['C5', 'C6', 'C7', 'C8', 'C9', 'C10']);

  resize(200);
  expect(labels('thead th')).toEqual(['H5', 'H6']);
  expect(labels('tbody td')).toEqual(['C5', 'C6']);
  expect(scroller.scrollLeft).toBe(400);
  expect(onScroll).not.toHaveBeenCalled();
});
