## 3.10.6-beta.1
2026-12-31

### 🚀 Performance
- 按组件拆分动画关键帧并清理未生效的嵌套样式，减少 `Checkbox`、`Radio`、`DatePicker`、`Carousel`、`Tooltip`、`Spin`、`Menu`、`Tabs`、`Tree` 注册的未使用 CSS 规则，合计关键帧从 93 组降至 49 组 ([#1879](https://github.com/sheinsight/shineout-next/pull/1879))

## 3.10.5-beta.2
2026-12-07

### 🐞 BugFix
- 修复 `Select`、`Cascader`、`TreeSelect`、`DatePicker`、`Dropdown`、`Popover` 等弹出层挂载到页面左上角以外的容器（如 `Modal` 内部）时，触发器位于容器左侧会导致弹出层向右偏离触发器的问题 ([#1827](https://github.com/sheinsight/shineout-next/pull/1827))

## 3.10.5-beta.1
2026-12-04

### 🆕 Feature
- 新增 `Segmented` 分段控制器组件，在一组互斥选项中切换，选中项带滑块高亮和切换动画，支持垂直排列、胶囊形状和 `Form` 表单 ([#1824](https://github.com/sheinsight/shineout-next/pull/1824))

## 3.10.4-beta.5
2026-11-23

### 🆕 Feature
- 新增 `InputNumber` 组件，API 与 `Input.Number` 一致，区别是 `allowNull` 默认为 `true`：清空内容后值为 `null`，失焦时不会回填 `0` 或 `min`；设置 `allowNull={false}` 可恢复 `Input.Number` 的行为

## 3.10.4-beta.4
2026-11-17

### 💅 Style
- `Button`、`Input`、`Select`、`Cascader`、`TreeSelect`、`DatePicker`、`Textarea` 的 `small`、`large` 尺寸支持单独配置圆角，未单独配置时沿用默认圆角 ([#1816](https://github.com/sheinsight/shineout-next/pull/1816))

## 3.10.4-beta.3
2026-11-03

### 🆕 Feature
- 新增 `DarkTokens` 导出，内置一套暗黑主题 token，传入 `setToken` 即可一键将全局或局部区域切换为暗黑主题 ([#1813](https://github.com/sheinsight/shineout-next/pull/1813))

## 3.10.4-beta.2
2026-11-02

### 🐞 BugFix
- 修复 `scopeNormalizeStyle` 对部分按钮类全局样式未正确添加作用域前缀的问题，以及重复调用时前缀被叠加的问题；同一页面存在多份相同版本的 shineout（如嵌入插件与业务项目）时，调用不再影响其他实例的全局样式 ([#1812](https://github.com/sheinsight/shineout-next/pull/1812))
- 修复全局基础样式中行高对应的 CSS 变量名拼写错误，现在读取 `--common-line-height`（与 1.x、2.x 保持一致），原先错误的 `--common-line-heigh` 不再生效。如果项目中设置过 `--common-line-height`，升级后行高会随之变化 ([#1812](https://github.com/sheinsight/shineout-next/pull/1812))

## 3.10.4-beta.1
2026-11-02

### 🐞 BugFix
- 修复 3.9.13 起 `Select`、`Cascader`、`DatePicker`、`TreeSelect`、`Dropdown`、`Breadcrumb` 的弹出面板背景色改用全局 token `Background-popup`（默认写死为 `#FFFFFF`），导致仅通过覆盖 `Neutral-fill-*` 实现暗黑主题的项目弹层仍显示白底的问题（Regression since v3.9.13）。现在 `Background-popup` 未设置时会回退到 `Neutral-fill-1`，旧的暗黑主题无需修改即可恢复；需要单独定制弹层背景时，仍可设置 `Background-popup`

## 3.10.3-beta.8
2026-10-28

### 🆕 Feature
- 新增全局配置 `keepStyleSheet`，开启后组件样式在全部实例卸载后仍保留在页面中，并在开启时预先加载 `Message` 的样式，避免 `Message`、`Modal.confirm` 等频繁弹出的组件反复插入和移除样式，降低点击交互的 INP 耗时 ([#1808](https://github.com/sheinsight/shineout-next/pull/1808))


## 3.10.2-beta.9
2026-09-24

### 🐞 BugFix
- 弹出层类组件（`Popover`、`Select`、`Cascader`、`Dropdown` 等）的 `getPopupContainer` 新增容错处理，当返回值不是合法的 DOM 元素时，自动回退到默认挂载位置，不再抛出错误 ([#1798](https://github.com/sheinsight/shineout-next/pull/1798))

## 3.10.2-beta.2
2026-09-16

### 🆕 Feature
- 兼容 React 19，修复 `Message`、`Modal`、`Image` 等命令式调用组件在 React 19 环境下不可用的问题 ([#1790](https://github.com/sheinsight/shineout-next/pull/1790))

## 3.10.2-beta.1
2026-09-15

### 🐞 BugFix
- 修复多选组件 `value` 传入非预期类型时 `concat` 报错的问题 ([#1789](https://github.com/sheinsight/shineout-next/pull/1789))

## 3.10.1-beta.6
2026-09-10

### 🆕 Feature
- 新增全局配置 `popupEsc`，支持控制弹出层组件（`Cascader`、`Select`、`TreeSelect`、`Dropdown`、`DatePicker`、`Popover` 等）是否响应 ESC 键关闭，仅在 trigger 为 'click' 时生效 ([#1787](https://github.com/sheinsight/shineout-next/pull/1787))

## 3.10.0-beta.20
2026-08-27
### 🆕 Feature
- 全量组件支持 **Semantic DOM API**：通过 `classNames` 和 `styles` props 精准定制组件内部任意 DOM 节点样式，同时支持 `setConfig` 全局统一配置 ([#1765](https://github.com/sheinsight/shineout-next/pull/1765))


## 3.10.0-beta.8
2026-07-29
### 🆕 Feature
- 新增 `BorderBeam` 边框流光组件 ([#1762](https://github.com/sheinsight/shineout-next/pull/1762))

## 3.10.0-beta.1
2026-07-17
### 🆕 Feature
- 新增 `Watermark` 水印组件，支持文本/图片水印、多行文本、自定义样式，并自动覆盖 `Modal`/`Drawer` 等弹出层 ([#1749](https://github.com/sheinsight/shineout-next/pull/1749))

## 3.9.18-beta.1
2026-07-10
### 💅 Style
- 框类选择组件（`Select`、`TreeSelect`、`Cascader` 等）结果项处于禁用状态时，不再显示删除图标 ([#1744](https://github.com/sheinsight/shineout-next/pull/1744))

## 3.9.17-beta.2
2026-06-17
### 🐞 BugFix
- 降级内部依赖 `immer` 至 `v9`，修复在兼容 Chrome 80 以下浏览器的项目中可能导致白屏的问题 ([#1736](https://github.com/sheinsight/shineout-next/pull/1736))

## 3.9.17-beta.1
2026-06-16
### 🆕 Feature
- 新增 `Tokens` 导出，支持将完整的默认浅色主题 token 传入 `setToken`，一行代码即可将局部区域恢复为浅色主题，无需手动逐条填写 token ([#1735](https://github.com/sheinsight/shineout-next/pull/1735))

## 3.9.16-beta.4
2026-06-03
### 🐞 BugFix
- 修复所有含弹出层的组件（`Select`、`TreeSelect`、`Cascader`、`DatePicker`、`Dropdown` 等）在页面根容器使用 `position: fixed` 布局时，弹出层不可见的问题 ([#1727](https://github.com/sheinsight/shineout-next/pull/1727))

## 3.9.16-beta.3
2026-06-03
### 🐞 BugFix
- 修复 `setToken` 使用增量更新模式（`update: true`）配合自定义选择器时，样式变量无法生效的问题 ([#1726](https://github.com/sheinsight/shineout-next/pull/1726))

## 3.9.14-beta.4
2026-04-24
### 💅 Style
- 优化 `closeFill` 图标路径，修复 `Button.Group` RTL 模式下的边框样式，调整 `Menu` 搜索框禁用态背景色 token ([#1705](https://github.com/sheinsight/shineout-next/pull/1705))

## 3.9.14-beta.3
2026-04-22
### 💅 Style
- 修复 `Badge`、`Button.Group`、`Select`、`DatePicker` 部分样式属性未正确使用设计 token 的问题 ([#1704](https://github.com/sheinsight/shineout-next/pull/1704))

## 3.9.13-beta.16
2026-04-17
### 💅 Style
- 新增全局弹出层背景色 token，统一 `Select`、`Cascader`、`DatePicker`、`Dropdown`、`TreeSelect`、`Breadcrumb` 等组件的弹出面板背景色配置 ([#1698](https://github.com/sheinsight/shineout-next/pull/1698))
- ⚠️ 注意：上述弹出面板背景色不再读取 `selectPanelBackgroundColor`、`cascaderPanelBackgroundColor`、`datePickerPanelBackgroundColor`、`treeSelectPanelBackgroundColor`、`dropdownListBackgroundColor`，统一读取全局 token `Background-popup`（`--soui-background-popup`），且默认值固定为 `#FFFFFF`。通过覆盖 `Neutral-fill-*` 或上述组件 token 实现暗黑主题的项目，升级后弹层会显示白底，需要在暗黑主题中补充设置 `Background-popup`（该 token 在 3.9.13 beta 阶段曾命名为 `Color-bg-popup`，正式版已改名）；3.10.4-beta.1 起未设置时会回退到 `Neutral-fill-1`


## 3.9.13-beta.4
2026-04-02

### 💅 Style

- 修复多个组件（Alert、Cascader、Checkbox、DatePicker、Input、Menu、Radio、Textarea、Tree）图标大小未跟随字号联动的问题 ([#1682](https://github.com/sheinsight/shineout-next/pull/1682))

## 3.9.13-beta.1
2026-04-01
### 💅 Style
- 优化多个组件（Tag、Tabs、Input、Modal、Progress）的 Design Token，支持主题编辑器配置更多样式细节 ([#1676](https://github.com/sheinsight/shineout-next/pull/1676))

## 3.9.12-beta.4
2026-03-24
### 💅 Style
- 修正多个色系的 Design Token 颜色值，对齐 Ai 组件库设计规范 ([#1662](https://github.com/sheinsight/shineout-next/pull/1662))

## 3.9.9-beta.6
2026-01-30
### 💅 Style
- 优化多个组件的样式细节和交互体验，修复 `ButtonGroup`、`Cascader` 等组件的若干问题 ([#1611](https://github.com/sheinsight/shineout-next/pull/1611))

## 3.9.8-beta.3
2026-01-16
### 💅 Style
- 优化多个组件的RTL模式样式 ([#1585](https://github.com/sheinsight/shineout-next/pull/1585))


## 3.9.7-beta.9
2026-01-13
### 💅 Style
- 优化 normalize 和 jss-insertion-point 标签，增加 data-alita-ignore 属性，避免被微前端框架删除 ([#1578](https://github.com/sheinsight/shineout-next/pull/1578))

## 3.9.7-beta.6
2026-01-12
### 🐞 BugFix
- 修复树形数据类的组件可能报 "Cannot read properties of undefined (reading 'children')" 错误的问题 ([#1575](https://github.com/sheinsight/shineout-next/pull/1575))


## 3.9.5-beta.8
2025-12-29

### 🐞 BugFix
-  修复 `Select`、`TreeSelect`、`Cascader` 非 string 类型的 `placeholder` 在有输入值时重复显示了的问题 ([#1551](https://github.com/sheinsight/shineout-next/pull/1551))


## 3.9.5-beta.2
2025-12-23

### 🐞 BugFix
- 修复弹出层类组件在 CSS zoom 嵌套环境下使用 `absolute` 属性时位置偏移的问题 ([#1545](https://github.com/sheinsight/shineout-next/pull/1545))([#1546](https://github.com/sheinsight/shineout-next/pull/1546))


## 3.9.4-beta.7
2025-12-17
### 💅 Style
- 优化框类组件小尺寸字号下 `innerTitle` 的样式表现 ([#1536](https://github.com/sheinsight/shineout-next/pull/1536))


## 3.9.4-beta.5
2025-12-15

### 🐞 BugFix
-  修复 `Select`、`TreeSelect`、`Cascader` 设置 `onFilter` 时，非 string 类型的 `placeholder` 不显示的问题 ([#1534](https://github.com/sheinsight/shineout-next/pull/1534))


## 3.9.3-beta.9
2025-12-09

### 💅 Style
- `setJssConfig` 支持设置 styleAttributes 属性 ([#1515](https://github.com/sheinsight/shineout-next/pull/1515))


## 3.9.3-beta.1
2025-12-08

### 💅 Style
- 重构多个组件的图标尺寸 token，从固定尺寸改为基于字体尺寸 ([#1505](https://github.com/sheinsight/shineout-next/pull/1505))


## 3.9.1-beta.6
2025-11-26

### 🆕 Feature
-  `Select`、`TreeSelect`、`Cascader` 组件新增 `popupClassName` 属性 ([#1489](https://github.com/sheinsight/shineout-next/pull/1489))


## 3.9.0-beta.33
2025-11-25

### 💎 Enhancement
-  新增 utils.validate 方法的导出 ([#1479](https://github.com/sheinsight/shineout-next/pull/1479))


## 3.9.0-beta.32
2025-11-24

### 💎 Enhancement
-  框类选择组件的结果增加原生title属性的显示 ([#1479](https://github.com/sheinsight/shineout-next/pull/1479))

## 3.9.0-beta.29
2025-11-18

### 💎 Enhancement
- 优化组件动画过程中的交互响应，避免动画期间触发不必要的事件和重渲染([#1469](https://github.com/sheinsight/shineout-next/pull/1469))


## 3.9.0-beta.27
2025-11-17

### 💅 Style
- `Switch`、`Spin` 组件增强样式 token 配置([#1465](https://github.com/sheinsight/shineout-next/pull/1465))


## 3.9.0-beta.18
2025-11-05

### 🚀 Performance
- 升级 `reactive` 包，修复潜在的Symbol变量覆盖问题 ([#1450](https://github.com/sheinsight/shineout-next/pull/1450))


## 3.9.0-beta.17
2025-11-05

### 💅 Style
- style包新增 normalizeStyle、normalizeStyleId、jssInsertionPointId的导出 ([#1448](https://github.com/sheinsight/shineout-next/pull/1448))

## 3.9.0-beta.9
2025-10-24

### 💎 Enhancement
- 增强 `setToken` 功能,支持设置 CSS 自定义属性(CSS Variables)格式的变量(如 `--variable-name`) ([#1421](https://github.com/sheinsight/shineout-next/pull/1421))

## 3.8.8-beta.1
2025-10-27

### 💎 Enhancement

- 支持自定义 data 属性透传至对应 DOM 节点 ([#1429](https://github.com/sheinsight/shineout-next/pull/1429))

## 3.8.0-beta.16
2025-07-08

### 💅 Style
- 优化 `normalize` 和 `jss` 样式的插入位置，默认插入到 `document.head` 最前面 ([#1231](https://github.com/sheinsight/shineout-next/pull/1231))


## 3.8.0-beta.10
2025-07-08

### 💎 Enhancement
- 增加 `Radio` 和 `Checkbox` 的选中动画效果 ([#1230](https://github.com/sheinsight/shineout-next/pull/1230))

## 3.8.0-beta.4
2025-06-17

### 🐞 BugFix
- 修复 `utils` 导出名称错误的问题 ([#1187](https://github.com/sheinsight/shineout-next/pull/1187))


## 3.7.4-beta.1
2025-06-20

### 💎 Enhancement
- `setToken` 新增忽略扩展样式开关 `ignoreExtra` 用于屏蔽兼容老版本组件的额外 cssvar ([#1196](https://github.com/sheinsight/shineout-next/pull/1196))

## 3.7.0
2025-05-07

### 🆕 Feature
- 新增 `Skeleton` 骨架屏组件 ([#1100](https://github.com/sheinsight/shineout-next/pull/1100))

## 3.5.8
2025-01-20

### 💎 Enhancement
- 新增 `icons` 的导出: 所有组件内置的svg图标数据，可用于自定义图标 ([#931](https://github.com/sheinsight/shineout-next/pull/931))

## 3.5.4
2024-12-12

### 🆕 Feature
- 新增 `scopeNormalizeStyle` 方法，用于在组件外部重置初始化样式的作用域 ([#857](https://github.com/sheinsight/shineout-next/pull/857))

## 3.5.3
2024-12-04

### 💎 Enhancement
- 优化所有组件，加上统一格式的根className，例如'soui-button'

## 3.4.3
2024-10-14

### 💎 Enhancement
- 优化 `setConfig` 中 `spin` 的配置项，支持全局配置更多内容

## 3.4.0
2024-09-19

### 🆕 Feature
- 新增 `Badge` 徽标组件
- 新增 `Link` 链接组件

## 3.2.0
2024-06-14
### 🎨 Theme
- `Table` 新增不同尺寸下的文字、字重 token
- `Input` 新增 error 状态下的边框、背景 token
- `Datepicker` 组件触发器 token 同步 `Input`
- `Cascader` 组件触发器 token 同步 `Input`
- `TreeSelect` 组件触发器 token 同步 `Input`
- `Select` 组件触发器 token 同步 `Input`

### 🆕 Feature

- `Cascader` 新增 adjust 属性，支持取消自动调整展开，强制指定方向
- `Datepicker` 新增 adjust 属性，支持取消自动调整展开，强制指定方向
- `Dropdown` 新增 adjust 属性，支持取消自动调整展开，强制指定方向
- `TreeSelect` 新增 adjust 属性，支持取消自动调整展开，强制指定方向

## 3.1.29
2024-06-11
### 🐞 BugFix
- 修复主题 token 变量名错误的问题  ([#517](https://github.com/sheinsight/shineout-next/pull/517))

## 3.1.21
2024-05-31
### 🐞 BugFix
- `setConfig` 设置 `delay: 0` 无效的问题  ([#491](https://github.com/sheinsight/shineout-next/pull/491))

## 3.1.20
2024-05-30
### 🐞 BugFix
- `delay` 默认值设为 `200` 和 2.x 版本保持一致 ([#490](https://github.com/sheinsight/shineout-next/pull/490))

## 3.1.13
2024-05-20
### 🐞 BugFix
- 修复 SSR 场景下的一些报错 ([#459](https://github.com/sheinsight/shineout-next/pull/459))

## 3.1.2
2024-05-10
### 💎 Enhancement
- 调整组件默认的 Spin 类型为 `ring` ([#422](https://github.com/sheinsight/shineout-next/pull/422))

## 3.1.0
2024-05-09

### 🆕 Feature

- 所有组件支持 `rtl` 模式

### 🐞 BugFix

- 修复 `Table` 虚拟列表拖动到底部可能展示不全的问题

### 💎 Enhancement
- 优化 `Table` 固定表头的样式

### 💅 Style

- 优化 `Alert` `Form.Item` `Modal` `Popover` `Tooltip` `Upload` 单词换行样式 ([#375](https://github.com/sheinsight/shineout-next/pull/375))

### 🆎 Type

### 🎨 Theme

- 移除 `regular` 和 `medium` token，替换为 `font` 系列 token 并替换组件中所有引用
- 移除 `padding` 和 `margin` token，替换为 `spacing` 系列 token 并替换组件中所有引用
- 调整 `Button` 组件 `spacing` `radius` `weight` 类型 token 引用
- 调整 `setToken` 支持更新组件 token

