import { useState, useEffect } from 'react';
import type { BaseDescriptionsProps, DescriptionsItemProps } from './use-descriptions.type';
import { isObject, isNumber, isArray } from '../../utils/is';
import ResponsiveObserve, { responsiveArray } from '../../utils/dom/responsiveObserve';
import type { Breakpoint } from '../../utils/dom/responsiveObserve.type';

const useDescriptions = (props: BaseDescriptionsProps) => {
  const { items, column, valueStyle, labelStyle } = props;
  const [screen, setScreen] = useState<Breakpoint>();
  const renderItem: DescriptionsItemProps[][] = [];

  useEffect(() => {
    // Track resizes even with fixed columns so switching layouts uses the current breakpoint.
    const token = ResponsiveObserve.subscribe((screens) => {
      const current = responsiveArray.find((key) => screens[key]);
      if (current) setScreen(current);
    });
    return () => ResponsiveObserve.unsubscribe(token);
  }, []);

  let currentColumn = 3;
  if (isObject(column)) currentColumn = column[screen as Breakpoint] || 3;
  else if (isNumber(column) && column > 0) currentColumn = column;

  if (isArray(items)) {
    let used = 0;
    items.forEach((item) => {
      if (used === 0 || used === currentColumn) {
        renderItem.push([]);
        used = 0;
      }
      const remaining = currentColumn - used;
      const span = item.span && item.span > remaining ? remaining : item.span || 1;
      renderItem[renderItem.length - 1].push({
        ...item,
        span,
        itemValueStyle: Object.assign({}, valueStyle, item.itemValueStyle),
        itemLabelStyle: Object.assign({}, labelStyle, item.itemLabelStyle),
      });
      used += span || 1;
    });
    const last = renderItem[renderItem.length - 1];
    if (last && used < currentColumn) last[last.length - 1].span! += currentColumn - used;
  }
  return { renderItem };
};

export default useDescriptions;
