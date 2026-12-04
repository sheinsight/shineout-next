/**
 * cn - 胶囊形状
 *    -- 设置 `shape` 为 round，容器和滑块都使用胶囊形状
 * en - Round shape
 *    -- Set `shape` to round to use a pill shape for both the container and the thumb
 */
import React from 'react';
import { Segmented } from 'shineout';

const App: React.FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
    <Segmented shape='round' keygen data={['Map', 'Transit', 'Satellite']} defaultValue='Map' />
    <Segmented
      shape='round'
      size='large'
      keygen
      data={['Map', 'Transit', 'Satellite']}
      defaultValue='Transit'
    />
  </div>
);

export default App;
