import { KeygenResult } from '@sheinx/hooks';
import { VirtualTreeProps } from './tree.type';
import { TreeRootProps } from './tree-root.type';

export interface TreeContextProps<DataItem, Value extends KeygenResult[]> {
  options: TreeRootProps<DataItem, Value> | VirtualTreeProps<DataItem, Value>;
  id: KeygenResult;
  virtual?: boolean;
  level?: number;
  data: DataItem;
  active: boolean;
  expanded: boolean;
  bindContent: React.RefObject<HTMLDivElement>;
  fetching: boolean;
  setFetching: (value: boolean) => void;
  onToggle: () => void;
  onTriggered?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
}
