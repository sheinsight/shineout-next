/**
 * cn - 合并行吸附
 *    -- 虚拟列表下，给设置了 `rowSpan` 的 column 加上 `rowSpanSticky`，该列合并单元格的内容在纵向滚动时会吸附在可视区域内，不再随行滚出视口，直到合并范围结束。多列同时设置时各自独立吸附
 *    -- 合并单元格内容比可视区域还高时，无法同时完整展示，此时先随行正常滚动，内容底部到达可视区底部后再吸附（向上滚动同理），保证内容始终可以被完整浏览
 * en - Sticky merged cell
 *    -- In a virtual table, add `rowSpanSticky` to a column that has `rowSpan`, and the content of its merged cell stays inside the visible area while scrolling vertically, until the merged range ends. Multiple columns stick independently
 *    -- If the merged content is taller than the visible area, it scrolls with the rows first and sticks once its bottom reaches the bottom of the visible area (and the same in reverse when scrolling up), so the whole content can always be browsed
 */
import React from 'react';
import { Table, Tag, TYPE } from 'shineout';

interface TableRowData {
  id: number;
  productId: number;
  productName: string;
  status: string;
  supplierName: string;
  // 仅用于演示合并单元格内容比可视区域还高的场景
  remark?: string[];
  skuName: string;
  skuCode: string;
}

type TableColumnItem = TYPE.Table.ColumnItem<TableRowData>;

// 每个商品的 SKU 数量。第 3 个商品的商品信息带有很长的备注，其合并单元格内容高于表体可视区域
const skuCounts = [3, 3, 6, 2, 3, 4, 3, 2, 5, 3];
const sizes = ['XXL', 'XL', 'L', 'M', 'S', 'OXL', 'XS'];
const data: TableRowData[] = [];
skuCounts.forEach((count, p) => {
  for (let i = 0; i < count; i++) {
    data.push({
      id: data.length + 1,
      productId: p + 1,
      productName: `sMM2312284914${3300 + p}`,
      status: p % 2 === 0 ? '待自营审核' : '已上架',
      supplierName: `供应商 ${p + 1}`,
      remark: p === 2 ? Array.from({ length: 16 }, (_, k) => `备注说明 ${k + 1}`) : undefined,
      skuName: sizes[(p + i) % sizes.length],
      skuCode: `l821xqrm${p}${i}${(p * 7 + i * 13) % 97}`,
    });
  }
});

const sameProduct = (a: TableRowData, b: TableRowData) => a.productId === b.productId;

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
    title: '商品信息',
    width: 340,
    rowSpan: sameProduct,
    rowSpanSticky: true,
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
          <a style={lineStyle}>{d.productName}</a>
          {textLines([
            { label: '商品分类', value: '男士运动套装' },
            { label: '商品层次', value: '新款未上架' },
            { label: '质量等级', value: '-' },
            { label: '店铺', value: 'gy1' },
          ])}
          <Tag>TUR-ODM-STOCK</Tag>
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
    title: '商品活动状态',
    width: 140,
    rowSpan: sameProduct,
    rowSpanSticky: true,
    render: (d) => <Tag color='info'>{d.status}</Tag>,
  },
  {
    title: '活动商品标签',
    width: 160,
    rowSpan: sameProduct,
    rowSpanSticky: true,
    render: () =>
      textLines([
        { label: '对内', value: <Tag color='success'>重点BD</Tag> },
        { label: '对商', value: <Tag color='success'>重点BD</Tag> },
      ]),
  },
  {
    title: '供应商信息',
    width: 220,
    rowSpan: sameProduct,
    rowSpanSticky: true,
    render: (d) => textLines([{ label: '供应商ID', value: 55 + d.productId }, { label: '供应商名称', value: d.supplierName }, { label: '供应商等级', value: '五星' }]),
  },
  {
    title: 'SKU',
    width: 200,
    render: (d) => textLines([{ label: '名称', value: d.skuName }, { label: '编码', value: d.skuCode }]),
  },
  {
    title: '库存信息',
    width: 240,
    render: () =>
      textLines([
        { label: 'SHEIN仓库存', value: '-' },
        { label: '供应商库存', value: '-' },
        { label: '平台要求活动库存', value: '-' },
        { label: '提报活动库存', value: '-' },
      ]),
  },
  {
    title: '全站销量',
    group: '销量',
    width: 130,
    render: () => textLines([{ label: '近7天', value: '-' }, { label: '近15天', value: '-' }, { label: '近30天', value: '-' }]),
  },
  {
    title: '活动站',
    group: '销量',
    width: 130,
    render: () => textLines([{ label: '近7天', value: '-' }, { label: '近15天', value: '-' }, { label: '近30天', value: '-' }]),
  },
];

const App: React.FC = () => (
  <Table
    bordered
    virtual
    keygen='id'
    rowsInView={10}
    rowHeight={130}
    verticalAlign='middle'
    style={{ height: 560 }}
    columns={columns}
    data={data}
  />
);

export default App;
