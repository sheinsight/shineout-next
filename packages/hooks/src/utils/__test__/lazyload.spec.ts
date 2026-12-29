import { fireEvent } from '@testing-library/react';
import { addStack, removeStack } from '../lazyload';

const original = Object.getOwnPropertyDescriptor(window, 'IntersectionObserver');
const subscriptions: Array<string | null> = [];

afterEach(() => {
  subscriptions.splice(0).forEach((id) => removeStack(id, true));
  if (original) Object.defineProperty(window, 'IntersectionObserver', original);
  else Reflect.deleteProperty(window, 'IntersectionObserver');
  jest.restoreAllMocks();
  jest.useRealTimers();
});

function target(top: number, bottom: number) {
  const node = document.createElement('div');
  jest.spyOn(node, 'getBoundingClientRect').mockReturnValue({ top, bottom } as DOMRect);
  return node;
}

it('debounces fallback scroll events, checks the margin, and stops after cancellation', () => {
  jest.useFakeTimers();
  Reflect.deleteProperty(window, 'IntersectionObserver');
  const container = target(100, 300);
  const element = target(340, 390);
  const render = jest.fn();
  const id = addStack({ container, element, offset: 10, render, noRemove: true });
  subscriptions.push(id);
  expect(render).not.toHaveBeenCalled();
  jest
    .spyOn(element, 'getBoundingClientRect')
    .mockReturnValue({ top: 310, bottom: 360 } as DOMRect);
  fireEvent.scroll(container);
  jest.advanceTimersByTime(50);
  fireEvent.scroll(container);
  jest.advanceTimersByTime(50);
  expect(render).not.toHaveBeenCalled();
  jest.advanceTimersByTime(30);
  expect(render).toHaveBeenCalledTimes(1);
  fireEvent.scroll(container);
  removeStack(id, true);
  jest.advanceTimersByTime(100);
  expect(render).toHaveBeenCalledTimes(1);
  expect(addStack({ container, element, offset: 20, render })).toBeNull();
  expect(render).toHaveBeenCalledTimes(2);
});

it('observes within a fixed scrolling parent and releases a one-shot target after entry', () => {
  const disconnect = jest.fn();
  const observe = jest.fn();
  let notify!: (ratio: number) => void;
  const create = jest.fn().mockImplementation((callback: IntersectionObserverCallback) => {
    const observer = { disconnect, observe } as unknown as IntersectionObserver;
    notify = (ratio) =>
      callback(
        [{ isIntersecting: false, intersectionRatio: ratio } as IntersectionObserverEntry],
        observer,
      );
    return observer;
  });
  Object.defineProperty(window, 'IntersectionObserver', { value: create, configurable: true });
  const outer = target(0, 600);
  const panel = outer.appendChild(target(20, 180));
  panel.style.cssText = 'position:fixed;overflow:auto';
  const element = panel.appendChild(target(350, 400));
  const render = jest.fn();
  const offscreen = jest.fn();
  subscriptions.push(addStack({ element, container: outer, offset: 16, render, offscreen }));
  expect(create).toHaveBeenCalledWith(expect.any(Function), { root: panel, rootMargin: '16px' });
  expect(observe).toHaveBeenCalledWith(element);
  notify(0);
  expect(offscreen).toHaveBeenCalledTimes(1);
  expect(render).not.toHaveBeenCalled();
  notify(0.5);
  expect(render).toHaveBeenCalledTimes(1);
  expect(disconnect).toHaveBeenCalledTimes(1);
  panel.style.overflow = 'visible';
  subscriptions.push(addStack({ element, container: outer, offset: 0, render, noRemove: true }));
  expect(create).toHaveBeenLastCalledWith(expect.any(Function), { root: null, rootMargin: '0px' });
  notify(1);
  notify(0);
  notify(1);
  expect(render).toHaveBeenCalledTimes(3);
  expect(disconnect).toHaveBeenCalledTimes(1);
});
