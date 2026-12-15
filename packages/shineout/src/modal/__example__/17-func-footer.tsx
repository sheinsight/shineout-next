/**
 * cn - 自定义底部
 *    -- 方法调用时 `footer` 支持传入函数，参数中包含默认的确定按钮 `ok`、取消按钮 `cancel` 以及关闭方法 `close`，可以对默认按钮重新排列或追加自定义按钮
 * en - Custom footer
 *    -- When called as a method, `footer` can be a function that receives the default `ok` / `cancel` buttons and the `close` method, so you can reorder the default buttons or append custom ones
 */
import React from 'react';
import { Modal, Button } from 'shineout';

const App: React.FC = () => {
  const confirm = () => {
    Modal.confirm({
      title: 'Save changes?',
      content: 'Your changes will be lost if you leave without saving.',
      onOk: () =>
        new Promise((resolve) => {
          setTimeout(() => resolve(true), 1000);
        }),
      text: { ok: 'Save', cancel: 'Cancel' },
      footer: ({ ok, cancel, close }) => [
        <Button key='discard' mode='text' type='danger' onClick={close}>
          Discard
        </Button>,
        cancel,
        ok,
      ],
    });
  };

  const info = () => {
    Modal.info({
      title: 'This is an info message',
      content: 'Custom footer for info method',
      footer: ({ close }) => (
        <Button type='primary' onClick={close}>
          I know
        </Button>
      ),
    });
  };

  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <Button onClick={confirm} mode='outline'>
        confirm
      </Button>
      <Button onClick={info} mode='outline'>
        info
      </Button>
    </div>
  );
};

export default App;
