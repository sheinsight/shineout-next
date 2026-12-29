/**
 * cn - 【PR 1863 复现】虚拟表格切换吸顶底部留白与外部滚动末行裁剪
 *    -- 【场景1 操作路径】默认「内部滚动」模式（sticky=true、height=100%、容器高 240px）→ 滚到底部记录 scrollHeight → 点「切换 sticky」变为 false → 再点一次切回 true → 再次滚到底部。
 *    -- 【场景1 复现现象】首次 sticky=true 时滚动内容约 5000px；从 false 切回 true 后，scrollHeight 多出约 39px（约 5039px），最后一行下方出现 39px 留白。
 *    -- 【场景1 期望结果】切回 sticky=true 后，scrollHeight 回到 5000px，末行紧贴底部无多余留白。
 *    -- 【场景2 操作路径】点「场景2：外部滚动容器」，保持 sticky=true，将外部容器滚到最底部（点「滚到底部」）。
 *    -- 【场景2 复现现象】外部滚动容器里表头和表体同处滚动区域，但原版未计入表头高度，滚到底后末行 Row 99 被裁剪掉约 39px（可开启 sticky.top=24 看到裁剪更明显）。
 *    -- 【场景2 期望结果】无论 sticky 是否开启或 sticky.top 为 0/24，滚到底后 Row 99 都完整可见，不被裁剪。
 * en - [PR 1863 Repro] Virtual Table sticky toggle gap and external scroll last row clipping
 *    -- Scenario 1 (internal scroll): toggle sticky true -> false -> true and scroll to bottom. Verify whether extra ~39px blank space appears below last row.
 *    -- Scenario 2 (external scroll): enable virtualScrollContainer with sticky (and sticky.top=24), scroll to bottom. Verify whether Row 99 is clipped.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Button, Switch, Table, TYPE } from 'shineout';

interface RowData {
  id: number;
  name: string;
}

const data: RowData[] = Array.from({ length: 100 }, (_, id) => ({ id, name: `Row ${id}` }));
const columns: TYPE.Table.ColumnItem<RowData>[] = [
  { title: 'Name', render: 'name', width: 800 },
];

const App: React.FC = () => {
  const [mode, setMode] = useState<'internal' | 'external'>('internal');
  const [sticky, setSticky] = useState(true);
  const [stickyTop, setStickyTop] = useState(0);
  const [hideHeader, setHideHeader] = useState(false);
  const [info, setInfo] = useState({
    scrollHeight: 0,
    scrollTop: 0,
    clientHeight: 0,
    outerScrollHeight: 0,
    lastRowBottomGap: 0,
  });
  const internalBoxRef = useRef<HTMLDivElement>(null);
  const externalBoxRef = useRef<HTMLDivElement>(null);

  const measure = () => {
    if (mode === 'internal') {
      const root = internalBoxRef.current;
      const scroller = root?.querySelector<HTMLElement>('[data-soui-role="scroll"]');
      const lastTr = root?.querySelector('tbody tr:last-child');
      const scrollerRect = scroller?.getBoundingClientRect();
      const lastRect = lastTr?.getBoundingClientRect();
      setInfo({
        scrollHeight: Math.round(scroller?.scrollHeight ?? 0),
        scrollTop: Math.round(scroller?.scrollTop ?? 0),
        clientHeight: Math.round(scroller?.clientHeight ?? 0),
        outerScrollHeight: Math.round(
          root?.querySelector<HTMLElement>('[data-soui-role="scroll-container"] + div')?.offsetHeight ?? 0,
        ),
        lastRowBottomGap:
          scrollerRect && lastRect ? Math.round(scrollerRect.bottom - lastRect.bottom) : 0,
      });
    } else {
      const host = externalBoxRef.current;
      const lastTr = host?.querySelector('tbody tr:last-child');
      const hostRect = host?.getBoundingClientRect();
      const lastRect = lastTr?.getBoundingClientRect();
      const virtualWrapper = host?.querySelector<HTMLElement>('div[style*="position: relative"]');
      setInfo({
        scrollHeight: Math.round(host?.scrollHeight ?? 0),
        scrollTop: Math.round(host?.scrollTop ?? 0),
        clientHeight: Math.round(host?.clientHeight ?? 0),
        outerScrollHeight: Math.round(virtualWrapper?.offsetHeight ?? 0),
        lastRowBottomGap:
          hostRect && lastRect ? Math.round(hostRect.bottom - lastRect.bottom) : 0,
      });
    }
  };

  useEffect(() => {
    const id = window.setTimeout(measure, 120);
    return () => window.clearTimeout(id);
  }, [mode, sticky, stickyTop, hideHeader]);

  const scrollToBottom = () => {
    const scroller =
      mode === 'internal'
        ? internalBoxRef.current?.querySelector<HTMLElement>('[data-soui-role="scroll"]')
        : externalBoxRef.current;
    if (!scroller) return;
    scroller.scrollTop = scroller.scrollHeight;
    window.setTimeout(measure, 180);
  };

  const scrollToTop = () => {
    const scroller =
      mode === 'internal'
        ? internalBoxRef.current?.querySelector<HTMLElement>('[data-soui-role="scroll"]')
        : externalBoxRef.current;
    if (!scroller) return;
    scroller.scrollTop = 0;
    window.setTimeout(measure, 120);
  };

  const getExternalContainer = () => externalBoxRef.current;

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
        <Button
          type={mode === 'internal' ? 'primary' : 'secondary'}
          onClick={() => {
            setMode('internal');
            setSticky(true);
            setStickyTop(0);
          }}
        >
          场景1：内部滚动
        </Button>
        <Button
          type={mode === 'external' ? 'primary' : 'secondary'}
          onClick={() => {
            setMode('external');
            setSticky(true);
            setStickyTop(0);
          }}
        >
          场景2：外部滚动容器
        </Button>
        <Button onClick={() => setSticky((v) => !v)}>
          切换 sticky（当前 {String(sticky)}）
        </Button>
        {mode === 'external' && (
          <Button onClick={() => setStickyTop((t) => (t === 0 ? 24 : 0))}>
            切换 sticky.top（当前 {stickyTop}px）
          </Button>
        )}
        <Button onClick={scrollToBottom}>滚到底部</Button>
        <Button onClick={scrollToTop}>回到顶部</Button>
        <Button onClick={measure}>重新测量</Button>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 10, alignItems: 'center' }}>
        <span>
          hideHeader: <Switch value={hideHeader} onChange={setHideHeader} />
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
          mode: {mode} | sticky: {String(sticky)} (top={stickyTop}) | hideHeader:{' '}
          {String(hideHeader)}
        </div>
        <div>
          scrollHeight: {info.scrollHeight}px | scrollTop: {info.scrollTop}px | clientHeight:{' '}
          {info.clientHeight}px
        </div>
        <div>
          {mode === 'internal' ? 'spacerHeight' : 'virtualDivHeight'}: {info.outerScrollHeight}px
          | 末行距容器底边: {info.lastRowBottomGap}px（正数=底部留白，负数=被裁剪）
        </div>
      </div>

      {mode === 'internal' ? (
        <div
          ref={internalBoxRef}
          style={{ width: 430, height: 240, border: '1px dashed #999' }}
        >
          <Table
            data={data}
            columns={columns}
            keygen='id'
            virtual
            strictRowHeight={50}
            width={800}
            height='100%'
            sticky={sticky ? (stickyTop ? { top: stickyTop } : true) : false}
            hideHeader={hideHeader}
            bordered
            onScroll={measure}
          />
        </div>
      ) : (
        <div
          ref={externalBoxRef}
          style={{ width: 430, height: 240, overflow: 'auto', border: '1px dashed #999' }}
          onScroll={measure}
        >
          <Table
            data={data}
            columns={columns}
            keygen='id'
            strictRowHeight={50}
            width={800}
            sticky={sticky ? { top: stickyTop } : false}
            hideHeader={hideHeader}
            virtualScrollContainer={getExternalContainer}
            bordered
          />
        </div>
      )}
    </div>
  );
};

export default App;
