/**
 * cn - 自定义确认框
 *    -- 通过 `icon` 自定义标题前的图标，传入 `false` 可以隐藏图标
 *    -- `footer` 支持传入函数，参数中包含默认的确定按钮 `ok`、取消按钮 `cancel` 以及关闭方法 `close`
 * en - Custom confirm
 *    -- Use `icon` to customize the icon before the title, pass `false` to hide it
 *    -- `footer` can be a function that receives the default `ok` / `cancel` buttons and the `close` method
 */
import React from 'react';
import { Button, Popover } from 'shineout';

const StarIcon = (
  <svg width='100%' height='100%' viewBox='0 0 24 24' fill='#FAAD14'>
    <path d='M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z' />
  </svg>
);

const App: React.FC = () => (
  <div style={{ display: 'flex', gap: 12 }}>
    <Button mode='outline'>
      <Popover.Confirm
        title='Add to favorites?'
        icon={StarIcon}
        okType='primary'
        onOk={() => console.log('ok')}
        footer={({ ok, cancel, close }) => [
          <Button key='later' size='small' mode='text' onClick={close}>
            Later
          </Button>,
          cancel,
          ok,
        ]}
      >
        This item will be added to your favorites.
      </Popover.Confirm>
      Custom icon
    </Button>

    <Button mode='outline'>
      <Popover.Confirm title='Tips' icon={false} onOk={() => console.log('ok')}>
        Are you sure you want to delete this content ?
      </Popover.Confirm>
      Without icon
    </Button>
  </div>
);

export default App;
