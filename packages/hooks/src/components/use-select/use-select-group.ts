import React, { useEffect, useMemo, useState } from 'react';
import { UseSelectGroupProps } from './use-select-group.type';
import { getUidStr } from '../../utils';

const elementName = ({ type }: React.ReactElement) =>
  typeof type === 'string' ? type : type?.name || 'Component';

const UseSelectGroup = <DataItem>({ data = [], groupBy }: UseSelectGroupProps<DataItem>) => {
  const [key, setKey] = useState('');
  const enabled = typeof groupBy === 'function';

  // Allocate the private title key only when grouping is first enabled on the client.
  useEffect(() => {
    if (enabled && !key) setKey(getUidStr());
  }, [enabled, key]);

  const grouped = useMemo(() => {
    if (!enabled || !key) return [];
    const groups: Record<string, DataItem[]> = Object.create(null);
    data.forEach((item, index) => {
      const title = groupBy(item, index, data);
      let name: string;
      if (React.isValidElement(title)) {
        // React's development owner can point back to the rendering component.
        const props = JSON.stringify(title.props, (_, value) =>
          React.isValidElement(value) ? [elementName(value), value.key, value.props] : value,
        );
        name = `${elementName(title)}_${props}`;
      } else {
        name = String(title || '');
      }
      if (!groups[name]) groups[name] = title ? [{ [key]: title } as DataItem] : [];
      groups[name].push(item);
    });

    // Ungrouped options come first, followed by the original object key order.
    const result = groups[''] || [];
    Object.keys(groups).forEach((name) => {
      if (name) groups[name].forEach((item) => result.push(item));
    });
    return result;
  }, [key, enabled, groupBy, data]);

  return { data: grouped, groupKey: enabled ? key : '' };
};

export default UseSelectGroup;
