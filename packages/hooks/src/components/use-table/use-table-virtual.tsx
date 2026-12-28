import { usePersistFn } from '../../common/use-persist-fn';
import { useState, useRef, useEffect, useMemo } from 'react';
import { TableFormatColumn } from './use-table.type';
import useTableVirtualExternal from './use-table-virtual-external';

// 找出最大的连续数字的个数
function getMaxRowSpanLength(input: number[]) {
  const map = new Map();
  for (const num of input) {
    map.set(num, (map.get(num) || 0) + 1);
  }
  return Math.max(...Array.from(map.values()));
}

interface UseTableVirtualProps {
  virtual?: boolean | 'lazy';
  data: any[];
  rowsInView: number;
  rowHeight: number;
  strictRowHeight?: number;
  scrollRef: React.RefObject<HTMLDivElement>;
  innerRef: React.RefObject<HTMLDivElement>;
  scrollLeft?: number;
  disabled?: boolean;
  isRtl?: boolean;
  columns: TableFormatColumn<any>[];
  colgroup: (number | string | undefined)[];
  theadHeight: number;
  tfootHeight: number;
  virtualScrollContainer?: () => HTMLElement | null;
  tableRef?: React.RefObject<HTMLDivElement>;
  externalStickyHeader?: boolean;
}
const useTableVirtual = (props: UseTableVirtualProps) => {
  const [innerTop, setTop] = useState(0);
  const strictRowHeight = props.strictRowHeight ? props.strictRowHeight : 0;
  const defaultScrollHeight = strictRowHeight ? props.data.length * strictRowHeight : props.data.length * props.rowHeight;
  const [scrollHeight, setHeight] = useState(defaultScrollHeight);
  const [startIndex, setStartIndex] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);

  // TODO: 尝试垂直滚动采用延迟销毁 + 操作dom transform方案提升性能？
  // const setTop = (v: number) => {
  //   if (props.virtual === 'lazy') {
  //     props.innerRef.current && (props.innerRef.current.style.transform = `translate3d(0, ${-v}px, 0)`);
  //   } else {
  //   }
  //   _setTop(v);
  // }
  const rowsInView = props.rowsInView === 0 ? props.data.length : props.rowsInView;

  const rowSpanInfo = useMemo(() => {
    const rowSpanColumns = props.columns.filter((col) => typeof col.rowSpan === 'function');
    if (rowSpanColumns.length === 0) return null;

    const _rowSpanInfos = [];
    const totalLength = props.data.length;
    for (let i = 0; i < totalLength; i++) {
      let startIndex = i;
      const _rowSpanInfo = rowSpanColumns.map((col) => {
        const { rowSpan } = col;

        function getRowSpanCount(index: number, _count: number): number {
          let count = _count;
          if (index === totalLength - 1) return count;
          let prevRowData = props.data[index];
          let nextRowData = props.data[index + 1];
          if (rowSpan!(prevRowData, nextRowData)) {
            count = count + 1;
            getRowSpanCount(index + 1, count);
          }
          return count;
        }

        const count = getRowSpanCount(i, 1);

        return [startIndex, startIndex + count - 1];
      });
      _rowSpanInfos.push(_rowSpanInfo);
    }

    for (let i = 0; i < _rowSpanInfos.length; i++) {
      if (i === _rowSpanInfos.length - 1) break;
      const spans1 = _rowSpanInfos[i];
      const spans2 = _rowSpanInfos[i + 1];
      for (let j = 0; j < spans1.length; j++) {
        const [startIndex1, endIndex1] = spans1[j];
        const [startIndex2] = spans2[j];
        if (endIndex1 === startIndex2) {
          spans2[j][0] = startIndex1;
        }
      }
    }

    const resultArr = _rowSpanInfos.map((_rowSpanInfo) => {
      const startIndexs = _rowSpanInfo.map((arr) => arr[0]);
      return Math.min(...startIndexs);
    });

    // 根据data计算出实际需要的最大合并行数
    const _maxRowSpan = getMaxRowSpanLength(resultArr)

    return _maxRowSpan > 1 ? {
      rowSpanIndexArray: resultArr,
      maxRowSpan: _maxRowSpan,
    } : null;
  }, [props.data, props.columns]);

  const { current: context } = useRef({
    cachedHeight: [] as Array<number>,
    shouldUpdateHeight: true,
    rateTimer: null as any,
    topTimer: null as any,
    controlScrollRate: null as number | null,
    heightCallback: null as null | (() => void),
    preIndex: null as number | null,
    rowSpanRows: 0,
    autoAddRows: 0,
  });

  const getContentHeight = (index: number) => {
    if (props.disabled) return 0;
    if (strictRowHeight) {
      return strictRowHeight * (index + 1) + props.theadHeight + props.tfootHeight;
    }
    let sum = 0;
    for (let i = 0; i <= index; i++) {
      sum += context.cachedHeight[i] || props.rowHeight;
    }
    return sum + props.theadHeight + props.tfootHeight;
  };

  const setRowHeight = usePersistFn((index: number, height: number) => {
    if (props.disabled) return;
    const beforeHeight = context.cachedHeight[index];
    if (beforeHeight && beforeHeight === height) return;

    context.cachedHeight[index] = height;

    // 外部滚动模式下不由 setRowHeight 更新高度，由 handleExternalScroll debounce 同步
    if (context.shouldUpdateHeight && !props.virtualScrollContainer) {
      setHeight(getContentHeight(props.data.length - 1));
    }
    const { preIndex } = context;
    // 解决: 从下往上滚 由于高度变化会导致滚动条跳动（仅内部滚动需要）
    if (!props.virtualScrollContainer && preIndex && preIndex > startIndex && startIndex === index) {
      // 发生在顶部
      if (context.heightCallback) return;
      const offset = height - (beforeHeight || props.rowHeight);
      setOffsetY((s) => s + offset);
    }
  });

  // const setStartIndex2 = (index:number) => {
  //   let sum = 0;
  //   for (let i = 0; i < index; i++) {
  //     sum += context.cachedHeight[i] || props.rowHeight;
  //   }
  //   props.innerRef.current && (props.innerRef.current.style.transform = `translate3d(0, ${-innerTop + sum}px, 0)`);
  //   setStartIndex(index);
  // }

  const maxIndex = Math.max(props.data.length - rowsInView, 0);
  const scrollContainerHeight = rowSpanInfo ? Math.max(props.scrollRef.current?.clientHeight || 0, 200) : 0;
  const updateIndexAndTopFromTop = (scrollTop: number, fromDrag?: boolean) => {
    if (props.disabled) return;
    // 固定行高且无合并行时可直接定位，不必从首行逐行累加。
    if (strictRowHeight && !rowSpanInfo) {
      const index = Math.max(0, Math.min(maxIndex, Math.floor(scrollTop / strictRowHeight)));
      context.rowSpanRows = 0;
      if (index !== startIndex) setStartIndex(index);
      setTop(scrollTop - index * strictRowHeight);
      return;
    }
    let sum = 0;
    let currentIndex = 0;
    let top = 0;

    for (let i = 0; i <= maxIndex; i++) {
      context.rowSpanRows = 0;
      const currentRowHeight = strictRowHeight || context.cachedHeight[i] || props.rowHeight;
      sum += currentRowHeight;
      let rowSpanHeight = 0;
      if (rowSpanInfo) {
        const siblingsIndexs = [];
        for (let k = i; k < rowSpanInfo.maxRowSpan + i; k++) {
          if (rowSpanInfo.rowSpanIndexArray[k] <= i && k > i) {
            siblingsIndexs.push(k);
          }
        }
        for (let j = 0; j < siblingsIndexs.length; j++) {
          // 在当前滚动容器滚动一屏上方销毁tr，不在可见区域内销毁重建，避免引起可见的单元格（合并的）内容闪烁
          if(rowSpanHeight < scrollContainerHeight) {
          const index = siblingsIndexs[j];
          context.rowSpanRows += 1;
          rowSpanHeight += strictRowHeight || context.cachedHeight[index] || props.rowHeight;
        }
        }
      }
      if (scrollTop < sum + rowSpanHeight || i === maxIndex) {
        currentIndex = i;
        const beforeHeight = i === 0 ? 0 : sum - (strictRowHeight || context.cachedHeight[i] || props.rowHeight);
        top = scrollTop - beforeHeight;
        break;
      }
    }
    // if (props.virtual === 'lazy') {
    //   setTop(scrollTop);
    //   context.autoAddRows = currentIndex
    //   setTimeout(() => {
    //     setStartIndex2(currentIndex);
    //     context.autoAddRows = 0
    //   }, 300);
    //   return;
    // }
    if (currentIndex !== startIndex) {
      setStartIndex(currentIndex);

      // startIndex处于上方某个合并行的中间一行时，可能引起translate闪烁
      if (rowSpanInfo && !fromDrag && startIndex < currentIndex && currentIndex - startIndex < rowsInView) {
        context.autoAddRows = currentIndex - startIndex
        setTimeout(() => {
          context.autoAddRows = 0
        }, 300);
      }
    }
    setTop(top);
  };

  const updateRateScroll = usePersistFn((rate: number) => {
    if (props.disabled) return;
    const { scrollRef } = props;
    const sumHeight = getContentHeight(props.data.length - 1);
    if (sumHeight === scrollHeight) return;
    context.shouldUpdateHeight = true;
    context.heightCallback = () => {
      if (scrollRef && scrollRef.current) {
        const scrollHeight = scrollRef.current!.scrollHeight;
        const clientHeight = scrollRef.current!.clientHeight;
        const nowTop = scrollRef.current!.scrollTop;
        const max = scrollHeight - clientHeight;
        const top = rate * max;
        if (Math.abs(nowTop - top) < 1) {
          context.controlScrollRate = null;
        } else {
          context.controlScrollRate = rate;
          scrollRef.current!.scrollTop = top;
        }
      }
    };
    setHeight(sumHeight);
  });

  const handleScroll = usePersistFn((info: {
    scrollLeft: number;
    scrollTop: number;
    y: number;
    height: number;
    fromDrag: boolean;
  }) => {
    const { height, y, fromDrag } = info;
    let { scrollTop } = info;
    if (props.disabled) {
      setTop(scrollTop);
      return;
    }
    context.shouldUpdateHeight = !fromDrag;
    const sumHeight = getContentHeight(props.data.length - 1);
    const max = sumHeight - height;
    if (scrollTop > max) {
      scrollTop = max;
    }
    // 拖动滚动条后保持滚动位置
    // if (context.controlScrollRate !== null) {
    //   const top = context.controlScrollRate * max;
    //   updateIndexAndTopFromTop(top);
    //   updateRateScroll(context.controlScrollRate);
    //   context.controlScrollRate = null;
    //   return;
    // }
    // 拖动滚动条
    if (fromDrag) {
      const top = y * max;
      updateIndexAndTopFromTop(top, fromDrag);
      if (context.rateTimer) clearTimeout(context.rateTimer);
      context.rateTimer = setTimeout(() => {
        updateRateScroll(y);
      }, 120);
    } else {
      updateIndexAndTopFromTop(scrollTop);
    }
  });

  const scrollToIndex = usePersistFn((index: number, callback?: () => void) => {
    if (props.disabled) return;
    if (props.scrollRef.current) {
      context.shouldUpdateHeight = true;
      const i = Math.max(0, Math.min(index, props.data.length - 1));
      const beforeHeight = getContentHeight(i - 1);
      context.heightCallback = () => {
        const beforeHeight2 = getContentHeight(i - 1);
        if (beforeHeight2 !== beforeHeight) {
          scrollToIndex(index);
        }

        if(callback && typeof callback === 'function'){
          callback()
        }
      };
      props.scrollRef.current.scrollTop = beforeHeight - props.theadHeight;
    }
  });

  const scrollColumnByLeft = usePersistFn((targetLeft: number) => {
    if(targetLeft < 0) return;
    const scrollEl = props.scrollRef.current;
    if (!scrollEl) return;
    // scrollLeft max
    const max = scrollEl.scrollWidth - scrollEl.clientWidth;
    const left = Math.min(targetLeft, max);
    if(left === scrollEl.scrollLeft) return;
    scrollEl.scrollLeft = left;
  });
  const scrollColumnIntoView = usePersistFn((colKey: string | number) => {
    if(colKey === undefined)  return;
    const col = props.columns.find((col) => col.key === colKey);
    if(!col || col.fixed) return;
    let left = 0;
    for (let i = 0, len = col.index; i < len; i++) {
      if(props.columns[i].fixed) {
        left = 0;
      } else {
        left += props.colgroup[i] as number;
      }
    }
    scrollColumnByLeft(left);
  })

  useEffect(() => {
    if(props.scrollLeft){
      scrollColumnByLeft(props.scrollLeft);
    }
  }, [props.scrollLeft]);

  useEffect(() => {
    // 记录preIndex
    context.preIndex = startIndex;
  }, [startIndex]);

  useEffect(() => {
    // 数据变化的时候清空掉 preIndex, 如果之前有缓存的index, setRowHeight 会有问题
    return () => {
      context.preIndex = null;
    };
  }, [props.data]);

  useEffect(() => {
    if (props.disabled) return;
    if (offsetY) {
      if (props.scrollRef.current && props.innerRef.current) {
        setOffsetY(0);
        setTop((s) => s + offsetY);
        props.scrollRef.current.scrollTop += offsetY;
      }
    }
  }, [offsetY, startIndex]);

  useEffect(() => {
    if (props.disabled) return;
    setHeight(getContentHeight(props.data.length - 1));
  }, [
    props.disabled,
    props.data.length,
    props.theadHeight,
    props.tfootHeight,
    props.rowHeight,
    strictRowHeight,
  ]);

  // 行高变化不会触发原生 scroll，按当前像素位置同步首行和行内偏移。
  useEffect(() => {
    if (props.disabled) return;
    if (strictRowHeight) context.cachedHeight = [];
    context.autoAddRows = 0;
    const el = props.scrollRef.current;
    if (!el || props.virtualScrollContainer) return;
    const max = Math.max(0, getContentHeight(props.data.length - 1) - el.clientHeight);
    updateIndexAndTopFromTop(Math.min(el.scrollTop, max));
    return () => {
      // 旧行高下的拖动比例和滚动回调不能应用到新的高度。
      clearTimeout(context.rateTimer);
      context.heightCallback = null;
      context.shouldUpdateHeight = true;
    };
  }, [props.disabled, props.rowHeight, strictRowHeight]);

  useEffect(() => {
    if (props.disabled) return;
    if (context.heightCallback) {
      const cb = context.heightCallback;
      cb();
      setTimeout(() => {
        if (context.heightCallback === cb) context.heightCallback = null;
      }, 300);
    }
  }, [scrollHeight]);

  // 容器拉高、行高变小或首行只显示一部分时，补足当前可见区域。
  // 合并行滚动时临时保留的行数与视口补行分别计算。
  let finalRowsInView = rowsInView + context.rowSpanRows + context.autoAddRows;
  if (!props.disabled && !props.virtualScrollContainer && viewportHeight > 0) {
    const required = viewportHeight - props.theadHeight - props.tfootHeight + innerTop;
    let visibleRows = 0;
    if (strictRowHeight) {
      visibleRows = Math.ceil(required / strictRowHeight);
    } else {
      let height = 0;
      while (height < required && startIndex + visibleRows < props.data.length) {
        height += context.cachedHeight[startIndex + visibleRows] || props.rowHeight;
        visibleRows++;
      }
    }
    finalRowsInView = Math.max(finalRowsInView, visibleRows);
  }

  const renderData = useMemo(() => {
    if (props.disabled) return props.data;
    return props.data.slice(startIndex, startIndex + finalRowsInView);
  }, [props.data, props.disabled, startIndex, finalRowsInView]);

  const translateStyle = useMemo(() => {
    // if (props.virtual === 'lazy') return 'translate3d(0, 0, 0)';
    let t = innerTop + offsetY;
    if (t < 0) {
      t = 0;
    }
    return `translate3d(0, ${0 - t}px, 0)`;
  }, [innerTop]);

  const isExternalScroll = !!props.virtualScrollContainer;

  const externalInfo = useTableVirtualExternal({
    disabled: props.disabled || !isExternalScroll,
    dataLength: props.data.length,
    theadHeight: props.theadHeight,
    tfootHeight: props.tfootHeight,
    externalStickyHeader: props.externalStickyHeader,
    virtualScrollContainer: props.virtualScrollContainer || (() => null),
    tableRef: props.tableRef,
    getContentHeight,
    updateIndexAndTopFromTop,
    scrollHeight,
    setScrollHeight: setHeight,
  });

  return {
    scrollHeight,
    setViewportHeight,
    startIndex,
    translateStyle,
    data: renderData,
    handleScroll,
    setRowHeight,
    scrollToIndex,
    scrollColumnByLeft,
    scrollColumnIntoView,
    rowSpanInfo,
    isExternalScroll,
    externalStickyRef: externalInfo.externalStickyRef,
    headerOffset: externalInfo.headerOffset,
    tableOffsetRef: externalInfo.tableOffsetRef,
  };
};

export default useTableVirtual;
