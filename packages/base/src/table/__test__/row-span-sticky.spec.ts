import {
  getRowSpanStickyOffset,
  ROW_SPAN_STICKY_ATTR,
  ROW_SPAN_STICKY_BOTTOM_ATTR,
  ROW_SPAN_STICKY_NATIVE_ATTR,
  ROW_SPAN_STICKY_TOP_ATTR,
  updateNativeRowSpanSticky,
  updateRowSpanSticky,
} from '../row-span-sticky';

const mockRect = (top: number, height: number) =>
  ({ top, height, bottom: top + height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => {} }) as DOMRect;

describe('row-span-sticky custom top/bottom offset', () => {
  test('getRowSpanStickyOffset parses boolean and object values', () => {
    expect(getRowSpanStickyOffset(undefined)).toEqual({ top: 0, bottom: 0 });
    expect(getRowSpanStickyOffset(false)).toEqual({ top: 0, bottom: 0 });
    expect(getRowSpanStickyOffset(true)).toEqual({ top: 0, bottom: 0 });
    expect(getRowSpanStickyOffset({})).toEqual({ top: 0, bottom: 0 });
    expect(getRowSpanStickyOffset({ top: 12 })).toEqual({ top: 12, bottom: 0 });
    expect(getRowSpanStickyOffset({ bottom: 20 })).toEqual({ top: 0, bottom: 20 });
    expect(getRowSpanStickyOffset({ top: -8, bottom: 16 })).toEqual({ top: -8, bottom: 16 });
  });

  test('updateRowSpanSticky applies top and bottom inset in virtual mode', () => {
    const setup = (attrs: Record<string, string>, tdTop: number, tdHeight: number, wrapperHeight: number) => {
      const scrollEl = document.createElement('div');
      Object.defineProperty(scrollEl, 'clientHeight', { value: 300 });
      scrollEl.getBoundingClientRect = () => mockRect(0, 300);

      const tableEl = document.createElement('table');
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.rowSpan = 10;
      td.getBoundingClientRect = () => mockRect(tdTop, tdHeight);

      const wrapper = document.createElement('div');
      wrapper.setAttribute(ROW_SPAN_STICKY_ATTR, 'true');
      Object.entries(attrs).forEach(([k, v]) => wrapper.setAttribute(k, v));
      Object.defineProperty(wrapper, 'offsetHeight', { value: wrapperHeight });
      wrapper.getBoundingClientRect = () => mockRect(tdTop + 10, wrapperHeight);

      td.appendChild(wrapper);
      tr.appendChild(td);
      tableEl.appendChild(tr);

      updateRowSpanSticky({ scrollEl, tableEl, headerHeight: 40, footerHeight: 0 });
      return wrapper.style.transform;
    };

    // 合并单元格顶出视口 (tdTop = -100, pad = 10, base = -90)
    // 默认 viewTop = 40 -> offset = 40 - (-90) = 130
    expect(setup({}, -100, 600, 50)).toBe('translate3d(0, 130px, 0)');
    // top = 20 -> viewTop = 60 -> offset = 60 - (-90) = 150
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '20' }, -100, 600, 50)).toBe('translate3d(0, 150px, 0)');
    // top = -10 -> viewTop = 30 -> offset = 30 - (-90) = 120
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '-10' }, -100, 600, 50)).toBe('translate3d(0, 120px, 0)');

    // 合并单元格刚进入底部 (tdTop = 260, pad = 10, base = 270, height = 50)
    // 默认 viewBottom = 300 -> target = 250, minTop = 270 -> clamped to natural 270
    // bottom = 30 -> viewBottom = 270 -> target = 220, still clamped to minTop = 270
    expect(setup({ [ROW_SPAN_STICKY_BOTTOM_ATTR]: '30' }, 260, 400, 50)).toBe('');

    // 内容高于可视区：tdTop = -100, base = -90, height = 280
    // viewTop = 40, viewBottom = 300 -> viewHeight = 260 < 280 -> 只底吸：target = 300 - 280 = 20 -> offset = 110
    expect(setup({}, -100, 600, 280)).toBe('translate3d(0, 110px, 0)');
    // bottom = 20 -> viewBottom = 280 -> target = 280 - 280 = 0 -> offset = 90
    expect(setup({ [ROW_SPAN_STICKY_BOTTOM_ATTR]: '20' }, -100, 600, 280)).toBe('translate3d(0, 90px, 0)');
  });

  test('updateNativeRowSpanSticky applies top and bottom offset in native mode', () => {
    const setup = (attrs: Record<string, string>, wrapperHeight: number) => {
      const scrollEl = document.createElement('div');
      Object.defineProperty(scrollEl, 'clientHeight', { value: 300 });

      const tableEl = document.createElement('table');
      const thead = document.createElement('thead');
      Object.defineProperty(thead, 'offsetHeight', { value: 40 });
      tableEl.appendChild(thead);

      const wrapper = document.createElement('div');
      wrapper.setAttribute(ROW_SPAN_STICKY_NATIVE_ATTR, 'true');
      Object.entries(attrs).forEach(([k, v]) => wrapper.setAttribute(k, v));
      Object.defineProperty(wrapper, 'offsetHeight', { value: wrapperHeight });
      tableEl.appendChild(wrapper);

      updateNativeRowSpanSticky({ scrollEl, tableEl });
      return wrapper.style.top;
    };

    // 短内容：headerHeight(40) + topOffset
    expect(setup({}, 100)).toBe('40px');
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '16' }, 100)).toBe('56px');
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '-10' }, 100)).toBe('30px');

    // 长内容：baseViewHeight = 260
    // 默认：40 + (260 - 300) = 0px
    expect(setup({}, 300)).toBe('0px');
    // top = 16, bottom = 20 -> viewHeight = 224 -> 40 + 16 + (224 - 300) = -20px
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '16', [ROW_SPAN_STICKY_BOTTOM_ATTR]: '20' }, 300)).toBe('-20px');
  });
});
