## 3.10.6-beta.1
2026-12-30
### 🐞 BugFix
- 修复 `Steps` 圆点模式点击标题或描述时重复触发 `onClick` 和 `onChange` 的问题 ([#1877](https://github.com/sheinsight/shineout-next/pull/1877))
### 🚀 Performance
- 优化 `Steps` 步骤内容渲染与样式读取，三个变体共用内容渲染并减少每个步骤的样式订阅次数 ([#1877](https://github.com/sheinsight/shineout-next/pull/1877))

## 3.10.0-beta.6
2026-07-24
### 💅 Style
- 修复 `Steps` 箭头类型在多步骤场景下箭头分隔符错位的问题 ([#1760](https://github.com/sheinsight/shineout-next/pull/1760))


## 3.9.5-beta.9
2025-12-29
### 🐞 BugFix
- 修复 `Steps` 的 children 中包含 null 或 undefined 时导致的渲染错误问题  ([#1552](https://github.com/sheinsight/shineout-next/pull/1552))


## 3.8.1-beta.6
2025-09-04
### 💅 Style

- 优化 `Steps` 设置了 `labelPlacement` 属性后标题布局超出情况下的展示效果 ([#1346](https://github.com/sheinsight/shineout-next/pull/1346))


## 3.8.1-beta.3
2025-09-03
### 💅 Style

- 优化 `Steps` 垂直方向下 `description`的样式，支持换行 ([#1341](https://github.com/sheinsight/shineout-next/pull/1341))


## 3.6.2-beta.4
2025-04-01
### 🐞 BugFix
- 修复 `Steps` 等待状态样式错误的问题 ([#1030](https://github.com/sheinsight/shineout-next/pull/1030))


## 3.5.6
2025-01-06
### 🐞 BugFix

- 修复 `Steps` 在 `size='large'` 情况下样式异常的问题 ([#900](https://github.com/sheinsight/shineout-next/pull/900))
- 修复 `Steps` 的 `type='arrow'` 模式下小尺寸样式异常的问题 ([#899](https://github.com/sheinsight/shineout-next/pull/899))


## 3.5.4
2024-12-12
### 💎 Enhancement
- 优化 `Steps` 的 `disabled` 用法，`Steps` 支持传入 boolean 或 function 类型，`Step` 支持传入 boolean 类型且优先级大于 `Steps` ([#860](https://github.com/sheinsight/shineout-next/pull/860))
### 🐞 BugFix
- 修复 `Steps.Step` 设置 `disabled` 属性后功能失效的问题 ([#854](https://github.com/sheinsight/shineout-next/pull/854))


## 3.3.0
2024-07-23
### 🐞 BugFix
- 修复 `Steps` 默认样式下点击热区异常的问题 ([#586](https://github.com/sheinsight/shineout-next/pull/586))
### 💎 Enhancement
- 优化 `Steps` 点击模式下的样式 ([#586](https://github.com/sheinsight/shineout-next/pull/586))
- 优化 `Steps` 标题布局超出情况下的展示效果 ([#586](https://github.com/sheinsight/shineout-next/pull/586))


## 3.2.5
2024-07-02
### 🐞 BugFix
- 修复 `Steps` 在 Safari 下 icon 异常的问题 ([#555](https://github.com/sheinsight/shineout-next/pull/555))
