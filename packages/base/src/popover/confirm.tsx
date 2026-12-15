import React, { useState } from 'react';
import Popover from './popover';
import Alert from '../alert';
import Button from '../button';
import { getLocale, useConfig } from '../config';
import { PopoverConfirmProps } from './confirm.type';

const Confirm = (props: PopoverConfirmProps) => {
  const [ok, setOk] = useState(false);
  const [cancel, setCancel] = useState(false);
  const { locale } = useConfig();

  const handleOk = (close: () => void) => {
    const { onOk } = props;
    let callback: Promise<any> | void = undefined;
    if (onOk) callback = onOk();
    if (callback && typeof callback.then === 'function') {
      setOk(true);
      (callback as Promise<any>).then(() => {
        close();
        setOk(false);
      }).catch(() => {
        setOk(false);
      });
    } else {
      close();
    }
  };

  const handleCancel = (close: () => void) => {
    const { onCancel } = props;
    let callback: Promise<any> | void = undefined;
    if (onCancel) callback = onCancel();
    if (callback && typeof callback.then === 'function') {
      setCancel(true);
      (callback as Promise<any>).then(() => {
        close();
        setCancel(false);
      }).catch(() => {
        setCancel(false);
      });
    } else {
      close();
    }
  };

  const {
    children,
    type = 'confirmwarning',
    text,
    onOk: _ok,
    okType = 'danger',
    onCancel: _cancel,
    icon = true,
    jssStyle,
    title,
    footer,
    ...other
  } = props;

  const popoverStyle = jssStyle?.popover?.();

  const renderFooter = (close: () => void) => {
    const cancelButton = (
      <Button
        key='cancel'
        jssStyle={jssStyle}
        loading={cancel}
        mode={'outline'}
        size='small'
        onClick={() => {
          handleCancel(close);
        }}
      >
        {getLocale(locale, 'cancel', text)}
      </Button>
    );
    const okButton = (
      <Button
        key='ok'
        jssStyle={jssStyle}
        loading={ok}
        size='small'
        type={okType}
        onClick={() => {
          handleOk(close);
        }}
      >
        {getLocale(locale, 'ok', text)}
      </Button>
    );
    let content: React.ReactNode = [cancelButton, okButton];
    if (typeof footer === 'function') {
      content = footer({ ok: okButton, cancel: cancelButton, close });
    } else if (footer !== undefined) {
      content = footer;
    }
    if (content === null || content === false) return null;
    return <div className={popoverStyle?.footer}>{content}</div>;
  };

  return (
    <Popover {...other} trigger='click' jssStyle={jssStyle}>
      {(close) => (
        <div className={popoverStyle?.confirm}>
          <Alert
            className={popoverStyle?.mention}
            jssStyle={jssStyle}
            type={type as any}
            title={title}
            titleClassName={popoverStyle?.mentionTitle}
            icon={icon}
            iconClassName={popoverStyle?.mentionIcon}
          >
            {children}
          </Alert>

          {renderFooter(close)}
        </div>
      )}
    </Popover>
  );
};

export default Confirm;
