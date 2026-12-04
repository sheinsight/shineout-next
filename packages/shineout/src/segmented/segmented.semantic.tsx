/**
 * Segmented Semantic DOM 元数据。
 *
 * 文档站构建时通过 chunk 模板自动引入，渲染 Semantic tab。
 *
 * @see /docs/rfc/0001-semantic-dom.md
 */
import React from 'react';
import type { SemanticSchema } from '@sheinx/base';
import type { SegmentedSemanticKey } from '@sheinx/base';
import { Segmented } from 'shineout';

const SegmentedSemanticDemo: React.FC = () => (
  <Segmented keygen data={['Daily', 'Weekly', 'Monthly']} defaultValue='Weekly' />
);

const segmentedSemantic: SemanticSchema<SegmentedSemanticKey> = {
  keys: [
    {
      key: 'root',
      cn: 'Segmented 最外层容器',
      en: 'Segmented outermost wrapper element',
      version: '3.10.5',
      example: `<Segmented
  classNames={{ root: 'my-segmented' }}
  styles={{ root: { background: '#eef2ff' } }}
/>`,
    },
    {
      key: 'item',
      cn: '单个选项',
      en: 'A single option',
      version: '3.10.5',
      example: `<Segmented
  classNames={{ item: 'my-item' }}
  styles={{ item: { padding: '4px 20px' } }}
/>`,
    },
    {
      key: 'thumb',
      cn: '选中项的滑块背景',
      en: 'Sliding thumb behind the selected item',
      version: '3.10.5',
      example: `<Segmented
  classNames={{ thumb: 'my-thumb' }}
  styles={{ thumb: { background: '#1d4ed8' } }}
/>`,
    },
    {
      key: 'label',
      cn: '选项文案',
      en: 'Option label text',
      version: '3.10.5',
      example: `<Segmented
  classNames={{ label: 'my-label' }}
  styles={{ label: { letterSpacing: 1 } }}
/>`,
    },
  ],
  demo: SegmentedSemanticDemo,
};

export default segmentedSemantic;
