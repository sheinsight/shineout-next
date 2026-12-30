## 3.10.6-beta.1
2026-12-30
### 🚀 Performance
- 优化 `Descriptions` 行跨度计算逻辑，逐项累计已占列数避免重复遍历整行，同时保持固定列模式下继续跟踪断点以便切回响应式列时立即生效 ([#1869](https://github.com/sheinsight/shineout-next/pull/1869))
### 🐞 BugFix
- 修复 `Descriptions` 卸载时未正确移除 `matchMedia` 断点监听导致监听器泄漏与迟到回调的问题 ([#1869](https://github.com/sheinsight/shineout-next/pull/1869))

## 3.9.8-beta.6
2026-01-20
### 🐞 BugFix
- 修复 `Descriptions` 的非 border 模式的 inline 样式在 Table 组件内使用时显示多余边框的问题  ([#1589](https://github.com/sheinsight/shineout-next/pull/1589))

## 3.9.5-beta.4
2025-12-24
### 🐞 BugFix
- 修复 `Descriptions` 的非 border 模式在 Table 组件内使用时显示多余边框的问题  ([#1547](https://github.com/sheinsight/shineout-next/pull/1547))

## 3.8.10-beta.4
2025-11-14

### 🐞 BugFix
- 修复 `Descriptions` 的 horizontal 排列方式时所有子项的value都为空时的布局样式问题 ([#1464](https://github.com/sheinsight/shineout-next/pull/1464))


## 3.8.10-beta.1
2025-11-12

### 🐞 BugFix
- 修复 `Descriptions` 合并列 `span` 属性和 inlineHorizontal 排列方式搭配使用时，合并列渲染不正确的问题 ([#1459](https://github.com/sheinsight/shineout-next/pull/1459))

