import React from 'react';
import { PopoverProps } from './popover.type';
import { ButtonProps } from '../button/button.type';
import { AlertProps } from '../alert/alert.type';

export type ButtonType = ButtonProps['type'];
export interface PopoverConfirmProps extends Omit<PopoverProps, 'type'> {
  /**
   * @en button text
   * @cn 按钮文字
   * @default { ok: 'Ok', cancel: 'Cancel' }
   */
  text?: {
    ok?: string;
    cancel?: string;
  };
  /**
   * @en ok button click callback, will close tooltip while returned promise resolve
   * @cn 点击确定按钮时触发事件，返回 Promise 时，会在 Promise resolve 后关闭 Popover
   */
  onOk?: () => void | Promise<any>;
  /**
   * @en cancel button click callback, will close tooltip while returned promise resolve
   * @cn 点击取消按钮时触发事件，返回 Promise 时，会在 Promise resolve 后关闭 Popover
   */
  onCancel?: () => void | Promise<any>;
  /**
   * @en ok button's type, same with [Button](/components/Button) type
   * @cn 确认按钮的类型，与 [Button](/components/Button) 类型相同
   * @default "danger"
   */
  okType?: ButtonType;
  /**
   * @en custom icon
   * @cn 自定义Icon
   */
  icon?: AlertProps['icon'];
  /**
   * @en Pop-up content.
   * @cn 弹出显示内容
   */
  children?: React.ReactNode;
  /**
   * @en same with [Alert](/components/Alert) type
   * @cn 类型同 [Alert](/components/Alert) type 属性
   * @default "confirmwarning"
   */
  type?: AlertProps['type'];
  /**
   * @en title
   * @cn 标题
   */
  title?: React.ReactNode;
  /**
   * @en Custom footer. When it is a function, it receives the default ok / cancel buttons and the close method, and the return value is rendered as the footer
   * @cn 自定义底部内容。为函数时，参数为默认的确定按钮 ok、取消按钮 cancel 以及关闭方法 close，返回值作为底部内容渲染
   * @version 3.10.5
   */
  footer?: React.ReactNode | ((info: PopoverConfirmFooterRenderInfo) => React.ReactNode);
}

export interface PopoverConfirmFooterRenderInfo {
  /**
   * @en default ok button
   * @cn 默认的确定按钮
   */
  ok: React.ReactNode;
  /**
   * @en default cancel button
   * @cn 默认的取消按钮
   */
  cancel: React.ReactNode;
  /**
   * @en close the popover
   * @cn 关闭弹出层
   */
  close: () => void;
}
