import { usePersistFn } from '../../common/use-persist-fn';
import { useState, useRef, useEffect, useReducer } from 'react';

interface UseTableVirtualExternalProps {
  disabled?: boolean;
  data: unknown[];
  rowHeight: number;
  strictRowHeight?: number;
  theadHeight: number;
  tfootHeight: number;
  externalStickyHeader?: boolean;
  virtualScrollContainer?: () => HTMLElement | null;
  tableRef?: React.RefObject<HTMLDivElement>;
}

interface Rows {
  getContentHeight: (index: number) => number;
  updateIndexAndTopFromTop: (scrollTop: number) => void;
  scrollHeight: number;
  deferHeight: (delay: number) => void;
}

const useTableVirtualExternal = (
  {
    disabled,
    virtualScrollContainer,
    tableRef,
    data,
    rowHeight,
    strictRowHeight,
    theadHeight,
    tfootHeight,
    externalStickyHeader,
  }: UseTableVirtualExternalProps,
  { getContentHeight, updateIndexAndTopFromTop, scrollHeight, deferHeight }: Rows,
) => {
  // 以实际容器作为依赖，避免每次渲染传入新函数时重复绑定。
  const target = disabled ? null : virtualScrollContainer?.();
  const renderedHeight = target?.clientHeight;
  const [, refreshViewport] = useReducer((version: number) => version + 1, 0);
  const [headerOffset, setHeaderOffset] = useState(0);
  const externalStickyRef = useRef<HTMLDivElement>(null);
  const tableOffsetRef = useRef<number>(0);
  const stickyCompensationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleExternalScroll = usePersistFn(() => {
    if (disabled) return;
    const container = virtualScrollContainer?.();
    const tableEl = tableRef?.current;
    if (!container || !tableEl) return;

    const page = container === document.body || container === document.documentElement;
    const viewportTop = page ? 0 : container.getBoundingClientRect().top;
    const tableTop = tableEl.getBoundingClientRect().top - viewportTop;
    if (tableOffsetRef.current === 0) {
      tableOffsetRef.current = tableTop + (page ? window.scrollY : container.scrollTop);
    }

    const rawScrollTop = Math.max(0, -tableTop);
    const sumHeight = getContentHeight(data.length - 1);
    const viewportHeight = externalStickyRef.current?.clientHeight || container.clientHeight;

    // sticky.top 会压缩表格可见区域，但不会增加外部容器可滚动的距离。
    const scrollport = container === document.body ? document.documentElement : container;
    const physicalMax = scrollHeight - scrollport.clientHeight;

    // 滚动停止后才同步外层 div 高度，防止滚动中 div 变高导致滑块倒退
    if (sumHeight !== scrollHeight) deferHeight(200);

    // 非吸顶时先滚过表头，再按表体实际可滚动的距离映射虚拟行。
    const header = externalStickyHeader ? 0 : theadHeight;
    const offset = Math.min(rawScrollTop, header);
    if (offset !== headerOffset) setHeaderOffset(offset);
    const bodyTop = Math.max(0, rawScrollTop - header);
    const bodyMax = physicalMax - header;
    const max = sumHeight - header - tfootHeight - viewportHeight;
    const scrollTop =
      bodyMax > 0 && max > 0
        ? Math.min(bodyTop / bodyMax, 1) * max
        : max > 0
        ? Math.min(bodyTop, max)
        : bodyTop;

    // 补偿 sticky 失效：滚动停止后设置补偿值，避免滚动中抖动
    const el = externalStickyRef.current;
    if (el && externalStickyHeader) {
      const stickyBreakPoint = sumHeight - el.offsetHeight;

      if (stickyCompensationTimer.current) clearTimeout(stickyCompensationTimer.current);
      el.style.setProperty('--sticky-compensation', '0px');

      if (rawScrollTop > stickyBreakPoint && stickyBreakPoint > 0) {
        stickyCompensationTimer.current = setTimeout(() => {
          const compensation = rawScrollTop - stickyBreakPoint;
          el.style.setProperty('--sticky-compensation', `${compensation}px`);
        }, 150);
      }
    }

    updateIndexAndTopFromTop(scrollTop);
  });

  useEffect(() => {
    tableOffsetRef.current = 0;
    // 同一次提交可能同时切换容器并修改其高度，首次观察时已是新尺寸。
    if (!disabled && virtualScrollContainer?.()?.clientHeight !== renderedHeight) {
      refreshViewport();
    }
  }, [target, disabled]);

  useEffect(() => {
    if (disabled) return;
    const container = virtualScrollContainer?.();
    if (!container) return;
    const scrollTarget =
      container === document.documentElement || container === document.body ? window : container;
    const stickyElement = externalStickyRef.current;
    scrollTarget.addEventListener('scroll', handleExternalScroll, { passive: true });
    handleExternalScroll();
    return () => {
      scrollTarget.removeEventListener('scroll', handleExternalScroll);
      if (stickyCompensationTimer.current) clearTimeout(stickyCompensationTimer.current);
      stickyElement?.style.removeProperty('--sticky-compensation');
    };
  }, [
    target,
    disabled,
    data.length,
    scrollHeight,
    rowHeight,
    strictRowHeight,
    externalStickyHeader,
    theadHeight,
    tfootHeight,
  ]);

  // 动态控制 overflowX：当 table 仅因亚像素舍入比容器宽 1px 时隐藏滚动条，
  // 容器真正变小（如 resize）需要横滚时恢复 auto
  useEffect(() => {
    const stickyEl = externalStickyRef.current;
    if (!stickyEl || disabled) return;
    const container = virtualScrollContainer?.();
    if (!container) return;
    const page = container === document.body || container === document.documentElement;
    const scrollport = page ? document.documentElement : container;

    const checkOverflowX = () => {
      const overflow = stickyEl.scrollWidth - stickyEl.clientWidth;
      const next = overflow <= 1 ? 'hidden' : 'auto';
      if (stickyEl.style.overflowX !== next) {
        stickyEl.style.overflowX = next;
      }
    };

    checkOverflowX();

    // 修改 sticky.top 会改变可见高度，滚动位置不变时也要更新虚拟行的偏移。
    let height = stickyEl.clientHeight;
    let outerHeight = scrollport.clientHeight;
    const handleResize = () => {
      // 表格渲染时按外部视口设置吸顶层的高度。外层变化不一定触发内部滚动。
      if (outerHeight !== scrollport.clientHeight) {
        outerHeight = scrollport.clientHeight;
        refreshViewport();
      }
      checkOverflowX();
      const nextHeight = stickyEl.clientHeight;
      if (nextHeight === height) return;
      height = nextHeight;
      handleExternalScroll();
    };
    const ro = window.ResizeObserver && new ResizeObserver(handleResize);
    ro?.observe(stickyEl);
    if (page || !ro) window.addEventListener('resize', handleResize);
    else ro.observe(scrollport);

    // Without ResizeObserver the window event can run before React commits
    // the new sticky height. Measure again when its style actually changes.
    const mo = new MutationObserver(ro ? checkOverflowX : handleResize);
    mo.observe(stickyEl, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style'],
    });

    return () => {
      if (page || !ro) window.removeEventListener('resize', handleResize);
      ro?.disconnect();
      mo.disconnect();
    };
  }, [target, disabled]);

  return { externalStickyRef, headerOffset, tableOffsetRef };
};

export default useTableVirtualExternal;
