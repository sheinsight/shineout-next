/**
 * cn - Semantic DOM
 *    -- 通过 `classNames` 和 `styles` 两个 prop 精准定制内部 DOM 节点（root / item / thumb / label）。
 *    -- 可用 key 列表见组件 Semantic DOM 章节。
 * en - Semantic DOM
 *    -- Use `classNames` and `styles` props to customize internal DOM nodes (root / item / thumb / label).
 *    -- See the Semantic DOM section for the full key list.
 */
import React from 'react';
import { Segmented } from 'shineout';

export default () => (
  <Segmented
    keygen
    data={['Daily', 'Weekly', 'Monthly']}
    defaultValue='Weekly'
    shape="round"
    styles={{
      root: { background: '#eef2ff' },
      thumb: { background: '#c7d2fe' },
      item: { padding: '4px 20px' },
      label: { letterSpacing: 1 },
    }}
  />
);
