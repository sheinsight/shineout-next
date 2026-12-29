import { usePersistFn } from '../../common/use-persist-fn';
import { useState, useRef, useEffect, useReducer } from 'react';

interface UseTableVirtualExternalProps {
  disabled?: boolean;
  dataLength: number;
  theadHeight: number;
  tfootHeight: number;
  externalStickyHeader?: boolean;
  virtualScrollContainer: () => HTMLElement | null;
  tableRef?: React.RefObject<HTMLDivElement>;
  getContentHeight: (index: number) => number;
  updateIndexAndTopFromTop: (scrollTop: number) => void;
  scrollHeight: number;
  setScrollHeight: (height: number) => void;
}

const useTableVirtualExternal = (props: UseTableVirtualExternalProps) => {
  // 以实际容器作为依赖，避免每次渲染传入新函数时重复绑定。
  const target = props.disabled ? null : props.virtualScrollContainer();
  const renderedHeight = target?.clientHeight;
  const [, refreshViewport] = useReducer((version: number) => version + 1, 0);
  const [headerOffset, setHeaderOffset] = useState(0);
  const externalStickyRef = useRef<HTMLDivElement>(null);
  const tableOffsetRef = useRef<number>(0);
  const stickyCompensationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heightSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleExternalScroll = usePersistFn(() => {
    if (props.disabled) return;
    const container = props.virtualScrollContainer();
    const tableEl = props.tableRef?.current;
    if (!container || !tableEl) return;

    if (tableOffsetRef.current === 0) {
      if (container === document.documentElement || container === document.body) {
        tableOffsetRef.current = tableEl.getBoundingClientRect().top + window.scrollY;
      } else {
        tableOffsetRef.current =
          tableEl.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
      }
    }

    let rawScrollTop: number;
    if (container === document.documentElement || container === document.body) {
      const rect = tableEl.getBoundingClientRect();
      rawScrollTop = -rect.top;
    } else {
      const containerRect = container.getBoundingClientRect();
      const tableRect = tableEl.getBoundingClientRect();
      rawScrollTop = containerRect.top - tableRect.top;
    }
    if (rawScrollTop < 0) rawScrollTop = 0;

    const sumHeight = props.getContentHeight(props.dataLength - 1);
    const viewportHeight = externalStickyRef.current?.clientHeight || container.clientHeight;

    // sticky.top 会压缩表格可见区域，但不会增加外部容器可滚动的距离。
    const scrollport = container === document.body ? document.documentElement : container;
    const physicalMax = props.scrollHeight - scrollport.clientHeight;

    // 滚动停止后才同步外层 div 高度，防止滚动中 div 变高导致滑块倒退
    if (heightSyncTimer.current) clearTimeout(heightSyncTimer.current);
    if (sumHeight !== props.scrollHeight) {
      heightSyncTimer.current = setTimeout(() => {
        props.setScrollHeight(sumHeight);
      }, 200);
    }

    let scrollTop: number;
    let max: number;
    if (props.externalStickyHeader) {
      max = sumHeight - props.tfootHeight - viewportHeight;
      if (physicalMax > 0 && max > 0) {
        const rate = Math.min(rawScrollTop / physicalMax, 1);
        scrollTop = rate * max;
      } else {
        scrollTop = rawScrollTop;
      }
    } else {
      const newHeaderOffset = Math.min(rawScrollTop, props.theadHeight);
      if (newHeaderOffset !== headerOffset) {
        setHeaderOffset(newHeaderOffset);
      }
      max = sumHeight - props.theadHeight - props.tfootHeight - viewportHeight;
      const adjustedRaw = rawScrollTop - props.theadHeight;
      const physicalMaxBody = physicalMax - props.theadHeight;
      if (physicalMaxBody > 0 && max > 0) {
        const rate = Math.min(Math.max(adjustedRaw, 0) / physicalMaxBody, 1);
        scrollTop = rate * max;
      } else {
        scrollTop = adjustedRaw;
        if (scrollTop < 0) scrollTop = 0;
      }
    }
    if (max > 0 && scrollTop > max) {
      scrollTop = max;
    }

    // 补偿 sticky 失效：滚动停止后设置补偿值，避免滚动中抖动
    if (externalStickyRef.current && props.externalStickyHeader) {
      const stickyDivFullHeight = externalStickyRef.current.offsetHeight;
      const stickyBreakPoint = sumHeight - stickyDivFullHeight;

      if (stickyCompensationTimer.current) {
        clearTimeout(stickyCompensationTimer.current);
      }
      externalStickyRef.current.style.setProperty('--sticky-compensation', '0px');

      if (rawScrollTop > stickyBreakPoint && stickyBreakPoint > 0) {
        const el = externalStickyRef.current;
        stickyCompensationTimer.current = setTimeout(() => {
          const compensation = rawScrollTop - stickyBreakPoint;
          el.style.setProperty('--sticky-compensation', `${compensation}px`);
        }, 150);
      }
    }

    props.updateIndexAndTopFromTop(scrollTop);
  });

  useEffect(() => {
    tableOffsetRef.current = 0;
    // 同一次提交可能同时切换容器并修改其高度，首次观察时已是新尺寸。
    if (!props.disabled && props.virtualScrollContainer()?.clientHeight !== renderedHeight) {
      refreshViewport();
    }
  }, [target, props.disabled]);

  useEffect(() => {
    if (props.disabled) return;
    const container = props.virtualScrollContainer();
    if (!container) return;
    const scrollTarget =
      container === document.documentElement || container === document.body ? window : container;
    scrollTarget.addEventListener('scroll', handleExternalScroll, { passive: true });
    return () => {
      scrollTarget.removeEventListener('scroll', handleExternalScroll);
    };
  }, [target, props.disabled, props.dataLength]);

  useEffect(() => {
    if (props.disabled) return;
    const stickyElement = externalStickyRef.current;
    handleExternalScroll();
    return () => {
      if (stickyCompensationTimer.current) clearTimeout(stickyCompensationTimer.current);
      if (heightSyncTimer.current) clearTimeout(heightSyncTimer.current);
      stickyElement?.style.removeProperty('--sticky-compensation');
    };
  }, [
    target,
    props.disabled,
    props.dataLength,
    props.scrollHeight,
    props.externalStickyHeader,
    props.theadHeight,
    props.tfootHeight,
  ]);

  // 动态控制 overflowX：当 table 仅因亚像素舍入比容器宽 1px 时隐藏滚动条，
  // 容器真正变小（如 resize）需要横滚时恢复 auto
  useEffect(() => {
    const stickyEl = externalStickyRef.current;
    if (!stickyEl || props.disabled) return;
    const container = props.virtualScrollContainer();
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
    const ro = new ResizeObserver(handleResize);
    ro.observe(stickyEl);
    if (page) window.addEventListener('resize', handleResize);
    else ro.observe(scrollport);

    const mo = new MutationObserver(checkOverflowX);
    mo.observe(stickyEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });

    return () => {
      if (page) window.removeEventListener('resize', handleResize);
      ro.disconnect();
      mo.disconnect();
    };
  }, [target, props.disabled]);

  return {
    externalStickyRef,
    headerOffset,
    tableOffsetRef,
  };
};

export default useTableVirtualExternal;
