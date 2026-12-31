import {
  getRowSpanOutside,
  updateNativeRowSpanSticky,
  updateRowSpanSticky,
} from '../row-span-sticky';
import { getCellFixedStyle, getFixedVarsStyle } from '../fixed-style';

function rect(top: number, height: number): DOMRect {
  return { top, bottom: top + height, height } as DOMRect;
}

function makeSpan() {
  const tableEl = document.createElement('table');
  const td = tableEl.insertRow().insertCell();
  td.rowSpan = 4;
  const label = td.appendChild(document.createElement('span'));
  const scrollEl = document.createElement('div');
  scrollEl.appendChild(tableEl);
  Object.defineProperty(scrollEl, 'clientHeight', { value: 120 });
  scrollEl.getBoundingClientRect = () => rect(100, 120);
  return { tableEl, td, label, scrollEl };
}

describe('Table merged rows', () => {
  it('tracks rows above and below the window, including changes to group boundaries', () => {
    const data = ['a', 'b', 'b', 'b', 'b', 'b', 'c'];
    const equal = jest.fn((a, b) => a === b);
    expect(getRowSpanOutside(data, equal, 2, 2)).toEqual({ before: 1, after: 2 });
    equal.mockClear();
    expect(getRowSpanOutside(data, equal, 4, 2)).toEqual({ before: 3, after: 0 });
    expect(equal).not.toHaveBeenCalled();
    expect(getRowSpanOutside(data, () => false, 4, 1)).toEqual({ before: 0, after: 0 });

    data.unshift('a');
    expect(getRowSpanOutside(data, equal, 4, 2)).toEqual({ before: 2, after: 1 });
    expect(getRowSpanOutside(data, equal, 7, 1)).toEqual({ before: 0, after: 0 });
  });

  it('sticks under the header, releases at the group end and clears the offset on reverse scroll', () => {
    const { tableEl, td, label, scrollEl } = makeSpan();
    label.setAttribute('data-sticky-rowspan', '');
    Object.defineProperty(label, 'offsetHeight', { value: 20 });
    const options = { tableEl, scrollEl, headerHeight: 30, footerHeight: 10 };
    td.getBoundingClientRect = () => rect(80, 160);
    label.getBoundingClientRect = () => rect(85, 20);
    updateRowSpanSticky(options);
    expect(label.style.transform).toBe('translate3d(0, 45px, 0)');

    // The browser includes the previous transform in the next measurement.
    label.getBoundingClientRect = () => rect(130, 20);
    updateRowSpanSticky(options);
    expect(label.style.transform).toBe('translate3d(0, 45px, 0)');

    td.getBoundingClientRect = () => rect(-20, 160);
    label.getBoundingClientRect = () => rect(30, 20);
    updateRowSpanSticky(options);
    expect(label.style.transform).toBe('translate3d(0, 130px, 0)');

    td.getBoundingClientRect = () => rect(140, 160);
    label.getBoundingClientRect = () => rect(275, 20);
    updateRowSpanSticky(options);
    expect(label.style.transform).toBe('');
  });

  it('centers within the whole merged group, including unmounted rows', () => {
    const { tableEl, td, label, scrollEl } = makeSpan();
    label.setAttribute('data-sticky-rowspan', '');
    label.setAttribute('data-sticky-before', '2');
    label.setAttribute('data-sticky-after', '1');
    Object.defineProperty(label, 'offsetHeight', { value: 20 });
    td.getBoundingClientRect = () => rect(120, 80);
    label.getBoundingClientRect = () => rect(120, 20);
    updateRowSpanSticky({
      tableEl,
      scrollEl,
      headerHeight: 0,
      footerHeight: 0,
      verticalAlign: 'middle',
    });
    expect(label.style.transform).toBe('translate3d(0, 20px, 0)');
  });

  it('keeps the end of tall content readable above the virtual footer', () => {
    const { tableEl, td, label, scrollEl } = makeSpan();
    label.setAttribute('data-sticky-rowspan', '');
    Object.defineProperty(label, 'offsetHeight', { value: 140 });
    td.getBoundingClientRect = () => rect(20, 300);
    label.getBoundingClientRect = () => rect(20, 140);
    updateRowSpanSticky({ tableEl, scrollEl, headerHeight: 10, footerHeight: 20 });
    expect(label.style.transform).toBe('translate3d(0, 40px, 0)');
  });

  it('accounts for native header and footer heights and a detached sticky header', () => {
    const { tableEl, label, scrollEl } = makeSpan();
    label.setAttribute('data-sticky-rowspan-native', '');
    Object.defineProperty(tableEl.createTHead(), 'offsetHeight', { value: 25 });
    Object.defineProperty(tableEl.createTFoot(), 'offsetHeight', { value: 15 });
    Object.defineProperty(label, 'offsetHeight', { configurable: true, value: 140 });
    updateNativeRowSpanSticky({ tableEl, scrollEl });
    expect(label.style.top).toBe('-35px');
    Object.defineProperty(label, 'offsetHeight', { value: 40 });
    updateNativeRowSpanSticky({ tableEl, scrollEl });
    expect(label.style.top).toBe('25px');
    tableEl.deleteTHead();
    tableEl.deleteTFoot();
    updateNativeRowSpanSticky({ tableEl, scrollEl });
    expect(label.style.top).toBe('0px');
  });

  it('anchors right-fixed spans by their ending column and mirrors sides for RTL', () => {
    const columns = [
      { key: 0, index: 0, fixed: 'left' as const },
      { key: 1, index: 1, fixed: 'left' as const },
      { key: 2, index: 2 },
      { key: 3, index: 3, fixed: 'right' as const },
      { key: 4, index: 4, fixed: 'right' as const },
      { key: 5, index: 5, fixed: 'right' as const },
    ];
    const widths = [60, 40, 100, 90, 75, 30];
    expect(getFixedVarsStyle(columns, widths, true)).toEqual({
      '--soui-table-fixed-left-0': '0px',
      '--soui-table-fixed-left-1': '60px',
      '--soui-table-fixed-right-4': '105px',
      '--soui-table-fixed-right-5': '30px',
      '--soui-table-fixed-right-6': '0px',
    });
    expect(getFixedVarsStyle(columns, widths, false)?.['--soui-table-fixed-right-4']).toBe('auto');
    expect(getCellFixedStyle('right', 3, 2, 6, false)).toEqual({
      position: 'sticky',
      right: 'var(--soui-table-fixed-right-5)',
    });
    expect(getCellFixedStyle('right', 3, 2, 6, true)).toEqual({
      position: 'sticky',
      left: 'var(--soui-table-fixed-right-5)',
    });
    expect(getCellFixedStyle('left', 1, 1, 6, true)).toEqual({
      position: 'sticky',
      right: 'var(--soui-table-fixed-left-1)',
    });
  });
});
