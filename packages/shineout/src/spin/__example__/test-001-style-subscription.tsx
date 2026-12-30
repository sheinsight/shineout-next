/**
 * cn - 动画样式重复读取与小数尺寸验证
 *    -- 复现 Spin 一次渲染内多次调用 jssStyle.spin()，以及 default 未传尺寸出现 NaNpx、小数 em / CSS 变量尺寸异常。
 * en - Spin Style Subscription and Fractional Sizes
 *    -- Reproduce repeated jssStyle.spin() calls per render and NaNpx / fractional em / CSS variable sizing issues in Spin.
 */
import React, { useMemo, useRef, useState } from 'react';
import { Button, Spin } from 'shineout';
import { Spin as BaseSpin } from '@sheinx/base';
import { useSpinStyle } from '@sheinx/shineout-style';

const VARIANTS = [
  'default',
  'three-bounce',
  'ring',
  'wave',
  'chasing-ring',
  'fading-circle',
  'scale-circle',
  'cube-grid',
  'chasing-dots',
  'double-bounce',
  'four-dots',
  'plane',
  'pulse',
] as const;

type VariantName = (typeof VARIANTS)[number];

export default () => {
  const [name, setName] = useState<VariantName>('default');
  const [renderTick, setRenderTick] = useState(0);
  const [varSize, setVarSize] = useState('48px');
  const callCountRef = useRef(0);

  const trackedJssStyle = useMemo(
    () => ({
      spin: () => {
        callCountRef.current += 1;
        return useSpinStyle();
      },
    }),
    [],
  );

  // 每次渲染前清零计数，统计本次 render 内的调用次数
  callCountRef.current = 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          padding: 12,
          background: '#f5f6f8',
          borderRadius: 6,
          fontSize: 13,
          lineHeight: 1.7,
        }}
      >
        <div>
          <strong>验证说明：</strong>
        </div>
        <div>
          1. <strong>样式读取次数（复现前 vs PR 1865 后）</strong>：
          <code>name=&quot;default&quot;</code> 复现前单次渲染会调用 <code>jssStyle.spin()</code>{' '}
          约 <strong>15 次</strong>（外层 + BaseSpin + 12 个子项 + 自身），PR 1865 后应降为{' '}
          <strong>1 次</strong>。
        </div>
        <div>
          2. <strong>小数 / 百分比 / 未传尺寸</strong>：
          观察下方 <code>default</code> 未传 <code>size</code> 是否产生{' '}
          <code>NaNpx</code>，以及 <code>2.5em</code> / <code>.5em</code> / <code>50%</code> 的辐条粗细、
          <code>ring</code> 的 <code>border-width</code> 是否正常。
        </div>
        <div>
          3. <strong>CSS 变量与 calc()</strong>：
          点击切换 CSS 变量 <code>--spin-box</code>（72px / 48px），观察 <code>three-bounce</code>{' '}
          外框与圆点尺寸是否等比缩放。
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Button type='primary' onClick={() => setRenderTick((t) => t + 1)}>
          触发重渲染（第 {renderTick} 次）
        </Button>
        <Button onClick={() => setVarSize((s) => (s === '48px' ? '72px' : '48px'))}>
          切换 --spin-box（当前：{varSize}）
        </Button>
        {VARIANTS.map((v) => (
          <Button
            key={v}
            size='small'
            type={name === v ? 'primary' : 'default'}
            onClick={() => setName(v)}
          >
            {v}
          </Button>
        ))}
      </div>

      <div
        style={{
          padding: 16,
          border: '1px solid #e6e8ec',
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          gap: 24,
        }}
      >
        <BaseSpin name={name} size={50} jssStyle={trackedJssStyle} />
        <StyleCallBadge name={name} countRef={callCountRef} renderTick={renderTick} />
      </div>

      <div
        style={
          {
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
            gap: 12,
            '--spin-box': varSize,
          } as React.CSSProperties
        }
      >
        <SizeCard title='default (未传 size)'>
          <Spin ignoreConfig name='default' />
        </SizeCard>
        <SizeCard title='default (2.5em)'>
          <Spin ignoreConfig name='default' size='2.5em' />
        </SizeCard>
        <SizeCard title='default (.5em)'>
          <Spin ignoreConfig name='default' size='.5em' />
        </SizeCard>
        <SizeCard title='default (50%)'>
          <div style={{ width: 80, height: 80, display: 'flex', alignItems: 'center' }}>
            <Spin ignoreConfig name='default' size='50%' />
          </div>
        </SizeCard>
        <SizeCard title='ring (2.5em)'>
          <Spin ignoreConfig name='ring' size='2.5em' />
        </SizeCard>
        <SizeCard title='ring (var(--spin-box))'>
          <Spin ignoreConfig name='ring' size='var(--spin-box)' />
        </SizeCard>
        <SizeCard title='three-bounce (var(--spin-box))'>
          <Spin ignoreConfig name='three-bounce' size='var(--spin-box)' />
        </SizeCard>
      </div>
    </div>
  );
};

const StyleCallBadge = ({
  name,
  countRef,
  renderTick,
}: {
  name: string;
  countRef: React.MutableRefObject<number>;
  renderTick: number;
}) => (
  <div style={{ fontSize: 13 }}>
    <div>
      当前动画：<strong>{name}</strong>（第 {renderTick} 次触发）
    </div>
    <div>
      本次渲染 <code>jssStyle.spin()</code> 调用次数：{' '}
      <strong style={{ color: countRef.current > 1 ? '#d93025' : '#0e8a16' }}>
        {countRef.current}
      </strong>
    </div>
  </div>
);

const SizeCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div
    style={{
      padding: 12,
      border: '1px solid #e6e8ec',
      borderRadius: 6,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 10,
      minHeight: 120,
      justifyContent: 'space-between',
    }}
  >
    <code style={{ fontSize: 12 }}>{title}</code>
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </div>
  </div>
);
