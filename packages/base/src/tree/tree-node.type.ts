import { KeygenResult } from '@sheinx/hooks';
import { VirtualTreeProps } from './tree.type';
import { TreeListProps } from './tree-list.type';
import { TreeRootProps } from './tree-root.type';

export interface TreeSimpleNodeProps<DataItem, Value extends KeygenResult[]> {
  options: TreeRootProps<DataItem, Value>;
  id: KeygenResult;
  data: DataItem;
  index: number;
  listComponent: (props: TreeListProps<DataItem, Value>) => JSX.Element | null;
}

export interface TreeVirtualNodeProps<DataItem, Value extends KeygenResult[]> {
  options: VirtualTreeProps<DataItem, Value>;
  id: KeygenResult;
  data: DataItem;
  size?: 'small' | 'default' | 'large';
  level: number;
  lineHeight: number;
}
