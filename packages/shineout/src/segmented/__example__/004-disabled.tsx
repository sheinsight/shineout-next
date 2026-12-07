/**
 * cn - 禁用
 *    -- `disabled` 为 true 时禁用全部选项；为函数时，根据返回值禁用对应选项
 * en - Disabled
 *    -- When `disabled` is true, all items are disabled. When it is a function, items are disabled by its return value
 */
import React from 'react';
import { Segmented } from 'shineout';

const data = ['Daily', 'Weekly', 'Monthly', 'Yearly'];

const App: React.FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
    <Segmented keygen data={data} disabled defaultValue='Weekly' />
    <Segmented keygen data={data} disabled={(d) => d === 'Monthly'} defaultValue='Weekly' />
  </div>
);

export default App;
