import { act, cleanup, renderHook } from '@testing-library/react';
import { useCollapseAnimation } from '..';

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  cleanup();
  jest.useRealTimers();
});

function setup(isOpen: boolean) {
  const parent = document.createElement('div');
  const element = parent.appendChild(document.createElement('section'));
  Object.defineProperty(element, 'scrollHeight', { value: 120 });
  const ref = { current: element };
  const hook = renderHook(
    ({ open, disabled }) =>
      useCollapseAnimation(ref, {
        isOpen: open,
        disabled,
        duration: 100,
        timingFunction: 'linear',
        parentOpenClassName: 'expanded active',
      }),
    { initialProps: { open: isOpen, disabled: false } },
  );
  return { ...hook, parent, element };
}

it('measures the content before expanding and removes temporary classes after closing', () => {
  const { element, parent, result, rerender } = setup(false);
  expect(result.current.shouldHide).toBe(true);
  expect(element.style.height).toBe('0px');
  rerender({ open: true, disabled: false });
  expect(result.current.shouldHide).toBe(false);
  act(() => {
    jest.advanceTimersByTime(20);
  });
  expect(element.style.height).toBe('120px');
  expect(element.style.opacity).toBe('1');
  expect(element.style.transition).toContain('height 100ms linear');
  act(() => {
    jest.advanceTimersByTime(100);
  });
  expect(element.style.height).toBe('');
  expect(element.style.overflow).toBe('');
  rerender({ open: false, disabled: false });
  expect(parent.classList.contains('expanded')).toBe(true);
  expect(parent.classList.contains('active')).toBe(true);
  expect(result.current).toEqual({ shouldHide: false, shouldKeepOpen: true });
  act(() => {
    jest.advanceTimersByTime(20);
  });
  expect(element.style.height).toBe('0px');
  expect(element.style.opacity).toBe('0');
  act(() => {
    jest.advanceTimersByTime(100);
  });
  expect(result.current).toEqual({ shouldHide: true, shouldKeepOpen: false });
  expect(parent.className).toBe('');
});

it('cancels an in-progress close when reopened and respects disabled transitions', () => {
  const { element, result, rerender, unmount } = setup(true);
  expect(element.style.height).toBe('');
  rerender({ open: false, disabled: false });
  act(() => {
    jest.advanceTimersByTime(40);
  });
  rerender({ open: true, disabled: false });
  act(() => {
    jest.advanceTimersByTime(130);
  });
  expect(result.current).toEqual({ shouldHide: false, shouldKeepOpen: false });
  expect(element.style.height).toBe('');
  rerender({ open: false, disabled: true });
  expect(result.current).toEqual({ shouldHide: true, shouldKeepOpen: false });
  expect(element.style.transition).toBe('');
  rerender({ open: true, disabled: true });
  expect(result.current.shouldHide).toBe(false);
  rerender({ open: true, disabled: false });
  rerender({ open: false, disabled: false });
  act(() => {
    jest.advanceTimersByTime(20);
  });
  unmount();
  expect(jest.getTimerCount()).toBe(0);
});
