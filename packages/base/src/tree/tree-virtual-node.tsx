import { useTreeContext } from './tree-context';
import { useRef } from 'react';
import classNames from 'classnames';
import { TreeClasses } from './tree.type';
import { TreeVirtualNodeProps } from './tree-node.type';
import TreeVirtualContent from './tree-content';
import { useTreeVirtualNode, util, KeygenResult } from '@sheinx/hooks';
import { useConfig } from '../config';

const VirtualNode = <DataItem, Value extends KeygenResult[]>(
  props: TreeVirtualNodeProps<DataItem, Value>,
) => {
  const { options, id, data, level, size } = props;
  const { jssStyle, childrenKey, line, leafClass, nodeClass, loader, onToggle } = options;

  const config = useConfig();
  const datum = useTreeContext();
  const { semClass: treeSemClass, semStyle: treeSemStyle } = datum;

  const element = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  const { active, isLeaf, fetching, setFetching, expanded, setExpanded } = useTreeVirtualNode({
    id,
    data,
    datum,
    bindNode: datum.bindVirtualNode,
    loader,
    onToggle,
    childrenKey,
    element,
    content: content.current,
  });

  const children = data[childrenKey] as DataItem[];
  const hasChildren = children && children.length > 0;

  const contentStyle = jssStyle?.tree() || ({} as TreeClasses);

  const rootClass = classNames(
    contentStyle.node,
    isLeaf() && (util.isString(leafClass) ? leafClass : util.isFunc(leafClass) && leafClass(data)),
    util.isString(nodeClass) && nodeClass,
    util.isFunc(nodeClass) && nodeClass(data),
    {
      [contentStyle.leaf]: !hasChildren,
    },
    treeSemClass?.('node'),
  );

  const handleToggle = () => {
    const nextExpanded = !expanded;
    setExpanded(nextExpanded);

    if (onToggle) onToggle(id, nextExpanded);
  };

  const indent = (size === 'large' ? 32 : 24) - (line && level === 1 ? 16 : 0);

  let $indents;
  if (line) {
    $indents = Array.from({ length: level - 1 }).map((_, index) => (
      <span
        key={index}
        className={contentStyle.lineIndent}
        style={{ left: (index + 1) * indent }}
      />
    ));
  }

  return (
    <div
      ref={element}
      className={rootClass}
      dir={config.direction}
      style={{ paddingLeft: level * indent, height: props.lineHeight, ...treeSemStyle?.('node') }}
    >
      {$indents}
      <TreeVirtualContent
        virtual
        options={options}
        id={id}
        level={level}
        data={data}
        active={active}
        fetching={fetching}
        expanded={expanded}
        bindContent={content}
        setFetching={setFetching}
        onToggle={handleToggle}
      />
    </div>
  );
};

export default VirtualNode;
