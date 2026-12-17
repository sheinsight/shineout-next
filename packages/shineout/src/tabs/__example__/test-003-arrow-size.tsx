/**
 * cn - 滚动箭头撑高页签栏
 *    -- 滚动箭头高度固定为 40px（上下 padding 8px + 圆底 22px + 边框 2px），不随 size 变化
 *    -- 页签栏比 40px 矮时（line/dash small、fill small/default、button 全部尺寸），出现箭头后整行被撑到 40px
 *    -- 每组左侧为页签少、不滚动；右侧为页签多、出现箭头。高度不一致的标红
 * en - Scroll arrow stretches the header
 *    -- The scroll arrow is always 40px high (8px padding * 2 + 22px circle + 2px border), regardless of size
 *    -- When the header is shorter than 40px, it is stretched to 40px once the arrows appear
 *    -- Left: few tabs without scrolling; right: many tabs with arrows. Mismatched heights are marked red
 */
import React, { useEffect, useRef, useState } from 'react';
import { Tabs } from 'shineout';

const shapes = ['line', 'dash', 'fill', 'button', 'card'] as const;
const sizes = ['small', 'default', 'large'] as const;

type Shape = (typeof shapes)[number];
type Size = (typeof sizes)[number];

const panels = Array.from({ length: 20 }, (_, i) => i);

// 箭头在挂载后才根据宽度判断是否出现，所以用 ResizeObserver 持续读取页签栏高度
const useHeaderHeight = (ref: React.RefObject<HTMLDivElement>) => {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const header = ref.current?.querySelector('[class*="tabs-header-wrapper"]');
    if (!header) return;
    const observer = new ResizeObserver(() => {
      setHeight(Math.round(header.getBoundingClientRect().height));
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  return height;
};

const Case = ({ shape, size }: { shape: Shape; size: Size }) => {
  const plainRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const heights = [useHeaderHeight(plainRef), useHeaderHeight(scrollRef)];

  const [plain, scroll] = heights;
  const stretched = plain !== scroll;

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 24 }}>
      <div style={{ width: 130, fontSize: 12, lineHeight: '20px' }}>
        <div>
          {shape} / {size}
        </div>
        <div style={{ color: stretched ? '#e5484d' : '#30a46c' }}>
          {plain}px → {scroll}px
        </div>
      </div>
      <div ref={plainRef} style={{ width: 240, outline: '1px dashed #ccc' }}>
        <Tabs shape={shape} size={size} defaultActive={0}>
          {panels.slice(0, 2).map((i) => (
            <Tabs.Panel key={i} tab={`Tab ${i + 1}`} />
          ))}
        </Tabs>
      </div>
      <div ref={scrollRef} style={{ width: 360, outline: '1px dashed #ccc' }}>
        <Tabs shape={shape} size={size} defaultActive={0}>
          {panels.map((i) => (
            <Tabs.Panel key={i} tab={`Tab ${i + 1}`} />
          ))}
        </Tabs>
      </div>
    </div>
  );
};

export default () => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
    {shapes.map((shape) =>
      sizes.map((size) => <Case key={`${shape}-${size}`} shape={shape} size={size} />),
    )}
  </div>
);
