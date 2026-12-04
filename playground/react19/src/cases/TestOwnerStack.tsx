/**
 * 🔬 React.captureOwnerStack() 验证
 *
 * 目的：验证库在检测到 Tree 的重复 key 时，能否用 React 19 的 captureOwnerStack()
 * 拿到「业务组件链」，帮助业务侧定位是哪个业务组件渲染了带脏数据的 Tree。
 *
 * 注意：use-tree 里的 initData 是在 useEffect（commit 阶段）里调用的，不是渲染期间，
 * 所以这里要验证的是「effect 里调用 captureOwnerStack 是否有值」。
 *
 * 做法：点击按钮前先接管 console.error（Tree 的 effect 比父组件的 effect 先执行，
 * 所以必须在挂载前接管）。命中 "already a key" 时，在 hook 内调用 captureOwnerStack()，
 * 调用位置等同于库内加代码之后的位置。
 *
 * 控制台里还可以手动执行：window.__React.captureOwnerStack()
 */
import * as React from 'react';
import { useRef, useState } from 'react';
import { Tree } from 'shineout';

(window as any).__React = React;

let runId = 0;

interface Node {
  id: string;
  name: string;
  children?: Node[];
}

// 业务数据：第二层和第三层各塞入一个相同的 id
const buildDirtyData = (dupId: string): Node[] => [
  {
    id: 'root-1',
    name: '部门 1',
    children: [
      { id: dupId, name: '员工 A（先出现）' },
      { id: 'u-2', name: '员工 B' },
    ],
  },
  {
    id: 'root-2',
    name: '部门 2',
    children: [{ id: dupId, name: '员工 C（脏数据，id 与员工 A 重复）' }],
  },
];

// ---------- 模拟业务组件链：OrgPage -> OrgSidebar -> OrgTreePanel -> Tree ----------

function OrgTreePanel({ data }: { data: Node[] }) {
  return (
    <Tree
      data={data}
      keygen="id"
      defaultExpandAll
      renderItem={(d: Node) => d.name}
    />
  );
}

function OrgSidebar({ data }: { data: Node[] }) {
  return (
    <div style={{ border: '1px dashed #bbb', padding: 12 }}>
      <OrgTreePanel data={data} />
    </div>
  );
}

function OrgPage({ data }: { data: Node[] }) {
  return (
    <div>
      <OrgSidebar data={data} />
    </div>
  );
}

// ---------- 验证页 ----------

export default function TestOwnerStack() {
  const [data, setData] = useState<Node[] | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const originalErrorRef = useRef<typeof console.error | null>(null);

  const addLog = (msg: string) => setLog((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);

  const restoreConsole = () => {
    if (originalErrorRef.current) {
      console.error = originalErrorRef.current;
      originalErrorRef.current = null;
    }
  };

  const mountDirtyTree = () => {
    restoreConsole();
    // 库内有消息去重（shownMessages），每次换一个 id，避免第二次点击不再报错
    runId += 1;
    const dupId = `dup-${runId}`;

    const original = console.error;
    originalErrorRef.current = original;
    console.error = (...args: any[]) => {
      original.apply(console, args);
      const first = args[0];
      const text = first instanceof Error ? first.message : String(first);
      if (!text.includes('already a key')) return;

      const owner = typeof React.captureOwnerStack === 'function' ? React.captureOwnerStack() : undefined;
      original.call(console, '%c[验证] captureOwnerStack() 返回值：', 'color:#1677ff;font-weight:bold', owner);
      addLog(
        owner === undefined
          ? '❌ React.captureOwnerStack 不存在（不是 React 19.1+ 或是生产构建）'
          : owner === null
            ? '⚠️ captureOwnerStack() 返回 null：在 effect 里拿不到 owner stack'
            : `✅ captureOwnerStack() 有值，见控制台`,
      );
    };

    setData(null);
    // 先卸载再挂载，保证 Tree 重新走 initData
    setTimeout(() => setData(buildDirtyData(dupId)), 0);
    addLog(`挂载带脏数据的 Tree，重复 id = "${dupId}"`);
  };

  const callInEventHandler = () => {
    const owner = typeof React.captureOwnerStack === 'function' ? React.captureOwnerStack() : undefined;
    console.log('%c[对照] 在事件回调里调用 captureOwnerStack()：', 'color:#fa8c16;font-weight:bold', owner);
    addLog(`对照：事件回调里 captureOwnerStack() = ${String(owner)}（预期 null）`);
  };

  const unmount = () => {
    setData(null);
    restoreConsole();
    addLog('已卸载并还原 console.error');
  };

  return (
    <div>
      <p style={{ marginTop: 0 }}>
        React 版本：<code>{React.version}</code>，captureOwnerStack：
        <code>{typeof React.captureOwnerStack}</code>
      </p>
      <p style={{ color: '#666', fontSize: 13 }}>
        打开控制台，点击「挂载脏数据 Tree」。预期看到一条 shineout 的重复 key 报错，紧接着一条蓝色的
        <code>[验证]</code> 日志，展开可看 owner stack。
      </p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button onClick={mountDirtyTree}>挂载脏数据 Tree</button>
        <button onClick={callInEventHandler}>对照：事件回调里调用</button>
        <button onClick={unmount}>卸载并还原</button>
      </div>

      {data && <OrgPage data={data} />}

      <pre style={{ background: '#fff', border: '1px solid #eee', padding: 12, marginTop: 16, minHeight: 60 }}>
        {log.join('\n') || '（暂无日志）'}
      </pre>
    </div>
  );
}
