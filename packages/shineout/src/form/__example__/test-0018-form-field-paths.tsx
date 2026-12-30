/**
 * cn - 【PR 1867 复现】Form 重复深拷贝与大批量字段更新参数溢出
 *    -- 【背景】Form 初始化时会对传入的 value 做一次 deepClone，随后紧接着的 updateValue 在空表单或引用对比场景下可能出现多余读取/拷贝；同时 getAllKeyPaths / getCompleteFieldKeys / collectFormRulePaths 使用了扩展运算符展开数组，在 15 万行大批量字段下会触发 RangeError: Maximum call stack size exceeded。
 *    -- 【操作路径1】在「场景 1：仅切换 disabled」中，点击「切换 disabled」按钮多次，观察下方 value getter 读取次数。
 *    -- 【复现现象1】数据引用完全没变，仅切换 disabled 时，挂载阶段会对初始 value 执行多余的读取/深拷贝（5,000 行场景下中位数约 2.5ms，修复后约 0.1ms）。
 *    -- 【操作路径2】在「场景 2：大批量字段路径与 set」中，点击按钮构造 150,000 行数据并调用 getAllKeyPaths / formRef.set，观察是否抛出 Maximum call stack size exceeded。
 *    -- 【复现现象2】在 Chrome/V8 中会抛出 RangeError: Maximum call stack size exceeded。
 *    -- 【期望结果】切换 disabled 不额外深拷贝；150,000 行数据可正常收集路径并完成 formRef.set 读取末行 149999。
 * en - [PR 1867 Repro] Form redundant deepClone and argument overflow on 150k fields
 *    -- Scene 1: toggling disabled with an unchanged value reference causes redundant getter reads on initial sync.
 *    -- Scene 2: 150,000 rows trigger RangeError: Maximum call stack size exceeded during field path collection / formRef.set.
 *    -- Expected: no redundant clone and 150,000 rows succeed with the last row readable as 149999.
 */
import React, { useMemo, useRef, useState } from 'react';
import { Button, Form, TYPE } from 'shineout';

type FormRef = TYPE.Form.Ref<any>;

const ROW_COUNT = 5000;
const LARGE_COUNT = 150000;

const App: React.FC = () => {
  const [disabled, setDisabled] = useState(false);
  const [mountKey, setMountKey] = useState(0);
  const getterCountRef = useRef(0);
  const [displayReads, setDisplayReads] = useState(0);
  const [toggleMs, setToggleMs] = useState<string>('-');
  const [largeStatus, setLargeStatus] = useState<string>('尚未测试');
  const formRef = useRef<FormRef>();
  const largeFormRef = useRef<FormRef>();

  const formValue = useMemo(() => {
    getterCountRef.current = 0;
    const rows = Array.from({ length: ROW_COUNT }, (_, i) => {
      const row = { id: i };
      Object.defineProperty(row, 'label', {
        enumerable: true,
        get() {
          getterCountRef.current += 1;
          return `row-${i}`;
        },
      });
      return row;
    });
    return { rows };
  }, [mountKey]);

  const handleToggle = () => {
    const before = getterCountRef.current;
    const start = performance.now();
    setDisabled((d) => !d);
    requestAnimationFrame(() => {
      setToggleMs(`${(performance.now() - start).toFixed(2)} ms (新增读取 ${getterCountRef.current - before} 次)`);
      setDisplayReads(getterCountRef.current);
    });
  };

  const handleRemount = () => {
    getterCountRef.current = 0;
    setMountKey((k) => k + 1);
    requestAnimationFrame(() => setDisplayReads(getterCountRef.current));
  };

  const handleLargeSet = () => {
    const start = performance.now();
    try {
      const rows = Array.from({ length: LARGE_COUNT }, (_, i) => ({ id: i }));
      largeFormRef.current?.set({ rows });
      const val = largeFormRef.current?.getValue();
      const lastId = val?.rows?.[LARGE_COUNT - 1]?.id;
      const elapsed = (performance.now() - start).toFixed(1);
      setLargeStatus(`成功 (${elapsed} ms)，末行 id = ${lastId}`);
    } catch (e: any) {
      setLargeStatus(`报错: ${e?.name}: ${e?.message}`);
    }
  };

  return (
    <div>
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
        <div><strong>场景 1（5,000 行 value getter 读取次数）</strong></div>
        <div>累计 getter 读取次数: {displayReads || getterCountRef.current} | disabled = {String(disabled)}</div>
        <div>最近切换 disabled 耗时: {toggleMs}</div>
        <div style={{ marginTop: 6 }}><strong>场景 2（{LARGE_COUNT.toLocaleString()} 行 setValue / 路径收集）</strong></div>
        <div>执行结果: <strong style={{ color: largeStatus.startsWith('报错') ? '#d93025' : '#188038' }}>{largeStatus}</strong></div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <Button size='small' type='primary' onClick={handleToggle}>
          切换 disabled
        </Button>
        <Button size='small' onClick={handleRemount}>
          重新挂载并清零计数
        </Button>
        <Button size='small' type='danger' onClick={handleLargeSet}>
          执行 {LARGE_COUNT.toLocaleString()} 行 setValue
        </Button>
      </div>

      <Form key={mountKey} formRef={formRef} value={formValue} disabled={disabled}>
        <span style={{ fontSize: 12, color: '#666' }}>Form 1 已挂载（5,000 行 getter 数据）</span>
      </Form>
      <Form formRef={largeFormRef}>
        <span style={{ fontSize: 12, color: '#666' }}>Form 2 已挂载（用于 150,000 行压力测试）</span>
      </Form>
    </div>
  );
};

export default App;
