## 3.10.6-beta.1
2026-12-30
### 🚀 Performance
- 优化 `Table` 虚拟合并行索引构建性能，改为单次扫描相邻行并限制滚动查找范围，同时修复交错分组时吸附内容提前切换的问题 ([#1873](https://github.com/sheinsight/shineout-next/pull/1873))
- 优化 `Table` 树形数据批量取消勾选性能，合并为单次遍历并保留禁用行与分支外的值，避免宽子树展开导致参数溢出 ([#1871](https://github.com/sheinsight/shineout-next/pull/1871))
- 优化 `Table` 固定行高虚拟滚动时的窗口取数逻辑，避免每次滚动全量遍历/复制数组 ([#1858](https://github.com/sheinsight/shineout-next/pull/1858))
### 🐞 BugFix
- 修复 `Table` 虚拟表格切换吸顶/隐藏表头后底部多出留白，以及外部滚动场景下末行被裁剪的问题 ([#1863](https://github.com/sheinsight/shineout-next/pull/1863))
- 修复 `Table` 总宽度大于声明列宽之和时虚拟列定位偏移的问题，改为按 colgroup 实测列宽定位并在总宽变化时重新测量 ([#1860](https://github.com/sheinsight/shineout-next/pull/1860))
- 修复 `Table` 行高参数或视口高度变化后虚拟行范围与占位高度未同步更新的问题 ([#1858](https://github.com/sheinsight/shineout-next/pull/1858))
- 修复 `Table` 开启虚拟列时容器宽度变化后可见列范围未同步更新的问题 ([#1854](https://github.com/sheinsight/shineout-next/pull/1854))

## 3.10.5-beta.14
2026-12-28
### 🆕 Feature
- `Table` 的 `columns.rowSpanSticky` 支持传入 `{ top, bottom }` 自定义吸附偏移量，默认取单元格上下内边距 ([#1881](https://github.com/sheinsight/shineout-next/pull/1881))

## 3.10.5-beta.13
2026-12-24
### 🆕 Feature
- `Table` 的 `columns` 新增 `rowSpanSticky` 属性，需配合 `rowSpan` 使用。纵向滚动时合并单元格的内容会吸附在可视区域内，不再随行滚出视野，支持虚拟列表和设置了固定高度的普通列表 ([#1846](https://github.com/sheinsight/shineout-next/pull/1846))

## 3.10.5-beta.6
2026-12-11
### 🐞 BugFix
- 修复 `Table` 同时设置 `summary` 与右侧固定列时，横向滚动到最右侧出现约 12px 多余空白的问题 ([#1832](https://github.com/sheinsight/shineout-next/pull/1832))

## 3.10.3-beta.5
2026-10-21
### 🚀 Performance
- 进一步优化 `Table` 开启 `rowMemo` 及树形数据场景下的渲染性能，减少整表行的重复渲染 ([#1804](https://github.com/sheinsight/shineout-next/pull/1804))

## 3.10.3-beta.4
2026-10-19
### 🚀 Performance
- 优化 `Table` 挂载及整页切换数据时的渲染性能，ltr 方向下表体单元格不再输出 `dir` 属性 ([#1803](https://github.com/sheinsight/shineout-next/pull/1803))

## 3.10.3-beta.3
2026-10-19
### 🆕 Feature
- `Table` 新增 `rowMemo` 属性，支持行级 memo，减少大数据量下的重复渲染 ([#1802](https://github.com/sheinsight/shineout-next/pull/1802))
### 🚀 Performance
- 优化 `Table` 非虚拟列表的行渲染性能 ([#1802](https://github.com/sheinsight/shineout-next/pull/1802))

## 3.10.3-beta.1
2026-10-10

### 🐞 BugFix

- 修复 `Table` 初始化时父容器不可见（如 `display: none`），显示后虚拟列表表头高度计算错误导致滚动异常的问题 ([#1800](https://github.com/sheinsight/shineout-next/pull/1800))

## 3.10.2-beta.8
2026-09-22

### 🚀 Performance

- 优化 `Table` 在 `columns` 经 `filter` 等操作产生新引用时的渲染性能，避免触发多余重渲染 ([#1797](https://github.com/sheinsight/shineout-next/pull/1797))

## 3.10.2-beta.5
2026-09-20

### 🚀 Performance

- 优化 `Table` 横向滚动时固定列阴影检测的性能，减少不必要的重渲染 ([#1794](https://github.com/sheinsight/shineout-next/pull/1794))

## 3.10.2-beta.4
2026-09-20

### 🚀 Performance

- 优化 `Table` 开启 `sticky` 时表头区域的 wheel 事件监听为 passive 模式，降低横向滚动后点击单元格的 INP ([#1793](https://github.com/sheinsight/shineout-next/pull/1793))

## 3.10.2-beta.3
2026-09-17

### 🚀 Performance

- 优化 `Table` 仅开启 `sticky` 时的渲染性能，避免走虚拟滚动的重渲染路径，降低 Tabs 切换等场景下的 INP ([#1792](https://github.com/sheinsight/shineout-next/pull/1792))

## 3.10.1-beta.4
2026-09-07

### 🐞 BugFix

- 修复 `Table` 开启 `bordered` 后，在特定浏览器窗口宽度下出现不必要的横向滚动条的问题 ([#1785](https://github.com/sheinsight/shineout-next/pull/1785))

## 3.10.0-beta.14
2026-08-06

### 🐞 BugFix

- 修复 `Table` 右固定列在容器宽度变化临界点时边框和阴影异常消失的问题 ([#1768](https://github.com/sheinsight/shineout-next/pull/1768))

## 3.10.0-beta.12
2026-08-04

### 🐞 BugFix

- 修复 `Table` 开启虚拟滚动但无固定高度时滚动条抖动的问题 ([#1766](https://github.com/sheinsight/shineout-next/pull/1766))

## 3.10.0-beta.9
2026-07-29

### 🐞 BugFix

- 修复 `Table` 筛选列单选模式下，点击 Radio 选项无法选中的问题 ([#1764](https://github.com/sheinsight/shineout-next/pull/1764))


## 3.9.18-beta.1
2026-07-13

### 🐞 BugFix

- 修复 `Table` 动态切换列的分组属性后，表头分组行渲染异常出现空白单元格的问题 ([#1745](https://github.com/sheinsight/shineout-next/pull/1745))


## 3.9.17-beta.5
2026-07-06

### 🐞 BugFix

- 修复 `Table` 通过条件渲染切换视图后重新挂载时，横向滚动失效的问题（Mac 非常驻滚动条环境下） ([#1742](https://github.com/sheinsight/shineout-next/pull/1742))


## 3.9.15-beta.3
2026-05-22

### 🐞 BugFix

- 修复 `Table` 空数据状态下，外部 reset 样式将 svg 设为 block 时图标无法水平居中的问题 ([#1717](https://github.com/sheinsight/shineout-next/pull/1717))


## 3.9.15-beta.1
2026-05-21
### 🆕 Feature
- `Table` 虚拟列表新增 `virtualScrollContainer` 属性，支持由外部滚动容器驱动虚拟滚动 ([#1715](https://github.com/sheinsight/shineout-next/pull/1715))


## 3.9.14-beta.7
2026-04-30
### 🐞 BugFix
- 修复 `Table` 在表头附着（sticky）模式下，从隐藏容器（如弹窗、标签页、折叠面板）中显示时，未设置宽度的列表头与表体内容错位的问题 ([#1707](https://github.com/sheinsight/shineout-next/pull/1707)) ([#1709](https://github.com/sheinsight/shineout-next/pull/1709))


## 3.9.14-beta.1
2026-04-20
### 🚀 Performance
- 优化 `Table` 布局计算逻辑，跳过未变化的 colgroup 更新并减少不必要的重排（reflow） ([#1655](https://github.com/sheinsight/shineout-next/pull/1655))

## 3.9.11-beta.4
2026-03-09
### 🚀 Performance
- 优化 `Table` bordered 模式下竖线的渲染方式，减少选择器匹配开销 ([#1642](https://github.com/sheinsight/shineout-next/pull/1642))

## 3.9.10-beta.6
2026-03-04
### 🚀 Performance
- 优化 `Table` 在祖先元素 `display:none` 后恢复显示时不再触发多余的重新渲染 ([#1641](https://github.com/sheinsight/shineout-next/pull/1641))

## 3.9.10-beta.2
2026-02-28
### 💎 Enhancement
- `Table` 虚拟列表模式下 `rowEvents` 事件回调签名扩展为 `(event, rowData, rowIndex)`，支持直接获取行数据和真实索引 ([#1632](https://github.com/sheinsight/shineout-next/pull/1632))
- `Table` 虚拟列表模式下 `tableRef` 新增 `getScrollContainer` 方法，用于获取滚动容器元素 ([#1632](https://github.com/sheinsight/shineout-next/pull/1632))

## 3.9.9-beta.11
2026-02-04
### 🚀 Performance
- 优化 `Table` 的 ResizeObserver 性能，减少元素在显示/隐藏切换时的不必要回调触发 ([#1616](https://github.com/sheinsight/shineout-next/pull/1616))


## 3.9.9-beta.7
2026-01-30
### 🐞 BugFix
- 修复 `Table` 树形数据在 `treeCheckAll=true` 时，父节点 disabled 后无法通过 thead 全选勾选其未 disabled 的子节点的问题 ([#1613](https://github.com/sheinsight/shineout-next/pull/1613))


## 3.9.9-beta.3
2026-01-27
### 🐞 BugFix
- 修复 `Table` 的 `pagination.onChange` 第三个参数 `sizeChange` 为 `undefined` 的问题 ([#1608](https://github.com/sheinsight/shineout-next/pull/1608))


## 3.9.8-beta.12
2026-01-22
### 🐞 BugFix
- 修复 `Table` 同时开启 `virtualColumn` 和 checkbox 列时渲染列不全的问题 ([#1595](https://github.com/sheinsight/shineout-next/pull/1595))

## 3.9.6-beta.8
2026-01-07
### 🐞 BugFix
- 修复 `Table` 虚拟滚动时 checkbox 列 `rowSpan` 合并行的勾选状态异常问题 ([#1564](https://github.com/sheinsight/shineout-next/pull/1564))

## 3.9.6-beta.6
2026-01-04
### 🐞 BugFix
- 修复 `Table` 的可伸缩列在点击下去但未拖拽时触发了列宽变化回调的问题 ([#1562](https://github.com/sheinsight/shineout-next/pull/1562))


## 3.9.6-beta.3
2025-12-30
### 🐞 BugFix
- 修复 `Table` 在非虚拟列表模式且浏览器缩放时滚动到底部 `onScroll` 回调 `y` 值无法达到 1 的问题 ([#1557](https://github.com/sheinsight/shineout-next/pull/1557))


## 3.9.4-beta.6
2025-12-16
### 🐞 BugFix
- 修复 `Table` 的筛选功能从有数据进入空数据状态时可能出现列宽渲染错误的问题 ([#1535](https://github.com/sheinsight/shineout-next/pull/1535))


## 3.9.3-beta.11
2025-12-10
### 💎 Enhancement
- `Table` 的 `virtualColumn` 支持对象格式配置，新增 `overscan` 参数用于自定义虚拟列的预渲染数量 ([#1517](https://github.com/sheinsight/shineout-next/pull/1517))


## 3.9.3-beta.4
2025-12-08
### 🚀 Performance
- 优化 `Table` 同时设置 `virtualColumn` 虚拟列和 virtual=lazy 虚拟行后的滚动表现  ([#1508](https://github.com/sheinsight/shineout-next/pull/1508))


## 3.9.3-beta.3
2025-12-08
### 🐞 BugFix
- 修复 `Table` 的可展开行中嵌套Table时，子Table的固定列失效的问题  ([#1507](https://github.com/sheinsight/shineout-next/pull/1507))


## 3.9.2-beta.5
2025-12-03
### 🐞 BugFix
- 修复 `Table` 设置 `sticky` 属性和固定列后，表格顶部边框被遮挡的样式问题 ([#1498](https://github.com/sheinsight/shineout-next/pull/1498))


## 3.9.1-beta.2
2025-11-25

### 🐞 BugFix
- 修复 `Table` 可能出现高度为0的问题 (Regression: since v3.9.0-beta.26)([#1485](https://github.com/sheinsight/shineout-next/pull/1485))


## 3.9.0-beta.31
2025-11-24

### 🐞 BugFix
- 修复 `Table` 的右固定列存在表头分组时，表头布局错乱的问题 ([#1478](https://github.com/sheinsight/shineout-next/pull/1478))


## 3.9.0-beta.26
2025-11-14

### 🐞 BugFix
- 修复 `Table` 的祖先元素从display:none切换回来时，之前的滚动条位置没有保持住的问题 ([#1455](https://github.com/sheinsight/shineout-next/pull/1455))([#1463](https://github.com/sheinsight/shineout-next/pull/1463))

## 3.9.0-beta.20
2025-11-06

### 💎 Enhancement
- 增强 `Table` 的筛选功能：支持树形数据 ([#1452](https://github.com/sheinsight/shineout-next/pull/1452))

## 3.9.0-beta.16
2025-10-31

### 💎 Enhancement
- 优化 `Table` 空数据场景下的底部边框显示逻辑，在浏览器滚动条宽度为 0 时（如 macOS overlay scrollbar）显示底部边框 ([#1444](https://github.com/sheinsight/shineout-next/pull/1444))


## 3.9.0-beta.15
2025-10-28

### 🚀 Performance
- 优化 `Table` 的行高亮过渡动画效果，提升勾选交互性能（INP）([#1431](https://github.com/sheinsight/shineout-next/pull/1431))


## 3.9.0-beta.9
2025-10-24

### 🆕 Feature

- `Table` 新增 `virtualColumn` 属性，设置后开启虚拟列能力 ([#1422](https://github.com/sheinsight/shineout-next/pull/1422))


## 3.9.0-beta.5
2025-10-16

### 🆕 Feature

- `Table` 新增 `strictRowHeight` 属性，强制统一行高，可提升虚拟滚动性能 ([#1415](https://github.com/sheinsight/shineout-next/pull/1415))


## 3.8.10-beta.6
2025-11-18

### 🐞 BugFix
- 修复 `Table` 列配置中 `title` 为空字符串时，表头单元格的下边框不显示的问题 ([#1470](https://github.com/sheinsight/shineout-next/pull/1470))


## 3.8.9-beta.2
2025-11-04

### 🐞 BugFix
- 修复 `Table` 在某些场景下因 Hooks 调用顺序不一致导致的渲染错误（Regression: since v3.8.8-beta.6）([#1446](https://github.com/sheinsight/shineout-next/pull/1446))


## 3.8.9-beta.1
2025-11-03

### 🐞 BugFix
- 修复 `Table` 有合并列的表头同时设置为右固定列时，可能出现表头的布局错乱的问题 ([#1445](https://github.com/sheinsight/shineout-next/pull/1445))
- 修复 `Empty` 组件的 `emptyNoData` 图标在页面存在多个实例时，除第一个外其他图标的渐变和滤镜效果不生效的问题（SVG ID 冲突） ([#1445](https://github.com/sheinsight/shineout-next/pull/1445))


## 3.8.8-beta.6
2025-10-29

### 🚀 Performance
- 优化 `Table` 的虚拟列表下存在弹出层类组件的性能 ([#1437](https://github.com/sheinsight/shineout-next/pull/1437))

## 3.8.8-beta.5
2025-10-29

### 🐞 BugFix
- 修复 `Table` 设置的 `rowsInView` 偏小时容器底部有空白的问题 ([#1435](https://github.com/sheinsight/shineout-next/pull/1435))


## 3.8.7-beta.2
2025-10-15

### 🚀 Performance
- 优化 `Table` 的虚拟滚动性能 ([#1414](https://github.com/sheinsight/shineout-next/pull/1414))

## 3.8.4-beta.3
2025-09-23

### 🐞 BugFix
- 修复 `Table` 在存在右固定列且浏览器滚动条宽度为0（通常发生在 macOS 上）时，固定列和头部垂直不对齐的问题 ([#1380](https://github.com/sheinsight/shineout-next/pull/1380))


## 3.8.4-beta.2
2025-09-23

### 💎 Enhancement
- 优化 `Table` 在设置了 `virtual` 且样式中有 maxHeight 但无 height 时的渲染性能，避免表格内容变化引起的不必要重新渲染 ([#1379](https://github.com/sheinsight/shineout-next/pull/1379))


## 3.8.3-beta.7
2025-09-18

### 🐞 BugFix
- 修复 `Table` 在定高且 `data` 数量不足以撑满高度时，底部总结栏的位置不正确的问题 ([#1372](https://github.com/sheinsight/shineout-next/pull/1372))


## 3.8.2-beta.7
2025-09-12

### 🐞 BugFix
- 修复 `Table` 不定设置固定高度的虚拟列表下，compressed 弹出层内部无法滚动的问题 （Regression: since v3.7.7） ([#1358](https://github.com/sheinsight/shineout-next/pull/1358))


## 3.8.2-beta.6
2025-09-10

### 💎 Enhancement
- 增强 `Table` 的 `showTopScrollbar` 属性设置，支持设置滚动容器 ([#1356](https://github.com/sheinsight/shineout-next/pull/1356))


## 3.8.1-beta.5
2025-09-04

### 🐞 BugFix
- 修复 `Table` 在可展开行内嵌套使用时，斑马纹样式不正确的问题 ([#1345](https://github.com/sheinsight/shineout-next/pull/1345))


## 3.8.0-beta.43
2025-08-21

### 🐞 BugFix
- 修复 `Table` 设置了 `showBottomScrollbar` 属性后可能出现双滚动条的问题 ([#1320](https://github.com/sheinsight/shineout-next/pull/1320))


## 3.8.0-beta.5
2025-06-18

### 🆕 Feature

- `Table` 新增 `cellSortable` 属性，支持点击单元格触发排序 ([#1188](https://github.com/sheinsight/shineout-next/pull/1188))


## 3.7.9-beta.7
2025-08-04

### 🐞 BugFix
- 修复 `Table` 快速横滚时可能出现的固定列被瞬时遮挡一下的问题 ([#1287](https://github.com/sheinsight/shineout-next/pull/1287))([#1290](https://github.com/sheinsight/shineout-next/pull/1290))


## 3.7.9-beta.4
2025-07-31

### 🐞 BugFix
- 修复 `Table` 虚拟列表模式下合并行 `checkbox` 状态丢失的问题 ([#1280](https://github.com/sheinsight/shineout-next/pull/1280))


## 3.7.9-beta.2
2025-07-30

### 🐞 BugFix

- 修复 `Table` 在数据为空时，底部总结行依然会展示，表现与 v1 v2 不一致的问题 ([#1278](https://github.com/sheinsight/shineout-next/pull/1278))


## 3.7.7-beta.7
2025-07-17

### 🐞 BugFix

- 修复 `Table` 的 `scrollToIndex` 方法滚动位置计算不准确的问题 （Regression: since v3.7.0） ([#1250](https://github.com/sheinsight/shineout-next/pull/1250))


## 3.7.7-beta.6
2025-07-16

### 🐞 BugFix

- 修复 `Table` 的thead或tfoot存在动态高度时，虚拟列表的最后一条数据看不全的问题 （Regression: since v3.7.0） ([#1249](https://github.com/sheinsight/shineout-next/pull/1249))


## 3.7.7-beta.5
2025-07-16

### 🐞 BugFix

- 修复 `Table` 在 `Popover` 中使用虚拟列表时，二次打开弹窗后虚拟列表失效，渲染了全量数据的问题 （Regression: since v3.7.0） ([#1248](https://github.com/sheinsight/shineout-next/pull/1248))


## 3.7.4-beta.7
2025-06-26

### 🐞 BugFix

- 修复 `Table` 的固定列在快速滚动时，sticky样式的应用可能有迟滞的问题 ([#1209](https://github.com/sheinsight/shineout-next/pull/1209))


## 3.7.4-beta.4
2025-06-25

### 🐞 BugFix

- 修复 `Table` 在有动态固定列时，固定列吸附的位置不正确的问题 ([#1203](https://github.com/sheinsight/shineout-next/pull/1203))


## 3.7.1-beta.2
2025-06-06

### 🐞 BugFix
- 修复 `Table` 单元格中使用的 Popover 设置的挂载容器在 td 元素内时的遮挡问题 ([#1155](https://github.com/sheinsight/shineout-next/pull/1155))


## 3.7.0-beta.44
2025-06-04

### 🐞 BugFix

- 修复 `Table` 自定义 `empty` 缺失一层内部结构导致 flex 布局异常的问题 ([#1148](https://github.com/sheinsight/shineout-next/pull/1148))


## 3.7.0-beta.42
2025-06-04

### 🐞 BugFix

- 修复 `Table` 的 data 引用不变但数据变化后，组件不触发更新的问题 ([#1146](https://github.com/sheinsight/shineout-next/pull/1146))


## 3.7.0-beta.38
2025-06-03

### 🐞 BugFix

- 修复 `Table` 前端过滤多选的勾选状态在重置后未清空的问题 ([#1140](https://github.com/sheinsight/shineout-next/pull/1140))


## 3.7.0-beta.26
2025-05-20

### 🐞 BugFix

- 修复 `Table` 的不定高场景下依然开启了虚拟列表的数据渲染不全和抖动的问题 ([#1117](https://github.com/sheinsight/shineout-next/pull/1117))


## 3.7.0-beta.23
2025-05-14

### 🆕 Feature

- `Table` 的 columns 新增 `groupProps` 属性，支持设置 style 和 className ([#1112](https://github.com/sheinsight/shineout-next/pull/1112))


## 3.7.0-beta.21
2025-05-07

### 🐞 BugFix
- 修复 `Table` 的 columns 中 render 字段不传导致组件报错的问题 ([#1102](https://github.com/sheinsight/shineout-next/pull/1102))


## 3.7.0-beta.14
2025-04-30

### 🆕 Feature
- `Table` 的 `virtual` 属性值新增lazy，设置后可提高虚拟列表的垂直滚动性能 ([#1093](https://github.com/sheinsight/shineout-next/pull/1093))


## 3.7.0-beta.6
2025-04-14

### 🆕 Feature

- `Table` 新增 `showBottomScrollbar` 属性，启用后显示可吸附底部的横向滚动条 ([#1068](https://github.com/sheinsight/shineout-next/pull/1068))


## 3.7.0-beta.4
2025-04-11

### 🐞 BugFix
- 修复 `Table` 的colgroup平均分配时产生的小数位像素在浏览器渲染时偶现的单元格垂直边框对不齐问题  ([#1050](https://github.com/sheinsight/shineout-next/pull/1050))


###  🚀 Performance
- 优化 `Table` 合并行或列的hover渲染性能 ([#1050](https://github.com/sheinsight/shineout-next/pull/1050))


## 3.7.0-beta.3
2025-04-09

### 🚀 Performance
- 优化 `Table` 的虚拟列表横向滚动性能，调整了thead的dom位置 ([#1047](https://github.com/sheinsight/shineout-next/pull/1047))


## 3.6.3-beta.3
2025-04-11

### 🐞 BugFix
- 修复 `Table` 开启拖拽行之后偶现的拖拽不成功问题  ([#1052](https://github.com/sheinsight/shineout-next/pull/1052))


## 3.6.3-beta.3
2025-04-11

### 🐞 BugFix
- 修复 `Table` 的 tfoot 没有在底部吸附的问题（Regression： since v3.5.0）  ([#1045](https://github.com/sheinsight/shineout-next/pull/1045))


## 3.6.2-beta.6
2025-04-07

### 🐞 BugFix
- 修复 `Table` 点击 `Button` 等元素会触发单元格 click 事件的问题  ([#1040](https://github.com/sheinsight/shineout-next/pull/1040))


## 3.6.1-beta.3
2025-03-25

### 🐞 BugFix
- 修复 `Table` 的columns是动态值时，column.filter的过滤功能意外的被重置的问题 ([#1012](https://github.com/sheinsight/shineout-next/pull/1012))


## 3.6.0
2025-03-06

### 🆕 Feature
- `Table` 新增筛选功能： 设置 `columns` 配置项的 `filter` 属性 ([#986](https://github.com/sheinsight/shineout-next/pull/986))
- `Table` 的 `TableRef` 新增 `sortByColumn` 方法，支持根据列 key 进行排序 ([#914](https://github.com/sheinsight/shineout-next/pull/914))


### 🐞 BugFix
- 修复 `Table` 的column.width设置为0时不生效的问题（Regression: since v3.4.5） ([#998](https://github.com/sheinsight/shineout-next/pull/998))
- 修复 `Table` 调用了 `scrollToIndex` 后，滚动条向上滚动时，滚动条位置往下跳跃的问题 ([#961](https://github.com/sheinsight/shineout-next/pull/961))


## 3.5.8
2025-02-13

### 🐞 BugFix

- 修复 `Table` 在虚拟列表大数据下拖拽滚动条时和调用 `scrollToIndex` 的性能问题（Regression: since: v3.5.4） ([#937](https://github.com/sheinsight/shineout-next/pull/937))


## 3.5.5
2024-12-24

### 🐞 BugFix
- `Table` 空数据状态下，右侧有固定列时，横向滚动时右侧可能有内容露底显示问题 ([#872](https://github.com/sheinsight/shineout-next/pull/872))


### 💎 Enhancement
- `Table` 空数据状态下，tbody区域可展示横向滚动条 ([#872](https://github.com/sheinsight/shineout-next/pull/872))


## 3.5.4
2024-12-12

### 🆕 Feature
- `Table` 新增 `expandIcon` 属性，支持自定义渲染可展开行的 icon 区域内容 ([#864](https://github.com/sheinsight/shineout-next/pull/864))


### 🐞 BugFix
- 修复 `Table` 合并行数据在虚拟列表下偶现的抖动问题 ([#861](https://github.com/sheinsight/shineout-next/pull/861))
- 修复 `Table` 同时设置了`defaultTreeExpandKeys`, `treeExpandKeys`, `onTreeExpand`后导致的组件渲染卡死问题 ([#852](https://github.com/sheinsight/shineout-next/pull/852))


### 🚀 Performance
- 优化 `Table` 在大合并行数据下的性能 ([#850](https://github.com/sheinsight/shineout-next/pull/850))


## 3.5.3
2024-12-04

### 🐞 BugFix
- 修复 `Table` 合并行数据的最大行数超过rowsInView时，导致垂直滚动时，这个合并单元格的内容闪烁的问题 ([#836](https://github.com/sheinsight/shineout-next/pull/836))
- 修复 `Table` 的column type为'checkbox'，且column的render为函数时，render不生效的问题 ([#825](https://github.com/sheinsight/shineout-next/pull/825))


## 3.5.2
2024-11-28

### 🐞 BugFix

- 修复 `Table` 设置了`fixed`或`virtual`，但未设置表格高度时，动态添加表格行后横向滚动条出现抖动的问题 ([#821](https://github.com/sheinsight/shineout-next/pull/821))


## 3.5.1
2024-11-14

### 🐞 BugFix

- 修复 `Table` 的列设置为百分比宽度时，单元格内的自定义的css ellipsis效果不生效的问题(Regression: since v3.5.0) ([#795](https://github.com/sheinsight/shineout-next/pull/795))


## 3.5.0
2024-11-11

### 🆕 Feature
- `Table` 新增 `sortDirections` 属性，支持对全部列设置排序方向，同时`column` 新增 `sortDirections` 属性，支持对单列设置排序方向 ([#784](https://github.com/sheinsight/shineout-next/pull/784))
- `Table` 新增 `scrollColumnIntoView` 方法，支持根据列 key 跳转至指定列 ([#738](https://github.com/sheinsight/shineout-next/pull/738))
- `Table` 新增 `scrollColumnByLeft` 方法，支持自定义跳转至指定横向位置 ([#738](https://github.com/sheinsight/shineout-next/pull/738))


### 💎 Enhancement
- 优化 `Table` 内的弹出层类元素跟随滚动的行为逻辑 ([#754](https://github.com/sheinsight/shineout-next/pull/754))
- `Table` 树形数据用法下，新增 `loader` 开启动态加载子节点数据 ([#747](https://github.com/sheinsight/shineout-next/pull/747))
- `Table` 树形数据用法下，新增 `treeExpandIcon` 自定义展开/折叠图标 ([#747](https://github.com/sheinsight/shineout-next/pull/747))
- 优化 `Table` 非虚拟列表场景下，横向纵向的滚动事件修改为原生滚动 ([#740](https://github.com/sheinsight/shineout-next/pull/740))


## 3.4.6
2024-11-05

### 🐞 BugFix

- 修复 `Table` 点击 checkbox 触发行展开的问题 ([#777](https://github.com/sheinsight/shineout-next/pull/777))


## 3.4.5
2024-10-31

### 🐞 BugFix

- 修复 `Table` 的 `minWidth` 设置失效的问题 ([#774](https://github.com/sheinsight/shineout-next/pull/774))
- 修复 `Table` 中点击部分组件会触发行展开的问题 ([#761](https://github.com/sheinsight/shineout-next/pull/761))


## 3.4.4
2024-10-28

### 💎 Enhancement
- 优化 `Table` 的 `Spin` 支持从全局配置读取相关设置 ([#727](https://github.com/sheinsight/shineout-next/pull/727))


## 3.4.3
2024-10-14

### 🐞 BugFix

- 修复 `Table` 的width和ColumnItem的width的类型问题 ([#717](https://github.com/sheinsight/shineout-next/pull/717))


## 3.4.2
2024-09-29

### 🐞 BugFix

- 修复 `Table` 空数据状态下可能出现垂直滚动条的问题 ([#690](https://github.com/sheinsight/shineout-next/pull/690))
- 修复 `Table` 在 `data` 动态变化后滚动状态异常的问题 ([#687](https://github.com/sheinsight/shineout-next/pull/687))


## 3.4.0
2024-09-19

### 🐞 BugFix

- 修复TableRef的`scrollToIndex`的回调方法不生效问题 ([#651](https://github.com/sheinsight/shineout-next/pull/651))


### 🆕 Feature

- `Table` 新增属性 `showTopScrollbar`，开启顶部滚动条  ([#671](https://github.com/sheinsight/shineout-next/pull/671))
- `Table` 的 `onScroll` 事件新增 top 参数 ([#658](https://github.com/sheinsight/shineout-next/pull/658))
- `Table` 的 `Ref` 支持 `getRenderIndexByData` 方法，用于获取指定数据在渲染列表中的索引


## 3.3.7
2024-09-14

### 🐞 BugFix
- 修复 `Table` 在 `Tabs` 中切换时的滚动条抖动一下的问题 ([#667](https://github.com/sheinsight/shineout-next/pull/667))


### 🐞 BugFix
- 修复 `Table` 虚拟滚动时，默认的rowsInView渲染结果不够撑满一屏导致的滚动空白问题 ([#628](https://github.com/sheinsight/shineout-next/pull/628))
- 修复 `Table` 虚拟滚动的内部元素被执行scrollIntoView导致的页面偏移的问题 ([#624](https://github.com/sheinsight/shineout-next/pull/624))


## 3.3.3
2024-08-15

### 🐞 BugFix
- 修复 `Table` 空数据时,resize后的固定列位置不对的问题 ([#606](https://github.com/sheinsight/shineout-next/pull/606))
- 修复 `Table` 有合并行数据时滚动到数据的底部时，依然能滚动一段距离的问题
- 修复 `Table` 有合并行数据时多次动态切换data时,表格重复渲染出多余的行的问题 ([#592](https://github.com/sheinsight/shineout-next/pull/592))
- 修复 `Table` 的虚拟列表场景下的合并行中内容闪烁的问题 ([#595](https://github.com/sheinsight/shineout-next/pull/595))
- 修复 `Table` 的列中有动态加载的内容导致tbody和thead不对齐的问题 ([#595](https://github.com/sheinsight/shineout-next/pull/595))


## 3.3.0
2024-07-23

### 🐞 BugFix
- 修复 `Table` 的 `height` 类型错误，支持 string 类型 ([#584](https://github.com/sheinsight/shineout-next/pull/584))
- 修复 `Table` 在低于Chrome99版本下的横向滚动条不可见的问题 ([#580](https://github.com/sheinsight/shineout-next/pull/580))
- 修复 `Table` 虚拟滚动在`Tabs`切换会导致滚动的问题 ([#580](https://github.com/sheinsight/shineout-next/pull/580))
- 修复 `Table` 在数据不断变化的场景下可能导致滚动偏移的位置计算错误 ([#553](https://github.com/sheinsight/shineout-next/pull/553))
- 修复 `Table` 在数据不断变化的场景下可能导致滚动偏移的位置计算错误 ([#553](https://github.com/sheinsight/shineout-next/pull/553))


### 🆕 Feature
- `Table` 新增属性 `onCellClick` 支持单元格点击后的回调 ([#550](https://github.com/sheinsight/shineout-next/pull/550))


## 3.2.6
2024-07-05

### 🐞 BugFix
- 修复 `Table` 分页的current被重置后，不能点击上一个相同页码的问题 ([#569](https://github.com/sheinsight/shineout-next/pull/569))
- 修复 `Table` 在bordered模式下, 浏览器缩放引起的滚动条计算偏差问题 ([#562](https://github.com/sheinsight/shineout-next/pull/562))
- 修复 `Table` 在屏幕某些缩放比例下闪烁的问题 ([#562](https://github.com/sheinsight/shineout-next/pull/562))


## 3.2.2
2024-06-21

### 🐞 BugFix
- 修复 `Table` 虚拟列表在缩放场景下可能导致滚动条跳动的问题 ([#539](https://github.com/sheinsight/shineout-next/pull/539))


### 💎 Enhancement
- 优化 `Table` 虚拟列表高度计算逻辑 ([#530](https://github.com/sheinsight/shineout-next/pull/530))


## 3.1.31
2024-06-14

### 🐞 BugFix
- 修复 `Table` 虚拟列表高度被撑高的问题 ([#523](https://github.com/sheinsight/shineout-next/pull/523))


## 3.1.30
2024-06-13



### 🐞 BugFix

- 修复 `Table` 在某些场景下无法滚动的问题 ([#519](https://github.com/sheinsight/shineout-next/pull/519))


## 3.1.28
2024-06-07



### 🐞 BugFix

- 修复 `Table` 虚拟列表在 Firefox 浏览器滚动条长度超长问题 ([#512](https://github.com/sheinsight/shineout-next/pull/512))


## 3.1.24
2024-06-03



### 🐞 BugFix

- 修复 `Table` 右侧固定列在某些场景会出现偏移的问题 ([#499](https://github.com/sheinsight/shineout-next/pull/499))


## 3.1.20
2024-05-30



### 💅 Style

- 修复 `Table` 选择行场景下复选框和文本不对齐问题([#486](https://github.com/sheinsight/shineout-next/pull/486)) 


## 3.1.15
2024-05-23



### 🐞 BugFix

- 修复 `Table` 异步加载数据可能导致滚动条闪烁的问题 ([#466](https://github.com/sheinsight/shineout-next/pull/466)) 
- 修复 `Table` 只使用样式的用法单元格下边框样式问题 ([#469](https://github.com/sheinsight/shineout-next/pull/469)) 


## 3.1.9
2024-05-14



### 🐞 BugFix

- 修复 `Table` 在缩放场景下可能导致 Table 高度一直变化的问题 ([#442](https://github.com/sheinsight/shineout-next/pull/442))
- 修复 `Table` 没有设置高度并且数据为空的场景下滚动条渲染异常的问题 ([#438](https://github.com/sheinsight/shineout-next/pull/438))


## 3.1.7
2024-05-11

### 🐞 BugFix

- `Table` 在 React17 版本下右侧固定列在首次渲染的时候发生偏移的问题 ([#431](https://github.com/sheinsight/shineout-next/pull/431))


## 3.1.6
2024-05-11

### 🐞 BugFix

- `Table` 表头分组场景下可能导致列宽计算错误的问题 ([#428](https://github.com/sheinsight/shineout-next/pull/428))
- `Table` 属性 `onColumnResize` 参数返回错误的问题 ([#427](https://github.com/sheinsight/shineout-next/pull/427))


## 3.1.5
2024-05-10

### 🐞 BugFix

- `Table` 在没有设置 `width` 的情况下表头可能错位的问题 ([#426](https://github.com/sheinsight/shineout-next/pull/426))


## 3.1.2
2024-05-10

### 💅 Style
- `Table` 容器增加 `min-width: 0` 样式 ([#422](https://github.com/sheinsight/shineout-next/pull/422))


## 3.1.0
2024-05-09


### 🐞 BugFix

- 修复 `Table` 属性 `onRowClick` 漏传参数 `fireAttr` ([#418](https://github.com/sheinsight/shineout-next/pull/418))
- 修复 `Table` 选择行合并的场景下会出现部分选中的列没有高亮的问题 ([#415](https://github.com/sheinsight/shineout-next/pull/415))


## 3.0.10
2024-05-06

### 🐞 BugFix

- 修复 `Table` 在 safari 中 `columns width` 没有效果([#409](https://github.com/sheinsight/shineout-next/pull/409))


## 3.0.3
2024-04-22

### 🐞 BugFix

- 修复 `Table` 当页面缩放的时候固定列可能出现偏移的问题 ([#384](https://github.com/sheinsight/shineout-next/pull/384))


## 3.0.2
2024-04-18

### 🐞 BugFix

- 修复 `Table` 开启虚拟列表后 `height` 默认值与2.x 版本不一致的问题 ([#370](https://github.com/sheinsight/shineout-next/pull/370))


### 💎 Enhancement

- 优化 `Table` 当没有传入 `summary` 时，不渲染总结栏区域([#377](https://github.com/sheinsight/shineout-next/pull/377))


### 💅 Style

- 优化 `Table` 拖拽列样式 ([#377](https://github.com/sheinsight/shineout-next/pull/377))





