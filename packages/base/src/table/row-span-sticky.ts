// 虚拟列表下，表体 table 由 translate 驱动，滚动的并不是 table 本身，原生 position: sticky 无法生效。
// 这里在每次渲染提交后，根据单元格与可视区域的几何关系，直接给合并单元格内的 wrapper 设置 translateY。
export const ROW_SPAN_STICKY_ATTR = 'data-sticky-rowspan';
// 合并范围在虚拟窗口之外（上方/下方）还有多少行未渲染
export const ROW_SPAN_STICKY_BEFORE_ATTR = 'data-sticky-before';
export const ROW_SPAN_STICKY_AFTER_ATTR = 'data-sticky-after';

// 虚拟列表里单元格的 rowSpan 只覆盖已渲染的行，这里基于完整数据算出窗口外还有多少行属于同一个合并单元格
export function getRowSpanOutside(
  originData: any[],
  rowSpan: (prev: any, next: any) => boolean,
  rowIndex: number,
  renderedSpan: number,
) {
  let start = rowIndex;
  while (start > 0 && rowSpan(originData[start - 1], originData[start])) start -= 1;
  const renderedEnd = rowIndex + renderedSpan - 1;
  let end = renderedEnd;
  while (end < originData.length - 1 && rowSpan(originData[end], originData[end + 1])) end += 1;
  return { before: rowIndex - start, after: end - renderedEnd };
}

// 记录 wrapper 当前已经应用的位移，用于反推出它“不吸附时”的自然位置
const appliedOffsets = new WeakMap<HTMLElement, number>();

export interface RowSpanStickyOptions {
  scrollEl: HTMLElement;
  tableEl: HTMLElement;
  // 可视区域上下被表头、表尾占用的高度
  headerHeight: number;
  footerHeight: number;
  verticalAlign?: 'top' | 'middle';
}

export function updateRowSpanSticky(options: RowSpanStickyOptions) {
  const { scrollEl, tableEl, headerHeight, footerHeight, verticalAlign } = options;
  const wrappers = tableEl.querySelectorAll<HTMLElement>(`[${ROW_SPAN_STICKY_ATTR}]`);
  if (!wrappers.length) return;

  const scrollRect = scrollEl.getBoundingClientRect();
  const viewTop = scrollRect.top + headerHeight;
  const viewBottom = scrollRect.top + scrollEl.clientHeight - footerHeight;
  const viewHeight = viewBottom - viewTop;

  // 先统一读取再统一写入，避免读写交替触发多次强制布局
  const results: { wrapper: HTMLElement; offset: number }[] = [];
  wrappers.forEach((wrapper) => {
    const td = wrapper.closest('td');
    if (!td) return;

    const height = wrapper.offsetHeight;
    const before = Number(wrapper.getAttribute(ROW_SPAN_STICKY_BEFORE_ATTR)) || 0;
    const after = Number(wrapper.getAttribute(ROW_SPAN_STICKY_AFTER_ATTR)) || 0;

    // wrapper 当前（未加位移时）所在位置，以及已渲染部分的单元格范围
    const base = wrapper.getBoundingClientRect().top - (appliedOffsets.get(wrapper) || 0);
    const tdRect = td.getBoundingClientRect();
    const pad = base - tdRect.top;
    // 窗口外未渲染的行按已渲染行的平均高度估算，只用于确定整个合并单元格的上下边界
    const rowHeight = tdRect.height / (td.rowSpan || 1);
    // 整个合并单元格（含窗口外未渲染的行）的上下边界
    const rangeTop = tdRect.top - before * rowHeight;
    const rangeHeight = tdRect.height + (before + after) * rowHeight;
    const minTop = rangeTop + pad;
    const maxTop = rangeTop + rangeHeight - pad - height;
    // 内容在合并范围内不吸附时的自然位置。内容是绝对定位的，td 自身的 vertical-align 对它不起作用，
    // 所以 verticalAlign='middle' 时在这里手动居中
    const natural =
      verticalAlign === 'middle'
        ? minTop + Math.max(0, (rangeHeight - pad * 2 - height) / 2)
        : minTop;

    let target: number;
    if (height > viewHeight) {
      // 内容比可视区域还高：顶部吸附会导致下半部分永远看不到。
      // 改为只做底部吸附：内容先随行正常滚动，底部到达可视区底部后停住，直到合并区域结束。
      // 向上滚时是同一规则的反向，内容底部保持吸附，直到自然位置追上来后再随行下移。
      target = Math.max(natural, viewBottom - height);
    } else {
      // 内容能完整放进可视区域：上下都吸附
      target = Math.min(Math.max(natural, viewTop), viewBottom - height);
    }
    // 最后收进整个合并单元格的范围，滚到合并区域尽头时随单元格一起离开；内容比单元格还高时保持自然位置
    target = maxTop <= minTop ? natural : Math.min(Math.max(target, minTop), maxTop);
    results.push({ wrapper, offset: target - base });
  });

  results.forEach(({ wrapper, offset }) => {
    const prev = appliedOffsets.get(wrapper) || 0;
    if (Math.abs(prev - offset) < 0.01) return;
    appliedOffsets.set(wrapper, offset);
    wrapper.style.transform = offset ? `translate3d(0, ${offset}px, 0)` : '';
  });
}
