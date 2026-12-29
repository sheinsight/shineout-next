/**
 * cn - 【PR 1871 复现】树形表格自定义 prediction 取消勾选误删禁用行与分支外已选值
 *    -- 【背景】受控 value 固定为 [1, 2, 3, 4, 5]（其中 id=2 为禁用行，id=4 在另一分支，id=5 不在当前页），开启 treeCheckAll 并传入自定义 prediction。
 *    -- 【操作路径1】默认「有自定义 prediction」模式 → 勾选/取消勾选第 1 行（父行 id=1），查看下方「onRowSelect 回调值」。
 *    -- 【复现现象1】取消勾选父行后，回调误返回 []（把禁用行 2、另一分支 4、跨页值 5 全部清空了！）。
 *    -- 【操作路径2】点击表头全选框取消全选，查看下方「onRowSelect 回调值」。
 *    -- 【复现现象2】回调同样误返回 []（把禁用行 2 和跨页值 5 清空了）。
 *    -- 【对比验证】关闭「使用自定义 prediction」开关后再重复上述操作，即可看到正常行为：取消父行返回 [2, 4, 5]，取消表头返回 [2, 5]。
 *    -- 【期望结果】无论是否传入自定义 prediction，取消父行都应返回 [2, 4, 5]，取消表头都应返回 [2, 5]（与默认匹配一致）。
 * en - [PR 1871 Repro] Tree Table deselect with custom prediction drops disabled and unrelated selections
 *    -- Controlled value [1, 2, 3, 4, 5], row 2 disabled, row 4 in another branch, 5 not in current data.
 *    -- Bug: with custom prediction, unchecking row 1 or header returns [].
 *    -- Expected: unchecking row 1 returns [2, 4, 5]; unchecking header returns [2, 5].
 */
import React, { useState } from 'react';
import { Button, Switch, Table, TYPE } from 'shineout';

interface RowData {
  id: number;
  children?: RowData[];
}

const data: RowData[] = [
  { id: 1, children: [{ id: 2 }, { id: 3 }] },
  { id: 4 },
];

const columns: TYPE.Table.ColumnItem<RowData>[] = [
  { type: 'checkbox', width: 60 },
  { title: 'ID', render: (d) => `Row ${d.id}`, treeColumnsName: 'children', width: 200 },
];

const initialValue = [1, 2, 3, 4, 5];

const App: React.FC = () => {
  const [usePrediction, setUsePrediction] = useState(true);
  const [value, setValue] = useState<number[]>(initialValue);
  const [lastResult, setLastResult] = useState<string>(JSON.stringify(initialValue));

  const reset = () => {
    setValue(initialValue);
    setLastResult(JSON.stringify(initialValue));
  };

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 12, alignItems: 'center' }}>
        <span>
          使用自定义 prediction:{' '}
          <Switch value={usePrediction} onChange={(v) => { setUsePrediction(v); reset(); }} />
        </span>
        <Button size='small' onClick={reset}>
          重置为 [1, 2, 3, 4, 5]
        </Button>
        <span style={{ color: '#666', fontSize: 12 }}>
          初始 value = [1, 2, 3, 4, 5]（2=禁用行，4=其他分支，5=跨页值）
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
        <div>当前受控 value / onRowSelect 回调值: {lastResult}</div>
        <div>期望回调值: 取消父行(Row 1) → [2, 4, 5] | 取消表头全选 → [2, 5]</div>
      </div>

      <Table
        key={String(usePrediction)}
        virtual
        height={210}
        rowsInView={8}
        keygen='id'
        format='id'
        columns={columns}
        data={data}
        treeCheckAll
        defaultTreeExpandKeys={[1]}
        value={value}
        prediction={usePrediction ? (val, row) => val === row.id : undefined}
        disabled={(row) => row.id === 2}
        bordered
        onRowSelect={(next) => {
          setValue(next);
          setLastResult(JSON.stringify(next));
        }}
      />
    </div>
  );
};

export default App;
