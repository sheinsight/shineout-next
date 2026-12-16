// 此文件受脚本控制，修改后将自动同步 type.ts segmented.ts 的内容
// This file is script-controlled and any changes made will be automatically synchronized with the type.ts and segmented.ts files.

/**
 * 描述词典
 * 用于生成文本。
 * 描述词典变量名称为 组件名称 + TokenDescription。请勿修改变量命名，否则将导致 token 无法生成。
 */
const segmentedTokenDescription = {
  segmented: '分段控制器',
  item: '选项',
  thumb: '滑块',
  checked: '选中状态下的',
  shadow: '阴影',
  weight: '字重',
};

/**
 * token 值映射表
 * 用于生成 token 的值，修改保存后将自动同步 type.ts segmented.ts 的内容。
 * 值映射表变量名称为 组件名称 + TokenValue。请勿修改变量命名，否则将导致 token 无法生成。
 * 该映射表将根据规则自动生成，并与公共 token 进行合并。若有相同 token，将覆盖公共 token。默认不包含公共 token，除非在映射表中添加覆盖。
 * 注意，该映射表的内容不与 segmentedRules 强关联，非 segmentedRules 规则内的 token 需手动增加或删减。
 */
const segmentedTokenValue = {};

const segmentedTokenExtraValue = {
  background: { color: 'Neutral-fill-2' },
  border: { radius: 'Radius-default' },
  padding: 'Spacing-3',
  font: { color: 'Neutral-text-5', size: 'Font-14', weight: 'Weight-regular' },
  item: { padding: { x: 'Spacing-12', y: 'Spacing-2' } },
  thumb: { background: { color: 'Neutral-fill-1' }, shadow: 'Shadow-1' },
  hover: { font: { color: 'Neutral-text-5' }, background: { color: 'Neutral-fill-3' } },
  active: { background: { color: 'Neutral-fill-4' } },
  focus: { border: { color: 'Brand-6' } },
  round: { border: { radius: 'Radius-full' } },
  checked: { font: { color: 'Neutral-text-5', weight: 'Weight-medium' } },
  disabled: { font: { color: 'Neutral-text-2' } },
  small: { font: { size: 'Font-12' }, padding: 'Spacing-2', border: { radius: 'Radius-default' }, item: { padding: { x: 'Spacing-8', y: 'Spacing-0' } } },
  large: { font: { size: 'Font-16' }, padding: 'Spacing-4', border: { radius: 'Radius-default' }, item: { padding: { x: 'Spacing-16', y: 'Spacing-4' } } },
};

module.exports = {
  segmentedTokenValue,
  segmentedTokenExtraValue,
  segmentedTokenDescription,
};
