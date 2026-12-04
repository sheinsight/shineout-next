/**
 * cn - 基本用法
 *    -- 通过 `data` 传入选项，选中项由滑块高亮。支持 `defaultValue` 非受控和 `value` + `onChange` 受控两种用法
 * en - Base
 *    -- Pass options through `data`. The selected item is highlighted by a sliding thumb. Supports uncontrolled `defaultValue` and controlled `value` with `onChange`
 */
import React from 'react';
import { Segmented } from 'shineout';

const data = ['Daily', 'Weekly', 'Monthly'];

const App: React.FC = () => {
  const [value, setValue] = React.useState('Weekly');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
      <Segmented keygen data={data} defaultValue='Daily' />
      <Segmented keygen data={data} value={value} onChange={setValue} />
      <span>value: {value}</span>
    </div>
  );
};

export default App;
