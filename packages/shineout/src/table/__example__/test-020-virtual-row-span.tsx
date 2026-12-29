/**
 * cn - 【PR 1873 复现】虚拟表格交错合并时吸附内容提前切换与大数据量 rowSpan 开销
 *    -- 【背景】虚拟表格两列存在交错 rowSpan：第一列合并 0-2 与 5-6 行，第二列（rowSpanSticky）合并 2-5 行（B2~B5），行高 40px、视口高 200px。
 *    -- 【操作路径1】在「场景 1：交错合并吸附切换」中，依次点击按钮将 scrollTop 设为 199 → 200 → 201 → 239 → 240，观察第二列顶部吸附文字。
 *    -- 【复现现象1】scrollTop 从 199 滚到 200 / 201 时，第二列顶部文字提前由 B2 误变为 B3（回滚到 199 又变回 B2），此时 B2 所在合并组末行（行 5）仍在视口内。
 *    -- 【期望结果1】scrollTop 在 199、200、201、239px 时第二列顶部都应保持显示 B2；240px 时第一列保留下一组的 A5。
 *    -- 【操作路径2】切换到「场景 2：1,000 行长合并组比较次数」，观察下方 rowSpan 实际调用次数。
 *    -- 【复现现象2】1,000 行连续合并为一组时，初次构建索引会调用约 499,500 次 rowSpan（实际仅 999 对相邻行）。
 *    -- 【期望结果2】初次构建索引每对相邻行仅比较 1 次，总调用次数降至约 1,000 量级。
 * en - [PR 1873 Repro] Virtual Table interleaved rowSpan sticky prematurely switches and O(n^2) comparisons
 *    -- Scene 1: interleaved rowSpan columns; scrolling scrollTop from 199 to 200/201/239 prematurely switches column 2 sticky text from B2 to B3.
 *    -- Expected 1: column 2 stays B2 at 199, 200, 201, and 239px; at 240px column 1 shows A5.
 *    -- Scene 2: 1,000-row merged group invokes rowSpan ~499,500 times instead of ~1,000.
 */
import React, { useMemo, useRef, useState } from 'react';
import { Button, Table, TYPE } from 'shineout';

interface RowData {
  id: number;
}

const interleavedData: RowData[] = Array.from({ length: 48 }, (_, id) => ({ id }));
const largeData: RowData[] = Array.from({ length: 1000 }, (_, id) => ({ id }));

const InterleavedScene: React.FC = () => {
  const tableRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [col2TopText, setCol2TopText] = useState('-');

  const columns: TYPE.Table.ColumnItem<RowData>[] = useMemo(
    () => [
      {
        render: (row) => `A${row.id}`,
        rowSpan: (a) => [0, 1, 5].includes(a.id),
        width: 120,
      },
      {
        render: (row) => `B${row.id}`,
        rowSpanSticky: true,
        rowSpan: (a) => [2, 3, 4].includes(a.id),
        width: 120,
      },
      {
        title: 'ID',
        render: 'id',
        width: 100,
      },
    ],
    [],
  );

  const jumpTo = (top: number) => {
    const scroller = tableRef.current?.querySelector<HTMLElement>('[data-soui-role="scroll"]');
    if (!scroller) return;
    scroller.scrollTop = top;
    scroller.dispatchEvent(new Event('scroll'));
    requestAnimationFrame(() => {
      setScrollTop(scroller.scrollTop);
      const rows = Array.from(tableRef.current?.querySelectorAll('tbody tr') || []);
      const bCells = rows
        .map((tr) => tr.querySelectorAll('td')[1]?.textContent?.trim())
        .filter((t) => t && t.startsWith('B'));
      setCol2TopText(bCells[0] || '-');
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {[0, 199, 200, 201, 239, 240].map((top) => (
          <Button key={top} size='small' onClick={() => jumpTo(top)}>
            scrollTop = {top}
          </Button>
        ))}
      </div>
      <div
        style={{
          marginBottom: 12,
          padding: 8,
          background: '#f5f7fa',
          fontFamily: 'monospace',
          fontSize: 12,
          lineHeight: 1.8,
        }}
      >
        <div>当前 scrollTop: {scrollTop}px | 第二列可见首个 B 单元格: {col2TopText}</div>
        <div>期望: 199 / 200 / 201 / 239px 均显示 B2（修复前 200 / 201 会误变为 B3）</div>
      </div>
      <div ref={tableRef}>
        <Table
          keygen='id'
          virtual
          hideHeader
          height={200}
          strictRowHeight={40}
          rowsInView={12}
          bordered
          data={interleavedData}
          columns={columns}
        />
      </div>
    </div>
  );
};

const LargeSpanScene: React.FC = () => {
  const countRef = useRef(0);
  const [mountKey, setMountKey] = useState(0);
  const [displayCount, setDisplayCount] = useState(0);

  const columns: TYPE.Table.ColumnItem<RowData>[] = useMemo(
    () => [
      {
        title: 'Merged',
        render: 'id',
        width: 160,
        rowSpan: (a, b) => {
          countRef.current += 1;
          return a.id + 1 === b.id;
        },
      },
      {
        title: 'ID',
        render: 'id',
        width: 120,
      },
    ],
    [mountKey],
  );

  const remount = () => {
    countRef.current = 0;
    setMountKey((k) => k + 1);
    setTimeout(() => setDisplayCount(countRef.current), 50);
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'center' }}>
        <Button size='small' onClick={remount}>
          重新挂载并统计 rowSpan 调用次数
        </Button>
        <span style={{ fontFamily: 'monospace', fontSize: 12 }}>
          rowSpan 调用次数: <strong>{displayCount || countRef.current}</strong>
          （修复前约 499,511 次，修复后约 1,010 次）
        </span>
      </div>
      <Table
        key={mountKey}
        keygen='id'
        virtual
        height={200}
        strictRowHeight={40}
        rowsInView={12}
        bordered
        data={largeData}
        columns={columns}
      />
    </div>
  );
};

const App: React.FC = () => {
  const [scene, setScene] = useState<'interleaved' | 'large'>('interleaved');

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <Button
          size='small'
          type={scene === 'interleaved' ? 'primary' : 'default'}
          onClick={() => setScene('interleaved')}
        >
          场景 1：交错合并吸附切换
        </Button>
        <Button
          size='small'
          type={scene === 'large' ? 'primary' : 'default'}
          onClick={() => setScene('large')}
        >
          场景 2：1,000 行长合并组比较次数
        </Button>
      </div>
      {scene === 'interleaved' ? <InterleavedScene /> : <LargeSpanScene />}
    </div>
  );
};

export default App;
