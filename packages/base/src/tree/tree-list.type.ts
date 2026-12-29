import { KeygenResult } from '@sheinx/hooks';
import { CommonType } from '../common/type';
import { TreeRootProps } from './tree-root.type';

export interface TreeListProps<DataItem, Value extends KeygenResult[]>
  extends Pick<CommonType, 'className' | 'style'> {
  // The options are shared by every level. Only the current branch supplies its rows and layout.
  options: TreeRootProps<DataItem, Value>;
  data: DataItem[];
  id?: KeygenResult;
  expanded: boolean;
  childrenClassName?: string;
}
