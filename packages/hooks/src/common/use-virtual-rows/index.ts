import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePersistFn } from '../use-persist-fn';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface VirtualRowsProps {
  data: unknown[];
  rowHeight: number;
  rowsInView: number;
  scrollRef: React.RefObject<HTMLDivElement>;
  disabled?: boolean;
  strictRowHeight?: number;
  theadHeight?: number;
  tfootHeight?: number;
  virtualScrollContainer?: () => HTMLElement | null;
}

export function useVirtualRows(
  {
    data,
    rowHeight,
    rowsInView,
    scrollRef,
    disabled,
    strictRowHeight,
    theadHeight = 0,
    tfootHeight = 0,
    virtualScrollContainer,
  }: VirtualRowsProps,
  padding = 0,
  spanHeight?: (index: number, heightAt: (index: number) => number) => number,
  onAdvance?: (count: number) => void,
) {
  const [top, setTop] = useState(0);
  const [startIndex, setStartIndex] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [scrollHeight, setHeight] = useState(data.length * (strictRowHeight || rowHeight));
  const external = !!virtualScrollContainer;
  const { current: context } = useRef({
    heights: [] as number[],
    previous: 0,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    rate: undefined as number | undefined,
    jump: undefined as { index: number; top: number; callback?: () => void } | undefined,
  });

  const heightAt = (i: number) => strictRowHeight || context.heights[i] || rowHeight;

  const getContentHeight = (index = data.length - 1) => {
    if (disabled) return 0;
    if (strictRowHeight) return strictRowHeight * (index + 1) + theadHeight + tfootHeight;
    let sum = 0;
    for (let i = 0; i <= index; i++) sum += context.heights[i] || rowHeight;
    return sum + theadHeight + tfootHeight;
  };

  const cancelHeightUpdate = () => {
    clearTimeout(context.timer);
    context.timer = context.rate = undefined;
  };

  // 即使总高度不变也要恢复测量。只有最后一次拖动可以在 DOM 更新后按比例定位。
  const flushHeight = usePersistFn((rate?: number) => {
    if (context.timer === undefined && context.rate === undefined) return;
    cancelHeightUpdate();
    const height = getContentHeight();
    if (height === scrollHeight) return;
    context.rate = rate;
    setHeight(height);
  });

  const deferHeight = (delay: number, rate?: number) => {
    cancelHeightUpdate();
    context.timer = setTimeout(() => flushHeight(rate), delay);
  };

  const setRowHeight = usePersistFn((index: number, height: number) => {
    const before = context.heights[index];
    if (disabled || before === height) return;
    context.heights[index] = height;
    // 异步内容可能在最后一次外部滚动之后才改变行高。
    if (external) {
      if ((before || rowHeight) !== (height || rowHeight)) deferHeight(200);
      return;
    }
    if (context.timer === undefined) setHeight(getContentHeight());
    if (context.previous > startIndex && startIndex === index && !context.jump) {
      const offset = height - (before || rowHeight);
      setOffsetY((value) => value + offset);
    }
  });

  const updateIndexAndTopFromTop = (scrollTop: number, fromDrag?: boolean) => {
    if (disabled) return;
    const max = Math.max(data.length - rowsInView, 0);
    let index = 0;
    let before = 0;
    if (strictRowHeight && !spanHeight) {
      index = Math.max(0, Math.min(max, Math.floor(scrollTop / strictRowHeight)));
      before = strictRowHeight * index;
    } else {
      while (index <= max) {
        const next = before + heightAt(index);
        if (scrollTop < next + (spanHeight?.(index, heightAt) || 0) || index === max) break;
        before = next;
        index++;
      }
    }
    if (index !== startIndex) {
      setStartIndex(index);
      if (!fromDrag && index > startIndex) onAdvance?.(index - startIndex);
    }
    setTop(scrollTop - before);
  };

  const handleScroll = usePersistFn(
    ({
      scrollTop,
      y,
      fromDrag,
      height,
    }: {
      scrollLeft: number;
      scrollTop: number;
      height: number;
      fromDrag: boolean;
      y: number;
    }) => {
      if (disabled) return setTop(scrollTop);
      const max = getContentHeight() - height + padding;
      if (fromDrag) {
        deferHeight(120, y);
      } else {
        flushHeight();
      }
      if (fromDrag || (context.jump && Math.abs(context.jump.top - scrollTop) >= 1)) {
        context.jump = undefined;
      }
      updateIndexAndTopFromTop(fromDrag ? y * max : Math.min(scrollTop, max), fromDrag);
    },
  );

  useEffect(() => {
    context.previous = startIndex;
  }, [startIndex]);

  // 新数据的布局回调可能立刻调用 scrollToIndex，在此之前取消旧请求。
  useBrowserLayoutEffect(() => {
    if (!disabled) setHeight(getContentHeight());
    return () => {
      cancelHeightUpdate();
      context.previous = 0;
      context.jump = undefined;
    };
  }, [
    data,
    data.length,
    disabled,
    rowHeight,
    strictRowHeight,
    theadHeight,
    tfootHeight,
    external,
    padding,
    scrollRef,
  ]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!disabled && offsetY && el) {
      setOffsetY(0);
      setTop((value) => value + offsetY);
      el.scrollTop += offsetY;
    }
  }, [offsetY, startIndex]);

  useEffect(() => {
    const { rate } = context;
    context.rate = undefined;
    const el = scrollRef.current;
    if (rate !== undefined && el) {
      const target = rate * (el.scrollHeight - el.clientHeight);
      if (Math.abs(el.scrollTop - target) >= 1) el.scrollTop = target;
    }
  }, [scrollHeight]);

  return {
    context,
    startIndex,
    setStartIndex,
    top,
    setTop,
    offsetY,
    scrollHeight,
    deferHeight,
    getContentHeight,
    setRowHeight,
    handleScroll,
    updateIndexAndTopFromTop,
    flushHeight,
  };
}
