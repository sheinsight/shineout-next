import React from 'react';
import { KeygenType, ObjectKey } from '@sheinx/hooks';
import { CommonType } from '../common/type';
import type { SemanticClassNames, SemanticStyles } from '../common/use-semantic';

export type SegmentedSemanticKey = 'root' | 'item' | 'thumb' | 'label';

export interface SegmentedClasses {
  rootClass: string;
  /**
   * 最外层容器
   */
  wrapper: string;
  wrapperSmall: string;
  wrapperLarge: string;
  /**
   * 撑满父容器宽度，每个选项等分宽度
   */
  wrapperBlock: string;
  /**
   * 垂直排列
   */
  wrapperVertical: string;
  /**
   * 选中项加粗
   */
  wrapperCheckedBold: string;
  /**
   * 选中项显示阴影
   */
  wrapperCheckedShadow: string;
  /**
   * 胶囊形状
   */
  wrapperRound: string;
  wrapperDisabled: string;
  /**
   * 选项
   */
  item: string;
  itemChecked: string;
  itemDisabled: string;
  /**
   * 选项文案
   */
  label: string;
  /**
   * 选中项的滑块背景
   */
  thumb: string;
  /**
   * 滑块已完成首次定位，开启位移动画
   */
  thumbReady: string;
  /**
   * 视觉隐藏的 input
   */
  input: string;
}

export interface SegmentedProps<DataItem, Value>
  extends Pick<CommonType, 'className' | 'size' | 'style'> {
  jssStyle?: {
    segmented?: () => SegmentedClasses;
  };
  /**
   * @en Semantic DOM classNames for internal nodes.
   * @cn 语义化 DOM 类名，用于定制内部节点样式。
   * @version 3.10.5
   */
  classNames?: SemanticClassNames<SegmentedSemanticKey>;
  /**
   * @en Semantic DOM styles for internal nodes.
   * @cn 语义化 DOM 行内样式，用于定制内部节点样式。
   * @version 3.10.5
   */
  styles?: SemanticStyles<SegmentedSemanticKey>;
  /**
   * @en The data items
   * @cn 数据项
   * @override any[]
   */
  data: DataItem[];
  /**
   * @en Key generator. When it is true, the data itself is used as the key. When it is a function, use its return value. When it is a string, use the value of that field, for example "id" is the same as (d) => d.id
   * @cn 生成每一项 key 的辅助方法。为 true 时，以数据项本身作为 key；为函数时，使用函数返回值；为 string 时，使用数据项中对应字段的值，如 "id" 相当于 (d) => d.id
   * @default index
   */
  keygen?: KeygenType<DataItem>;
  /**
   * @en When it is a string, return d\\[string]. When it is a function, return the result of the function.
   * @cn 为 string 时，返回 d\\[string]。为 function 时，返回函数结果
   * @default d => d
   */
  renderItem?: ObjectKey<DataItem> | ((data: DataItem, index: number) => React.ReactNode);
  /**
   * @en Format value. The default value returns the original data. When it is a string, the value is read from the data item as a key, equivalent to (d) => d[format]. When it is a function, use its return value
   * @cn 格式化 value。默认返回原始数据。为 string 时，会作为 key 从数据项中取值，相当于 (d) => d[format]；为函数时，以函数返回结果作为 value
   * @default d => d
   */
  format?: ObjectKey<DataItem> | ((data: DataItem) => Value);
  /**
   * @en By default, the result of the format function is used to compare whether it matches. When the data is regenerated and the same value comes from a different object, use prediction to decide whether it matches
   * @cn 默认使用 format 函数执行的结果来比较是否匹配。数据重新生成导致值相同但不是同一个对象时，可以通过 prediction 函数来判断是否匹配
   * @default (value, data) => value === format(data)
   */
  prediction?: (value: Value, data: DataItem) => boolean;
  /**
   * @en In the Form, value is taken over by the Form and the value will be invalid.
   * @cn 在 Form 中，value 会被表单接管，value 无效
   * @override any
   */
  value?: Value;
  /**
   * @en Default value
   * @cn 默认值，和 value 类型相同
   */
  defaultValue?: Value;
  /**
   * @en The callback function for changing value
   * @cn 值改变回调函数
   */
  onChange?: (value: Value, data: DataItem) => void;
  /**
   * @en The callback before the value is changed, when the return value is not empty, it will be used as the new value of the component
   * @cn 值改变前的回调，当返回值不为空时将作为组件的新值
   */
  beforeChange?: (value: Value) => Value | undefined;
  /**
   * @en When the value is true, disable all items. When the value is a function, disable the items for which the function returns true
   * @cn 为 true 时禁用全部选项；为函数时，根据函数返回结果禁用对应选项
   * @default false
   */
  disabled?: boolean | ((data: DataItem) => boolean);
  /**
   * @en Fill the width of the parent container, and every item gets an equal width
   * @cn 撑满父容器宽度，每个选项等分宽度
   * @default false
   */
  block?: boolean;
  /**
   * @en Arrange the items vertically
   * @cn 垂直排列选项
   * @default false
   */
  vertical?: boolean;
  /**
   * @en Shape of the container and the thumb
   * @cn 容器和滑块的形状，round 为胶囊形
   * @default 'default'
   */
  shape?: 'default' | 'round';
  /**
   * @en Make the font of the checked item bold. Note that bold text is wider, so the width of the item changes when it is switched
   * @cn 选中项的字体加粗。注意加粗后文字更宽，切换选中项时该项的宽度会发生变化
   * @default false
   * @version 3.10.5
   */
  checkedBold?: boolean;
  /**
   * @en Show a shadow on the checked item
   * @cn 选中项显示阴影
   * @default false
   * @version 3.10.5
   */
  checkedShadow?: boolean;
}
