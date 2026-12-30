/**
 * cn - [PR 1869 复现] 断点监听卸载泄漏验证
 *    -- 复现 Descriptions 重复挂载与卸载后 matchMedia 监听器持续累积、卸载时未正确移除回调的现象。
 * en - [PR 1869 Repro] Descriptions Breakpoint Listener Leak
 *    -- Reproduce matchMedia listener accumulation when Descriptions mounts and unmounts repeatedly.
 */
import React, { useEffect, useState } from 'react';
import { Button, Descriptions } from 'shineout';

interface ListenerRecord {
  query: string;
  api: 'addEventListener' | 'addListener';
  fn: EventListenerOrEventListenerObject | ((e: MediaQueryListEvent) => void);
}

const originalMatchMedia = typeof window !== 'undefined' ? window.matchMedia : undefined;
const activeListeners = new Set<ListenerRecord>();

let installed = false;
let removedViaModern = 0;
let removedViaLegacy = 0;
let totalAdded = 0;

function installSpy() {
  if (installed || !originalMatchMedia) return;
  installed = true;
  window.matchMedia = function patchedMatchMedia(query: string): MediaQueryList {
    const mql = originalMatchMedia.call(window, query);
    const origAdd = mql.addEventListener?.bind(mql);
    const origRemove = mql.removeEventListener?.bind(mql);
    const origAddListener = mql.addListener?.bind(mql);
    const origRemoveListener = mql.removeListener?.bind(mql);

    const recordMap = new Map<any, ListenerRecord>();

    if (origAdd) {
      mql.addEventListener = ((type: string, listener: any, options?: any) => {
        if (type === 'change') {
          const rec: ListenerRecord = { query, api: 'addEventListener', fn: listener };
          recordMap.set(listener, rec);
          activeListeners.add(rec);
          totalAdded += 1;
        }
        return origAdd(type, listener, options);
      }) as typeof mql.addEventListener;
    }

    if (origRemove) {
      mql.removeEventListener = ((type: string, listener: any, options?: any) => {
        if (type === 'change') {
          const rec = recordMap.get(listener);
          if (rec) {
            activeListeners.delete(rec);
            recordMap.delete(listener);
            removedViaModern += 1;
          }
        }
        return origRemove(type, listener, options);
      }) as typeof mql.removeEventListener;
    }

    if (origAddListener) {
      mql.addListener = ((listener: any) => {
        if (listener) {
          const rec: ListenerRecord = { query, api: 'addListener', fn: listener };
          recordMap.set(listener, rec);
          activeListeners.add(rec);
          totalAdded += 1;
        }
        return origAddListener(listener);
      }) as typeof mql.addListener;
    }

    if (origRemoveListener) {
      mql.removeListener = ((listener: any) => {
        const rec = recordMap.get(listener);
        if (rec) {
          activeListeners.delete(rec);
          recordMap.delete(listener);
          removedViaLegacy += 1;
        }
        return origRemoveListener(listener);
      }) as typeof mql.removeListener;
    }

    return mql;
  };
}

function resetStats() {
  activeListeners.clear();
  removedViaModern = 0;
  removedViaLegacy = 0;
  totalAdded = 0;
}

const items = [
  { label: '字段 A', value: 'Value A', span: 3 },
  { label: '字段 B', value: 'Value B', span: 3 },
  { label: '字段 C', value: 'Value C', span: 7 },
  { label: '字段 D', value: 'Value D', span: 0 },
  { label: '字段 E', value: 'Value E' },
];

const responsiveColumn = { xs: 1, sm: 2, md: 4, lg: 4, xl: 4, xxl: 4, xxxl: 4 };

export default () => {
  installSpy();
  const [mounted, setMounted] = useState(false);
  const [cycles, setCycles] = useState(0);
  const [responsive, setResponsive] = useState(true);
  const [stats, setStats] = useState({
    active: activeListeners.size,
    added: totalAdded,
    removedModern: removedViaModern,
    removedLegacy: removedViaLegacy,
  });

  const syncStats = () => {
    setStats({
      active: activeListeners.size,
      added: totalAdded,
      removedModern: removedViaModern,
      removedLegacy: removedViaLegacy,
    });
  };

  useEffect(() => {
    const id = setTimeout(syncStats, 0);
    return () => clearTimeout(id);
  }, [mounted, cycles, responsive]);

  useEffect(() => {
    return () => {
      if (installed && originalMatchMedia) {
        window.matchMedia = originalMatchMedia;
        installed = false;
        resetStats();
      }
    };
  }, []);

  const toggleMount = () => {
    setMounted((prev) => {
      if (prev) setCycles((c) => c + 1);
      return !prev;
    });
  };

  const runFiveCycles = () => {
    let step = 0;
    const tick = () => {
      if (step >= 10) {
        syncStats();
        return;
      }
      setMounted((prev) => {
        if (prev) setCycles((c) => c + 1);
        return !prev;
      });
      step += 1;
      setTimeout(tick, 40);
    };
    tick();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
          1. <strong>复现现象（合并前）</strong>：
          <code>responsiveObserve.register()</code> 里每次调用 <code>listener(screen)</code> 都创建了<strong>不同的新函数引用</strong>，导致传给 <code>addEventListener</code> 的函数与保存到 <code>matchHandlers</code> 的函数根本不是同一个；且 <code>unregister()</code> 错误地调用了旧 API <code>removeListener</code> 而非 <code>removeEventListener</code>。反复挂载/卸载后，<strong>残留监听数会每次 +7 持续增长</strong>。
        </div>
        <div>
          2. <strong>期望现象（PR 1869 后）</strong>：每个断点共用同一个 <code>listener</code>，卸载最后一个实例时按注册方式正确移除，<strong>卸载后残留监听数应为 0</strong>。
        </div>
        <div>
          3. <strong>操作路径</strong>：点击「自动挂载卸载 5 次」，观察卸载状态下的「当前活跃监听数」。
        </div>
        <div style={{ marginTop: 4, color: '#666' }}>
          <strong>备注：</strong>已补齐 <code>xxl/xxxl: 4</code> 并设置 <code>tableLayout=&quot;fixed&quot;</code>，避免大屏下回落到默认 3 列或因缺少 <code>colgroup</code> 导致 <code>colSpan</code> 按内容均分（均为 <code>Descriptions</code> 既有行为，PR 1869 未改动）。
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Button type='primary' onClick={toggleMount}>
          {mounted ? '卸载 Descriptions' : '挂载 Descriptions'}
        </Button>
        <Button onClick={runFiveCycles}>自动挂载卸载 5 次</Button>
        <Button onClick={() => setResponsive((r) => !r)}>
          切换列模式（当前：{responsive ? '响应式' : '固定 1 列'}）
        </Button>
        <Button onClick={syncStats}>刷新统计</Button>
      </div>

      <div style={{ fontSize: 13, lineHeight: 1.8 }}>
        实例状态：<strong>{mounted ? '已挂载' : '已卸载'}</strong> ｜ 已完成卸载轮次：
        <strong>{cycles}</strong>
        <br />
        当前活跃监听数：
        <strong
          style={{
            color: (!mounted && stats.active > 0) || stats.active > 7 ? '#d93025' : '#0e8a16',
          }}
        >
          {stats.active}
        </strong>{' '}
        ｜ 累计注册：<strong>{stats.added}</strong> ｜ removeEventListener：
        <strong>{stats.removedModern}</strong> ｜ removeListener：
        <strong>{stats.removedLegacy}</strong>
      </div>

      <div style={{ border: '1px solid #e6e8ec', borderRadius: 6, padding: 12, minHeight: 80 }}>
        {mounted ? (
          <Descriptions
            items={items}
            column={responsive ? responsiveColumn : 1}
            border
            tableLayout='fixed'
            title='span 截断 / 末行补齐 / 响应式列验证'
          />
        ) : (
          <span style={{ color: '#888', fontSize: 13 }}>当前未挂载 Descriptions</span>
        )}
      </div>
    </div>
  );
};
