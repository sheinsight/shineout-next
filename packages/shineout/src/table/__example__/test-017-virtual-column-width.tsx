/**
 * cn - 【PR 1860 复现】虚拟列按实测宽度定位与切换总宽
 *    -- 【背景】父容器固定 300px 宽，20 列每列声明 width=100（声明总宽 2000px），表格 width 初始设为 4000px（实际每列被浏览器分配为 200px）。
 *    -- 【操作路径1】默认进入后点「scrollLeft → 1200」，观察表头 / 表体渲染的列号。
 *    -- 【复现现象1】表格实际每列宽 200px，scrollLeft=1200 处应在 Col6、Col7；但原版按声明值 100px 计算，误渲染 Col12–Col14，导致当前视口留白。
 *    -- 【操作路径2】点击「切换表格总宽（当前 4000px）」切到 2000px，再观察 scrollWidth 和当前渲染列号。
 *    -- 【复现现象2】原版保留了旧的 200px 实测列宽撑住表格，scrollWidth 仍为 4000px，未收缩回 2000px，显示列也未切到 Col12–Col14。
 *    -- 【期望结果】4000px 总宽、scrollLeft=1200 时应显示 Col6、Col7；切到 2000px 后 scrollWidth 收缩为 2000px 且显示 Col12–Col14；切回 4000px 后恢复为 Col6、Col7。
 * en - [PR 1860 Repro] VirtualColumn measured widths and Table total width change
 *    -- Container fixed at 300px, 20 columns with declared width 100px, Table width toggles between 4000px and 2000px while scrollLeft stays at 1200px.
 *    -- Bug: at 4000px renders Col12-Col14 (blank viewport); switching to 2000px keeps scrollWidth at 4000px.
 *    -- Expected: 4000px renders Col6-Col7, 2000px shrinks scrollWidth to 2000px and renders Col12-Col14.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Button, Switch, Table, TYPE } from 'shineout';

interface RowData {
  id: number;
}

const data: RowData[] = Array.from({ length: 100 }, (_, id) => ({ id }));
const columns: TYPE.Table.ColumnItem<RowData>[] = Array.from({ length: 20 }, (_, i) => ({
  key: i,
  title: `Col${i}`,
  width: 100,
  render: () => `C${i}`,
}));

const App: React.FC = () => {
  const [tableWidth, setTableWidth] = useState(4000);
  const [virtual, setVirtual] = useState(true);
  const [info, setInfo] = useState({
    scrollLeft: 0,
    scrollWidth: 0,
    clientWidth: 0,
    ths: '',
    tds: '',
  });
  const boxRef = useRef<HTMLDivElement>(null);

  const measure = () => {
    const root = boxRef.current;
    if (!root) return;
    const scroller =
      root.querySelector<HTMLElement>('[data-soui-role="scroll"]') ||
      root.querySelector('table')?.parentElement;
    const ths = Array.from(root.querySelectorAll('thead th'))
      .map((el) => el.textContent?.trim())
      .filter(Boolean);
    const tds = Array.from(root.querySelectorAll('tbody tr:first-child td'))
      .map((el) => el.textContent?.trim())
      .filter(Boolean);
    setInfo({
      scrollLeft: Math.round(scroller?.scrollLeft ?? 0),
      scrollWidth: Math.round(scroller?.scrollWidth ?? 0),
      clientWidth: Math.round(scroller?.clientWidth ?? 0),
      ths: ths.join(', '),
      tds: tds.join(', '),
    });
  };

  useEffect(() => {
    const id = window.setTimeout(measure, 120);
    return () => window.clearTimeout(id);
  }, [tableWidth, virtual]);

  const scrollTo = (left: number) => {
    const root = boxRef.current;
    if (!root) return;
    const scroller =
      root.querySelector<HTMLElement>('[data-soui-role="scroll"]') ||
      root.querySelector('table')?.parentElement;
    if (!scroller) return;
    scroller.scrollLeft = left;
    window.setTimeout(measure, 120);
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10, alignItems: 'center' }}>
        <Button type='primary' onClick={() => scrollTo(1200)}>
          scrollLeft → 1200
        </Button>
        <Button onClick={() => setTableWidth((w) => (w === 4000 ? 2000 : 4000))}>
          切换表格总宽（当前 {tableWidth}px）
        </Button>
        <Button onClick={() => scrollTo(0)}>scrollLeft → 0</Button>
        <Button onClick={measure}>重新测量</Button>
        <span>
          virtual(行虚拟化): <Switch value={virtual} onChange={setVirtual} />
        </span>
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
          tableWidth: {tableWidth}px | scrollWidth: {info.scrollWidth}px | clientWidth:{' '}
          {info.clientWidth}px | scrollLeft: {info.scrollLeft}px
        </div>
        <div>thead: {info.ths || '(空/空白)'}</div>
        <div>tbody(首行): {info.tds || '(空/空白)'}</div>
      </div>

      <div ref={boxRef} style={{ width: 300, border: '1px dashed #999' }}>
        <Table
          key={String(virtual)}
          virtual={virtual}
          keygen='id'
          width={tableWidth}
          height={300}
          virtualColumn={{ overscan: 0 }}
          columns={columns}
          data={data}
          bordered
          onScroll={measure}
        />
      </div>
    </div>
  );
};

export default App;
