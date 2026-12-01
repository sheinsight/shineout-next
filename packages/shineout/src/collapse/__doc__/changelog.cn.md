## 3.9.16-beta.2
2026-06-02

### 🆕 Feature
- `Collapse.Item` 新增 `simple` 属性，开启后移除内容区域的上下内边距和背景色 ([#1724](https://github.com/sheinsight/shineout-next/pull/1724))


## 3.9.16-beta.1
2026-06-02

### 🐞 BugFix
- 修复 `Collapse` 设置 `expandIconPosition` 为 `left` 或 `right` 时，内容区域左右内边距未随图标位置正确调整的问题。注意：升级后图标所在一侧的内容区域内边距会自动增加（容器内边距 + 图标宽度 + 图标间距），如果之前通过负 `margin` 等方式覆盖过内容区域位置来抵消该偏差，升级后会被重复抵消导致样式错位，请移除或调整相应的覆盖样式 ([#1723](https://github.com/sheinsight/shineout-next/pull/1723))


## 3.6.0
2025-02-13

### 🆕 Feature
- `Collapse` 新增 `animation` 属性，支持关闭折叠动画 ([#953](https://github.com/sheinsight/shineout-next/pull/953))


### 🚀 Performance

- 优化 `Collapse` 初始化动画，在组件首次挂载后不会触发动画效果，挂载结束后正常添加折叠动画 ([#953](https://github.com/sheinsight/shineout-next/pull/953))

