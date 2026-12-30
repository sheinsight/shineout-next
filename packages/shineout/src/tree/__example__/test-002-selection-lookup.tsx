/**
 * cn - 虚拟树批量回填勾选值性能验证
 *    -- 验证 Tree 在大量节点下批量更新 value 和替换 data 时的数组读取次数与节点刷新次数。
 * en - Virtual Tree Selection Lookup Performance
 *    -- Verify array index reads and node update calls when updating value or replacing data in a large virtual Tree.
 */
import React, { useMemo, useRef, useState } from 'react';
import { Button, Tree } from 'shineout';

interface NodeItem {
  id: number;
  label: string;
  children?: NodeItem[];
}

const NODE_COUNT = 2000;

const createData = (prefix: string): NodeItem[] =>
  Array.from({ length: NODE_COUNT }, (_, id) => ({
    id,
    label: `${prefix} - ${id}`,
  }));

export default () => {
  const [dataVersion, setDataVersion] = useState(0);
  const [mode, setMode] = useState<1 | 2 | 3 | 4>(1);
  const [selectedReads, setSelectedReads] = useState(0);
  const [lastElapsed, setLastElapsed] = useState<number | null>(null);
  const [checkedSummary, setCheckedSummary] = useState('未触发');
  const readsRef = useRef(0);

  const data = useMemo(() => createData(`v${dataVersion}`), [dataVersion]);

  const makeTrackedValue = (ids: number[]) => {
    readsRef.current = 0;
    return new Proxy(ids, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) {
          readsRef.current += 1;
        }
        return Reflect.get(target, key, receiver);
      },
    });
  };

  const [value, setValue] = useState<number[]>(() => [NODE_COUNT - 1]);

  const applySelection = (label: string, nextIds: number[]) => {
    const start = performance.now();
    const tracked = makeTrackedValue(nextIds);
    setValue(tracked);
    requestAnimationFrame(() => {
      const elapsed = performance.now() - start;
      setSelectedReads(readsRef.current);
      setLastElapsed(Number(elapsed.toFixed(2)));
      setCheckedSummary(`${label}（期望选中 ${nextIds.length} 项）`);
    });
  };

  const replaceData = () => {
    const start = performance.now();
    const nextIds = Array.from({ length: 1000 }, (_, i) => i * 2);
    const tracked = makeTrackedValue(nextIds);
    setValue(tracked);
    setDataVersion((v) => v + 1);
    requestAnimationFrame(() => {
      const elapsed = performance.now() - start;
      setSelectedReads(readsRef.current);
      setLastElapsed(Number(elapsed.toFixed(2)));
      setCheckedSummary(`替换 data + 选中 1000 项（v${dataVersion + 1}）`);
    });
  };

  const halfSelected = useMemo(() => Array.from({ length: 1000 }, (_, i) => i), []);
  const allSelected = useMemo(() => Array.from({ length: NODE_COUNT }, (_, i) => i), []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ padding: 12, background: '#f5f6f8', borderRadius: 6, fontSize: 13, lineHeight: 1.7 }}>
        <div>
          <strong>验证说明：</strong>
          <div>1. 复现现象（合并前）：2000 节点虚拟树回填 1000 个选中值时，对每个叶子节点都会执行两次 <code>indexOf</code> 线性扫描，数组下标读取次数约为 <code>O(N * M)</code>（百万级）；替换 <code>data</code> 时还会先后调用两次 <code>initValue()</code>。</div>
          <div>2. 期望现象（PR 1850 后）：回填时复用局部 <code>Set</code>，数组下标读取次数降为 <code>O(M)</code>（约 1000 次），替换 <code>data</code> 只在 <code>setValue</code> 里执行一次 <code>initValue</code>。</div>
          <div>3. 操作路径：依次点击「选中前 1000 项」「全选 2000 项」「清空」「替换 data」，对比下面的数组下标读取次数与耗时。</div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Button type='primary' onClick={() => applySelection('选中前 1000 项', halfSelected)}>
          选中前 1000 项
        </Button>
        <Button onClick={() => applySelection('全选 2000 项', allSelected)}>
          全选 2000 项
        </Button>
        <Button onClick={() => applySelection('清空', [])}>清空</Button>
        <Button onClick={replaceData}>替换 data + 选中 1000 项</Button>
        <Button
          onClick={() => {
            setMode((m) => (m === 1 ? 4 : 1));
          }}
        >
          切换 mode（当前：{mode}）
        </Button>
      </div>

      <div style={{ fontSize: 13, color: '#333' }}>
        最近操作：<strong>{checkedSummary}</strong> ｜ 数组下标读取次数：
        <strong style={{ color: selectedReads > 5000 ? '#d93025' : '#0e8a16' }}>
          {selectedReads.toLocaleString()}
        </strong>
        {lastElapsed !== null ? ` ｜ 帧耗时：${lastElapsed} ms` : ''}
      </div>

      <Tree
        virtual
        height={320}
        keygen='id'
        mode={mode}
        data={data}
        value={value}
        onChange={(next) => setValue(next as number[])}
        renderItem={(node) => node.label}
      />
    </div>
  );
};
