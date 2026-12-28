/**
 * cn - 合并行吸附
 *    -- 虚拟列表下，给设置了 `rowSpan` 的 column 加上 `rowSpanSticky`，该列合并单元格的内容在纵向滚动时会吸附在可视区域内，不再随行滚出视口，直到合并范围结束。多列同时设置时各自独立吸附。示例同时包含合并的选择列和左右固定列
 *    -- 合并单元格内容比可视区域还高时，无法同时完整展示，此时先随行正常滚动，内容底部到达可视区底部后再吸附（向上滚动同理），保证内容始终可以被完整浏览
 *    -- `rowSpanSticky` 也可以传入 `{ top, bottom }` 自定义吸附的上下内缩偏移量（px），未传时默认取单元格的上下内边距（常规尺寸为 8px）。示例给「主信息」列设置了 `{ top: 24, bottom: 24 }`，「状态」列设置了 `{ top: 60 }`，「标签信息」列为 `true`（默认 8px），滚动时可对比不同偏移效果
 * en - Sticky merged cell
 *    -- In a virtual table, add `rowSpanSticky` to a column that has `rowSpan`, and the content of its merged cell stays inside the visible area while scrolling vertically, until the merged range ends. Multiple columns stick independently. The example also contains a merged checkbox column and columns fixed to both sides
 *    -- If the merged content is taller than the visible area, it scrolls with the rows first and sticks once its bottom reaches the bottom of the visible area (and the same in reverse when scrolling up), so the whole content can always be browsed
 *    -- `rowSpanSticky` also accepts `{ top, bottom }` to customize the sticky top/bottom inset offsets (in px), defaulting to the cell's vertical padding (8px for default size). In this example, the main info column uses `{ top: 24, bottom: 24 }`, the status column uses `{ top: 60 }`, and the tag column uses `true` (default 8px) so you can compare the offsets while scrolling
 */
import React, { useState } from 'react';
import { Table, Tag, TYPE } from 'shineout';

interface TableRowData {
  id: number;
  groupId: number;
  groupName: string;
  status: string;
  relatedName: string;
  // 仅用于演示合并单元格内容比可视区域还高的场景
  remark?: string[];
  itemName: string;
  itemCode: string;
}

type TableColumnItem = TYPE.Table.ColumnItem<TableRowData>;
type TableProps = TYPE.Table.Props<TableRowData, number[]>;

// 共 200 个分组、约 700 行，数据量足够触发虚拟滚动。每个分组的明细数量按下面的模式循环，
// 每 20 个分组中有 1 个（第 3 个）的主信息带有很长的备注，其合并单元格内容高于表体可视区域
const groupCount = 200;
const itemCounts = [3, 3, 6, 2, 3, 4, 3, 2, 5, 3];
const types = ['Type-A', 'Type-B', 'Type-C', 'Type-D', 'Type-E', 'Type-F', 'Type-G'];
const data: TableRowData[] = [];
for (let p = 0; p < groupCount; p++) {
  const count = itemCounts[p % itemCounts.length];
  for (let i = 0; i < count; i++) {
    data.push({
      id: data.length + 1,
      groupId: p + 1,
      groupName: `REC-${100 + p}`,
      status: p % 2 === 0 ? '待处理' : '已完成',
      relatedName: `名称 ${p + 1}`,
      remark: p % 20 === 2 ? Array.from({ length: 16 }, (_, k) => `备注说明 ${k + 1}`) : undefined,
      itemName: types[(p + i) % types.length],
      itemCode: `CODE-${p}${i}${(p * 7 + i * 13) % 97}`,
    });
  }
}

const sameGroup = (a: TableRowData, b: TableRowData) => a.groupId === b.groupId;

const lineStyle: React.CSSProperties = { lineHeight: '28px' };

interface TextLine {
  label: string;
  value: React.ReactNode;
}

const textLines = (lines: TextLine[]) => (
  <div>
    {lines.map(({ label, value }) => (
      <div key={label} style={lineStyle}>
        {label}：{value}
      </div>
    ))}
  </div>
);

const columns: TableColumnItem[] = [
  {
    type: 'checkbox',
    width: 50,
    fixed: 'left',
    rowSpan: sameGroup,
    rowSpanSticky: true,
  },
  {
    title: '主信息',
    width: 340,
    fixed: 'left',
    rowSpan: sameGroup,
    rowSpanSticky: { top: 24, bottom: 24 },
    render: (d) => (
      <div style={{ display: 'flex', gap: 12 }}>
        <div
          style={{
            flex: 'none',
            width: 72,
            height: 96,
            borderRadius: 4,
            background: 'linear-gradient(160deg, #f6d365, #fda085)',
          }}
        />
        <div>
          <a style={lineStyle}>{d.groupName}</a>
          {textLines([
            { label: '属性一', value: '示例内容甲' },
            { label: '属性二', value: '示例内容乙' },
            { label: '属性三', value: '-' },
            { label: '属性四', value: 'A01' },
          ])}
          <Tag>TAG-A</Tag>
          {d.remark && (
            <div style={{ marginTop: 8, color: '#888' }}>
              {d.remark.map((r) => (
                <div key={r} style={lineStyle}>
                  {r}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    ),
  },
  {
    title: '状态',
    width: 140,
    rowSpan: sameGroup,
    rowSpanSticky: { top: 60 },
    render: (d) => <Tag color='info'>{d.status}</Tag>,
  },
  {
    title: '标签信息',
    width: 160,
    rowSpan: sameGroup,
    rowSpanSticky: true,
    render: () =>
      textLines([
        { label: '分类一', value: <Tag color='success'>标签甲</Tag> },
        { label: '分类二', value: <Tag color='success'>标签甲</Tag> },
      ]),
  },
  {
    title: '关联信息',
    width: 220,
    rowSpan: sameGroup,
    rowSpanSticky: true,
    render: (d) => textLines([{ label: '编号', value: 55 + d.groupId }, { label: '名称', value: d.relatedName }, { label: '等级', value: '五级' }]),
  },
  {
    title: '明细',
    width: 200,
    render: (d) => textLines([{ label: '名称', value: d.itemName }, { label: '编码', value: d.itemCode }]),
  },
  {
    title: '数量信息',
    width: 240,
    render: () =>
      textLines([
        { label: '指标一', value: '-' },
        { label: '指标二', value: '-' },
        { label: '指标三', value: '-' },
        { label: '指标四', value: '-' },
      ]),
  },
  {
    title: '统计甲',
    group: '统计',
    fixed: 'right',
    width: 130,
    render: () => textLines([{ label: '近7天', value: '-' }, { label: '近15天', value: '-' }, { label: '近30天', value: '-' }]),
  },
  {
    title: '统计乙',
    group: '统计',
    fixed: 'right',
    width: 130,
    render: () => textLines([{ label: '近7天', value: '-' }, { label: '近15天', value: '-' }, { label: '近30天', value: '-' }]),
  },
];

const App: React.FC = () => {
  const [value, setValue] = useState<number[]>([]);
  const handleRowSelect: TableProps['onRowSelect'] = (v) => setValue(v);

  return (
    <Table
      bordered
      virtual
      keygen='id'
      format='id'
      value={value}
      onRowSelect={handleRowSelect}
      // 列宽总和（1610）超过 width 才会出现横向滚动，固定列才有意义
      width={1500}
      rowsInView={10}
      rowHeight={130}
      verticalAlign='middle'
      style={{ height: 560 }}
      columns={columns}
      data={data}
    />
  );
};

export default App;
