/**
 * cn - 【PR 1854 复现】虚拟列 + 父容器宽度变化
 *    -- 复现 issue #1853 / PR #1854：保持 columns 和 data 引用不变，只调整父容器宽度
 *    -- 观察：从 300px 切到 900px 时，右侧是否留白；已有横向滚动后缩/扩宽度，表头和表体渲染列是否同步
 *    -- 下方会实时打印当前 DOM 中实际渲染的 thead / tbody 列号、scrollLeft 和 onScroll 触发次数
 * en - [PR 1854 Repro] VirtualColumn container resize
 *    -- Keep columns/data references stable and only resize parent container width
 */
import React, { useEffect, useRef, useState } from 'react';
import { Button, Switch, Table, TYPE } from 'shineout';

interface RowData {
  id: number;
}

const data: RowData[] = Array.from({ length: 100 }, (_, id) => ({ id }));
const columns: TYPE.Table.ColumnItem<RowData>[] = Array.from({ length: 20 }, (_, i) => ({
  key: i,
  title: `Col${i + 1}`,
  width: 100,
  render: () => `C${i + 1}`,
}));

const App: React.FC = () => {
  const [width, setWidth] = useState(300);
  const [virtual, setVirtual] = useState(true);
  const [overscan, setOverscan] = useState<number>(0);
  const [withFixed, setWithFixed] = useState(false);
  const [onScrollCount, setOnScrollCount] = useState(0);
  const [domInfo, setDomInfo] = useState({ ths: '', tds: '', scrollLeft: 0, clientWidth: 0 });
  const boxRef = useRef<HTMLDivElement>(null);

  const activeColumns = React.useMemo(() => {
    if (!withFixed) return columns;
    return columns.map((col, i) => ({
      ...col,
      fixed: i === 0 ? ('left' as const) : i === columns.length - 1 ? ('right' as const) : undefined,
    }));
  }, [withFixed]);

  const measure = () => {
    const root = boxRef.current;
    if (!root) return;
    const ths = Array.from(root.querySelectorAll('thead th'))
      .map((el) => el.textContent?.trim())
      .filter(Boolean);
    const tds = Array.from(root.querySelectorAll('tbody tr:first-child td'))
      .map((el) => el.textContent?.trim())
      .filter(Boolean);
    const scroller =
      root.querySelector<HTMLElement>('[data-soui-role="scroll"]') ||
      root.querySelector('table')?.parentElement;
    setDomInfo({
      ths: `${ths.length} 列: ${ths.join(', ')}`,
      tds: `${tds.length} 列: ${tds.join(', ')}`,
      scrollLeft: scroller?.scrollLeft ?? 0,
      clientWidth: scroller?.clientWidth ?? 0,
    });
  };

  useEffect(() => {
    const id = window.setTimeout(measure, 80);
    return () => window.clearTimeout(id);
  }, [width, virtual, overscan, withFixed]);

  const scrollTo = (left: number) => {
    const root = boxRef.current;
    if (!root) return;
    const scroller =
      root.querySelector<HTMLElement>('[data-soui-role="scroll"]') ||
      root.querySelector('table')?.parentElement;
    if (scroller) {
      scroller.scrollLeft = left;
      window.setTimeout(measure, 80);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center' }}>
        <Button onClick={() => setWidth(300)}>宽度 300</Button>
        <Button onClick={() => setWidth(900)}>宽度 900</Button>
        <Button onClick={() => setWidth(360)}>宽度 360</Button>
        <Button onClick={() => setWidth(1060)}>宽度 1060</Button>
        <Button onClick={() => scrollTo(420)}>scrollLeft → 420</Button>
        <Button onClick={() => scrollTo(0)}>scrollLeft → 0</Button>
        <Button onClick={measure}>重新测量</Button>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 12, alignItems: 'center' }}>
        <span>
          virtual(行虚拟化): <Switch value={virtual} onChange={setVirtual} />
        </span>
        <span>
          fixed(首尾固定列): <Switch value={withFixed} onChange={setWithFixed} />
        </span>
        <span>
          overscan:
          <Button size='small' onClick={() => setOverscan(0)} style={{ marginLeft: 4 }}>
            0
          </Button>
          <Button size='small' onClick={() => setOverscan(2)} style={{ marginLeft: 4 }}>
            2
          </Button>
        </span>
        <span>当前 overscan = {overscan}</span>
        <span>onScroll 次数 = {onScrollCount}</span>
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
          containerWidth: {width}px | scroller.clientWidth: {domInfo.clientWidth}px | scrollLeft:{' '}
          {domInfo.scrollLeft}px
        </div>
        <div>thead: {domInfo.ths}</div>
        <div>tbody(首行): {domInfo.tds}</div>
      </div>
      <div ref={boxRef} style={{ width, transition: 'none', border: '1px dashed #999' }}>
        <Table
          key={`${virtual}-${overscan}-${withFixed}`}
          virtual={virtual}
          keygen='id'
          width={2000}
          height={300}
          strictRowHeight={50}
          virtualColumn={{ overscan }}
          columns={activeColumns}
          data={data}
          bordered
          onScroll={() => setOnScrollCount((c) => c + 1)}
        />
      </div>
    </div>
  );
};

export default App;
