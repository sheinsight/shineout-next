import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import VirtualList from '../virtual-scroll-list';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

function mountList() {
  let measure: (index: number, height: number) => void;
  const data = Array.from({ length: 40 }, (_, i) => i);
  const list = (data: number[]) => (
    <VirtualList
      height={200}
      lineHeight={40}
      tagClassName='rows'
      rowsInView={8}
      data={data}
      keepScrollTop
      renderItem={(item: number, _: number, __: number, setHeight: typeof measure) => {
        measure = setHeight;
        return <div>{item}</div>;
      }}
    />
  );
  const view = render(list(data));
  const el = view.container.querySelector<HTMLDivElement>('[data-soui-role="scroll"]')!;
  Object.defineProperties(el, {
    clientHeight: { value: 200 },
    scrollHeight: { value: 1600, writable: true },
  });
  Object.defineProperties(el.firstElementChild!, {
    clientHeight: { value: 200 },
    offsetParent: { value: el },
  });
  view.rerender(list(data));
  fireEvent.mouseDown(el);
  fireEvent.scroll(el, { target: { scrollTop: 700 } });
  fireEvent.mouseUp(el);
  return {
    el,
    shrink: (length = 3) => view.rerender(list(data.slice(0, length))),
    measureRow: () => act(() => measure(21, 80)),
  };
}

test('a late list measurement resizes the spacer after an idle drag', () => {
  const { el, measureRow } = mountList();
  const first = el.querySelector<HTMLElement>('.rows')!;
  expect(first.firstElementChild?.textContent).toBe('17');
  expect(first.style.transform).toBe('translate3d(0, -20px, 0)');
  const spacer = el.lastElementChild as HTMLDivElement;
  expect(spacer.style.paddingTop).toBe('1400px');
  act(() => {
    jest.advanceTimersByTime(121);
  });
  measureRow();
  expect(spacer.style.paddingTop).toBe('1440px');
  expect(el.scrollTop).toBe(700);
});

test('a wheel event supersedes the old list drag ratio', () => {
  const { el, measureRow } = mountList();
  measureRow();
  expect((el.lastElementChild as HTMLDivElement).style.paddingTop).toBe('1400px');
  fireEvent.scroll(el, { target: { scrollTop: 755, scrollHeight: 1640 } });
  act(() => {
    jest.advanceTimersByTime(400);
  });
  expect(el.scrollTop).toBe(755);
  expect((el.lastElementChild as HTMLDivElement).style.paddingTop).toBe('1440px');
});

test('a list drag keeps its ratio after the new height is committed', () => {
  const { el, measureRow } = mountList();
  const spacer = el.lastElementChild as HTMLDivElement;
  measureRow();
  Object.assign(el, { scrollHeight: 1640 });
  act(() => {
    jest.advanceTimersByTime(119);
  });
  expect(spacer.style.paddingTop).toBe('1400px');
  expect(el.scrollTop).toBe(700);
  act(() => {
    jest.advanceTimersByTime(2);
  });
  expect(spacer.style.paddingTop).toBe('1440px');
  expect(el.scrollTop).toBe(720);
});

test('shortening the list past the viewport resets the old drag and shows the remaining rows', () => {
  const { el, shrink, measureRow } = mountList();
  measureRow();
  shrink();
  expect(el.textContent?.trim()).toBe('012');
  act(() => {
    jest.advanceTimersByTime(400);
  });
  expect(el.scrollTop).toBe(0);
  expect((el.lastElementChild as HTMLDivElement).style.paddingTop).toBe('0px');
});

test('keepScrollTop reaches the new bottom when the shortened list still scrolls', () => {
  const { el, shrink } = mountList();
  shrink(15);
  expect(el.scrollTop).toBe(400);
  const rows = el.querySelector<HTMLElement>('.rows')!;
  expect(rows.firstElementChild?.textContent).toBe('7');
  expect(rows.lastElementChild?.textContent).toBe('14');
  expect(rows.style.transform).toBe('translate3d(0, -120px, 0)');
  act(() => {
    jest.advanceTimersByTime(400);
  });
  expect(el.scrollTop).toBe(400);
});
