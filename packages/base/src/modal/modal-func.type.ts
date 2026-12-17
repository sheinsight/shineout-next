import { ReactNode } from 'react';
import { ModalProps } from './modal.type';

/**
 * @title ModalMethods
 */
interface ModalFunctionExternalOptions {
  /**
   * @en Content body
   * @cn 提示内容主体
   */
  content?: ReactNode;

  /**
   * @en The event is triggered when the cancel button is clicked.
   * @cn 点击取消按钮时触发事件，仅在 confirm 方法中有效
   */
  onCancel?: () => void;

  /**
   * @en The event is triggered when the modal is closed.
   * @cn 关闭 Modal 时触发
   */
  onClose?: () => void;

  /**
   * @en The event is triggered when the ok button is clicked.
   * @cn 点击确定按钮时触发事件，返回 Promise 时，会在 Promise resolve 后关闭Modal
   */
  onOk?: () => void | Promise<any>;

  /**
   * @en The text of button
   * @cn 按钮文字
   * @default { ok: 'Ok', cancel: 'Cancel' }
   */
  text?: { ok?: string; cancel?: string };

  /**
   * @en auto focus button
   * @cn 默认聚焦的按钮
   */
  autoFocusButton?: 'ok' | 'cancel';

  /**
   * @en The content at the bottom. When it is a function, it receives the default ok / cancel buttons and the close method, and the return value is rendered as the footer
   * @cn 底部内容。为函数时，参数为默认的确定按钮 ok、取消按钮 cancel 以及关闭方法 close，返回值作为底部内容渲染
   * @version 3.10.5
   */
  footer?: ReactNode | ((info: ModalFooterRenderInfo) => ReactNode);
}

export interface ModalFooterRenderInfo {
  /**
   * @en default ok button
   * @cn 默认的确定按钮
   */
  ok: ReactNode;
  /**
   * @en default cancel button
   * @cn 默认的取消按钮
   */
  cancel: ReactNode;
  /**
   * @en close the modal
   * @cn 关闭弹框
   */
  close: () => void;
}

export interface ModalOptions
  extends ModalFunctionExternalOptions,
    Omit<ModalProps, 'destroy' | 'visible' | 'type' | 'footer'> {}
