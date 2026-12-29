import React, { useRef } from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { addResizeObserver } from '../../../utils/dom/element';
import { useResize } from '..';

const original = window.ResizeObserver;
const entries = (width: number, height: number) => [
  { contentRect: { width, height } } as ResizeObserverEntry,
];

function mockObserver() {
  const observers: { emit: (w: number, h: number) => void; disconnect: jest.Mock }[] = [];
  window.ResizeObserver = class {
    disconnect = jest.fn();
    observe() {}
    unobserve() {}
    constructor(callback: ResizeObserverCallback) {
      observers.push({
        emit: (w, h) => callback(entries(w, h), this),
        disconnect: this.disconnect,
      });
    }
  };
  return observers;
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  if (original) window.ResizeObserver = original;
  else Reflect.deleteProperty(window, 'ResizeObserver');
});

it('reports both axes when a column resize is followed by a height change in one delay', () => {
  const observers = mockObserver();
  const onResize = jest.fn();
  const element = document.createElement('div');
  Object.defineProperties(element, { clientWidth: { value: 400 }, clientHeight: { value: 240 } });
  const stop = addResizeObserver(element, onResize, { direction: true, timer: 10 });
  const { emit } = observers[0];
  emit(380, 240);
  jest.advanceTimersByTime(6);
  emit(380, 260);
  jest.advanceTimersByTime(9);
  expect(onResize).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  expect(onResize).toHaveBeenCalledWith([{ contentRect: { width: 380, height: 260 } }], {
    x: true,
    y: true,
  });
  emit(390, 260);
  emit(380, 260);
  jest.advanceTimersByTime(10);
  expect(onResize).toHaveBeenCalledTimes(1);
  emit(380, 270);
  jest.advanceTimersByTime(10);
  expect(onResize.mock.calls[1][1]).toEqual({ x: false, y: true });
  stop();
});

it('accepts the first visible size and checks for changes while the element was hidden', () => {
  const observers = mockObserver();
  const handler = jest.fn();
  const stop = addResizeObserver(document.createElement('div'), handler, {
    direction: 'y',
    lazy: true,
  });
  const { emit } = observers[0];
  emit(0, 0);
  emit(400, 40);
  emit(0, 0);
  emit(400, 40);
  emit(0, 0);
  emit(400, 76);
  expect(handler).toHaveBeenCalledTimes(2);
  expect(handler.mock.calls[1][0][0].contentRect.height).toBe(76);
  stop();
});

it('cancels work for hidden and disconnected elements, including late observer delivery', () => {
  const observers = mockObserver();
  const handler = jest.fn();
  const stop = addResizeObserver(document.createElement('div'), handler, { timer: 20 });
  const { emit, disconnect } = observers[0];
  emit(400, 200);
  emit(0, 0);
  jest.advanceTimersByTime(20);
  expect(handler).not.toHaveBeenCalled();
  emit(420, 240);
  stop();
  stop();
  emit(440, 300);
  jest.advanceTimersByTime(20);
  expect(handler).not.toHaveBeenCalled();
  expect(disconnect).toHaveBeenCalledTimes(1);
});

function View({ name, cb, timer = 10 }: { name: string; cb: () => void; timer?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { width, height } = useResize({ targetRef: ref, cb, timer });
  return (
    <div key={name} ref={ref}>
      {width}x{height}
    </div>
  );
}

it('observes the committed node and uses the latest callback while a resize is pending', () => {
  const observers = mockObserver();
  const first = jest.fn();
  const next = jest.fn();
  const view = render(<View name='first' cb={first} />);
  view.rerender(<View name='first' cb={first} />);
  const old = observers[observers.length - 1];
  old.emit(180, 60);
  view.rerender(<View name='next' cb={next} />);
  act(() => {
    jest.advanceTimersByTime(10);
  });
  expect(first).not.toHaveBeenCalled();
  expect(old.disconnect).toHaveBeenCalledTimes(1);
  const current = observers[observers.length - 1];
  current.emit(360, 220);
  view.rerender(<View name='next' cb={first} />);
  act(() => {
    jest.advanceTimersByTime(10);
  });
  expect(view.container.textContent).toBe('360x220');
  expect(first).toHaveBeenCalledWith(360, 220);
  expect(next).not.toHaveBeenCalled();
  view.unmount();
  expect(current.disconnect).toHaveBeenCalledTimes(1);
});

it('measures the viewport on window resize without ResizeObserver and stops on unmount', () => {
  Reflect.deleteProperty(window, 'ResizeObserver');
  const cb = jest.fn();
  const view = render(<View name='viewport' cb={cb} />);
  Object.defineProperties(view.container.firstElementChild!, {
    clientWidth: { value: 456 },
    clientHeight: { value: 224 },
  });
  fireEvent.resize(window);
  act(() => {
    jest.advanceTimersByTime(10);
  });
  expect(view.container.textContent).toBe('456x224');
  expect(cb).toHaveBeenCalledWith(456, 224);
  view.unmount();
  fireEvent.resize(window);
  act(() => {
    jest.advanceTimersByTime(10);
  });
  expect(cb).toHaveBeenCalledTimes(1);
});

it('does not notify a suspended render that has not committed', () => {
  const observers = mockObserver();
  const visible = jest.fn();
  const pending = jest.fn();
  const started = jest.fn();
  const wait = new Promise<void>(() => {});
  function Target({ loading }: { loading: boolean }) {
    const targetRef = useRef<HTMLDivElement>(null);
    useResize({ targetRef, timer: 0, cb: loading ? pending : visible });
    if (loading) {
      started();
      throw wait;
    }
    return <div ref={targetRef}>ready</div>;
  }
  const screen = (loading: boolean) => (
    <React.Suspense fallback='loading'>
      <Target loading={loading} />
    </React.Suspense>
  );
  const view = render(screen(false));
  act(() => React.startTransition(() => view.rerender(screen(true))));
  expect(started).toHaveBeenCalled();
  expect(view.container.textContent).toBe('ready');
  act(() => observers[observers.length - 1].emit(194, 23));
  expect(visible).toHaveBeenCalledWith(194, 23);
  expect(pending).not.toHaveBeenCalled();
  view.unmount();
});

it('replaces the delay without allowing an earlier pending call to run', () => {
  const observers = mockObserver();
  const cb = jest.fn();
  const view = render(<View name='first' cb={cb} timer={100} />);
  observers[0].emit(123, 100);
  view.rerender(<View name='first' cb={cb} timer={10} />);
  observers[observers.length - 1].emit(456, 200);
  act(() => {
    jest.advanceTimersByTime(9);
  });
  expect(cb).not.toHaveBeenCalled();
  act(() => {
    jest.advanceTimersByTime(1);
  });
  expect(cb).toHaveBeenCalledWith(456, 200);
  act(() => {
    jest.advanceTimersByTime(100);
  });
  expect(cb).toHaveBeenCalledTimes(1);
  view.unmount();
});

it('avoids repeated layout reads while a viewport remains hidden', () => {
  mockObserver();
  const cb = jest.fn();
  const view = render(<View name='hidden' cb={cb} />);
  const read = jest.fn(() => 0);
  Object.defineProperty(view.container.firstElementChild!, 'clientHeight', { get: read });
  view.rerender(<View name='hidden' cb={cb} />);
  read.mockClear();
  for (let i = 0; i < 10; i++) view.rerender(<View name='hidden' cb={cb} />);
  expect(read).not.toHaveBeenCalled();
  view.unmount();
});

it('keeps an observed zero content height even when padding makes clientHeight positive', () => {
  const observers = mockObserver();
  const cb = jest.fn();
  const view = render(<View name='padded' cb={cb} timer={0} />);
  Object.defineProperties(view.container.firstElementChild!, {
    clientWidth: { value: 310 },
    clientHeight: { value: 10 },
  });
  act(() => observers[0].emit(300, 0));
  expect(cb).toHaveBeenCalledWith(300, 0);
  expect(view.container.textContent).toBe('300x0');
  view.unmount();
});
