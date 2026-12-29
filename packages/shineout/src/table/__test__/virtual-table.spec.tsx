import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { Table } from 'shineout';

const rows = Array.from({ length: 20 }, (_, id) => ({ id, group: id < 4 ? 'A' : 'B' }));
const columns = Array.from({ length: 12 }, (_, index) => ({
  title: `H${index + 1}`,
  width: 100,
  key: index + 1,
  render: () => `C${index + 1}`,
}));

function setViewport(scroller: Element, width = 300) {
  Object.defineProperties(scroller, {
    clientWidth: { value: width },
    clientHeight: { value: 120 },
    scrollWidth: { value: 1200 },
    scrollHeight: { value: 800 },
  });
}

function labels(root: Element, selector: string) {
  return Array.from(root.querySelectorAll(selector), (cell) => cell.textContent).filter(Boolean);
}

it.each([false, true])(
  'renders the exact horizontal window with zero overscan (virtual=%s)',
  (virtual) => {
    const props = {
      data: rows,
      columns,
      virtual,
      virtualColumn: { overscan: 0 },
      width: 1200,
      height: 120,
      strictRowHeight: 40,
    };
    const { container, rerender } = render(<Table {...props} keygen='id' />);
    const scroller = container.querySelector(
      virtual ? '[data-soui-role="scroll"]' : '.soui-table-body-wrapper',
    )!;
    setViewport(scroller);
    fireEvent.scroll(scroller, { target: { scrollLeft: 400 } });
    expect(labels(container, 'thead th')).toEqual(['H5', 'H6', 'H7']);
    expect(labels(container, 'tbody tr:first-child td')).toEqual(['C5', 'C6', 'C7']);
    const cells = container.querySelectorAll('tbody tr:first-child td');
    expect(cells[0].getAttribute('colspan')).toBe('4');
    expect(cells[4].getAttribute('colspan')).toBe('5');

    fireEvent.scroll(scroller, { target: { scrollLeft: 450 } });
    expect(labels(container, 'tbody tr:first-child td')).toEqual(['C5', 'C6', 'C7', 'C8']);
    fireEvent.scroll(scroller, { target: { scrollLeft: 900 } });
    expect(labels(container, 'thead th')).toEqual(['H10', 'H11', 'H12']);
    rerender(<Table {...props} data={rows.slice(0, 1)} keygen='id' />);
    expect(labels(container, 'tbody td')).toEqual(['C10', 'C11', 'C12']);
  },
);

it('keeps fixed columns and applies the default buffer on both sides', () => {
  const pinned = [
    { ...columns[0], fixed: 'left' as const, minWidth: 80 },
    ...columns.slice(1, 11),
    { ...columns[11], fixed: 'right' as const },
  ];
  const { container } = render(
    <Table keygen='id' columns={pinned} data={rows.slice(0, 1)} virtualColumn width={1200} />,
  );
  const scroller = container.querySelector('.soui-table-body-wrapper')!;
  setViewport(scroller);
  fireEvent.scroll(scroller, { target: { scrollLeft: 400 } });
  expect(labels(container, 'tbody td')).toEqual([
    'C1',
    'C4',
    'C5',
    'C6',
    'C7',
    'C8',
    'C9',
    'C10',
    'C12',
  ]);
  expect(container.querySelector<HTMLTableColElement>('colgroup col')!.style.minWidth).toBe('80px');
  expect(container.querySelector<HTMLTableCellElement>('tbody td:first-child')?.colSpan).toBe(1);
  expect(container.querySelector('tbody td:nth-child(2)')?.getAttribute('colspan')).toBe('2');
});

it('uses global row and column indices in virtual cell and row callbacks after scrolling', () => {
  jest.useFakeTimers();
  const onCellClick = jest.fn();
  const onDoubleClick = jest.fn();
  const tableRef = jest.fn();
  const { container } = render(
    <Table
      data={rows}
      columns={columns}
      keygen='id'
      height={120}
      width={1200}
      virtual='lazy'
      virtualColumn={{ overscan: 0 }}
      strictRowHeight={40}
      rowsInView={3}
      onCellClick={onCellClick}
      rowEvents={{ onDoubleClick }}
      tableRef={tableRef}
    />,
  );
  const api = tableRef.mock.calls[0][0];
  const scroller = api.getScrollContainer();
  expect(scroller).toBe(container.querySelector('[data-soui-role="scroll"]'));
  setViewport(scroller);
  fireEvent.scroll(scroller, { target: { scrollTop: 160, scrollLeft: 200 } });
  act(() => {
    jest.advanceTimersByTime(75);
  });
  fireEvent.scroll(scroller, { target: { scrollTop: 161, scrollLeft: 205 } });
  act(() => {
    jest.advanceTimersByTime(110);
  });
  const cell = Array.from(container.querySelectorAll('tbody td')).find(
    (td) => td.textContent === 'C4',
  )!;
  fireEvent.click(cell);
  fireEvent.doubleClick(cell);
  expect(onCellClick).toHaveBeenCalledWith(rows[4], { rowIndex: 4, columnIndex: 3, columnKey: 4 });
  expect(onDoubleClick).toHaveBeenCalledWith(expect.anything(), rows[4], 4);
  expect(api.getRenderIndexByData(rows[8])).toBe(8);
  expect(api.getRenderIndexByData({ id: 99 })).toBe(-1);
});

const originalIntersectionObserver = window.IntersectionObserver;
const originalResizeObserver = window.ResizeObserver;
afterEach(() => {
  cleanup();
  jest.useRealTimers();
  window.IntersectionObserver = originalIntersectionObserver;
  window.ResizeObserver = originalResizeObserver;
});

it.each([false, true])(
  'synchronizes both mirror scrollbars with the body (virtual=%s)',
  (virtual) => {
    // The bottom mirror uses Sticky. Keep its intersection state unchanged here.
    window.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
    const props = { columns, data: rows, width: 1200, height: 120, virtual, strictRowHeight: 40 };
    const { container, rerender } = render(<Table keygen='id' {...props} />);
    const scroller = container.querySelector(
      virtual ? '[data-soui-role="scroll"]' : '.soui-table-body-wrapper',
    )!;
    setViewport(scroller);
    rerender(<Table keygen='id' {...props} showTopScrollbar showBottomScrollbar />);
    const mirrors = container.querySelectorAll('.soui-table-mirror-scroller');
    expect(mirrors).toHaveLength(2);
    fireEvent.scroll(scroller, { target: { scrollLeft: 250 } });
    expect(mirrors[0].scrollLeft).toBe(250);
    expect(mirrors[1].scrollLeft).toBe(250);
    fireEvent.scroll(mirrors[0], { target: { scrollLeft: 350 } });
    expect(scroller.scrollLeft).toBe(350);
    fireEvent.scroll(mirrors[1], { target: { scrollLeft: 50 } });
    expect(scroller.scrollLeft).toBe(50);
  },
);

it('synchronizes a sticky header on scroll and bounds its horizontal wheel movement', () => {
  const { container } = render(
    <Table keygen='id' columns={columns} data={rows} width={1200} sticky={{ css: true }} />,
  );
  const scroller = container.querySelector('.soui-table-body-wrapper')!;
  const header = container.querySelector('thead')!.closest('table')!.parentElement!;
  setViewport(scroller);
  fireEvent.scroll(scroller, { target: { scrollLeft: 250 } });
  expect(header.scrollLeft).toBe(250);
  fireEvent.wheel(header, { deltaX: 1000 });
  expect(scroller.scrollLeft).toBe(900);
  expect(header.scrollLeft).toBe(900);
  fireEvent.wheel(header, { deltaX: -1200 });
  expect(scroller.scrollLeft).toBe(0);
  expect(header.scrollLeft).toBe(0);
});

it('renders the actual group span in native mode and records clipped rows in a virtual window', () => {
  const merged = [
    {
      render: 'group' as const,
      rowSpan: (a: typeof rows[number], b: typeof rows[number]) => a.group === b.group,
      rowSpanSticky: true,
    },
    { render: 'id' as const },
  ];
  const props = { columns: merged, data: rows, height: 120 };
  const { container, rerender } = render(<Table {...props} keygen='id' />);
  const native = container.querySelector('[data-sticky-rowspan-native]')!;
  expect(native.textContent).toBe('A');
  expect(native.closest('td')?.rowSpan).toBe(4);
  rerender(<Table {...props} keygen='id' virtual rowsInView={3} strictRowHeight={40} />);
  const clipped = container.querySelector('[data-sticky-rowspan]')!;
  expect(clipped.closest('td')?.rowSpan).toBe(3);
  expect(clipped.getAttribute('data-sticky-before')).toBe('0');
  expect(clipped.getAttribute('data-sticky-after')).toBe('1');
});

function trackObservedElements() {
  const observers = new Set<Set<Element>>();
  window.ResizeObserver = class {
    targets = new Set<Element>();
    observe(el: Element) {
      observers.add(this.targets);
      this.targets.add(el);
    }
    unobserve(el: Element) {
      this.targets.delete(el);
    }
    disconnect() {
      observers.delete(this.targets);
    }
  };
  return () => Array.from(observers).flatMap((targets) => Array.from(targets));
}

it('renders rows from an external viewport and releases the observer on unmount', () => {
  const active = trackObservedElements();

  const outer = document.createElement('div');
  let top = 0;
  Object.defineProperty(outer, 'clientHeight', { value: 120 });
  outer.getBoundingClientRect = () => ({ top } as DOMRect);
  const { container, unmount } = render(
    <Table
      keygen='id'
      columns={[{ render: 'id' }]}
      data={rows}
      virtualScrollContainer={() => outer}
      rowsInView={3}
      strictRowHeight={40}
    />,
  );
  expect(labels(container, 'tbody td')).toEqual(['0', '1', '2']);
  expect(active().length).toBeGreaterThan(0);
  top = 160;
  fireEvent.scroll(outer);
  expect(labels(container, 'tbody td')).toEqual(['4', '5', '6']);
  unmount();
  expect(active().length).toBe(0);
});

it('keeps the following row anchored when scrolling back reveals a taller row', () => {
  const bounds = jest
    .spyOn(HTMLTableRowElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLTableRowElement) {
      return { height: this.textContent === '4' ? 55 : 40 } as DOMRect;
    });
  try {
    const { container } = render(
      <Table
        keygen='id'
        data={rows}
        columns={[{ render: 'id' }]}
        virtual
        height={120}
        rowsInView={3}
        rowHeight={40}
      />,
    );
    const scroller = container.querySelector('[data-soui-role="scroll"]')!;
    setViewport(scroller);
    fireEvent.scroll(scroller, { target: { scrollTop: 200 } });
    expect(labels(container, 'tbody td')).toEqual(['5', '6', '7']);
    fireEvent.scroll(scroller, { target: { scrollTop: 165 } });
    expect(labels(container, 'tbody td')).toEqual(['4', '5', '6']);
    // The newly measured row is 15px taller. Row 5 should still start at y=35.
    expect(scroller.scrollTop).toBe(180);
  } finally {
    bounds.mockRestore();
  }
});

it('only observes visible variable-height rows and releases them as the table changes modes', () => {
  const active = trackObservedElements();
  const observedRows = () => active().filter((el) => el.matches('tbody tr'));
  const parent = jest
    .spyOn(HTMLElement.prototype, 'offsetParent', 'get')
    .mockImplementation(function (this: HTMLElement) {
      return this.matches('tbody tr') ? this.parentElement : null;
    });
  try {
    const list = (virtual: boolean, strictRowHeight?: number) => (
      <Table
        keygen='id'
        data={rows}
        columns={[{ render: 'id' }]}
        height={120}
        rowsInView={3}
        virtual={virtual}
        strictRowHeight={strictRowHeight}
      />
    );
    const { container, rerender, unmount } = render(list(false));
    expect(observedRows()).toHaveLength(0);
    rerender(list(true, 40));
    expect(observedRows()).toHaveLength(0);
    rerender(list(true));
    expect(observedRows()).toHaveLength(3);
    expect(observedRows()).toEqual(Array.from(container.querySelectorAll('tbody tr')));
    rerender(list(true, 40));
    expect(observedRows()).toHaveLength(0);
    rerender(list(true));
    expect(observedRows()).toHaveLength(3);
    unmount();
    expect(active()).toHaveLength(0);
  } finally {
    parent.mockRestore();
  }
});
