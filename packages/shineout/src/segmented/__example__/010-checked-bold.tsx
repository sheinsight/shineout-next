/**
 * cn - 选中项加粗
 *    -- 默认选中项不加粗。设置 `checkedBold` 后选中项字体加粗，注意加粗后文字更宽，切换时该项宽度会略有变化
 * en - Bold checked item
 *    -- The checked item is not bold by default. Set `checkedBold` to make it bold. Bold text is wider, so the item width changes slightly when switched
 */
import React from 'react';
import { Segmented } from 'shineout';

const App: React.FC = () => (
  <Segmented checkedBold keygen data={['Daily', 'Weekly', 'Monthly']} defaultValue='Weekly' />
);

export default App;
