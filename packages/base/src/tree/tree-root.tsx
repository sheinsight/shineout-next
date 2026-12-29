import { useMemo } from 'react';
import classNames from 'classnames';
import { KeygenResult } from '@sheinx/hooks';
import { TreeRootProps } from './tree-root.type';
import { TreeClasses } from './tree.type';
import TreeList from './tree-list';

const Root = <DataItem, Value extends KeygenResult[]>(props: TreeRootProps<DataItem, Value>) => {
  const { jssStyle, rootStyle } = props;
  const treeStyle = jssStyle?.tree() || ({} as TreeClasses);

  const { data, childrenKey } = props;
  const hasLoader = !!props.loader;
  const notTree = useMemo(() => {
    if (!data) return true;
    return data.every((item) => {
      if (!item) return true;
      const children = item[childrenKey];
      if (children === undefined) return !hasLoader;
      return children === null || (Array.isArray(children) && children.length === 0);
    });
  }, [data, childrenKey, hasLoader]);
  const rootClass = classNames(treeStyle.root, notTree && treeStyle.notTree);
  return (
    <TreeList options={props} data={props.data} expanded className={rootClass} style={rootStyle} />
  );
};

export default Root;
