/**
 * cn - Tree mode 0 首次挂载与替换 data 的勾选差异
 *    -- 复现 mode 0 下初始 value 仅包含父节点和部分子节点时，首次挂载强制全选子节点、替换 data 引用后才校正为半选的既有行为（暂不修复，保留备查）。
 * en - Tree mode 0 Initial Check vs Data Update
 *    -- Reproduce the existing mode 0 behavior where partial children are force-checked on mount and corrected to indeterminate only after props.data changes (intentionally kept as-is for now).
 */
/**
 * 备注（暂不修复，保留此示例用于后续遇到反馈时快速定位）：
 * - 决策：担心已有业务无意间依赖该既有现象，当前版本暂不修改 use-tree.ts 行为。
 * - 来源：提交 69f0955ec 为修复 Cascader mode=0 动态改 data 不一致引入了 updateInnerCheckStatus。
 * - 根因：initValue 的 forceCheck（兼容只传父节点 ID 及 loader 懒加载）与 updateInnerCheckStatus（假设 value 是完整集合）语义冲突，且 updateInnerCheckStatus 仅在 useEffect([props.data]) 触发：
 *   1) 首次挂载时 context.value 尚未初始化，不执行校正，后续 initValue 命中父节点触发 forceCheck 全选；
 *   2) 替换 data 时通过 setTimeout(..., 0) 异步将父节点改为半选、直接缺失的子节点改为未选；
 *   3) 仅校正直接子节点，未递归清理孙节点（1-1-1 / 1-1-2 仍保持勾选），也未向上重算祖先状态；
 *   4) 无 clearTimeout 清理，且内部仍使用 context.value.includes(cid) 线性查找。
 * - 后续如需修复的参考方向：
 *   若产品确认「部分子节点在 value 中」应视为明确半选，可将判断同步合并进 initValue（mode=0 下有部分子节点命中时走递归汇总，无子节点命中时保留 forceCheck 兼容只传父节点和 loader），并移除 updateInnerCheckStatus。
 */
import React, { useState } from 'react';
import { Button, Tree } from 'shineout';

interface NodeItem {
  id: string;
  label: string;
  children?: NodeItem[];
}

const createTreeData = (tag: string): NodeItem[] => [
  {
    id: '1',
    label: `父节点 1（${tag}）`,
    children: [
      {
        id: '1-1',
        label: `子节点 1-1（不在 value 中）`,
        children: [
          { id: '1-1-1', label: '孙节点 1-1-1' },
          { id: '1-1-2', label: '孙节点 1-1-2' },
        ],
      },
      { id: '1-2', label: '子节点 1-2（在 value 中）' },
    ],
  },
  { id: '2', label: '节点 2' },
];

const INITIAL_VALUE = ['1', '1-2'];

export default () => {
  const [version, setVersion] = useState(1);
  const [data, setData] = useState<NodeItem[]>(() => createTreeData('初始 v1'));
  const [value, setValue] = useState<string[]>(INITIAL_VALUE);
  const [treeKey, setTreeKey] = useState(0);

  const handleReplaceData = () => {
    const nextVersion = version + 1;
    setVersion(nextVersion);
    setData(createTreeData(`新引用 v${nextVersion}`));
  };

  const handleRemount = () => {
    setVersion(1);
    setData(createTreeData('初始 v1'));
    setValue(INITIAL_VALUE);
    setTreeKey((k) => k + 1);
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
          <strong>现象与原因说明（既有行为，PR 1850 未改变）：</strong>
        </div>
        <div>
          1. 初始 <code>mode=&#123;0&#125;</code>、<code>value=&#123;[&apos;1&apos;, &apos;1-2&apos;]&#125;</code>（包含父节点 <code>1</code> 和子节点 <code>1-2</code>，但<strong>不包含</strong> <code>1-1</code>）。
        </div>
        <div>
          2. <strong>首次挂载</strong>：<code>useEffect([props.data])</code> 先执行时 <code>context.value</code> 仍为 <code>undefined</code>，<code>updateInnerCheckStatus()</code> 不会执行校正；随后 <code>useEffect([value])</code> 调用 <code>initValue</code>，命中父节点 <code>1</code> 后触发 <code>forceCheck</code>，导致 <strong><code>1</code>、<code>1-1</code>、<code>1-1-1</code>、<code>1-1-2</code>、<code>1-2</code> 全部显示勾选</strong>。
        </div>
        <div>
          3. <strong>点击「替换 data 引用」</strong>：此时 <code>context.value</code> 已有值，<code>updateInnerCheckStatus()</code> 通过 <code>setTimeout(..., 0)</code> 检测到 <code>1-1</code> 不在 <code>value</code> 中，会把 <strong>父节点 <code>1</code> 校正为半选，<code>1-1</code> 校正为未选</strong>（而 <code>1-1-1</code> / <code>1-1-2</code> 的勾选状态也不会被同步清除）。
        </div>
        <div style={{ marginTop: 6, color: '#666' }}>
          <strong>备注：</strong>为避免影响可能无意依赖该行为的存量业务，当前<strong>暂不修复</strong>，保留本示例及文件顶部注释供后续遇到相关反馈时快速排查参考（相关提交：<code>69f0955ec</code>）。
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Button type='primary' onClick={handleReplaceData}>
          替换 data 引用（触发 updateInnerCheckStatus）
        </Button>
        <Button onClick={handleRemount}>重置并重新挂载</Button>
        <span style={{ fontSize: 13, color: '#555' }}>
          当前 data 版本：<strong>v{version}</strong> ｜ 当前受控 value：
          <code>{JSON.stringify(value)}</code>
        </span>
      </div>

      <Tree
        key={treeKey}
        mode={0}
        keygen='id'
        defaultExpandAll
        data={data}
        value={value}
        onChange={(next) => setValue(next as string[])}
        renderItem={(node) => (
          <span>
            {node.label} <code>({node.id})</code>
          </span>
        )}
      />
    </div>
  );
};
