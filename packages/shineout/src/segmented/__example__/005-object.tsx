/**
 * cn - 对象数据与自定义渲染
 *    -- 数据项为对象时，通过 `keygen` 指定 key，`format` 指定值，`renderItem` 自定义选项内容
 * en - Object data and custom rendering
 *    -- For object items, use `keygen` for the key, `format` for the value and `renderItem` for the content
 */
import React from 'react';
import { Segmented } from 'shineout';

interface Item {
  id: string;
  name: string;
  count: number;
}

const data: Item[] = [
  { id: 'all', name: 'All', count: 128 },
  { id: 'open', name: 'Open', count: 36 },
  { id: 'closed', name: 'Closed', count: 92 },
];

const App: React.FC = () => {
  const [value, setValue] = React.useState('all');
  return (
    <Segmented
      keygen='id'
      data={data}
      format='id'
      value={value}
      onChange={setValue}
      renderItem={(d: Item) => (
        <span>
          {d.name} <span style={{ opacity: 0.6 }}>{d.count}</span>
        </span>
      )}
    />
  );
};

export default App;
