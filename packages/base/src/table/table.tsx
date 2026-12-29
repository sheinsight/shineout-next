import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Scroll from '../virtual-scroll/scroll-table';
import classNames from 'classnames';
import Spin from '../spin';
import Pagination, { PaginationProps } from '../pagination';
import AbsoluteContext from '../absolute-list/absolute-context';
import Empty from '../empty';
import Sticky, { defaultZIndex } from '../sticky';
import { useConfig } from '../config';
import {
  useTableLayout,
  useTableColumns,
  useTableFilter,
  useTableSort,
  useTableTree,
  usePersistFn,
  useListSelect,
  useInputAble,
  useTableVirtual,
  usePaginationList,
  useLatestObj,
  useScrollbarWidth,
  util,
  addResizeObserver,
  TableContext,
} from '@sheinx/hooks';
import { TableClasses, TableProps, TableSemanticKey } from './table.type';
import useTableSelect from './use-table-select';

import Colgroup from './colgroup';
import Thead from './thead';
import Tbody from './tbody';
import Tfoot from './tfoot';
import TbodyEmpty from './tbody-empty';
import { getFixedVarsStyle } from './fixed-style';
import { useSemantic } from '../common';
import { updateRowSpanSticky, updateNativeRowSpanSticky, RowSpanStickyMode } from './row-span-sticky';

const { devUseWarning } = util;

const emptyArr: any[] = [];

export default function Table<Item, Value>(props: TableProps<Item, Value>) {
  const { verticalAlign = 'top', size = 'default', pagination = {} as PaginationProps } = props;
  const config = useConfig();
  const nestedContext = useContext(TableContext);

  // Semantic DOM
  const [semClass, semStyle] = useSemantic<TableSemanticKey>(
    props.classNames,
    props.styles,
    config.table,
  );

  // 判断是否启用了虚拟列
  const isVirtualColumnEnabled = !!props.virtualColumn;

  const isRtl = config.direction === 'rtl';
  const tableClasses = props?.jssStyle?.table?.() as TableClasses;
  const tbodyRef = useRef<HTMLTableElement | null>(null);
  const theadRef = useRef<HTMLTableElement | null>(null);
  const theadIdRef = useRef<string>(`thead-container-${util.generateUUID()}`);
  const tfootRef = useRef<HTMLTableElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const headMirrorScrollRef = useRef<HTMLDivElement | null>(null);
  const bottomMirrorScrollRef = useRef<HTMLDivElement | null>(null);
  const tableRef = useRef<HTMLDivElement | null>(null);
  const [scrollAble, setScrollAble] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [fakeVirtual, setFakeVirtual] = useState(false);

  const browserScrollbarWidth = useScrollbarWidth();

  if (props.fixed) {
    devUseWarning.deprecated('fixed', 'virtual', 'Table');
  }

  const getSpinConfig = () => {
    if (typeof config.spin === 'object') {
      return { size: 24, ...config.spin };
    }
    if (typeof config.spin === 'string') {
      return { name: config.spin, size: 24 };
    }
    return { size: 24 };
  };

  const { current: context } = useRef({
    emptyHeight: 0,
    scrollingTimer: null as any,
  });

  const virtual =
    !fakeVirtual &&
    props.rowsInView !== 0 &&
    (!!props.virtual || !!props.virtualScrollContainer || props.fixed === 'both' || props.fixed === 'y' || props.fixed === 'auto');

  useLayoutEffect(() => {
    if (!virtual) return;
    if (!tableRef.current) return;
    const maxHeight = tableRef.current.style.maxHeight;
    if (!maxHeight) return;

    const isScrollAble = util.isScrollAble(tableRef.current);
    setScrollAble(isScrollAble);
  }, [virtual]);

  // default height
  const defaultHeight = virtual && !props.height && !props.virtualScrollContainer ? '100%' : props.height;

  const selection = useTableSelect({
    cellSelectable: props.cellSelectable,
  });

  const inputableData = useInputAble({
    value: props.value,
    defaultValue: undefined,
    onChange: props.onRowSelect,
    control: 'value' in props,
    beforeChange: undefined,
  });

  const { columns, expandHideCol, columnInfo, currentColIndex } = useTableColumns({
    columns: props.columns,
    data: props.data,
    virtualColumn: props.virtualColumn,
    scrollRef: scrollRef,
    showCheckbox: typeof props.onRowSelect === 'function',
    reuseEqualColumns: !!props.rowMemo,
  });

  const {
    func: layoutFunc,
    colgroup,
    isScrollY,
    isScrollX,
    width,
    shouldLastColAuto,
    scrollBarWidth,
    scrollWidth,
    resizeFlag,
    registerFloatClass,
  } = useTableLayout({
    theadRef,
    tbodyRef,
    scrollRef: scrollRef,
    tableElRef: tableRef,
    columns: columns,
    data: props.data,
    dataChangeResize: !!props.dataChangeResize,
    columnResizable: props.columnResizable,
    onColumnResize: props.onColumnResize,
    width: props.width,
    isRtl,
    scrolling: isVirtualColumnEnabled && scrolling,
    onViewportWidthChange: isVirtualColumnEnabled ? columnInfo.handleScroll : undefined,
  });

  const previousWidth = useRef(props.width);
  useLayoutEffect(() => {
    if (!isVirtualColumnEnabled) return;
    if (!scrolling && previousWidth.current !== props.width) {
      previousWidth.current = props.width;
      // 总宽变化时，先释放旧的实测宽度，允许表格重新收缩或拉伸。
      layoutFunc.resetColGroup(true);
    }
  }, [isVirtualColumnEnabled, props.width, scrolling]);

  useLayoutEffect(() => {
    if (isVirtualColumnEnabled) columnInfo.syncColgroup(colgroup);
  }, [isVirtualColumnEnabled, colgroup]);

  // 注册 floatLeft/floatRight 的 CSS class 名，供 checkFloat 直接操作 DOM
  registerFloatClass(tableClasses.floatLeft, tableClasses.floatRight);

  const { filteredData, filterInfo, onFilterChange } = useTableFilter<Item>({
    keygen: props.keygen,
    data: props.data,
    columns: props.columns,
  });

  const { sortedData, sortInfo, onSorterChange, sortByColumn } = useTableSort({
    data: filteredData,
    sorter: props.sorter,
    onSortCancel: props.onSortCancel,
    columns: columns,
  });

  const { data: pagedData, ...paginationInfo } = usePaginationList({
    data: sortedData,
    shouldPage: !!props.pagination,
    current: pagination?.current,
    defaultCurrent: pagination?.defaultCurrent,
    pageSize: pagination?.pageSize,
    onChange: pagination?.onChange,
    loading: !!props.loading,
    total: pagination?.total,
  });

  const treeColumnsName = columns.find((item) => item.treeColumnsName)?.treeColumnsName;

  const {
    func: treeFunc,
    data: treeData,
    isEmptyTree,
    treeExpandLevel,
  } = useTableTree({
    data: pagedData,
    treeColumnsName,
    treeExpandKeys: props.treeExpandKeys,
    defaultTreeExpandKeys: props.defaultTreeExpandKeys,
    keygen: props.keygen,
    onTreeExpand: props.onTreeExpand,
  });

  const getSelectData = () => {
    // 全选需要过滤掉合并的行
    const checkboxColumn = (props.columns || emptyArr).find((item) => item.type === 'checkbox');
    let selectData = pagedData || emptyArr;
    if (treeColumnsName && !props.treeCheckAll) {
      selectData = treeData;
    }

    if (checkboxColumn) {
      if (typeof checkboxColumn.filterAll === 'function') {
        selectData = checkboxColumn.filterAll(selectData);
      } else if (typeof checkboxColumn.rowSpan === 'function') {
        selectData = selectData.filter((item, index) => {
          if (index > 0) {
            const before = selectData[index - 1];
            return !checkboxColumn.rowSpan!(before, item);
          }
          return true;
        });
      }
    }
    return selectData;
  };

  const selectData = useMemo(() => getSelectData(), [pagedData, treeData]);

  const datum = useListSelect({
    data: selectData,
    value: inputableData.value,
    multiple: !props.radio,
    prediction: props.prediction,
    format: props.format,
    onChange: inputableData.onChange,
    disabled: props.disabled,
  });

  const [measuredHeaderHeight, setMeasuredHeaderHeight] = useState(0);
  // 内部滚动的吸顶表头在滚动区之外。外部滚动时表头始终在虚拟内容中。
  const hasInlineHeader = !props.hideHeader && (!props.sticky || !!props.virtualScrollContainer);
  const theadHeight = hasInlineHeader ? measuredHeaderHeight : 0;
  const [tfootHeight, setTfootHeight] = useState(0);

  const handleTheadAndTfootHeight = usePersistFn(() => {
    if (hasInlineHeader) setMeasuredHeaderHeight(theadRef.current?.clientHeight || 0);
    setTfootHeight(tfootRef.current?.clientHeight || 0);
  });

  useEffect(() => {
    handleTheadAndTfootHeight();

    let cancelFunc1: () => void | undefined;
    if (hasInlineHeader && theadRef.current) {
      // 隐藏期间表头可能换行，恢复显示时需要比较新的高度。
      cancelFunc1 = addResizeObserver(theadRef.current, handleTheadAndTfootHeight, {
        direction: 'y',
        timer: 10,
      });
    }
    let cancelFunc2: () => void | undefined;
    if (tfootRef?.current) {
      cancelFunc2 = addResizeObserver(tfootRef?.current, handleTheadAndTfootHeight, {
        direction: 'y',
        timer: 10,
        lazy: true,
      });
    }

    return () => {
      cancelFunc1?.();
      cancelFunc2?.();
    };
  }, [theadRef.current, tfootRef.current, hasInlineHeader]);

  const virtualInfo = useTableVirtual({
    virtual: props.virtual,
    disabled: !virtual,
    data: treeData,
    columns,
    colgroup,
    rowsInView: props.rowsInView || 20,
    rowHeight: props.rowHeight || 40,
    strictRowHeight: props.strictRowHeight,
    scrollRef: scrollRef,
    innerRef: tbodyRef,
    scrollLeft: props.scrollLeft,
    isRtl,
    theadHeight,
    tfootHeight,
    virtualScrollContainer: props.virtualScrollContainer,
    tableRef: tableRef,
    externalStickyHeader: !!props.virtualScrollContainer && !!props.sticky,
  });

  // 合并行单元格吸附。
  // - 虚拟列表：表体由 translate 驱动，原生 sticky 不可用，每次渲染提交后用 JS 校正位移
  // - 非虚拟列表：表体是原生滚动容器，内容用原生 position: sticky，只需算出 top（需要表格有固定高度才会产生内部滚动）
  // - 外部滚动容器模式暂不支持
  const rowSpanStickyMode: RowSpanStickyMode | undefined = !columns.some((col) => col.rowSpanSticky)
    ? undefined
    : virtual
      ? props.virtualScrollContainer
        ? undefined
        : 'virtual'
      : 'native';
  useLayoutEffect(() => {
    if (!rowSpanStickyMode) return;
    const scrollEl = scrollRef.current;
    const tableEl = tbodyRef.current;
    if (!scrollEl || !tableEl) return;
    // sticky 表头渲染在滚动区域之外，不占用可视区域；非虚拟且非 sticky 时表头在滚动区域内，吸附时要避开
    const footerHeight = props.summary?.length ? tfootHeight : 0;
    if (rowSpanStickyMode === 'virtual') {
      updateRowSpanSticky({ scrollEl, tableEl, headerHeight: theadHeight, footerHeight, verticalAlign });
    } else {
      updateNativeRowSpanSticky({ scrollEl, tableEl });
    }
  });

  const syncHeaderScroll = usePersistFn((left: number) => {
    if (props.hideHeader || !props.sticky) return;

    // why use querySelectorAll: thead经历了Sticky组件的渲染再回来时，theadRef就丢失了
    const theads = tableRef?.current?.querySelectorAll(`[data-soui-role=${theadIdRef.current}]`);
    theads?.forEach((item: Element) => {
      item.scrollLeft = left;
    });
  });

  // 简单表格的滚动事件
  const handleBodyScroll = usePersistFn((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (!target) return;
    layoutFunc.scheduleCheckFloat();
    if (isVirtualColumnEnabled) columnInfo.handleScroll({ scrollLeft: target.scrollLeft });
    if (headMirrorScrollRef.current) {
      headMirrorScrollRef.current.scrollLeft = target.scrollLeft;
    }
    if (bottomMirrorScrollRef.current) {
      bottomMirrorScrollRef.current.scrollLeft = target.scrollLeft;
    }
    if (props.onScroll && typeof props.onScroll === 'function') {
      const maxWidth = target.scrollWidth - target.clientWidth;
      const maxHeight = target.scrollHeight - target.clientHeight;
      // 浏览器缩放时，scrollHeight/clientHeight 的取整方式不同，导致 scrollTop 最大值可能无法达到 maxHeight
      // 例如：缩放到 80% 时，scrollTop 可能是 1981.25，而 maxHeight 是 1982
      // 因此需要容错 1px 误差，当 scrollTop >= maxHeight - 1 时认为已滚动到底
      const x = maxWidth > 0 ? (maxWidth - target.scrollLeft < 1 ? 1 : Math.min(target.scrollLeft / maxWidth, 1)) : 0;
      const y = maxHeight > 0 ? (maxHeight - target.scrollTop < 1 ? 1 : Math.min(target.scrollTop / maxHeight, 1)) : 0;
      props.onScroll(x, y, target.scrollLeft, target.scrollTop);
    }

    syncHeaderScroll(target.scrollLeft);
  });

  // 虚拟表格的滚动事件
  const handleVirtualScroll = usePersistFn(
    (info: {
      scrollLeft: number;
      scrollTop: number;
      y: number;
      x: number;
      fromDrag: boolean;
      height: number;
      width: number;
    }) => {
      virtualInfo.handleScroll(info);
      if (isVirtualColumnEnabled) columnInfo.handleScroll(info);
      layoutFunc.scheduleCheckFloat();
      if (headMirrorScrollRef.current) {
        headMirrorScrollRef.current.scrollLeft = info.scrollLeft;
      }
      if (bottomMirrorScrollRef.current) {
        bottomMirrorScrollRef.current.scrollLeft = info.scrollLeft;
      }
      if (props.onScroll && typeof props.onScroll === 'function') {
        props.onScroll(info.x, info.y, info.scrollLeft, info.scrollTop);
      }

      syncHeaderScroll(info.scrollLeft);

      if (props.virtual !== 'lazy') return;
      if (context.scrollingTimer) {
        clearTimeout(context.scrollingTimer);
      }

      setScrolling(true);
      context.scrollingTimer = setTimeout(() => {
        setScrolling(false);
      }, 100);
    },
  );

  const renderEmpty = () => {
    if (!props.data?.length || (filteredData !== undefined && filteredData.length === 0)) {
      const empty =
        props.empty !== undefined ? (
          <span>{props.empty}</span>
        ) : (
          <Empty jssStyle={props.jssStyle} />
        );
      return (
        <div
          className={classNames(
            tableClasses?.emptyWrapper,
            isScrollX && browserScrollbarWidth > 0 && tableClasses?.emptyNoBorder,
          )}
          ref={(el) => {
            context.emptyHeight = el?.clientHeight || 0;
          }}
        >
          {empty}
        </div>
      );
    }
    return null;
  };

  const $empty = renderEmpty();

  const tableStyle = useMemo(
    () => ({
      width,
      borderSpacing: 0,
      tableLayout: 'fixed',
    } as React.CSSProperties),
    [width],
  );
  // 表体所在的 table 额外声明固定列偏移的 CSS 变量，单元格只引用变量
  const bodyTableStyle = useMemo(
    () => ({ ...tableStyle, ...getFixedVarsStyle(columns, colgroup, isScrollX) } as React.CSSProperties),
    [tableStyle, columns, colgroup, isScrollX],
  );
  const renderTable = () => {
    const Group = (
      <Colgroup colgroup={colgroup} columns={columns} shouldLastColAuto={!!shouldLastColAuto} />
    );

    const bodyCommonProps = {
      virtual: props.virtual,
      rowSpanStickyMode,
      hover: props.hover,
      disabled: props.disabled,
      rowClickAttr: props.rowClickAttr,
      jssStyle: props.jssStyle,
      columns: columns,
      data: treeData,
      treeExpandLevel: treeExpandLevel,
      treeFunc: treeFunc,
      expandHideCol: expandHideCol,
      keygen: props.keygen,
      rowClassName: props.rowClassName,
      expandKeys: props.expandKeys,
      datum: datum,
      treeEmptyExpand: props.treeEmptyExpand,
      expandIcon: props.expandIcon,
      treeExpandIcon: props.treeExpandIcon,
      loader: props.loader,
      isEmptyTree: isEmptyTree,
      treeColumnsName: treeColumnsName,
      striped: props.striped,
      radio: props.radio,
      onRowClick: props.onRowClick,
      rowEvents: props.rowEvents,
      bodyScrollWidth: scrollWidth,
      resizeFlag: resizeFlag,
      treeCheckAll: props.treeCheckAll,
      onCellClick: props.onCellClick,
      strictRowHeight: props.strictRowHeight,
      rowMemo: props.rowMemo,
      scrollRef: scrollRef,
      bodyRowSemClass: semClass('bodyRow'),
      bodyRowSemStyle: semStyle('bodyRow'),
      bodyCellSemClass: semClass('bodyCell'),
      bodyCellSemStyle: semStyle('bodyCell'),
    };

    const headCommonProps = {
      disabled: props.disabled,
      jssStyle: props.jssStyle,
      columns: columns,
      data: treeData,
      colgroup: colgroup,
      filterInfo,
      onFilterChange,
      sortInfo: sortInfo,
      sortDirections: props.sortDirections,
      cellSortable: props.cellSortable,
      onSorterChange: onSorterChange,
      dragCol: layoutFunc.dragCol,
      resizeCol: layoutFunc.resizeCol,
      onColumnResize: props.onColumnResize,
      columnResizable: props.columnResizable,
      showSelectAll: props.showSelectAll,
      datum: datum,
      renderSorter: props.renderSorter,
      radio: props.radio,
      treeColumnsName,
      treeCheckAll: props.treeCheckAll,
      virtualColumn: props.virtualColumn,
      headerRowSemClass: semClass('headerRow'),
      headerRowSemStyle: semStyle('headerRow'),
      headerCellSemClass: semClass('headerCell'),
      headerCellSemStyle: semStyle('headerCell'),
    };

    const showFoot = props.summary?.length;

    const footCommonProps = {
      summary: props.summary,
      columns: columns,
      jssStyle: props.jssStyle,
      colgroup: colgroup,
      data: props.data,
      footerCellSemClass: semClass('footerCell'),
      footerCellSemStyle: semStyle('footerCell'),
    };

    const StickyWrapper = props.sticky ? Sticky : React.Fragment;
    const sticky = typeof props.sticky === 'object' ? props.sticky : { top: 0 };
    const stickyProps = {
      // @ts-ignore
      target: sticky?.target,
      top: sticky?.top ?? 0,
      css: sticky?.css,
      parent: tableRef?.current,
      onChange: (isSticky: boolean) => {
        if (isSticky) {
          syncHeaderScroll(scrollRef.current?.scrollLeft || 0);
        }
      },
    };

    const isRenderVirtualTable = virtual || props.sticky || !props.data?.length;

    const headWrapperClass = classNames(
      tableClasses?.headWrapper,
      !!$empty && tableClasses.emptyHeader,
      props.sticky && isScrollY && tableClasses.scrollY,
      props.sticky && isScrollY && browserScrollbarWidth === 0 && tableClasses.overlayScrollbar,
      props.sticky && !isScrollY && !virtualInfo.isExternalScroll && tableClasses.scrollX,
      semClass('header'),
    );

    const footWrapperClass = classNames(tableClasses?.footWrapper, semClass('footer'));

    const renderHeadMirrorScroller = () => {
      if (!props.showTopScrollbar) return null;

      const scrollRefWidth = scrollRef?.current?.clientWidth || 0;
      const scrollRefScrollWidth = scrollRef?.current?.scrollWidth || 0;
      const mirrorScrollRefWidth = scrollRefWidth + scrollBarWidth;
      const showScroll = scrollRefScrollWidth > scrollRefWidth;
      // 开启了双滚，但是没有滚动条，不显示
      if (!scrollRefWidth || !mirrorScrollRefWidth || !showScroll) return null;

      const scrollerStickyProps = {
        ...stickyProps,
        top: (sticky?.top || browserScrollbarWidth) - browserScrollbarWidth,
        zIndex: defaultZIndex + 1,
      };
      return (
        <StickyWrapper {...(props.sticky ? scrollerStickyProps : {})}>
          <div
            className={tableClasses?.mirrorScroller}
            style={{
              height: browserScrollbarWidth,
              width: mirrorScrollRefWidth,
            }}
            onScroll={(e) => {
              const target = e.currentTarget;
              if (scrollRef?.current && scrollRef.current.scrollLeft !== target.scrollLeft) {
                scrollRef.current.scrollLeft = target.scrollLeft;
              }
            }}
            ref={headMirrorScrollRef}
          >
            <div style={{ width: scrollRef?.current?.scrollWidth, height: 1 }}></div>
          </div>
        </StickyWrapper>
      );
    };

    const renderBottomMirrorScroller = () => {
      if (!props.showBottomScrollbar) return null;

      const scrollRefWidth = scrollRef?.current?.clientWidth || 0;
      const scrollRefScrollWidth = scrollRef?.current?.scrollWidth || 0;
      const hasVerticalScroll =
        (scrollRef?.current?.scrollHeight || 0) > (scrollRef?.current?.clientHeight || 0);
      const mirrorScrollRefWidth = scrollRefWidth + (hasVerticalScroll ? 0 : scrollBarWidth);
      const showScroll = scrollRefScrollWidth > scrollRefWidth;
      // 开启了双滚，但是没有滚动条，不显示
      if (!scrollRefWidth || !mirrorScrollRefWidth || !showScroll) return null;

      const options = props.showBottomScrollbar === true ? {} : props.showBottomScrollbar;
      const scrollerStickyProps = {
        bottom: options.bottom || 0,
        zIndex: options.zIndex || defaultZIndex + 1,
        parent: tableRef?.current,
        scrollContainer: options.scrollContainer,
      };
      return (
        <Sticky {...scrollerStickyProps}>
          <div
            className={tableClasses?.mirrorScroller}
            style={{
              height: browserScrollbarWidth,
              width: mirrorScrollRefWidth,
              marginTop: -browserScrollbarWidth,
            }}
            onScroll={(e) => {
              const target = e.currentTarget;
              if (scrollRef?.current && scrollRef.current.scrollLeft !== target.scrollLeft) {
                scrollRef.current.scrollLeft = target.scrollLeft;
              }
            }}
            ref={bottomMirrorScrollRef}
          >
            <div style={{ width: scrollRef?.current?.scrollWidth, height: 1 }}></div>
          </div>
        </Sticky>
      );
    };

    const $headTable = (
      <div className={headWrapperClass} style={semStyle('header')} {...util.getDataAttribute({ role: theadIdRef.current })}>
        <table style={tableStyle} ref={theadRef}>
          {Group}
          <Thead {...headCommonProps} />
        </table>
      </div>
    );

    if (isRenderVirtualTable) {
      const showStickyHeader = !props.hideHeader && props.sticky;

      if (virtualInfo.isExternalScroll) {
        const tableOffset = virtualInfo.tableOffsetRef.current;
        const stickyTop = typeof props.sticky === 'object' ? (props.sticky.top ?? 0) : 0;
        const stickyTopOffset = stickyTop - tableOffset;
        const externalContainer = props.virtualScrollContainer?.();
        // document.body 的高度可能包含整张表，页面滚动时以视口高度为准。
        const scrollport = externalContainer && externalContainer === externalContainer.ownerDocument.body
          ? externalContainer.ownerDocument.documentElement
          : externalContainer;
        const stickyDivHeight = scrollport ? scrollport.clientHeight - stickyTopOffset : undefined;
        return (
          <div style={{ position: 'relative', height: virtualInfo.scrollHeight }}>
            <div
              ref={virtualInfo.externalStickyRef}
              style={{ position: 'sticky', top: stickyTopOffset, height: stickyDivHeight, overflowX: 'auto', overflowY: 'hidden' }}
            >
              {!props.hideHeader && (
                <div style={{ position: 'relative', zIndex: 1, marginTop: props.sticky ? 0 : -virtualInfo.headerOffset, transform: 'translateY(var(--sticky-compensation, 0px))' }}>
                  {$headTable}
                </div>
              )}

              {!!props.data?.length && (
                <table
                  style={{ ...bodyTableStyle, transform: virtualInfo.translateStyle }}
                  ref={tbodyRef}
                >
                  {Group}
                  <Tbody
                    {...bodyCommonProps}
                    currentRowIndex={virtualInfo.startIndex}
                    currentColIndex={currentColIndex}
                    data={virtualInfo.data}
                    originData={treeData}
                    rowSpanIndexArray={virtualInfo.rowSpanInfo?.rowSpanIndexArray}
                    setRowHeight={virtualInfo.setRowHeight}
                    scrolling={scrolling}
                  />
                </table>
              )}

              {$empty}
            </div>
          </div>
        );
      }

      // sticky-only：有 sticky 但不需要 virtual 的轻量路径
      // 避免 Scroll 组件和虚拟滚动的额外开销
      const isStickyOnly = !virtual && !!props.data?.length;
      if (isStickyOnly) {
        return (
          <>
            {renderHeadMirrorScroller()}

            {showStickyHeader && <StickyWrapper {...stickyProps}>{$headTable}</StickyWrapper>}

            <div ref={scrollRef} className={tableClasses?.bodyWrapper} onScroll={handleBodyScroll}>
              <table style={bodyTableStyle} ref={tbodyRef}>
                {Group}
                <Tbody {...bodyCommonProps} />
                {showFoot && <Tfoot {...footCommonProps} />}
              </table>
            </div>

            {renderBottomMirrorScroller()}
          </>
        );
      }

      return (
        <>
          {renderHeadMirrorScroller()}

          {showStickyHeader && <StickyWrapper {...stickyProps}>{$headTable}</StickyWrapper>}

          <Scroll
            style={{ display: 'flex', minWidth: 0, minHeight: 0, flex: 1 }}
            wrapperRef={scrollRef}
            scrollWidth={width || 1}
            // 非虚拟时只有空数据会走到 Scroll，此时 isEmpty 会把 paddingTop 置 0，scrollHeight 不生效；
            // 原先这里对 tbody 做 useResize 监听，tbody 尺寸变化后会额外触发整表重渲染，已移除
            scrollHeight={virtual ? virtualInfo.scrollHeight : 0}
            onScroll={handleVirtualScroll}
            onViewportHeightChange={virtual ? virtualInfo.setViewportHeight : undefined}
            defaultHeight={context.emptyHeight}
            isScrollY={isScrollY}
            isScrollX={isScrollX}
            isEmpty={!!$empty}
            tableRef={tableRef}
            setFakeVirtual={scrollAble ? undefined : setFakeVirtual}
          >
            {/* thead of virtual */}
            {!props.hideHeader && !props.sticky && $headTable}

            {/* tbody of virtual */}
            {!!props.data?.length && (
              <table
                style={{ ...bodyTableStyle, transform: virtualInfo.translateStyle }}
                ref={tbodyRef}
              >
                {Group}
                <Tbody
                  {...bodyCommonProps}
                  currentRowIndex={virtualInfo.startIndex}
                  currentColIndex={currentColIndex}
                  data={virtualInfo.data}
                  originData={treeData}
                  rowSpanIndexArray={virtualInfo.rowSpanInfo?.rowSpanIndexArray}
                  setRowHeight={virtualInfo.setRowHeight}
                  scrolling={scrolling}
                />
              </table>
            )}

            {/* tfoot of virtual */}
            {showFoot ? (
              <div className={footWrapperClass} style={semStyle('footer')}>
                <table style={tableStyle} ref={tfootRef}>
                  {Group}
                  <Tfoot {...footCommonProps} />
                </table>
              </div>
            ) : null}

            {/* empty of virtual */}
            {$empty}
          </Scroll>

          {renderBottomMirrorScroller()}
        </>
      );
    }

    return (
      <>
        {renderHeadMirrorScroller()}
        <div ref={scrollRef} className={tableClasses?.bodyWrapper} onScroll={handleBodyScroll}>
          <table style={bodyTableStyle} ref={tbodyRef}>
            {Group}
            {!props.hideHeader && <Thead {...headCommonProps} />}
            {bodyCommonProps.data.length === 0 ? (
              <TbodyEmpty columns={columns}>{renderEmpty()}</TbodyEmpty>
            ) : (
              <Tbody {...bodyCommonProps} />
            )}
            {showFoot && <Tfoot {...footCommonProps} />}
          </table>
        </div>
        {renderBottomMirrorScroller()}
      </>
    );
  };

  const renderLoading = () => {
    if (!props.loading) return null;
    return (
      <div className={classNames(tableClasses?.loading)}>
        {props.loading === true ? (
          <Spin jssStyle={props.jssStyle} {...getSpinConfig()} />
        ) : (
          props.loading
        )}
      </div>
    );
  };

  const renderPagination = () => {
    if (!props.pagination) return null;
    return (
      <Pagination
        className={classNames(tableClasses?.pagination, semClass('pagination'))}
        style={semStyle('pagination')}
        jssStyle={props.jssStyle}
        align='right'
        {...pagination}
        {...paginationInfo}
      />
    );
  };

  // handle head and  foot scroll
  // 使用 passive: true 监听 wheel，不调用 preventDefault，避免阻塞合成器线程（优化 INP）
  const handleHeaderWheel = usePersistFn((e: any) => {
    const scrollEl = scrollRef.current!;
    if (!scrollEl) return;
    if (!theadRef?.current?.parentElement) return;
    const max = scrollEl.scrollWidth - scrollEl.clientWidth;
    const scrollLeft = scrollEl.scrollLeft + e.deltaX;
    if (scrollLeft === scrollEl.scrollLeft) {
      return;
    }
    const left = Math.min(Math.max(scrollLeft, 0), max);
    scrollEl.scrollLeft = left;
    theadRef.current.parentElement.scrollLeft = left;
  });

  useEffect(() => {
    if (!props.sticky || !scrollRef.current || !isScrollX) return;
    // sticky场景下，从空数据到有数据切换时，同步一次滚动条的位置
    syncHeaderScroll(scrollRef.current?.scrollLeft || 0);
  }, [isScrollX, props.sticky, $empty]);

  useEffect(() => {
    // 绑定 wheel 事件（passive: true 不阻塞合成器线程）
    if (props.sticky && theadRef.current && theadRef.current.parentElement) {
      theadRef.current.parentElement.addEventListener('wheel', handleHeaderWheel, {
        passive: true,
      });
    }

    return () => {
      if (props.sticky && theadRef.current && theadRef.current.parentElement) {
        theadRef.current.parentElement.removeEventListener('wheel', handleHeaderWheel);
      }
    };
  }, [theadRef.current, props.sticky, isScrollY]);

  const getRenderIndexByData = (data: Item | string) => {
    const originKey = typeof data === 'string' ? data : util.getKey(props.keygen, data);
    const index = treeData.findIndex((item) => util.getKey(props.keygen, item) === originKey);
    return index;
  };

  const tableFunc = useLatestObj({
    sortByColumn,
    scrollToIndex: virtualInfo.scrollToIndex,
    getRenderIndexByData: getRenderIndexByData,
    scrollColumnIntoView: virtualInfo.scrollColumnIntoView,
    scrollColumnByLeft: virtualInfo.scrollColumnByLeft,
  });

  useEffect(() => {
    if (props.tableRef) {
      const ref = virtual
        ? { ...tableFunc, getScrollContainer: () => scrollRef.current }
        : tableFunc;
      props.tableRef(ref);
    }
  }, []);

  const absoluteProviderValue = useMemo(() => {
    return { absolute: true, scrollElRef: scrollRef };
  }, [scrollRef]);

  const tableWrapperStyle = useMemo(() => {
    const rootSemStyle = semStyle('root');
    if (nestedContext.parentTableWidth && props.width) {
      return {
        width: nestedContext.parentTableWidth,
        position: 'sticky' as const,
        left: 0,
        height: defaultHeight,
        ...props.style,
        ...rootSemStyle,
      };
    }
    return {
      height: defaultHeight,
      ...props.style,
      ...rootSemStyle,
    };
  }, [nestedContext.parentTableWidth, defaultHeight, props.style, props.width, semStyle]);

  const tableWrapperClass = classNames(
    props.className,
    tableClasses?.rootClass,
    tableClasses?.wrapper,
    props.bordered && tableClasses?.bordered,
    verticalAlign === 'top' && tableClasses?.verticalAlignTop,
    verticalAlign === 'middle' && tableClasses?.verticalAlignMiddle,
    size === 'small' && tableClasses?.small,
    size === 'large' && tableClasses?.large,
    size === 'default' && tableClasses?.default,
    semClass('root'),
  );

  if (!props.columns || columns.length === 0)
    return (
      <div
        className={classNames(
          tableWrapperClass,
          tableClasses?.simple,
          props.striped && tableClasses?.striped,
        )}
        style={{ height: defaultHeight, ...props.style }}
        dir={config.direction}
      >
        <table style={tableStyle}>{props.children}</table>
      </div>
    );

  return (
    <>
      <div
        className={classNames(tableWrapperClass, {
          [tableClasses.sticky]: props.sticky,
        })}
        style={tableWrapperStyle}
        {...selection.getTableProps()}
        ref={tableRef}
        dir={config.direction}
      >
        <AbsoluteContext.Provider value={absoluteProviderValue}>
          {renderTable()}
          {renderLoading()}
          {props.children}
        </AbsoluteContext.Provider>
      </div>
      {renderPagination()}
    </>
  );
}
