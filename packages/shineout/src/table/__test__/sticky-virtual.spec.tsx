import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import { Table } from 'shineout';

const data = Array.from({ length: 100 }, (_, id) => ({ id, name: `Row ${id}` }));
const columns = [{ title: 'Name', render: 'name' as const, width: 800 }];

function observeSizes() {
  const observers = new Map<Element, ResizeObserverCallback>();
  window.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe(element: Element) {
      observers.set(element, this.callback);
    }
    unobserve(element: Element) {
      observers.delete(element);
    }
    disconnect() {
      observers.forEach((callback, element) => {
        if (callback === this.callback) observers.delete(element);
      });
    }
  };
  return (target: Element, height: number) => {
    const entry = { contentRect: { width: height ? 800 : 0, height } } as ResizeObserverEntry;
    act(() => observers.get(target)!([entry], {} as ResizeObserver));
  };
}

describe('Table virtual header height', () => {
  const originalObserver = window.ResizeObserver;
  afterEach(() => {
    if (originalObserver) window.ResizeObserver = originalObserver;
    else Reflect.deleteProperty(window, 'ResizeObserver');
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('measures a virtual row first mounted inside a hidden parent', () => {
    jest.useFakeTimers();
    const notify = observeSizes();
    let visible = false;
    jest
      .spyOn(HTMLElement.prototype, 'offsetParent', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return !visible && this.tagName === 'TR' ? null : document.body;
      });
    jest.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(240);
    const view = render(
      <Table
        data={data}
        keygen='id'
        columns={columns}
        virtual
        height={240}
        rowHeight={40}
        hideHeader
      />,
    );
    const spacer = () =>
      view.container.querySelector<HTMLElement>('[data-soui-role="scroll-container"] + div')!.style
        .paddingTop;
    const row = view.container.querySelector('tbody tr')!;
    expect(spacer()).toBe('3760px');
    visible = true;
    jest.spyOn(row, 'getBoundingClientRect').mockReturnValue({ height: 100 } as DOMRect);
    notify(row, 100);
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(spacer()).toBe('3820px');
  });

  it('resizes an external viewport without a native ResizeObserver', () => {
    Reflect.deleteProperty(window, 'ResizeObserver');
    jest.useFakeTimers();
    const host = document.createElement('div');
    let height = 260;
    const readHeight = jest.fn(() => height);
    Object.defineProperty(host, 'clientHeight', { get: readHeight });
    const view = render(
      <Table
        data={data}
        keygen='id'
        columns={columns}
        strictRowHeight={50}
        virtualScrollContainer={() => host}
      />,
      { container: host },
    );
    const viewport = () =>
      view.container.querySelector<HTMLElement>('div[style*="position: sticky"]')!;
    expect(viewport().style.height).toBe('260px');
    height = 320;
    fireEvent.resize(window);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(viewport().style.height).toBe('320px');
    view.unmount();
    readHeight.mockClear();
    fireEvent.resize(window);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(readHeight).not.toHaveBeenCalled();
  });

  it('applies the new sticky height to the scroll offset on the first window resize', async () => {
    Reflect.deleteProperty(window, 'ResizeObserver');
    const host = document.createElement('div');
    let height = 300;
    Object.defineProperty(host, 'clientHeight', { get: () => height });
    render(
      <Table
        data={data.slice(0, 25)}
        keygen='id'
        columns={columns}
        strictRowHeight={40}
        rowsInView={20}
        hideHeader
        sticky={{ top: 100 }}
        virtualScrollContainer={() => host}
      />,
      { container: host },
    );
    const root = host.firstElementChild!;
    const sticky = root.querySelector<HTMLElement>('div[style*="position: sticky"]')!;
    Object.defineProperty(sticky, 'clientHeight', { get: () => parseInt(sticky.style.height, 10) });
    expect(sticky.style.height).toBe('200px');
    const bounds = root.getBoundingClientRect();
    jest.spyOn(root, 'getBoundingClientRect').mockReturnValue({ ...bounds, top: -360 } as DOMRect);
    host.scrollTop = 360;
    fireEvent.scroll(host);
    height = 550;
    await act(async () => {
      fireEvent.resize(window);
    });
    expect(sticky.style.height).toBe('450px');
    // 360 of 450 physical pixels maps to 440 of 550 virtual pixels.
    // With twenty rows mounted, the last window starts at 200px.
    const body = root.querySelector('tbody')!;
    expect(body.closest('table')!.style.transform).toBe('translate3d(0, -240px, 0)');
  });

  it.each([true, false])('only counts an inline header (initial sticky=%s)', (initialSticky) => {
    let headerHeight = 39;
    // Fix the inner viewport size to isolate changes to the virtual content size.
    jest.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body);
    jest
      .spyOn(Element.prototype, 'clientHeight', 'get')
      .mockImplementation(function (this: Element) {
        if (this.matches('table') && this.querySelector('thead')) return headerHeight;
        return this.getAttribute('data-soui-role') === 'scroll-container' ? 200 : 0;
      });
    const table = (sticky: boolean, hideHeader = false) => (
      <Table
        data={data}
        keygen='id'
        columns={columns}
        virtual
        height={240}
        strictRowHeight={50}
        sticky={sticky && { css: true }}
        hideHeader={hideHeader}
      />
    );
    const { container, rerender } = render(table(initialSticky));
    const spacer = () =>
      container.querySelector<HTMLElement>('[data-soui-role="scroll-container"] + div')!.style
        .paddingTop;
    expect(spacer()).toBe(initialSticky ? '4800px' : '4839px');
    rerender(table(false));
    expect(spacer()).toBe('4839px');
    rerender(table(true));
    expect(spacer()).toBe('4800px');
    headerHeight = 56;
    rerender(table(false));
    expect(spacer()).toBe('4856px');
    rerender(table(false, true));
    expect(spacer()).toBe('4800px');
    rerender(table(false));
    expect(spacer()).toBe('4856px');
  });

  it('keeps a sticky header inside the external scroll container', () => {
    jest.useFakeTimers();
    let headerHeight = 39;
    const notify = observeSizes();
    const host = document.createElement('div');
    document.body.appendChild(host);
    let viewportHeight = 240;
    Object.defineProperty(host, 'clientHeight', { get: () => viewportHeight });
    const container = () => host;
    jest
      .spyOn(Element.prototype, 'clientHeight', 'get')
      .mockImplementation(function (this: Element) {
        if (this.matches('table') && this.querySelector('thead')) return headerHeight;
        return 240;
      });
    const table = (sticky: boolean, hideHeader = false) => (
      <Table
        data={data}
        keygen='id'
        columns={columns}
        virtualScrollContainer={container}
        strictRowHeight={50}
        sticky={sticky}
        hideHeader={hideHeader}
      />
    );
    const view = render(table(true), { container: host });
    const height = () =>
      host.querySelector<HTMLElement>('div[style*="position: sticky"]')!.parentElement!.style
        .height;
    expect(height()).toBe('5039px');
    view.rerender(table(false));
    expect(height()).toBe('5039px');
    view.rerender(table(true));
    expect(height()).toBe('5039px');
    view.rerender(table(true, true));
    expect(height()).toBe('5000px');
    view.rerender(table(true));
    const header = host.querySelector('thead')!.closest('table')!;
    notify(header, 0);
    headerHeight = 52;
    notify(header, 52);
    act(() => {
      jest.advanceTimersByTime(30);
    });
    expect(height()).toBe('5052px');
    view.rerender(table(false));
    viewportHeight = 348;
    notify(host, 348);
    expect(host.querySelector<HTMLElement>('div[style*="position: sticky"]')!.style.height).toBe(
      '348px',
    );
  });

  it('measures a replacement container after React commits the new layout', () => {
    observeSizes();
    const outer = React.createRef<HTMLDivElement>();
    const inner = React.createRef<HTMLDivElement>();
    jest
      .spyOn(Element.prototype, 'clientHeight', 'get')
      .mockImplementation(function (this: Element) {
        if (this instanceof HTMLElement && (this === outer.current || this === inner.current))
          return parseInt(this.style.height, 10) || 260;
        return 240;
      });
    const table = (useOuter: boolean) => (
      <div ref={outer} style={{ height: useOuter ? 340 : undefined }}>
        <div ref={inner} style={{ height: useOuter ? undefined : 260 }}>
          <Table
            data={data}
            keygen='id'
            columns={columns}
            strictRowHeight={50}
            virtualScrollContainer={() => (useOuter ? outer : inner).current}
          />
        </div>
      </div>
    );
    const view = render(table(false));
    const viewport = () =>
      view.container.querySelector<HTMLElement>('div[style*="position: sticky"]')!;
    expect(viewport().style.height).toBe('260px');
    view.rerender(table(true));
    expect(viewport().style.height).toBe('340px');
    view.rerender(table(false));
    expect(viewport().style.height).toBe('260px');
  });

  it('uses the viewport for document.body and updates the last row when sticky.top changes', () => {
    const notify = observeSizes();
    let viewportHeight = 260;
    const container = () => document.body;
    jest
      .spyOn(Element.prototype, 'clientHeight', 'get')
      .mockImplementation(function (this: Element) {
        if (this === document.body) return 5039;
        if (this === document.documentElement) return viewportHeight;
        if (this.matches('table') && this.querySelector('thead')) return 39;
        if (this instanceof HTMLElement && this.style.position === 'sticky')
          return parseInt(this.style.height, 10);
        return 260;
      });
    const table = (top: number) => (
      <Table
        data={data}
        keygen='id'
        columns={columns}
        strictRowHeight={50}
        sticky={{ top }}
        virtualScrollContainer={container}
      />
    );
    const view = render(table(0));
    const root = view.container.firstElementChild!;
    const sticky = root.querySelector<HTMLElement>('div[style*="position: sticky"]')!;
    expect(sticky.style.height).toBe('260px');
    const bounds = root.getBoundingClientRect();
    jest.spyOn(root, 'getBoundingClientRect').mockReturnValue({ ...bounds, top: -4779 } as DOMRect);
    jest.replaceProperty(window, 'scrollY', 4779);
    fireEvent.scroll(window);
    const body = root.querySelector('tbody')!;
    expect(body.lastElementChild!.textContent).toContain('Row 99');
    expect(body.closest('table')!.style.transform).toBe('translate3d(0, -779px, 0)');
    view.rerender(table(24));
    expect(sticky.style.height).toBe('236px');
    notify(sticky, 236);
    // 20 rows of 50px, with 197px visible below the offset and header.
    expect(body.closest('table')!.style.transform).toBe('translate3d(0, -803px, 0)');
    view.rerender(table(0));
    notify(sticky, 260);
    expect(body.closest('table')!.style.transform).toBe('translate3d(0, -779px, 0)');
    viewportHeight = 368;
    fireEvent.resize(window);
    expect(sticky.style.height).toBe('368px');
  });
});
