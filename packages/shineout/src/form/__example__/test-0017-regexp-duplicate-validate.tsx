/**
 * cn - 【PR 1875 复现】Form 正则校验成功后重复执行后续校验
 *    -- 【背景】输入框配置了 10 条连续正则规则 + 1 条后续自定义校验函数（如异步接口查重）。每条正则成功时旧代码都会调用两次 callback(true)，触发次数按 2 的 N 次方爆炸。
 *    -- 【操作路径】直接点击「提交校验」（默认值已为 A12，满足全部 10 条正则），也可通过顶部按钮切换 3 / 6 / 10 / 12 条正则对比效果与耗时。
 *    -- 【复现现象】
 *       - 3 条正则 → 后续校验执行 8 次
 *       - 6 条正则 → 后续校验执行 64 次
 *       - 10 条正则 → 后续校验执行 1,024 次（耗时明显上升）
 *       - 12 条正则 → 后续校验执行 4,096 次（严重卡顿）
 *    -- 【期望结果】无论前面有多少条正则匹配成功，每次点击提交后，后续校验函数都只执行 1 次，耗时接近 0ms。
 *    -- 【对照验证】把输入框改成 B12（第 1 条正则即失败）后点提交，后续校验应执行 0 次。
 * en - [PR 1875 Repro] Form regExp rule calls the next validator 2^N times on match
 *    -- Field has N consecutive regExp rules (3 / 6 / 10 / 12) followed by a custom validator.
 *    -- Bug: each matching regExp invokes callback(true) twice, so N regExps call the next validator 2^N times and increase latency.
 *    -- Expected: next validator runs exactly 1 time per validation regardless of N, and 0 times when any regExp fails.
 */
import React, { useMemo, useRef, useState } from 'react';
import { Button, Form, Input, Rule } from 'shineout';

const PRESET_COUNTS = [3, 6, 10, 12];

const App: React.FC = () => {
  const [regCount, setRegCount] = useState(10);
  const countRef = useRef(0);
  const startTimeRef = useRef(0);
  const [result, setResult] = useState({ count: 0, elapsed: '-', lastValue: '-', status: '尚未校验' });

  const rules = useMemo(() => {
    const r = Rule();
    const regRules = Array.from({ length: regCount }, (_, index) => {
      if (index === 0) return r.regExp(/^A/g, '必须以 A 开头');
      if (index === 1) return { regExp: '1', message: '必须包含数字 1' };
      if (index === 2) return { regExp: /2$/, message: '必须以 2 结尾' };
      if (index % 2 === 1) return r.regExp(/^[A-Z0-9]+$/g, `第 ${index + 1} 条：仅允许大写字母和数字`);
      return { regExp: `A.*2`, message: `第 ${index + 1} 条：需包含 A...2` };
    });

    return [
      ...regRules,
      (value: string, _formData: any, callback: (res: true | Error) => void) => {
        countRef.current += 1;
        // 避免在回调里高频 setState，等提交完成或失败后再统一展示真实耗时与次数
        const elapsed = (performance.now() - startTimeRef.current).toFixed(2);
        if (countRef.current === 1) {
          queueMicrotask(() => {
            // 仅作兜底更新，主要数据在 onSubmit / onError 中刷新
            setResult((prev) =>
              prev.count === countRef.current
                ? prev
                : { ...prev, count: countRef.current, lastValue: value, elapsed: `${elapsed} ms` },
            );
          });
        }
        callback(true);
      },
    ];
  }, [regCount]);

  const expectedBugCount = 2 ** regCount;

  const beginMeasure = () => {
    countRef.current = 0;
    startTimeRef.current = performance.now();
  };

  const finishMeasure = (status: string) => {
    const elapsed = (performance.now() - startTimeRef.current).toFixed(2);
    setResult({
      count: countRef.current,
      elapsed: `${elapsed} ms`,
      lastValue: status === '校验通过' ? '已通过全部正则' : '校验未通过',
      status,
    });
  };

  const reset = () => {
    countRef.current = 0;
    setResult({ count: 0, elapsed: '-', lastValue: '-', status: '已清零，请点击提交校验' });
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#666' }}>连续正则规则数 N：</span>
        {PRESET_COUNTS.map((n) => (
          <Button
            key={n}
            size='small'
            type={regCount === n ? 'primary' : 'default'}
            onClick={() => {
              setRegCount(n);
              reset();
            }}
          >
            N = {n}（bug 理论 {2 ** n} 次）
          </Button>
        ))}
      </div>

      <div
        style={{
          marginBottom: 12,
          padding: 10,
          background: '#f5f7fa',
          fontFamily: 'monospace',
          fontSize: 12,
          lineHeight: 1.9,
        }}
      >
        <div>
          后续校验函数执行次数：
          <strong style={{ color: result.count > 1 ? '#d93025' : '#188038', fontSize: 15 }}>
            {result.count.toLocaleString()}
          </strong>
          {'  '}（修复前理论值 2^{regCount} = <strong>{expectedBugCount.toLocaleString()}</strong> 次，期望 <strong>1</strong> 次）
        </div>
        <div>
          本次校验总耗时：
          <strong style={{ color: result.count > 1 ? '#d93025' : '#188038', fontSize: 14 }}>
            {result.elapsed}
          </strong>
        </div>
        <div>状态：{result.status}</div>
      </div>

      <Form
        key={regCount}
        value={{ code: 'A12' }}
        onSubmit={() => finishMeasure('校验通过')}
        onError={() => finishMeasure('校验失败')}
        style={{ maxWidth: 460 }}
      >
        <Form.Item label='编码' required>
          <Input name='code' rules={rules} placeholder='默认 A12 匹配全部正则' />
        </Form.Item>
        <Form.Item label=' '>
          <Button type='primary' htmlType='submit' onClick={beginMeasure}>
            提交校验（N={regCount}）
          </Button>
          <Button style={{ marginLeft: 8 }} onClick={reset}>
            清零计数
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
};

export default App;
