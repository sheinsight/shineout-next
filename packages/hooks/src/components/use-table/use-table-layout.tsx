import React, { useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import useLatestObj from '../../common/use-latest-obj';
import usePersistFn from '../../common/use-persist-fn';
import usePrevious from '../../common/use-previous';
import { addResizeObserver } from '../../utils/dom/element';
import { TableFormatColumn, BaseTableProps } from './use-table.type';
import { KeygenResult } from '../../common/type';
import { isFunc, isNumber } from '../../utils/is';
import { toNum } from '../../utils/number';

function getDecimalAndIntegerPart(num?: number | string): number[] {
  if (!num) return [0, 0];
  const str = num.toString();
  const dotIndex = str.indexOf('.');
  if (dotIndex === -1) return [parseInt(str), 0];

  const integerPart = parseInt(str.slice(0, dotIndex));
  const decimalPart = parseFloat(`0.${str.slice(dotIndex + 1)}`);
  return [integerPart, decimalPart];
}

// 将所有的小数部分转移到最后一列
function shiftDecimalToLastColumn(cols: Array<number | string | undefined>) {
  let decimalSum = 0;
  cols.forEach((v, i) => {
    const [inter, decimal] = getDecimalAndIntegerPart(v);
    if (decimal > 0) {
      decimalSum += decimal;
      cols[i] = inter;
    }
  });
  if (decimalSum > 0) {
    cols[cols.length - 1] = Number(cols[cols.length - 1]) + decimalSum;
  }
  return cols;
}

const MIN_RESIZABLE_WIDTH = 20;

function compareColumnWidth(curCols: TableFormatColumn<any>[], preCols: TableFormatColumn<any>[]) {
  if (curCols.length !== preCols.length) return false;
  for (let i = 0, count = curCols.length; i < count; i++) {
    if (curCols[i].width !== preCols[i].width) return false;
  }
  return true;
}

export interface UseTableLayoutProps
  extends Pick<
    BaseTableProps<any>,
    'data' | 'dataChangeResize' | 'columnResizable' | 'onColumnResize' | 'width'
  > {
  columns: TableFormatColumn<any>[];
  theadRef: React.RefObject<HTMLElement>;
  tbodyRef: React.RefObject<HTMLElement>;
  scrollRef: React.RefObject<HTMLElement>;
  tableElRef?: React.RefObject<HTMLElement>;
  isRtl?: boolean;
  scrolling?: boolean;
  onViewportWidthChange?: (info: { scrollLeft: number }) => void;
}

const useTableLayout = (props: UseTableLayoutProps) => {
  const { theadRef, tbodyRef, scrollRef } = props;
  const preColumns = usePrevious(props.columns);
  const preData = usePrevious(props.data);

  // 按需启用 floatLeft/floatRight：只有存在对应方向的固定列时才跟踪状态
  const hasFixedLeft = useMemo(
    () => props.columns.some((col) => col.fixed === 'left'),
    [props.columns],
  );
  const hasFixedRight = useMemo(
    () => props.columns.some((col) => col.fixed === 'right'),
    [props.columns],
  );
  const { current: context } = useRef({
    checkNum: 0,
    cachedWidth: null as Map<KeygenResult, number> | null,
    dragWidth: 0,
    clientWidth: 0,
    needsMeasurement: false,
  });

  const [isScrollX, setIsScrollX] = React.useState<boolean | undefined>(undefined);
  const [deltaXSum, setDeltaXSum] = React.useState(0);
  const [isScrollY, setIsScrollY] = React.useState<boolean | undefined>(undefined);
  // floatLeft/floatRight 改用 ref 跟踪，通过 DOM classList 直接切换，避免 setState 触发整棵树 re-render
  const floatLeftRef = useRef(false);
  const floatRightRef = useRef(false);
  const floatClassRef = useRef<{ left: string[]; right: string[] } | null>(null);
  const checkFloatRafRef = useRef(0);
  const [resizeFlag, setResizeFlag] = React.useState(0);
  const [scrollBarWidth, setScrollBarWidth] = React.useState(0);
  const [scrollWidth, setScrollWidth] = React.useState(0);
  const [colgroup, setColgroup] = React.useState(props.columns.map((v) => v.width));
  const [adjust, setAdjust] = React.useState<boolean | 'drag'>(true);

  // 检查滚动状态
  const checkScroll = usePersistFn(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;
    if (context.checkNum > 10) {
      // 防止死循环
      setIsScrollY(true);
      return;
    }
    context.clientWidth = scrollEl.clientWidth;
    if (scrollEl.clientHeight === 0) return;
    const overHeight = scrollEl.scrollHeight > scrollEl.clientHeight;
    // 使用 > 1 容差，与 checkFloat 中 floatRight 的判断保持一致
    // 避免缩放比例下亚像素误差导致 isScrollX=true 但 floatRight=false 的不一致状态
    const overWidth = scrollEl.scrollWidth - context.clientWidth > 1;
    const newScrollBarWidth = overHeight ? scrollEl.offsetWidth - scrollEl.clientWidth : 0;
    if (newScrollBarWidth !== scrollBarWidth) setScrollBarWidth(newScrollBarWidth);

    if (overWidth !== isScrollX) setIsScrollX(overWidth);
    if (overHeight !== isScrollY) setIsScrollY(overHeight);
    context.checkNum += 1;
    setTimeout(() => {
      context.checkNum = 0;
    });
  });

  // 拖拽列
  const dragCol = usePersistFn((index: number, deltaX: number) => {
    const col = props.columns[index];
    if (!colgroup) return;
    const table = theadRef.current || tbodyRef.current;
    if (!table) return;
    const colEl = table.querySelector(`colgroup col:nth-child(${index + 1})`) as HTMLElement;
    if (!colEl) return;
    let oWidth = parseInt(colEl.style.width, 10);
    if (Number.isNaN(oWidth) || oWidth === 0) {
      oWidth = colEl.getBoundingClientRect().width;
    }
    let w = props.isRtl ? oWidth - deltaX : oWidth + deltaX;
    if (isNumber(col.minWidth)) {
      w = Math.max(w, col.minWidth);
    } else {
      w = Math.max(w, MIN_RESIZABLE_WIDTH);
    }
    if (isNumber(col.maxWidth)) {
      w = Math.min(w, col.maxWidth);
    }
    colEl.style.width = `${w}px`;
    context.dragWidth = w;
  });

  const updateResizeFlag = () => {
    setResizeFlag((v) => (v + 1) % 10);
  };

  const changeColGroup = (cols: Array<number | string | undefined>, adjust: boolean | 'drag') => {
    if (props.scrolling) return;
    // 修改`Table`被display:none时，表格头样式错乱的问题
    if (cols && cols.every((v) => v === 0)) return;

    const shifted = shiftDecimalToLastColumn(cols);
    // 当 colgroup 中存在 undefined（说明从未被成功测量过），跳过相等判断，强制触发重新测量
    // 场景：Table 在 display:none 容器中挂载时 getColgroup 测量失败，
    // 后续 resetColGroup 产出值与初始值相同会被跳过，导致未设 width 的列永远无法获得实际宽度
    const hasUndefined = shifted.some((v) => v === undefined);
    // 值未变化时跳过，避免触发不必要的 useLayoutEffect
    if (
      !hasUndefined &&
      colgroup &&
      shifted.length === colgroup.length &&
      shifted.every((v, i) => v === colgroup[i])
    ) {
      return;
    }
    setColgroup(shifted);
    setAdjust(adjust);
    if (!adjust) {
      updateResizeFlag();
    }
  };

  // 完成拖拽
  const resizeCol = usePersistFn((index) => {
    if (!props.columnResizable) return;
    if (!colgroup) return;

    const deltaX = context.dragWidth - toNum(colgroup[index]);

    const newColgroup = [...colgroup];
    newColgroup[index] = context.dragWidth;
    if (isFunc(props.onColumnResize)) {
      const newColumns = props.columns.map((item, i) => ({ ...item, width: newColgroup[i] }));
      props.onColumnResize(newColumns);
      return;
    }
    setDeltaXSum((x) => x + deltaX);
    changeColGroup(newColgroup, 'drag');
  });

  // 根据column的宽度计算colgroup
  const resetColGroup = usePersistFn((remeasure = false) => {
    const columnLengthChange = preColumns && preColumns.length !== props.columns.length;
    // 当支持拖拽列 并且有缓存 并且 column 的数量没有发生变化的时候， 从缓存中获取宽度
    const useCache = props.columnResizable && context.cachedWidth && !columnLengthChange;
    const newColgroup = props.columns.map((v) => {
      if (useCache && context.cachedWidth && context.cachedWidth.has(v.key)) {
        return context.cachedWidth.get(v.key);
      }
      return v.width;
    });
    if (remeasure || (context.needsMeasurement && context.clientWidth > 0)) {
      setColgroup(newColgroup);
      setAdjust(true);
    } else {
      changeColGroup(newColgroup, true);
    }
  });

  // 根据渲染内容计算colgroup
  const getColgroup = usePersistFn((fromDrag) => {
    const target = props?.data?.length ? tbodyRef : theadRef;
    const tr = target.current?.querySelector('tr');
    if (!tr) return;
    const items = tr.children;

    let newCols: number[] = [];
    let index = 0;
    let sum = 0;
    for (let i = 0, count = items.length; i < count; i++) {
      const width = (items[i] as HTMLElement).offsetWidth;
      sum += width;
      const colspan = items[i].getAttribute('colspan');
      const colspanNum = parseInt(colspan || '1', 10);
      const dfWidth = props.columns.slice(index, index + colspanNum).map((v) => v.width);
      let tempcols = [] as number[];
      const emptyNum = dfWidth.filter((v) => v === undefined).length;
      if (dfWidth.length === 1) {
        // colspan = 1
        tempcols = [width];
      } else if (emptyNum === 0) {
        // 都有宽度按照比例分
        const all = dfWidth.reduce((a, b) => toNum(a) + toNum(b), 0)!;
        tempcols = dfWidth.map((v) => (toNum(v) / toNum(all)) * width);
      } else {
        // 多余的平分
        const all = dfWidth.reduce((a, b) => toNum(a) + toNum(b), 0) as number;
        const rest = width - all;
        const agv = rest > 0 ? rest / emptyNum : 0;
        tempcols = dfWidth.map((v) => (v ? toNum(v) : agv));
      }
      index += colspanNum;
      newCols = [...newCols, ...tempcols];
    }

    // 隐藏期间读到的宽度不能用于虚拟列定位，恢复显示时需要重新测量。
    context.needsMeasurement = sum === 0;

    // offsetWidth 返回整数（四舍五入），多列累加可能导致总和比表格实际渲染宽度大 1~N px，
    // 这些多出的像素会让 table-layout:fixed 的表格撑宽，产生不必要的横向滚动条。
    // 用 <table> 自身的 offsetWidth 作为基准，将取整溢出部分从最后一列减去。
    if (target.current && newCols.length > 0) {
      const tableRenderedWidth = target.current.offsetWidth;
      const measuredSum = newCols.reduce((a, b) => a + b, 0);
      const excess = measuredSum - tableRenderedWidth;
      // 仅修正取整误差范围内的溢出（最多每列 1px）
      if (tableRenderedWidth > 0 && excess > 0 && excess <= items.length) {
        newCols[newCols.length - 1] -= excess;
      }
    }

    if (fromDrag && props.columnResizable) {
      const widthArr = [...newCols];
      if (typeof props.width === 'number') {
        const maxWidth = Math.max(context.clientWidth, props.width + deltaXSum);

        // 当宽带超过的时候会出现滚动条
        if (sum > maxWidth) {
          newCols.forEach((v, i) => {
            newCols[i] = (v * maxWidth) / sum;
          });
        }
        const rate = (props.width + deltaXSum) / sum;
        widthArr.forEach((v, i) => {
          widthArr[i] = v * rate;
        });
      }
      context.cachedWidth = new Map<KeygenResult, number>();
      for (let i = 0; i < props.columns.length; i++) {
        context.cachedWidth.set(props.columns[i].key, widthArr[i] || 0);
      }
    }
    changeColGroup(newCols, false);
  });

  const checkFloat = usePersistFn(() => {
    const scrollEl = scrollRef?.current;
    if (!scrollEl || !scrollEl?.offsetParent) return;
    const max = scrollEl.scrollWidth - scrollEl.clientWidth;
    const min = 0;
    let left = scrollEl.scrollLeft;
    if (props.isRtl) {
      left = left * -1;
    }

    // 直接操作 DOM classList，不触发 React re-render
    // JSS 生成的 className 可能包含多个空格分隔的类名，classList.toggle 只接受单个 token
    const classes = floatClassRef.current;
    const el = props.tableElRef?.current;
    if (!classes || !el) return;

    if (hasFixedLeft) {
      const l = left > min;
      if (l !== floatLeftRef.current) {
        floatLeftRef.current = l;
        classes.left.forEach((cls) => el.classList.toggle(cls, l));
      }
    }
    if (hasFixedRight) {
      // 缩放比例小于1时，会出现小数，导致判断错误
      const r = max - left > 1;
      if (r !== floatRightRef.current) {
        floatRightRef.current = r;
        classes.right.forEach((cls) => el.classList.toggle(cls, r));
      }
    }
  });

  // rAF 节流版：高频滚动路径使用，一帧最多执行一次 checkFloat
  const scheduleCheckFloat = usePersistFn(() => {
    if (!hasFixedLeft && !hasFixedRight) return;
    if (checkFloatRafRef.current) return;
    checkFloatRafRef.current = requestAnimationFrame(() => {
      checkFloatRafRef.current = 0;
      checkFloat();
    });
  });

  const syncScrollWidth = usePersistFn(() => {
    if (!scrollRef.current) return;
    const scrollEl = scrollRef.current!;
    const w = scrollEl.scrollWidth;
    if (w !== scrollWidth) setScrollWidth(w);
  });

  // 页面resize
  const handleResize = usePersistFn((_, dir?: { x: boolean; y: boolean; sX: boolean }) => {
    const previousWidth = context.clientWidth;
    checkScroll();
    syncScrollWidth();
    if (dir?.x || previousWidth !== context.clientWidth) {
      //table 宽度发生变化的时候, 需要同步 colgroup 宽度 给拖拽列或者固定列使用
      resetColGroup();
      // 列宽未变时，容器扩缩也会改变可见列范围，且不会触发滚动事件。
      if (scrollRef.current) {
        props.onViewportWidthChange?.({ scrollLeft: scrollRef.current.scrollLeft });
      }
    }
  });

  const func = useLatestObj({
    scrollCheck: checkScroll,
    resetColGroup,
    resizeCol,
    dragCol,
    checkFloat,
    scheduleCheckFloat,
  });

  // 组件卸载时清理 rAF
  useEffect(() => {
    return () => {
      if (checkFloatRafRef.current) {
        cancelAnimationFrame(checkFloatRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!colgroup) return;
    // columns 增加或者减少列， 或者宽度发生变化且和colgroup的宽度不一致时
    if (preColumns && !compareColumnWidth(props.columns, preColumns)) {
      resetColGroup();
    }
    //  当存在某列没有设置宽度的时候， 宽度会跟随内容的变化而变化， 这个时候当 data 改变需要重新计算宽度
    const hasNoWith = props.columns.find((v) => v.width === undefined);
    if (preData && props.data && props.data.length !== preData.length) {
      if (preData.length === 0 || props.dataChangeResize || hasNoWith) resetColGroup();
    }
  }, [props.columns, props.data, props.dataChangeResize]);

  useEffect(() => {
    let cancelFunc: () => void | undefined;
    syncScrollWidth();
    if (scrollRef.current) {
      cancelFunc = addResizeObserver(scrollRef.current, handleResize, {
        direction: true,
        timer: 10,
      });
    }
    return () => {
      cancelFunc?.();
    };
  }, [scrollRef.current]);

  // 当祖先元素的 CSS 动画结束时（如 Modal 入场动画），重新测量列宽
  // 解决 Table 在动画容器（如 Modal）中渲染时，动画期间测量的列宽不准确导致 sticky 表头与表体列宽错位的问题
  useEffect(() => {
    const scrollEl = scrollRef.current;
    if (!scrollEl) return;

    // 查找最近的 fixed 定位祖先（如 Modal wrapper），仅在该元素上监听动画结束
    let fixedAncestor: HTMLElement | null = null;
    let parent = scrollEl.parentElement;
    while (parent) {
      if (window.getComputedStyle(parent).position === 'fixed') {
        fixedAncestor = parent;
        break;
      }
      parent = parent.parentElement;
    }

    if (!fixedAncestor) return;

    const handleAnimationEnd = () => {
      getColgroup(false);
    };

    fixedAncestor.addEventListener('animationend', handleAnimationEnd);

    return () => {
      fixedAncestor!.removeEventListener('animationend', handleAnimationEnd);
    };
  }, [scrollRef.current]);

  useLayoutEffect(() => {
    if (adjust) {
      getColgroup(adjust === 'drag');
      setAdjust(false);
    } else {
      // checkFloat();
      // checkScroll();
      // 拖拽列会导致 scrollWidth 变化
      syncScrollWidth();
    }
    checkScroll();
    checkFloat();
  }, [colgroup]);

  let tableWidth = props.width;
  if (typeof props.width === 'string' && props.width.endsWith('%')) {
    tableWidth = props.width;
  } else if (typeof props.width === 'number') {
    tableWidth = props.width + deltaXSum;
  } else if (!isNaN(Number(props.width))) {
    tableWidth = props.width;
  } else {
    tableWidth = undefined;
  }

  // 注册 float class name，由 table.tsx 初始化时调用
  // 预拆分空格分隔的类名，避免 checkFloat 高频路径重复 split
  const registerFloatClass = usePersistFn((left: string, right: string) => {
    floatClassRef.current = {
      left: left.split(/\s+/).filter(Boolean),
      right: right.split(/\s+/).filter(Boolean),
    };
  });

  return {
    isScrollX: !!isScrollX,
    isScrollY: !!isScrollY,
    scrollBarWidth,
    colgroup: colgroup ? colgroup : [],
    func,
    width: tableWidth,
    shouldLastColAuto: props.columnResizable && !adjust,
    scrollWidth,
    resizeFlag,
    registerFloatClass,
  };
};

export default useTableLayout;
