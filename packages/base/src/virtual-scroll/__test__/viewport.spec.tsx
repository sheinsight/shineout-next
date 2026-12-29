import React, { createRef } from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { setConfig } from 'shineout';
import Scroll from '../scroll';
import TableScroll from '../scroll-table';

const dimensions = { scrollWidth: 800, scrollHeight: 1000, height: '100%' };

describe.each([
  ['list', Scroll],
  ['table', TableScroll],
] as const)('%s virtual viewport', (_, Viewport) => {
  afterEach(async () => {
    await act(async () => setConfig({ direction: 'ltr' }));
  });

  it('uses the real viewport and rounds fractional offsets at the scroll boundary', () => {
    const ref = createRef<HTMLDivElement>();
    const onScroll = jest.fn();
    const bottom = jest.fn();
    const view = render(
      <Viewport
        {...dimensions}
        defaultHeight={180}
        tableRef={createRef<HTMLDivElement>()}
        wrapperRef={ref}
        onScroll={onScroll}
        onScrollToBottom={bottom}
      >
        Rows
      </Viewport>,
    );
    const viewport = ref.current!;
    Object.defineProperties(viewport, {
      clientWidth: { value: 300 },
      clientHeight: { value: 240 },
      scrollWidth: { value: 800 },
      scrollHeight: { value: 1000 },
    });
    fireEvent.mouseDown(viewport);
    fireEvent.scroll(viewport, { target: { scrollLeft: 125, scrollTop: 380 } });
    expect(onScroll).toHaveBeenLastCalledWith({
      scrollLeft: 125,
      scrollTop: 380,
      x: 0.25,
      y: 0.5,
      height: 180,
      width: 0,
      fromDrag: true,
    });
    expect(bottom).not.toHaveBeenCalled();
    fireEvent.mouseUp(viewport);
    fireEvent.scroll(viewport, { target: { scrollLeft: 499.6, scrollTop: 759.5 } });
    expect(onScroll).toHaveBeenLastCalledWith({
      scrollLeft: 500,
      scrollTop: 760,
      x: 1,
      y: 1,
      height: 180,
      width: 0,
      fromDrag: false,
    });
    expect(bottom).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(ref.current).toBeNull();
  });

  it('tracks direction changes, clamps overscroll and forwards inner scrolling', async () => {
    const ref = createRef<HTMLDivElement>();
    const onScroll = jest.fn();
    const view = render(
      <Viewport
        {...dimensions}
        wrapperRef={ref}
        tableRef={createRef<HTMLDivElement>()}
        onScroll={onScroll}
      >
        Rows
      </Viewport>,
    );
    const viewport = ref.current!;
    Object.defineProperties(viewport, {
      clientWidth: { value: 300 },
      clientHeight: { value: 240 },
      scrollWidth: { value: 800 },
      scrollHeight: { value: 1000 },
    });
    await act(async () => setConfig({ direction: 'rtl' }));
    fireEvent.scroll(viewport, { target: { scrollLeft: -499.5, scrollTop: -3 } });
    expect(onScroll).toHaveBeenLastCalledWith(
      expect.objectContaining({ scrollLeft: -500, x: 1, scrollTop: 0, y: 0 }),
    );
    fireEvent.scroll(viewport, { target: { scrollLeft: 3, scrollTop: 15 } });
    expect(onScroll).toHaveBeenLastCalledWith(expect.objectContaining({ scrollLeft: 0, x: 0 }));
    const inner = viewport.querySelector<HTMLElement>('[data-soui-role="scroll-container"]')!;
    fireEvent.scroll(inner, { target: { scrollTop: 14 } });
    expect(inner.scrollTop).toBe(0);
    expect(viewport.scrollTop).toBe(29);
    view.unmount();
  });
});

it('applies keepScrollTop changes while the list has no measured height', () => {
  const ref = createRef<HTMLDivElement>();
  const list = (keep: boolean) => (
    <Scroll {...dimensions} height={200} wrapperRef={ref} keepScrollTop={keep}>
      Items
    </Scroll>
  );
  const view = render(list(false));
  const spacer = ref.current!.lastElementChild as HTMLElement;
  expect(spacer.style.paddingTop).toBe('0px');
  view.rerender(list(true));
  expect(spacer.style.paddingTop).toBe('800px');
  view.rerender(list(false));
  expect(spacer.style.paddingTop).toBe('0px');
  view.unmount();
});

it('waits for the table measurement and keeps the empty table horizontally scrollable', () => {
  const wrapperRef = createRef<HTMLDivElement>();
  const tableRef = createRef<HTMLDivElement>();
  const table = (empty: boolean) => (
    <TableScroll
      {...dimensions}
      tableRef={tableRef}
      defaultHeight={200}
      wrapperRef={wrapperRef}
      isEmpty={empty}
    >
      <div>Content</div>
    </TableScroll>
  );
  const view = render(table(false));
  expect((wrapperRef.current!.lastElementChild as HTMLElement).style.paddingTop).toBe('0px');
  view.rerender(table(true));
  expect((wrapperRef.current!.firstElementChild as HTMLElement).style.width).toBe('800px');
  expect(wrapperRef.current!.querySelector('[data-soui-role="scroll-container"]')).toBeNull();
  expect(wrapperRef.current!.textContent).toBe('Content');
  view.unmount();
});

it('keeps virtualization when a resized table still has overflowing content', () => {
  const wrapperRef = createRef<HTMLDivElement>();
  const tableRef = { current: document.createElement('div') };
  let rootHeight = 240;
  Object.defineProperties(tableRef.current, {
    offsetParent: { value: document.body },
    clientHeight: { get: () => rootHeight },
  });
  const setFakeVirtual = jest.fn();
  const table = (height: number) => (
    <TableScroll
      {...dimensions}
      tableRef={tableRef}
      wrapperRef={wrapperRef}
      scrollHeight={height}
      setFakeVirtual={setFakeVirtual}
    >
      Rows
    </TableScroll>
  );
  const view = render(table(1000));
  const scroller = wrapperRef.current!;
  Object.defineProperties(scroller, {
    clientHeight: { get: () => rootHeight },
    scrollHeight: { value: 2000 },
  });
  Object.defineProperties(scroller.firstElementChild!, {
    offsetParent: { value: scroller },
    clientHeight: { value: 240 },
    scrollHeight: { get: () => rootHeight },
  });
  view.rerender(table(1100));
  expect((scroller.lastElementChild as HTMLElement).style.paddingTop).toBe('860px');
  scroller.scrollTop = 1730;
  rootHeight = 270;
  view.rerender(table(1200));
  expect(setFakeVirtual).not.toHaveBeenCalled();
  // With an unconstrained parent, the spacer grows the scrolling element
  // to the full content height before the resize observer catches up.
  scroller.scrollTop = 0;
  rootHeight = 1300;
  view.rerender(table(1300));
  expect(setFakeVirtual).toHaveBeenCalledWith(true);
  view.unmount();
});
