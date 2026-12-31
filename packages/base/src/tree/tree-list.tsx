import { useRef } from 'react';
import classNames from 'classnames';
import { KeygenResult } from '@sheinx/hooks';
import TreeNode from './tree-simple-node';
import { TreeClasses } from './tree.type';
import { TreeListProps } from './tree-list.type';

const List = <DataItem, Value extends KeygenResult[]>(props: TreeListProps<DataItem, Value>) => {
  const hasExpanded = useRef(false);

  const { options, data, id = '', expanded, className, childrenClassName, style } = props;
  const { jssStyle, keygen } = options;

  const listClass = jssStyle?.tree() || ({} as TreeClasses);
  const rootClass = classNames(className || listClass.children, childrenClassName);

  const getKey = (data: DataItem, index: number) => {
    if (typeof keygen === 'function') return keygen(data, id as string);
    if (keygen) return data[keygen];
    return id + (id ? ',' : '') + index;
  };

  const empty = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const renderNode = (node: DataItem, index: number) => {
    const id = getKey(node, index) as KeygenResult;

    return (
      <TreeNode key={id} id={id} options={options} data={node} index={index} listComponent={List} />
    );
  };

  if (!expanded && !hasExpanded.current) return null;
  hasExpanded.current = true;
  const newStyle = Object.assign({}, style, { display: expanded ? 'block' : 'none' });
  return (
    <div onDrop={empty} onDragOver={empty} style={newStyle} className={rootClass} key={data.length}>
      {data.map(renderNode)}
    </div>
  );
};

export default List;
