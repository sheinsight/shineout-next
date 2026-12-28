import React from 'react';
import type { TableFormatColumn } from '@sheinx/hooks';
import { TbodyProps } from './tbody.type';
import {
  ROW_SPAN_STICKY_ATTR,
  ROW_SPAN_STICKY_BEFORE_ATTR,
  ROW_SPAN_STICKY_AFTER_ATTR,
  ROW_SPAN_STICKY_NATIVE_ATTR,
  ROW_SPAN_STICKY_TOP_ATTR,
  ROW_SPAN_STICKY_BOTTOM_ATTR,
  getRowSpanStickyOffset,
  RowSpanStickyMode,
} from './row-span-sticky';

interface TdProps extends Pick<TbodyProps, 'virtual'> {
  col: TableFormatColumn<any>;
  data: any[];
  colSpan: number;
  rowSpan: number;
  className: string;
  style?: React.CSSProperties;
  direction: 'ltr' | 'rtl';
  role?: string;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onClick?: () => void;
  renderContent: (col: TableFormatColumn<any>, data: any[]) => React.ReactNode;
  scrolling?: boolean;
  // 合并行单元格吸附：内容包一层 wrapper，由 Table 在虚拟滚动时直接修改其 transform
  stickyRowSpan?: RowSpanStickyMode;
  stickyBefore?: number;
  stickyAfter?: number;
}

const stickyHolderStyle: React.CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  // 沿用 td 的内边距，使内容位置与普通单元格一致
  padding: 'inherit',
  boxSizing: 'border-box',
  // 不拦截 td 上的鼠标事件
  pointerEvents: 'none',
};
const stickyContentStyle: React.CSSProperties = { pointerEvents: 'auto' };

// 非虚拟列表：内容留在文档流里，用原生 sticky 吸附，top 由 Table 统一计算
const nativeStickyStyle: React.CSSProperties = { position: 'sticky', top: 0 };

export default function Td(props: TdProps): JSX.Element {
  const {
    col,
    colSpan,
    rowSpan,
    className,
    direction,
    role,
    onClick,
    onMouseEnter,
    onMouseLeave,
    renderContent,
  } = props;

  const content = renderContent(props.col, props.data);
  const stickyOffset = props.stickyRowSpan ? getRowSpanStickyOffset(col.rowSpanSticky) : undefined;
  const stickyOffsetAttrs = stickyOffset
    ? {
        [ROW_SPAN_STICKY_TOP_ATTR]: stickyOffset.top || undefined,
        [ROW_SPAN_STICKY_BOTTOM_ATTR]: stickyOffset.bottom || undefined,
      }
    : undefined;

  return (
    <td
      key={col.key}
      colSpan={colSpan}
      rowSpan={rowSpan}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={className}
      style={props.style}
      // ltr 为默认方向，可从 table 继承，省略以减少大数据量下逐个单元格的 setAttribute
      dir={direction === 'rtl' ? direction : undefined}
      data-role={role}
      onClick={onClick}
    >
      {props.stickyRowSpan === 'native' ? (
        <div
          {...{ [ROW_SPAN_STICKY_NATIVE_ATTR]: 'true', ...stickyOffsetAttrs }}
          style={nativeStickyStyle}
        >
          {content}
        </div>
      ) : props.stickyRowSpan === 'virtual' ? (
        // 内容脱离文档流：虚拟列表里合并范围内的行会随滚动进出渲染窗口，
        // 若内容参与布局，高于行高之和时会把剩余行撑高，行高缓存随之反复变化，导致滚动位置回弹
        <div style={stickyHolderStyle}>
          <div
            {...{
              [ROW_SPAN_STICKY_ATTR]: 'true',
              [ROW_SPAN_STICKY_BEFORE_ATTR]: props.stickyBefore || 0,
              [ROW_SPAN_STICKY_AFTER_ATTR]: props.stickyAfter || 0,
              ...stickyOffsetAttrs,
            }}
            style={stickyContentStyle}
          >
            {content}
          </div>
        </div>
      ) : (
        content
      )}
    </td>
  );
}
