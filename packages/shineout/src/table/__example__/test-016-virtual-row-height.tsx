/**
 * cn - 【PR 1858 复现】虚拟表格切换行高与视口高度
 *    -- 【场景1 操作路径】默认进入场景1（height=300、rowsInView=20、strictRowHeight=50）→ 点「scrollTop → 1250」→ 点「切换行高（当前 50px）」切到 100px → 点「滚到底部」。
 *    -- 【场景1 复现现象】切到 100px 后，首行仍停在 Row25（未按像素位置重算），scrollHeight 仍约 5039px（未翻倍到约 10039px），滚到底最后只能看到 Row49，看不到 Row99。
 *    -- 【场景1 期望结果】切到 100px 后，首行应从 Row12 中间开始，scrollHeight 变为约 10039px，滚到底可完整看到 Row99。
 *    -- 【场景2 操作路径】点「场景2：拉高视口」（height=270、rowsInView=8、strictRowHeight=50）→ 点「切换高度（当前 270px）」拉高至 850px → 观察表格底部 → 再点「滚到底部」。
 *    -- 【场景2 复现现象】拉高到 850px 后，renderedRows 仍只有 8 行，表格底部出现约 400px 空白；滚到底最后只能看到 Row90 左右，看不到 Row99。
 *    -- 【场景2 期望结果】拉高到 850px 后，应自动补足渲染行数（约 17 行）填满视口，底部无留白，滚到底可完整看到 Row99。
 * en - [PR 1858 Repro] Virtual Table rowHeight and viewport height changes
 *    -- Scenario 1: scroll to 1250px, switch strictRowHeight 50 -> 100, then scroll to bottom. Bug: stays at Row25, scrollHeight stays ~5039px, bottom stops at Row49. Expected: starts at Row12, scrollHeight ~10039px, reaches Row99.
 *    -- Scenario 2: switch to viewport mode (height=270, rowsInView=8), resize height to 850px, scroll to bottom. Bug: only 8 rows rendered with blank gap, cannot reach Row99. Expected: fills viewport with ~17 rows, reaches Row99.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Button, Switch, Table, TYPE } from 'shineout';

interface RowData {
  id: number;
  text: string;
}

const data: RowData[] = Array.from({ length: 100 }, (_, id) => ({ id, text: `Row${id}` }));
const columns: TYPE.Table.ColumnItem<RowData>[] = [
  { title: 'ID', render: 'text', width: 160 },
  { title: 'Desc', render: (d) => `第 ${d.id} 行内容`, width: 240 },
];

const App: React.FC = () => {
  const [mode, setMode] = useState<'rowHeight' | 'viewport'>('rowHeight');
  const [strictRowHeight, setStrictRowHeight] = useState(50);
  const [height, setHeight] = useState(300);
  const [rowsInView, setRowsInView] = useState(20);
  const [sticky, setSticky] = useState(false);
  const [hideHeader, setHideHeader] = useState(false);
  const [info, setInfo] = useState({
    scrollTop: 0,
    scrollHeight: 0,
    clientHeight: 0,
    renderedCount: 0,
    firstRow: '',
    lastRow: '',
  });
  const boxRef = useRef<HTMLDivElement>(null);

  const measure = () => {
    const root = boxRef.current;
    if (!root) return;
    const scroller = root.querySelector<HTMLElement>('[data-soui-role="scroll"]');
    const rows = Array.from(root.querySelectorAll('tbody tr'));
    setInfo({
      scrollTop: Math.round(scroller?.scrollTop ?? 0),
      scrollHeight: Math.round(scroller?.scrollHeight ?? 0),
      clientHeight: Math.round(scroller?.clientHeight ?? 0),
      renderedCount: rows.length,
      firstRow: rows[0]?.querySelector('td')?.textContent?.trim() ?? '',
      lastRow: rows[rows.length - 1]?.querySelector('td')?.textContent?.trim() ?? '',
    });
  };

  useEffect(() => {
    const id = window.setTimeout(measure, 160);
    return () => window.clearTimeout(id);
  }, [mode, strictRowHeight, height, rowsInView, sticky, hideHeader]);

  const scrollTo = (top: number) => {
    const scroller = boxRef.current?.querySelector<HTMLElement>('[data-soui-role="scroll"]');
    if (!scroller) return;
    scroller.scrollTop = top;
    window.setTimeout(measure, 120);
  };

  const scrollToBottom = () => {
    const scroller = boxRef.current?.querySelector<HTMLElement>('[data-soui-role="scroll"]');
    if (!scroller) return;
    scroller.scrollTop = scroller.scrollHeight;
    window.setTimeout(measure, 120);
  };

  const switchToRowHeightMode = () => {
    setMode('rowHeight');
    setStrictRowHeight(50);
    setHeight(300);
    setRowsInView(20);
  };

  const switchToViewportMode = () => {
    setMode('viewport');
    setStrictRowHeight(50);
    setHeight(270);
    setRowsInView(8);
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <Button type={mode === 'rowHeight' ? 'primary' : 'secondary'} onClick={switchToRowHeightMode}>
          场景1：切换行高
        </Button>
        <Button type={mode === 'viewport' ? 'primary' : 'secondary'} onClick={switchToViewportMode}>
          场景2：拉高视口
        </Button>
        <Button onClick={() => setStrictRowHeight((v) => (v === 50 ? 100 : 50))}>
          切换行高（当前 {strictRowHeight}px）
        </Button>
        <Button onClick={() => setHeight((v) => (v === 850 ? (mode === 'viewport' ? 270 : 300) : 850))}>
          切换高度（当前 {height}px）
        </Button>
        <Button onClick={() => scrollTo(1250)}>scrollTop → 1250</Button>
        <Button onClick={scrollToBottom}>滚到底部</Button>
        <Button onClick={() => scrollTo(0)}>回到顶部</Button>
        <Button onClick={measure}>重新测量</Button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 10, alignItems: 'center' }}>
        <span>
          sticky: <Switch value={sticky} onChange={setSticky} />
        </span>
        <span>
          hideHeader: <Switch value={hideHeader} onChange={setHideHeader} />
        </span>
        <span>rowsInView: {rowsInView}</span>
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
        <div>
          scrollTop: {info.scrollTop}px | scrollHeight: {info.scrollHeight}px | clientHeight:{' '}
          {info.clientHeight}px
        </div>
        <div>
          renderedRows: {info.renderedCount} | firstRow: {info.firstRow} | lastRow: {info.lastRow}
        </div>
      </div>

      <div ref={boxRef} style={{ border: '1px dashed #999' }}>
        <Table
          key={mode}
          virtual
          keygen='id'
          columns={columns}
          data={data}
          strictRowHeight={strictRowHeight}
          height={height}
          rowsInView={rowsInView}
          sticky={sticky}
          hideHeader={hideHeader}
          bordered
          onScroll={measure}
        />
      </div>
    </div>
  );
};

export default App;
