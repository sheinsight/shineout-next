/**
 * cn - 垂直方向
 *    -- 设置 `vertical` 后选项垂直排列，滑块沿垂直方向移动
 * en - Vertical
 *    -- With `vertical`, items are arranged vertically and the thumb moves vertically
 */
import React from 'react';
import { Segmented } from 'shineout';

const App: React.FC = () => (
  <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
    <Segmented vertical keygen data={['Daily', 'Weekly', 'Monthly']} defaultValue='Weekly' />
    <Segmented
      vertical
      block
      style={{ width: 160 }}
      keygen
      data={['Daily', 'Weekly', 'Monthly']}
      defaultValue='Daily'
    />
  </div>
);

export default App;
