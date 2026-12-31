import { useEffect, useLayoutEffect, useState } from 'react';
import { BaseTreeVirtualNodeProps } from './use-tree-node.type';
import useSafeState from '../../common/use-safe-state';
import usePersistFn from '../../common/use-persist-fn';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const useTreeVirtualNode = <DataItem, Value>(props: BaseTreeVirtualNodeProps<DataItem, Value>) => {
  const { id, data, childrenKey, bindNode, loader, datum } = props;
  const status = datum?.dataFlatStatusMap.get(id);
  const [active, setActive] = useState(status?.active || false);
  const [expanded, setExpanded] = useState(status?.expanded || false);
  // An asynchronous load belongs to the data set, not the row currently mounted for this key.
  const [local, setLocal] = useSafeState(() => ({ fetching: false }));
  const fetching = status?.fetching ?? local.fetching;

  const update = usePersistFn((key: string, value: boolean) => {
    switch (key) {
      case 'active':
        if (value !== active) {
          setActive(value);
        }
        break;
      case 'expanded':
        setExpanded(value);
        break;
      case 'fetching': {
        if (status) status.fetching = value;
        setLocal({ fetching: value });
        break;
      }
      case 'refresh':
        setLocal({ fetching });
        break;
    }
  });

  const handleSetFetching = (value: boolean) => {
    if (!status) {
      setLocal({ fetching: value });
      return;
    }
    status.fetching = value;
    // The row may have been recycled while the loader was pending. Ask the
    // current subscriber to read its own map, never push an earlier result into it.
    const subscriber = datum?.updateMap.get(id);
    if (subscriber) subscriber('refresh', value);
    else setLocal({ fetching: value });
  };

  const handleSetExpanded = (value: boolean) => {
    if (status) status.expanded = value;
    setExpanded(value);
  };

  const isLeaf = () => {
    const children = data[childrenKey] as DataItem[];
    if (children && children.length > 0) return false;
    if (Array.isArray(children) || children === null) return true;

    if (fetching && !children) return false;
    if (loader && !fetching) return false;

    return true;
  };

  useBrowserLayoutEffect(() => {
    bindNode(id, update, data);
    const subscribers = datum?.updateMap;
    return () => {
      if (subscribers?.get(id) === update) subscribers.delete(id);
    };
  }, [id]);

  return {
    update,
    active,
    expanded,
    fetching,
    isLeaf,
    setFetching: handleSetFetching,
    setExpanded: handleSetExpanded,
    onToggle: () => {},
  };
};
export default useTreeVirtualNode;
