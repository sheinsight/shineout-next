/**
 * cn - [PR 1877 复现] 圆点模式重复触发点击与样式重复读取
 *    -- 复现 Steps 圆点模式点击标题或描述时触发两次 onClick 和 onChange，以及三个变体重复调用样式 Hook 的现象。
 * en - [PR 1877 Repro] Dot Step Duplicate Click and Style Reads
 *    -- Reproduce duplicate onClick/onChange callbacks when clicking title or description in dot mode, and repeated jssStyle.steps() calls.
 */
import React, { useMemo, useRef, useState } from 'react';
import { Button, Steps } from 'shineout';
import { Steps as BaseSteps, Step as BaseStep } from '@sheinx/base';
import { useStepsStyle } from '@sheinx/shineout-style';

type StepVariant = 'default' | 'dot' | 'arrow';

const EventPanel = ({ logs }: { logs: string[] }) => (
  <div
    style={{
      padding: 10,
      background: '#fafafa',
      border: '1px solid #e6e8ec',
      borderRadius: 6,
      fontSize: 12,
      minHeight: 72,
      maxHeight: 160,
      overflow: 'auto',
    }}
  >
    <div style={{ fontWeight: 600, marginBottom: 4 }}>事件日志（共 {logs.length} 条）：</div>
    {logs.length === 0 ? (
      <span style={{ color: '#888' }}>暂无事件，请点击上方任意步骤的标题、描述或图标</span>
    ) : (
      logs.map((line, i) => (
        <div key={i} style={{ fontFamily: 'monospace', lineHeight: 1.6 }}>
          {line}
        </div>
      ))
    )}
  </div>
);

export default () => {
  const [type, setType] = useState<StepVariant>('dot');
  const [current, setCurrent] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [renderTick, setRenderTick] = useState(0);
  const styleCallsRef = useRef(0);

  const trackedStyle = useMemo(
    () => ({
      steps: () => {
        styleCallsRef.current += 1;
        return useStepsStyle();
      },
    }),
    [],
  );

  // 每次渲染前清零计数，统计当前 2 个步骤 + 1 个容器的调用次数
  styleCallsRef.current = 0;

  const pushLog = (msg: string) => {
    setLogs((prev) => [`${prev.length + 1}. ${msg}`, ...prev].slice(0, 20));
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
          1. <strong>复现现象（合并前）</strong>：切换到 <code>dot</code> 模式后，点击步骤的<strong>标题或描述</strong>，因为外层和内容区都绑定了 <code>onClick</code>，一次点击会触发<strong>两次 onClick 和两次 onChange</strong>（共 4 条日志）。同时下方 2 步 BaseSteps 单次渲染会调用 <code>jssStyle.steps()</code> <strong>5 次</strong>。
        </div>
        <div>
          2. <strong>期望现象（PR 1877 后）</strong>：<code>dot</code> / <code>default</code> / <code>arrow</code> 点击标题、描述、图标均只触发<strong>一次 onClick 和一次 onChange</strong>（共 2 条日志）；禁用步骤不触发回调；2 步 BaseSteps 样式读取次数降为 <strong>3 次</strong>。
        </div>
        <div>
          3. <strong>操作路径</strong>：在 <code>dot</code> 模式下点击「第二步」的标题或描述，观察事件日志条数。
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {(['dot', 'default', 'arrow'] as StepVariant[]).map((v) => (
          <Button key={v} type={type === v ? 'primary' : 'default'} onClick={() => setType(v)}>
            type={v}
          </Button>
        ))}
        <Button onClick={() => setRenderTick((t) => t + 1)}>
          触发重渲染（第 {renderTick} 次）
        </Button>
        <Button onClick={() => setLogs([])}>清空日志</Button>
      </div>

      <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 16 }}>
        <Steps
          type={type}
          current={current}
          onChange={(index) => {
            setCurrent(index);
            pushLog(`[${type}] onChange(index=${index})`);
          }}
        >
          <Steps.Step
            title='第一步'
            description='点击标题或描述'
            onClick={(e, index) =>
              pushLog(
                `[${type}] onClick(index=${index}, currentTarget=${e.currentTarget.className.split(' ')[0]})`,
              )
            }
          />
          <Steps.Step
            title='第二步'
            description='点击这里复现重复回调'
            onClick={(e, index) =>
              pushLog(
                `[${type}] onClick(index=${index}, currentTarget=${e.currentTarget.className.split(' ')[0]})`,
              )
            }
          />
          <Steps.Step
            title='第三步（禁用）'
            description='不应触发回调'
            disabled
            onClick={(_, index) => pushLog(`[${type}] disabled onClick(index=${index})`)}
          />
        </Steps>
      </div>

      <EventPanel logs={logs} />

      <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 12, fontSize: 13 }}>
        <div style={{ marginBottom: 8 }}>
          下方 2 步 <code>BaseSteps</code> 本次渲染 <code>jssStyle.steps()</code> 调用次数：
          <strong style={{ color: styleCallsRef.current > 3 ? '#d93025' : '#0e8a16' }}>
            {' '}
            {styleCallsRef.current}
          </strong>
          （合并前为 5，PR 1877 后为 3）
        </div>
        <BaseSteps type={type} jssStyle={trackedStyle}>
          <BaseStep title='One' />
          <BaseStep title='Two' />
        </BaseSteps>
      </div>
    </div>
  );
};
