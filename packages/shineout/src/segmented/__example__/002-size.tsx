/**
 * cn - 尺寸
 *    -- 通过 `size` 设置 small、default、large 三种尺寸
 * en - Size
 *    -- Use `size` to set small, default or large
 */
import React from 'react';
import { Segmented } from 'shineout';

const data = ['Daily', 'Weekly', 'Monthly'];

const App: React.FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
    <Segmented keygen data={data} size='small' defaultValue='Daily' />
    <Segmented keygen data={data} defaultValue='Daily' />
    <Segmented keygen data={data} size='large' defaultValue='Daily' />
  </div>
);

export default App;
