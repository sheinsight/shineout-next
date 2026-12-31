import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { usePersistFn, useVirtualRows } from '@sheinx/hooks';
import Scroll from './scroll';
import { VirtualListProps } from './virtual-scroll-list.type';

const VirtualList = <DataItem,>(props: VirtualListProps<DataItem>) => {
  const {
    rowsInView,
    data = [],
    groupKey,
    style,
    className,
    lineHeight,
    height,
    keepScrollTop,
    keepScrollHeight,
    renderItem,
    customRenderItem,
    tag = 'div',
    tagClassName,
    dynamicVirtual,
    virtualRef,
    scrollerStyle,
    paddingY,
    onControlTypeChange,
  } = props;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const prevWrapperHeight = useRef(0);
  // 奇数 padding 需要额外一个像素，保证可以滚动到底部。
  const addonScrollHeight = paddingY ? paddingY * 2 + (paddingY % 2 === 1 ? 1 : 0) : 0;
  const {
    top,
    setTop,
    startIndex,
    setStartIndex,
    scrollHeight: measuredHeight,
    setRowHeight,
    handleScroll,
    flushHeight,
    updateIndexAndTopFromTop,
    getContentHeight,
  } = useVirtualRows(
    { data, rowHeight: lineHeight, rowsInView, scrollRef: wrapperRef },
    addonScrollHeight,
  );

  // 数据长度改变时，父层需要在本次提交中拿到正确的视口高度。
  const prevLength = useRef(data.length);
  const scrollHeight = prevLength.current === data.length ? measuredHeight : getContentHeight();

  const getCurrentIndex = usePersistFn(() => {
    return startIndex;
  });

  const getTop = usePersistFn(() => {
    return top;
  });

  const handleScrollByStep = usePersistFn((step: number, top?: number) => {
    flushHeight();
    const next = startIndex + step;
    wrapperRef.current?.scrollTo({ top: next * lineHeight + (top || 0) });
  });

  const handleMouseMove = () => {
    onControlTypeChange?.('mouse');
  };

  const renderList = () => {
    let items = data.slice(startIndex, startIndex + rowsInView);
    const Tag = tag;
    const shouldScroll = scrollHeight > (height as number);
    const nextStyle = {
      ...style,
    };
    if (shouldScroll) nextStyle.height = height;

    const innerStyle = {
      transform: `translate3d(0, -${top}px, 0)`,
      paddingTop: paddingY,
      paddingBottom: paddingY,
    };
    return (
      <Scroll
        className={className}
        style={nextStyle}
        height={height}
        scrollWidth={0}
        scrollerStyle={scrollerStyle}
        scrollHeight={scrollHeight + addonScrollHeight}
        childrenStyle={{ width: '100%' }}
        wrapperRef={wrapperRef}
        onScroll={(info) => {
          handleScroll(info);
          props.onScroll?.(info);
        }}
        onMouseMove={handleMouseMove}
        keepScrollTop={keepScrollTop}
      >
        <Tag className={tagClassName} style={innerStyle}>
          {items.map((d: DataItem, i: number) => {
            if (d[groupKey as keyof DataItem]) {
              return (
                <React.Fragment key={i}>{customRenderItem(d, startIndex + i, i)}</React.Fragment>
              );
            }
            return (
              <React.Fragment key={dynamicVirtual ? startIndex + i : i}>
                {renderItem(d, startIndex + i, i, setRowHeight)}
              </React.Fragment>
            );
          })}
        </Tag>
      </Scroll>
    );
  };

  useLayoutEffect(() => {
    prevLength.current = data.length;
    const el = wrapperRef.current;
    if (!el) return;
    const viewport = el.clientHeight;
    if (keepScrollTop || (keepScrollHeight && viewport === prevWrapperHeight.current)) {
      // 保留滚动位置时截断到新列表的末端，避免渲染空窗口或跳回首行。
      if (startIndex >= data.length) {
        const max = Math.max(0, scrollHeight + addonScrollHeight - viewport);
        el.scrollTop = Math.min(el.scrollTop, max);
        updateIndexAndTopFromTop(el.scrollTop);
      }
      return;
    }
    setTop(0);
    setStartIndex(0);
    el.scrollTop = 0;
    prevWrapperHeight.current = viewport;
  }, [data.length]);

  useEffect(() => {
    if (virtualRef?.current) {
      virtualRef.current.scrollByStep = handleScrollByStep;
      virtualRef.current.getCurrentIndex = getCurrentIndex;
      virtualRef.current.getTop = getTop;
    }
  }, []);
  return renderList();
};

export default VirtualList;
