import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { utils } from 'shineout';
import { util } from '@sheinx/hooks';

const { element, position } = utils;
afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe.each([
  ['public', utils.normalizeWheel],
  ['virtual list', util.NormalizeWheel],
] as const)('%s wheel events', (_, normalize) => {
  it('distinguishes pixel, line and page units in both directions', () => {
    expect(normalize(new WheelEvent('wheel', { deltaX: -4, deltaY: 8 }))).toEqual({
      spinX: -1,
      spinY: 1,
      pixelX: -4,
      pixelY: 8,
    });
    expect(normalize(new WheelEvent('wheel', { deltaX: 2, deltaY: -3, deltaMode: 1 }))).toEqual({
      spinX: 1,
      spinY: -1,
      pixelX: 80,
      pixelY: -120,
    });
    expect(normalize(new WheelEvent('wheel', { deltaY: 1, deltaMode: 2 }))).toEqual({
      spinX: 0,
      spinY: 1,
      pixelX: 0,
      pixelY: 800,
    });
  });
  it('uses explicit axis deltas in legacy wheel events', () => {
    expect(
      normalize({ wheelDelta: 120, wheelDeltaX: 240, wheelDeltaY: -120 } as util.OldWheelEvent),
    ).toEqual({
      spinX: -2,
      spinY: 1,
      pixelX: -20,
      pixelY: 10,
    });
    expect(normalize({ axis: 1, HORIZONTAL_AXIS: 1, detail: 2 } as util.OldWheelEvent)).toEqual({
      spinX: 2,
      spinY: 0,
      pixelX: 20,
      pixelY: 0,
    });
  });
});

it('positions an overlay relative to a container with nonzero offsets', () => {
  const trigger = document.createElement('button');
  const container = document.createElement('section');
  jest.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
    left: 60,
    top: 100,
    right: 160,
    bottom: 140,
    width: 100,
    height: 40,
    x: 60,
    y: 100,
  } as DOMRect);
  jest.spyOn(container, 'getBoundingClientRect').mockReturnValue({
    left: 10,
    top: 20,
    right: 310,
    bottom: 320,
    width: 300,
    height: 300,
  } as DOMRect);
  expect(element.copyBoundingClientRect(trigger)).toEqual({
    left: 60,
    top: 100,
    right: 160,
    bottom: 140,
    width: 100,
    height: 40,
    x: 60,
    y: 100,
  });
  const positions = [
    ['top-left', '50px', '80px', 'auto'],
    ['top', '100px', '80px', 'auto'],
    ['top-right', 'auto', '80px', '150px'],
    ['left-top', '50px', '80px', 'auto'],
    ['left', '50px', '100px', 'auto'],
    ['right-top', '150px', '80px', 'auto'],
    ['right', '150px', '100px', 'auto'],
    ['bottom-left', '50px', '120px', 'auto'],
    ['bottom', '100px', '120px', 'auto'],
    ['bottom-right', 'auto', '120px', '150px'],
    ['cover', '50px', '80px', 'auto'],
  ];
  for (const [side, left, top, right] of positions) {
    expect(position.getPosition(side, trigger, container)).toEqual({
      left,
      top,
      right,
      bottom: 'auto',
    });
  }
});

it('filters resize events by direction and cancels a delayed notification on unsubscribe', () => {
  const original = window.ResizeObserver;
  const disconnect = jest.fn();
  let notify!: (width: number, height: number) => void;
  window.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      notify = (width, height) =>
        callback([{ contentRect: { width, height } } as ResizeObserverEntry], this);
    }
    disconnect = disconnect;
    observe() {}
    unobserve() {}
  };
  jest.useFakeTimers();
  try {
    const host = document.createElement('div');
    Object.defineProperties(host, { clientWidth: { value: 200 }, clientHeight: { value: 100 } });
    const resized = jest.fn();
    const stop = element.addResizeObserver(host, resized, { direction: 'x', timer: 20 });
    notify(200, 180);
    jest.advanceTimersByTime(30);
    expect(resized).not.toHaveBeenCalled();
    notify(240, 180);
    notify(260, 180);
    jest.advanceTimersByTime(20);
    expect(resized).toHaveBeenCalledTimes(1);
    expect(resized.mock.calls[0][0][0].contentRect).toEqual({ width: 260, height: 180 });
    notify(300, 180);
    stop();
    jest.advanceTimersByTime(50);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(resized).toHaveBeenCalledTimes(1);
  } finally {
    window.ResizeObserver = original;
  }
});

it('selects editable content then collapses the caret to its end', () => {
  const { getByText } = render(
    <section>
      <div tabIndex={0}>Edit me</div>
    </section>,
  );
  const editor = getByText('Edit me');
  expect(element.getParent(editor, 'section')).toBe(editor.parentElement);
  expect(element.getParent(editor, editor)).toBe(editor);
  expect(element.getParent(editor, 'form')).toBeNull();
  element.focusElement.select(editor);
  expect(window.getSelection()?.toString()).toBe('Edit me');
  element.focusElement.end(editor);
  expect(document.activeElement).toBe(editor);
  expect(window.getSelection()?.isCollapsed).toBe(true);
  expect(element.getCursorOffset(7)).toBe(1);
  window.getSelection()?.removeAllRanges();
});

it('inserts only plain clipboard text and supports multiline and custom separators', () => {
  const property = Object.getOwnPropertyDescriptor(document, 'execCommand');
  const insert = jest.fn();
  Object.defineProperty(document, 'execCommand', { configurable: true, value: insert });
  const getData = jest.fn(() => 'A\r\nB\tC');
  const event = {
    clipboardData: { getData },
    preventDefault: jest.fn(),
  } as unknown as React.ClipboardEvent;
  const before = jest.fn();
  try {
    element.preventPasteFile(event, before);
    element.preventPasteFile(event, before, { convertBr: '-' });
    element.preventPasteFile(event, before, { noLineBreak: false });
    expect(getData).toHaveBeenCalledWith('text/plain');
    expect(event.preventDefault).toHaveBeenCalledTimes(3);
    expect(before.mock.calls).toEqual([['A B C'], ['A-B-C'], ['A\r\nB\tC']]);
    expect(insert.mock.calls).toEqual([
      ['insertText', false, 'A B C'],
      ['insertText', false, 'A-B-C'],
      ['insertText', false, 'A\r\nB\tC'],
    ]);
  } finally {
    if (property) Object.defineProperty(document, 'execCommand', property);
    else Reflect.deleteProperty(document, 'execCommand');
  }
});

it('sends cancelable events to the owning form without notifying its parent', () => {
  const parent = document.createElement('section');
  const form = parent.appendChild(document.createElement('form'));
  const outer = jest.fn();
  const inner = jest.fn();
  parent.addEventListener('validate', outer);
  form.addEventListener('validate', inner);
  element.dispatchEvent(form, 'validate', { field: 'city' });
  expect(inner).toHaveBeenCalledWith(
    expect.objectContaining({ cancelable: true, detail: { field: 'city' } }),
  );
  expect(outer).not.toHaveBeenCalled();
});
