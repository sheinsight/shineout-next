## 3.10.6-beta.1
2026-12-30
### 🚀 Performance
- 优化 `Spin` 动画指示器的样式读取，13 种动画共用一次样式订阅并将 `name="default"` 单次渲染的样式读取从 15 次降为 1 次，切换动画类型时干净重挂载 ([#1865](https://github.com/sheinsight/shineout-next/pull/1865))
### 🐞 BugFix
- 修复 `Spin` 默认动画未传 `size` 时输出 `NaNpx`、小数 `em`/百分比尺寸计算异常，以及 `three-bounce`/`ring` 使用 CSS 变量或 `calc()` 表达式时尺寸错误或 SVG 属性报错的问题 ([#1865](https://github.com/sheinsight/shineout-next/pull/1865))

## 3.6.0
2025-02-25



### 🐞 BugFix

- 修复 `Spin` 的 `className`重复设置到content dom节点上的问题 ([#970](https://github.com/sheinsight/shineout-next/pull/970))


## 3.5.6
2025-01-06



### 🐞 BugFix

- 修复 `Spin` 的ring样式在微前端框架下颜色不继承的问题 ([#898](https://github.com/sheinsight/shineout-next/pull/898))


## 3.4.7
2024-11-08



### 🐞 BugFix

- 修复 `setConfig` 干涉部分组件内部 spin 固有样式的问题 ([#786](https://github.com/sheinsight/shineout-next/pull/786))


## 3.3.0
2024-07-23



### 🐞 BugFix

- 修复 `Spin` 样式穿透生效的问题 ([#583](https://github.com/sheinsight/shineout-next/pull/583))


## 3.1.4
2024-05-10

### 🐞 BugFix

- 修复 `Spin` 某些类型缺失 `margin: auto` 样式 ([#424](https://github.com/sheinsight/shineout-next/pull/424))


## 3.1.0
2024-05-09

### 💅 Style

- `Spin` 容器增加 `margin: auto` ([#419](https://github.com/sheinsight/shineout-next/pull/419))





