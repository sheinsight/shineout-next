import { addResizeObserver } from '../dom/element';

const original = window.ResizeObserver;
afterEach(() => {
  jest.useRealTimers();
  if (original) window.ResizeObserver = original;
  else Reflect.deleteProperty(window, 'ResizeObserver');
});

it('forwards the native observer and reports the initial size for a direction flag', () => {
  const instances: ResizeObserver[] = [];
  const callbacks: ResizeObserverCallback[] = [];
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    constructor(callback: ResizeObserverCallback) {
      instances.push(this);
      callbacks.push(callback);
    }
  };
  const el = document.createElement('div');
  Object.defineProperties(el, { clientWidth: { value: 180 }, clientHeight: { value: 90 } });
  const raw = jest.fn();
  const change = jest.fn();
  const off = addResizeObserver(el, raw);
  const stop = addResizeObserver(el, change, { direction: true });
  const entries = [{ contentRect: { width: 180, height: 90 } } as ResizeObserverEntry];
  callbacks.forEach((cb, i) => cb(entries, instances[i]));
  expect(raw).toHaveBeenCalledWith(entries, instances[0]);
  expect(change).toHaveBeenCalledWith(entries, { x: false, y: false });
  stop();
  off();
});

it('removes the debounced fallback and cancels pending calls', () => {
  Reflect.deleteProperty(window, 'ResizeObserver');
  jest.useFakeTimers();
  const handler = jest.fn();
  const off = addResizeObserver(document.createElement('div'), handler, { timer: 10 });
  const event = new Event('resize');
  window.dispatchEvent(event);
  jest.advanceTimersByTime(10);
  expect(handler).toHaveBeenCalledWith(event);
  window.dispatchEvent(event);
  off();
  window.dispatchEvent(event);
  jest.advanceTimersByTime(20);
  expect(handler).toHaveBeenCalledTimes(1);
});
