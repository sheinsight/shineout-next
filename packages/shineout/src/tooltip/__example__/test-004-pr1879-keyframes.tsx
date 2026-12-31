/**
 * cn - [PR 1879 复现] 按组件生成动画关键帧与清理无效样式
 *    -- 复现 Checkbox/Radio/DatePicker/Tooltip 挂载时注册了大量未使用的 @keyframes，以及 Spin scale-circle 生成无效后代选择器的现象。
 * en - [PR 1879 Repro] Scoped Component Keyframes and Unused Style Rules
 *    -- Reproduce unused @keyframes registered by Checkbox/Radio/DatePicker/Tooltip and dead selectors in Spin scale-circle.
 */
import { useEffect, useState } from 'react';
import {
  Button,
  Carousel,
  Checkbox,
  DatePicker,
  Popover,
  Radio,
  Spin,
  Tooltip,
} from 'shineout';

interface KeyframeStats {
  total: number;
  byPrefix: Record<string, number>;
  deadSelectors: string[];
}

const TARGET_PREFIXES = [
  'soui-checkbox-',
  'soui-radio-',
  'soui-datePicker-',
  'soui-tooltip-',
  'soui-popover-',
  'soui-carousel-',
  'soui-spin-',
];

function collectKeyframeStats(): KeyframeStats {
  const byPrefix: Record<string, number> = {};
  TARGET_PREFIXES.forEach((p) => {
    byPrefix[p] = 0;
  });
  let total = 0;
  const deadSelectors: string[] = [];

  Array.from(document.styleSheets).forEach((sheet) => {
    let rules: CSSRuleList | undefined;
    try {
      rules = sheet.cssRules;
    } catch {
      return;
    }
    if (!rules) return;
    Array.from(rules).forEach((rule) => {
      if (rule.type === CSSRule.KEYFRAMES_RULE) {
        const name = (rule as CSSKeyframesRule).name;
        const matched = TARGET_PREFIXES.find((p) => name.startsWith(p));
        if (matched) {
          byPrefix[matched] += 1;
          total += 1;
        }
        if (name.includes('keyframes-scale')) {
          deadSelectors.push(`@keyframes ${name}`);
        }
      } else if (rule.type === CSSRule.STYLE_RULE) {
        const sel = (rule as CSSStyleRule).selectorText;
        if (sel && sel.includes('scale-circle') && sel.includes('spin-item')) {
          deadSelectors.push(sel);
        }
      }
    });
  });

  return { total, byPrefix, deadSelectors };
}

export default () => {
  const [stats, setStats] = useState<KeyframeStats | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const refreshStats = () => {
    setStats(collectKeyframeStats());
  };

  useEffect(() => {
    const id = setTimeout(refreshStats, 100);
    return () => clearTimeout(id);
  }, []);

  const expectations: Record<string, string> = {
    'soui-checkbox-': '合并前 12 → 合并后 1',
    'soui-radio-': '合并前 12 → 合并后 1',
    'soui-datePicker-': '合并前 12 → 合并后 1',
    'soui-tooltip-': '合并前 13 → 合并后 5',
    'soui-popover-': '保留 13（含角落定位）',
    'soui-carousel-': '合并前 12 → 合并后 10',
    'soui-spin-': '减少 1（移除 keyframesScale）',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
          1. <strong>复现现象（合并前）</strong>：<code>Checkbox</code> / <code>Radio</code> /{' '}
          <code>DatePicker</code> / <code>Carousel</code> 各自注册了全量 <strong>12 组</strong>{' '}
          <code>@keyframes</code>，<code>Tooltip</code> 注册了 <strong>13 组</strong>（含仅供{' '}
          <code>Popover</code> 使用的 8 组角落动画），<code>Spin</code> 多出未使用的{' '}
          <code>keyframesScale</code> 及 <code>.soui-spin-scale-circle .soui-spin-item</code> 规则。
        </div>
        <div>
          2. <strong>期望现象（PR 1879 后）</strong>：各组件仅注册自身用到的关键帧，
          <code>keyframesScale</code> 与无效 <code>scale-circle item</code> 选择器消失，所有组件交互、弹出动画及{' '}
          <code>Spin</code> 切换效果保持正常。
        </div>
        <div>
          3. <strong>操作路径</strong>：查看下方 CSS <code>@keyframes</code> 统计表，并悬停/点击{' '}
          <code>Tooltip</code>、<code>Popover</code>、<code>Checkbox</code>、<code>Radio</code>、
          <code>DatePicker</code>、<code>Carousel</code> 与两种 <code>Spin</code> 确认动画与视觉一致。
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button type='primary' onClick={refreshStats}>
          重新扫描页面 @keyframes
        </Button>
        {stats && (
          <span style={{ fontSize: 13 }}>
            上述 7 个组件合计 <code>@keyframes</code> 数量：
            <strong style={{ color: stats.total > 45 ? '#d93025' : '#0e8a16' }}>
              {stats.total}
            </strong>
            （预期：合并前约 80+，PR 1879 后约 40 左右）
          </span>
        )}
      </div>

      {stats && (
        <div
          style={{
            border: '1px solid #e6e8ec',
            borderRadius: 6,
            padding: 12,
            fontSize: 13,
            overflowX: 'auto',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid #e6e8ec' }}>
                <th style={{ padding: '6px 8px' }}>样式前缀</th>
                <th style={{ padding: '6px 8px' }}>当前数量</th>
                <th style={{ padding: '6px 8px' }}>预期变化</th>
              </tr>
            </thead>
            <tbody>
              {TARGET_PREFIXES.map((p) => (
                <tr key={p} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '6px 8px' }}>
                    <code>{p}</code>
                  </td>
                  <td style={{ padding: '6px 8px', fontWeight: 600 }}>{stats.byPrefix[p]}</td>
                  <td style={{ padding: '6px 8px', color: '#555' }}>{expectations[p]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 10 }}>
            <strong>无效 Spin 规则检测：</strong>
            {stats.deadSelectors.length === 0 ? (
              <span style={{ color: '#0e8a16' }}> 未检测到 keyframesScale / scale-circle item 规则</span>
            ) : (
              <span style={{ color: '#d93025' }}>
                检测到 {stats.deadSelectors.length} 条：{stats.deadSelectors.slice(0, 3).join(' , ')}
              </span>
            )}
          </div>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 12,
        }}
      >
        <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>Checkbox / Radio</div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <Checkbox>选项</Checkbox>
            <Radio>单选</Radio>
          </div>
        </div>

        <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>DatePicker</div>
          <DatePicker placeholder='选择日期' />
        </div>

        <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>Tooltip（4 方向 + 主题色）</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Tooltip tip='顶部提示' position='top'>
              <Button size='small'>Top</Button>
            </Tooltip>
            <Tooltip tip='左侧提示' position='left' type='danger'>
              <Button size='small'>Left</Button>
            </Tooltip>
            <Tooltip tip='右侧提示' position='right' type='primary'>
              <Button size='small'>Right</Button>
            </Tooltip>
          </div>
        </div>

        <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>Popover（角落定位 + error）</div>
          <Popover
            position='right-top'
            type='error'
            visible={popoverOpen}
            onVisibleChange={setPopoverOpen}
            trigger='click'
          >
            <div style={{ padding: '6px 10px' }}>right-top 错误气泡</div>
          </Popover>
          <Button size='small' onClick={() => setPopoverOpen((v) => !v)}>
            点击切换 Popover
          </Button>
        </div>

        <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>Spin（fading-circle / scale-circle）</div>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <Spin ignoreConfig name='fading-circle' size={32} />
            <Spin ignoreConfig name='scale-circle' size={32} />
          </div>
        </div>

        <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 12 }}>
          <div style={{ fontSize: 12, color: '#666', marginBottom: 8 }}>Carousel</div>
          <Carousel style={{ height: 60, background: '#197afa', color: '#fff' }} indicatorType='number'>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>1</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>2</div>
          </Carousel>
        </div>
      </div>
    </div>
  );
};
