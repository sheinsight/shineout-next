/**
 * cn - 选中项样式
 *    -- 默认选中项不加粗、没有阴影。设置 `checkedBold` 后选中项字体加粗，注意加粗后文字更宽，切换时该项宽度会略有变化
 *    -- 设置 `checkedShadow` 后选中项显示阴影
 * en - Checked item style
 *    -- The checked item is not bold and has no shadow by default. Set `checkedBold` to make it bold. Bold text is wider, so the item width changes slightly when switched
 *    -- Set `checkedShadow` to show a shadow on the checked item
 */
import React from 'react';
import { Segmented } from 'shineout';

const data = ['Daily', 'Weekly', 'Monthly'];

const App: React.FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
    <Segmented checkedBold keygen data={data} defaultValue='Weekly' />
    <Segmented checkedShadow keygen data={data} defaultValue='Weekly' />
  </div>
);

export default App;
