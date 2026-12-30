// 虚拟列表下，表体 table 由 translate 驱动，滚动的并不是 table 本身，原生 position: sticky 无法生效。
// 这里在每次渲染提交后，根据单元格与可视区域的几何关系，直接给合并单元格内的 wrapper 设置 translateY。
export const ROW_SPAN_STICKY_ATTR = 'data-sticky-rowspan';
// virtual: 虚拟列表，由 JS 计算位移；native: 非虚拟列表，由浏览器原生 position: sticky 处理
export type RowSpanStickyMode = 'virtual' | 'native';
export const ROW_SPAN_STICKY_NATIVE_ATTR = 'data-sticky-rowspan-native';
// 合并范围在虚拟窗口之外（上方/下方）还有多少行未渲染
export const ROW_SPAN_STICKY_BEFORE_ATTR = 'data-sticky-before';
export const ROW_SPAN_STICKY_AFTER_ATTR = 'data-sticky-after';
// 自定义吸附偏移量（相对表体可视区上下边界的内缩 px）
export const ROW_SPAN_STICKY_TOP_ATTR = 'data-sticky-top';
export const ROW_SPAN_STICKY_BOTTOM_ATTR = 'data-sticky-bottom';

export function getRowSpanStickyOffset(
  rowSpanSticky?: boolean | { top?: number; bottom?: number },
): { top?: number; bottom?: number } {
  if (!rowSpanSticky || typeof rowSpanSticky !== 'object') {
    return {};
  }
  return {
    top: rowSpanSticky.top,
    bottom: rowSpanSticky.bottom,
  };
}

function parseAttrNumber(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null;
  const num = Number(raw);
  return Number.isNaN(num) ? null : num;
}

// 未显式传入 top / bottom 时，默认取单元格自身的 paddingTop / paddingBottom（常规尺寸为 8px）
function resolveStickyOffsets(wrapper: HTMLElement, td: HTMLElement | null) {
  const parsedTop = parseAttrNumber(wrapper.getAttribute(ROW_SPAN_STICKY_TOP_ATTR));
  const parsedBottom = parseAttrNumber(wrapper.getAttribute(ROW_SPAN_STICKY_BOTTOM_ATTR));
  const style =
    td && (parsedTop === null || parsedBottom === null) ? window.getComputedStyle(td) : null;
  return {
    topOffset: parsedTop ?? (parseFloat(style?.paddingTop || '') || 0),
    bottomOffset: parsedBottom ?? (parseFloat(style?.paddingBottom || '') || 0),
  };
}

type RowSpanFn = (prev: any, next: any) => boolean;

// 合并组边界缓存：starts[i] / ends[i] 是第 i 行所属合并组的首行 / 末行下标，undefined 表示还没算过。
// 滚动时每次渲染都要为窗口内每个合并单元格求组边界，若每次都逐行调用 rowSpan，
// 组很大（几千行）时会占用大量主线程时间。这里按需计算：第一次碰到某个组时扫描整组并填满组内所有行，
// 之后同组的行直接查表。不做整表预计算，避免 rowSpan 引用每次渲染都变（内联函数）时每次都扫 O(n)。
interface GroupBounds {
  starts: (number | undefined)[];
  ends: (number | undefined)[];
}
const groupBoundsCache = new WeakMap<any[], WeakMap<RowSpanFn, GroupBounds>>();

function getGroupBounds(originData: any[], rowSpan: RowSpanFn): GroupBounds {
  let byFn = groupBoundsCache.get(originData);
  if (!byFn) {
    byFn = new WeakMap();
    groupBoundsCache.set(originData, byFn);
  }
  let bounds = byFn.get(rowSpan);
  // 数组被原地修改导致长度变化时，缓存作废
  if (!bounds || bounds.starts.length !== originData.length) {
    bounds = {
      starts: new Array(originData.length),
      ends: new Array(originData.length),
    };
    byFn.set(rowSpan, bounds);
  }
  return bounds;
}

// 虚拟列表里单元格的 rowSpan 只覆盖已渲染的行，这里基于完整数据算出窗口外还有多少行属于同一个合并单元格
export function getRowSpanOutside(
  originData: any[],
  rowSpan: RowSpanFn,
  rowIndex: number,
  renderedSpan: number,
) {
  const { starts, ends } = getGroupBounds(originData, rowSpan);
  if (starts[rowIndex] === undefined) {
    let start = rowIndex;
    while (start > 0 && rowSpan(originData[start - 1], originData[start])) start -= 1;
    let end = rowIndex;
    while (end < originData.length - 1 && rowSpan(originData[end], originData[end + 1])) end += 1;
    for (let i = start; i <= end; i++) {
      starts[i] = start;
      ends[i] = end;
    }
  }
  const renderedEnd = rowIndex + renderedSpan - 1;
  return {
    before: rowIndex - (starts[rowIndex] as number),
    after: Math.max(0, (ends[rowIndex] as number) - renderedEnd),
  };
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
  const baseViewTop = scrollRect.top + headerHeight;
  const baseViewBottom = scrollRect.top + scrollEl.clientHeight - footerHeight;

  // 先统一读取再统一写入，避免读写交替触发多次强制布局
  const results: { wrapper: HTMLElement; offset: number }[] = [];
  wrappers.forEach((wrapper) => {
    const td = wrapper.closest('td');
    if (!td) return;

    const { topOffset, bottomOffset } = resolveStickyOffsets(wrapper, td);
    const viewTop = baseViewTop + topOffset;
    const viewBottom = baseViewBottom - bottomOffset;
    const viewHeight = viewBottom - viewTop;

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

export interface NativeRowSpanStickyOptions {
  scrollEl: HTMLElement;
  tableEl: HTMLTableElement;
}

// 非虚拟列表：吸附由浏览器完成，这里负责算出 top / bottom。
// 内容能放进可视区域时，同时设置 top 与 bottom，使内容在上下边界都能吸附；
// 内容比可视区域还高时，top 为负数并清空 bottom，使内容底部到达可视区底部时停住，保证内容能被完整看完。
export function updateNativeRowSpanSticky(options: NativeRowSpanStickyOptions) {
  const { scrollEl, tableEl } = options;
  const wrappers = tableEl.querySelectorAll<HTMLElement>(`[${ROW_SPAN_STICKY_NATIVE_ATTR}]`);
  if (!wrappers.length) return;
  // 非虚拟列表的表头、表尾就在表体 table 里并自己吸顶/吸底，吸附内容要避开它们；
  // 开启 sticky 表头时表头在滚动区域之外，table 里没有 thead，高度自然为 0
  const headerHeight = tableEl.tHead ? tableEl.tHead.offsetHeight : 0;
  const footerHeight = tableEl.tFoot ? tableEl.tFoot.offsetHeight : 0;
  const baseViewHeight = scrollEl.clientHeight - headerHeight - footerHeight;
  const styles: { top: string; bottom: string }[] = [];
  wrappers.forEach((wrapper) => {
    const { topOffset, bottomOffset } = resolveStickyOffsets(wrapper, wrapper.closest('td'));
    const viewHeight = baseViewHeight - topOffset - bottomOffset;
    const isTall = wrapper.offsetHeight > viewHeight;
    styles.push({
      top: `${headerHeight + topOffset + (isTall ? viewHeight - wrapper.offsetHeight : 0)}px`,
      bottom: isTall ? '' : `${footerHeight + bottomOffset}px`,
    });
  });
  wrappers.forEach((wrapper, i) => {
    const { top, bottom } = styles[i];
    if (wrapper.style.top !== top) wrapper.style.top = top;
    if (wrapper.style.bottom !== bottom) wrapper.style.bottom = bottom;
  });
}
