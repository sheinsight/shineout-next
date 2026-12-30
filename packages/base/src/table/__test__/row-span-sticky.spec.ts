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
  test('getRowSpanStickyOffset preserves undefined vs explicit 0', () => {
    expect(getRowSpanStickyOffset(undefined)).toEqual({});
    expect(getRowSpanStickyOffset(false)).toEqual({});
    expect(getRowSpanStickyOffset(true)).toEqual({});
    expect(getRowSpanStickyOffset({})).toEqual({ top: undefined, bottom: undefined });
    expect(getRowSpanStickyOffset({ top: 0, bottom: 0 })).toEqual({ top: 0, bottom: 0 });
    expect(getRowSpanStickyOffset({ top: 12 })).toEqual({ top: 12, bottom: undefined });
    expect(getRowSpanStickyOffset({ bottom: 20 })).toEqual({ top: undefined, bottom: 20 });
    expect(getRowSpanStickyOffset({ top: -8, bottom: 16 })).toEqual({ top: -8, bottom: 16 });
  });

  test('updateRowSpanSticky defaults to td padding and honors explicit 0 / custom values', () => {
    const setup = (
      attrs: Record<string, string>,
      tdTop: number,
      tdHeight: number,
      wrapperHeight: number,
      tdPadding = { top: '8px', bottom: '8px' },
    ) => {
      const scrollEl = document.createElement('div');
      Object.defineProperty(scrollEl, 'clientHeight', { value: 300 });
      scrollEl.getBoundingClientRect = () => mockRect(0, 300);

      const tableEl = document.createElement('table');
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.rowSpan = 10;
      td.style.paddingTop = tdPadding.top;
      td.style.paddingBottom = tdPadding.bottom;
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
    // 默认取 td.paddingTop(8px) -> viewTop = 48 -> offset = 48 - (-90) = 138
    expect(setup({}, -100, 600, 50)).toBe('translate3d(0, 138px, 0)');
    // 显式传 0 -> viewTop = 40 -> offset = 130
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '0' }, -100, 600, 50)).toBe('translate3d(0, 130px, 0)');
    // 自定义 size padding(16px) -> viewTop = 56 -> offset = 146
    expect(setup({}, -100, 600, 50, { top: '16px', bottom: '16px' })).toBe('translate3d(0, 146px, 0)');
    // top = 20 -> viewTop = 60 -> offset = 150
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '20' }, -100, 600, 50)).toBe('translate3d(0, 150px, 0)');
    // top = -10 -> viewTop = 30 -> offset = 120
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '-10' }, -100, 600, 50)).toBe('translate3d(0, 120px, 0)');

    // 合并单元格刚进入底部 (tdTop = 260, pad = 10, base = 270, height = 50)
    expect(setup({ [ROW_SPAN_STICKY_BOTTOM_ATTR]: '30' }, 260, 400, 50)).toBe('');

    // 内容高于可视区：tdTop = -100, base = -90, height = 280
    // 默认 bottomOffset = td.paddingBottom(8px) -> viewBottom = 292 -> target = 292 - 280 = 12 -> offset = 102
    expect(setup({}, -100, 600, 280)).toBe('translate3d(0, 102px, 0)');
    // 显式 bottom = 0 -> viewBottom = 300 -> target = 20 -> offset = 110
    expect(setup({ [ROW_SPAN_STICKY_BOTTOM_ATTR]: '0' }, -100, 600, 280)).toBe('translate3d(0, 110px, 0)');
    // bottom = 20 -> viewBottom = 280 -> target = 0 -> offset = 90
    expect(setup({ [ROW_SPAN_STICKY_BOTTOM_ATTR]: '20' }, -100, 600, 280)).toBe('translate3d(0, 90px, 0)');
  });

  test('updateNativeRowSpanSticky sets top/bottom, defaults to td padding and clears bottom when tall', () => {
    const setup = (
      attrs: Record<string, string>,
      wrapperHeight: number,
      tdPadding = { top: '8px', bottom: '8px' },
      footerHeight = 0,
      presetBottom?: string,
    ) => {
      const scrollEl = document.createElement('div');
      Object.defineProperty(scrollEl, 'clientHeight', { value: 300 });

      const tableEl = document.createElement('table');
      const thead = document.createElement('thead');
      Object.defineProperty(thead, 'offsetHeight', { value: 40 });
      tableEl.appendChild(thead);

      if (footerHeight > 0) {
        const tfoot = document.createElement('tfoot');
        Object.defineProperty(tfoot, 'offsetHeight', { value: footerHeight });
        tableEl.appendChild(tfoot);
      }

      const tbody = document.createElement('tbody');
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.style.paddingTop = tdPadding.top;
      td.style.paddingBottom = tdPadding.bottom;

      const wrapper = document.createElement('div');
      wrapper.setAttribute(ROW_SPAN_STICKY_NATIVE_ATTR, 'true');
      Object.entries(attrs).forEach(([k, v]) => wrapper.setAttribute(k, v));
      Object.defineProperty(wrapper, 'offsetHeight', { value: wrapperHeight });
      if (presetBottom !== undefined) wrapper.style.bottom = presetBottom;

      td.appendChild(wrapper);
      tr.appendChild(td);
      tbody.appendChild(tr);
      tableEl.appendChild(tbody);

      updateNativeRowSpanSticky({ scrollEl, tableEl });
      return { top: wrapper.style.top, bottom: wrapper.style.bottom };
    };

    // 短内容：默认 top = headerHeight(40) + td.paddingTop(8) = 48px，bottom = td.paddingBottom(8) = 8px
    expect(setup({}, 100)).toEqual({ top: '48px', bottom: '8px' });
    // 显式传 0
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '0', [ROW_SPAN_STICKY_BOTTOM_ATTR]: '0' }, 100)).toEqual({
      top: '40px',
      bottom: '0px',
    });
    // 自定义 td padding(4px)
    expect(setup({}, 100, { top: '4px', bottom: '4px' })).toEqual({ top: '44px', bottom: '4px' });
    // 自定义 top / bottom 偏移
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '16', [ROW_SPAN_STICKY_BOTTOM_ATTR]: '24' }, 100)).toEqual({
      top: '56px',
      bottom: '24px',
    });
    // 负偏移
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '-10', [ROW_SPAN_STICKY_BOTTOM_ATTR]: '-6' }, 100)).toEqual({
      top: '30px',
      bottom: '-6px',
    });
    // 有 tfoot 时 bottom 需要避开表尾
    expect(setup({ [ROW_SPAN_STICKY_BOTTOM_ATTR]: '20' }, 100, { top: '8px', bottom: '8px' }, 36)).toEqual({
      top: '48px',
      bottom: '56px',
    });

    // 长内容：baseViewHeight = 260，清空 bottom 避免与负 top 冲突
    // 默认 top=8, bottom=8 -> viewHeight = 244 -> 40 + 8 + (244 - 300) = -8px
    expect(setup({}, 300, { top: '8px', bottom: '8px' }, 0, '8px')).toEqual({ top: '-8px', bottom: '' });
    // 显式 top=0, bottom=0 -> 40 + (260 - 300) = 0px
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '0', [ROW_SPAN_STICKY_BOTTOM_ATTR]: '0' }, 300)).toEqual({
      top: '0px',
      bottom: '',
    });
    // top = 16, bottom = 20 -> viewHeight = 224 -> 40 + 16 + (224 - 300) = -20px
    expect(setup({ [ROW_SPAN_STICKY_TOP_ATTR]: '16', [ROW_SPAN_STICKY_BOTTOM_ATTR]: '20' }, 300)).toEqual({
      top: '-20px',
      bottom: '',
    });
  });
});
