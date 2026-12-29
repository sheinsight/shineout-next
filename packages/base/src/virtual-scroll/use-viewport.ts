import { useRef } from 'react';
import type { CSSProperties, ReactNode, RefObject, UIEvent } from 'react';
import { useForkRef, usePersistFn, useResize, util } from '@sheinx/hooks';
import { useConfig } from '../config';

export interface ViewportProps {
  scrollHeight: number;
  scrollWidth: number | string;
  height?: number | string;
  defaultHeight?: number;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  childrenStyle?: CSSProperties;
  wrapperRef?: RefObject<HTMLDivElement>;
  isScrollY?: boolean;
  onScroll?: (info: {
    scrollLeft: number;
    scrollTop: number;
    x: number;
    y: number;
    fromDrag: boolean;
    height: number;
    width: number;
  }) => void;
  onScrollToBottom?: (options?: any) => void;
}

// Scroll offsets can be fractional at non-integer zoom levels, while the
// client and scroll dimensions are integer CSS pixels.
function clampOffset(offset: number, max: number) {
  return max - offset < 1 ? max : Math.max(0, offset);
}

export function spacerStyle({ scrollWidth = 0, isScrollY }: ViewportProps, paddingTop: number) {
  return {
    paddingTop,
    width: scrollWidth,
    overflow: isScrollY ? 'hidden' : 'auto hidden',
    height: isScrollY ? 0 : 1,
    marginTop: isScrollY ? 0 : -1,
    lineHeight: 0,
  };
}

export function useViewport(props: ViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useForkRef(scrollRef, props.wrapperRef);
  const dragging = useRef(false);
  const { width, height: measuredHeight } = useResize({ targetRef: containerRef, timer: 100 });
  const height = measuredHeight || props.defaultHeight || 0;
  const isRtl = useConfig().direction === 'rtl';

  const handleScroll = usePersistFn((event: UIEvent<HTMLDivElement>) => {
    const target = event.currentTarget;
    const maxY = Math.max(0, target.scrollHeight - target.clientHeight);
    const maxX = Math.max(0, target.scrollWidth - target.clientWidth);
    const top = clampOffset(target.scrollTop, maxY);
    const left = clampOffset(isRtl ? -target.scrollLeft : target.scrollLeft, maxX);

    // CSS heights such as 100% and calc() must be resolved by the browser.
    if (props.height && maxY > 0 && top === maxY) props.onScrollToBottom?.();
    props.onScroll?.({
      scrollLeft: isRtl ? 0 - left : left,
      scrollTop: top,
      x: maxX ? left / maxX : 0,
      y: maxY ? top / maxY : 0,
      height,
      width,
      fromDrag: dragging.current,
    });
  });

  const handleInnerScroll = usePersistFn((event: UIEvent<HTMLDivElement>) => {
    if (!scrollRef.current) return;
    const top = event.currentTarget.scrollTop;
    event.currentTarget.scrollTop = 0;
    scrollRef.current.scrollTop += top;
  });

  return {
    height,
    measuredHeight,
    scrollRef,
    containerRef,
    scroller: {
      ...util.getDataAttribute({ role: 'scroll' }),
      ref: wrapperRef,
      onScroll: handleScroll,
      onMouseDown: () => {
        dragging.current = true;
      },
      onMouseUp: () => {
        dragging.current = false;
      },
    },
    container: {
      ...util.getDataAttribute({ role: 'scroll-container' }),
      ref: containerRef,
      onScroll: handleInnerScroll,
    },
  };
}
