/**
 * cn - 图标与提示
 *    -- 通过 `renderItem` 自定义选项内容：可以在文字前放图标，也可以只放图标并配合 Tooltip 说明含义
 * en - Icon and tooltip
 *    -- Use `renderItem` to customize the content: put an icon before the text, or use icons only with a Tooltip to explain them
 */
import React from 'react';
import { Segmented, Tooltip } from 'shineout';

const listIcon = (
  <svg width='14' height='14' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'>
    <path d='M2 3.5h12M2 8h12M2 12.5h12' stroke='currentColor' strokeWidth='1.5' strokeLinecap='round' />
  </svg>
);

const gridIcon = (
  <svg width='14' height='14' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'>
    <rect x='2' y='2' width='5' height='5' rx='1' stroke='currentColor' strokeWidth='1.5' />
    <rect x='9' y='2' width='5' height='5' rx='1' stroke='currentColor' strokeWidth='1.5' />
    <rect x='2' y='9' width='5' height='5' rx='1' stroke='currentColor' strokeWidth='1.5' />
    <rect x='9' y='9' width='5' height='5' rx='1' stroke='currentColor' strokeWidth='1.5' />
  </svg>
);

const data = [
  { value: 'list', label: 'List', icon: listIcon },
  { value: 'grid', label: 'Grid', icon: gridIcon },
];

const App: React.FC = () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
    <Segmented
      keygen='value'
      format='value'
      data={data}
      defaultValue='list'
      renderItem={(d) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {d.icon}
          {d.label}
        </span>
      )}
    />
    <Segmented
      keygen='value'
      format='value'
      data={data}
      defaultValue='grid'
      renderItem={(d) => (
        <Tooltip tip={d.label} position='top'>
          <span style={{ display: 'flex', alignItems: 'center', height: 'calc(1em + 8px)' }}>{d.icon}</span>
        </Tooltip>
      )}
    />
  </div>
);

export default App;
