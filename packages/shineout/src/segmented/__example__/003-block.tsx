/**
 * cn - 撑满宽度
 *    -- 设置 `block` 后撑满父容器宽度，每个选项等分宽度
 * en - Block
 *    -- With `block`, the component fills the parent width and every item gets an equal width
 */
import React from 'react';
import { Segmented } from 'shineout';

const App: React.FC = () => (
  <Segmented block keygen data={['Daily', 'Weekly', 'Monthly']} defaultValue='Weekly' />
);

export default App;
