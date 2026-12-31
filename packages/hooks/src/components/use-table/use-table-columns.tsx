import { TableColumnItem, TableFormatColumn, VirtualColumnConfig } from './use-table.type';
import { produce } from '../../utils/immer';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import usePersistFn from '../../common/use-persist-fn';
import { toNum } from '../../utils/number';
import { compareProps } from '../../utils/compare-props';
export interface UseColumnsProps<Data> {
  columns?: TableColumnItem<Data>[];
  data?: Data[];
  showCheckbox?: boolean;
  virtualColumn?: boolean | VirtualColumnConfig;
  scrollRef: React.RefObject<HTMLElement>;
  /**
   * columns 引用变化但逐列浅比较都相等时，复用上一次的格式化结果（行级 memo 的前置条件）
   */
  reuseEqualColumns?: boolean;
}

// 逐列浅比较：业务常见写法 columns.map(c => ({ ...c })) 每次都会产生新对象，但内容（含 render 引用）不变
const isColumnsShallowEqual = (a: any[], b: any[]) =>
  a.length === b.length && a.every((c, i) => compareProps(c, b[i]));

const getHideExpandCol = (cols: UseColumnsProps<any>['columns'] = []) => {
  const expandCol = cols.find(
    (col) => col.hide && (col.type === 'expand' || col.type === 'row-expand'),
  );
  if (expandCol) {
    return expandCol;
  }
  return null;
};

export type RxpandHideColType = {
  hide?: boolean;
  type: 'expand' | 'row-expand';
  render?: (data: any, index: number) => (() => React.ReactNode) | undefined;
  onClick?: (data: any, expand: boolean) => void;
} | null;

// 默认 overscan 值：可视区域两侧各额外渲染2列
const DEFAULT_OVERSCAN = 2;

const useColumns = <Data,>(props: UseColumnsProps<Data>) => {
  const [startIndex, setStartIndex] = useState(0);
  const [renderedCount, setRenderedCount] = useState(20);
  const { columns: propsColumns = [] } = props;

  // 获取 overscan 配置，支持布尔值和对象两种格式
  const overscan = useMemo(() => {
    if (!props.virtualColumn) return DEFAULT_OVERSCAN;
    if (typeof props.virtualColumn === 'boolean') return DEFAULT_OVERSCAN;
    return props.virtualColumn.overscan ?? DEFAULT_OVERSCAN;
  }, [props.virtualColumn]);

  const { current: context } = useRef<{
    cachedColumns: TableFormatColumn<Data>[] | null;
    oldColumns: TableColumnItem<Data>[] | null;
    oldShowCheckbox?: boolean;
    // 上一次参与格式化的列的浅拷贝快照，用于识别「原地修改列对象 + 新数组」的情况
    columnsSnapshot: any[] | null;
    groupLevel: number;
    expandHideCol: RxpandHideColType;
  }>({
    cachedColumns: null,
    oldColumns: null,
    oldShowCheckbox: undefined,
    columnsSnapshot: null,
    groupLevel: 0,
    expandHideCol: null as RxpandHideColType,
  });

  // 隐藏的展开列

  const getColumns = usePersistFn((columnsA: TableColumnItem<Data>[]) => {
    if (columnsA === context.oldColumns) {
      return context.cachedColumns;
    }
    if (
      props.reuseEqualColumns &&
      context.columnsSnapshot &&
      context.cachedColumns &&
      context.oldShowCheckbox === props.showCheckbox &&
      isColumnsShallowEqual(columnsA, context.columnsSnapshot)
    ) {
      context.oldColumns = columnsA;
      return context.cachedColumns;
    }
    context.oldShowCheckbox = props.showCheckbox;
    context.expandHideCol = getHideExpandCol(columnsA) as RxpandHideColType;
    let columns = columnsA
      .filter((c) => typeof c === 'object')
      .filter((c) => c !== context.expandHideCol);

    const haveCheckbox = columns.find((v) => v.type === 'checkbox');
    if (props.showCheckbox && !haveCheckbox) {
      columns.unshift({
        type: 'checkbox',
      });
    }
    let left = -1;
    let right = -1;
    columns.forEach((c, i) => {
      if (c.fixed === 'left') left = i;
      if (c.fixed === 'right' && right < 0) right = i;
      if (c.group) {
        const group = Array.isArray(c.group) ? c.group : [c.group];
        context.groupLevel = Math.max(context.groupLevel, group.length);
      }
    });

    context.cachedColumns = columns.map(
      (c, i) =>
        produce(c as TableFormatColumn<Data>, (draft: TableFormatColumn<Data>) => {
          draft.index = i;
          if (draft.key === undefined) draft.key = i;
          if (i <= left) draft.fixed = 'left';
          if (i === left) draft.lastFixed = true;
          if (i >= right && right > 0) draft.fixed = 'right';
          if (i === right) draft.firstFixed = true;
        }) as TableFormatColumn<Data>,
    );

    context.oldColumns = columnsA;
    // 与快照比较而非与旧数组比较：列对象被原地修改时旧数组里也是同一个对象，比较不出差异
    context.columnsSnapshot = props.reuseEqualColumns
      ? columnsA.map((c) => (c && typeof c === 'object' ? { ...c } : c))
      : null;
    return context.cachedColumns;
  });

  const columns = getColumns(propsColumns) || [];

  const { leftFixedColumns, middleColumns } = useMemo(() => {
    if (!props.virtualColumn) return { leftFixedColumns: [], middleColumns: [] };
    const leftFixedColumns = columns.filter((col) => col.fixed === 'left');
    const middleColumns = columns.filter((col) => !col.fixed);
    return { leftFixedColumns, middleColumns };
  }, [columns, props.virtualColumn]);

  // 复用布局阶段测得的列宽，滚动时不再逐列读取 DOM。
  const measuredWidths = useRef<(number | string | undefined)[]>([]);
  const getWidth = (col: TableFormatColumn<Data>) =>
    toNum(measuredWidths.current[col.index]) || toNum(col.width) || 100;

  const handleScroll = (scrollInfo: { scrollLeft: number }) => {
    const { scrollLeft } = scrollInfo;

    let sum = 0;
    let currentIndex = 0;
    for (let i = 0, len = middleColumns.length; i < len; i++) {
      const curCol = middleColumns[i];
      sum += getWidth(curCol);
      if (scrollLeft < sum) {
        // 计算可视区域内需要渲染的列数
        for (let j = i + 1; j < len; j++) {
          const nextCol = middleColumns[j];
          sum += getWidth(nextCol);
          if (props.scrollRef.current && sum - scrollLeft >= props.scrollRef.current?.clientWidth) {
            // 在原有基础上，右侧增加缓冲列
            const visibleCount = j - i + 1;
            setRenderedCount(Math.min(visibleCount + overscan * 2, len));
            break;
          } else if (j === len - 1) {
            // 到达最后一列
            const visibleCount = j - i + 1;
            setRenderedCount(Math.min(visibleCount + overscan * 2, len));
            break;
          }
        }

        // 左侧也增加缓冲列，但不能小于0
        const bufferedStartIndex = Math.max(0, i - overscan);
        currentIndex = bufferedStartIndex;
        break;
      }
    }

    setStartIndex(currentIndex);
  };

  const syncColgroup = (widths: (number | string | undefined)[]) => {
    measuredWidths.current = widths.length === columns.length ? widths : [];
    if (props.scrollRef.current) handleScroll({ scrollLeft: props.scrollRef.current.scrollLeft });
  };

  useEffect(() => {
    if (!props.virtualColumn) return;

    if (props.scrollRef.current) {
      handleScroll({ scrollLeft: props.scrollRef.current?.scrollLeft });
    }
  }, [props.data?.length, columns]);

  const processedColumns = useMemo(() => {
    if (!props.virtualColumn) return columns;

    return columns.map((col, index) => {
      if (col.fixed) {
        return col;
      }
      // 计算当前列在 middleColumns 中的索引
      const middleIndex = index - leftFixedColumns.length;

      // 如果不在可渲染范围内
      if (middleIndex < startIndex || middleIndex >= startIndex + renderedCount) {
        let colSpan;
        let colSpanWidth;
        // 如果是可见范围后的第一列，合并后面所有隐藏的列
        if (middleIndex >= startIndex + renderedCount && middleIndex === startIndex + renderedCount) {
          colSpan = () => middleColumns.length - middleIndex;
          colSpanWidth = middleColumns.slice(middleIndex).reduce((sum, c) => {
            return sum + ((c.width as number) || 0);
          }, 0);
        }
        // 如果是第一个中间列且前面有隐藏列，合并前面所有隐藏的列
        else if (middleIndex < startIndex && middleIndex === 0 && startIndex > 0) {
          colSpan = () => startIndex;
          colSpanWidth = middleColumns.slice(0, startIndex).reduce((sum, c) => {
            return sum + ((c.width as number) || 0);
          }, 0);
        }

        const hiddenTitle = context.groupLevel > 0 ? col.title : null;
        return {
          ...col,
          colSpan,
          render: () => null,
          title: hiddenTitle,
          style: { width: colSpanWidth },
        };
      }
      return col;
    });
  }, [
    columns,
    startIndex,
    renderedCount,
    props.virtualColumn,
    leftFixedColumns.length,
    middleColumns.length,
    context.groupLevel,
  ]);

  return {
    columns: processedColumns,
    columnInfo: {
      handleScroll,
      syncColgroup,
    },
    currentColIndex: startIndex,
    expandHideCol: context.expandHideCol,
  };
};

export default useColumns;
