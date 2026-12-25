import type { RowSpanStickyMode } from './row-span-sticky';
import { useTableColumns, useTableRow } from '@sheinx/hooks';
import { TableProps, ListDatum, UseTreeResult } from './table.type';
import type { TableFormatColumn, OptionalToRequired } from '@sheinx/hooks';

export type UseColumnsResult = ReturnType<typeof useTableColumns>;
export type UseTableRowResult = ReturnType<typeof useTableRow>;

export interface TbodyProps
  extends Pick<
    OptionalToRequired<TableProps<any, any>>,
    | 'data'
    | 'jssStyle'
    | 'rowClassName'
    | 'strictRowHeight'
    | 'rowMemo'
    | 'expandKeys'
    | 'keygen'
    | 'treeEmptyExpand'
    | 'expandIcon'
    | 'treeExpandIcon'
    | 'loader'
    | 'striped'
    | 'radio'
    | 'onRowClick'
    | 'rowClickAttr'
    | 'rowEvents'
    | 'disabled'
    | 'hover'
    | 'treeCheckAll'
    | 'onCellClick'
    | 'virtual'
  > {
  columns: TableFormatColumn<any>[];
  data: any[];
  currentRowIndex?: number;
  currentColIndex?: number;
  expandHideCol: UseColumnsResult['expandHideCol'];
  datum: ListDatum;
  treeFunc: UseTreeResult['func'];
  treeExpandLevel: UseTreeResult['treeExpandLevel'];
  isEmptyTree: boolean | undefined;
  treeColumnsName: string | undefined;
  setRowHeight?: (index: number, height: number) => void;
  bodyScrollWidth?: number;
  resizeFlag?: number;
  scrolling?: boolean;
  scrollRef?: React.RefObject<HTMLDivElement>;
  originData?: any[];
  rowSpanStickyMode?: RowSpanStickyMode;
  rowSpanIndexArray?: number[];
  bodyRowSemClass?: string;
  bodyRowSemStyle?: React.CSSProperties;
  bodyCellSemClass?: string;
  bodyCellSemStyle?: React.CSSProperties;
}
