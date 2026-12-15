/**
 * cn - 自定义标题图标
 *    -- 通过 `icon` 属性自定义标题前的图标，传入 `false` 可以隐藏图标，组件形式和方法调用均支持
 * en - Custom title icon
 *    -- Use `icon` to customize the icon before the title, pass `false` to hide it. Works for both the component and the methods
 */
import React, { useState } from 'react';
import { Modal, Button } from 'shineout';

const StarIcon = (
  <svg width='100%' height='100%' viewBox='0 0 24 24' fill='#FAAD14'>
    <path d='M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z' />
  </svg>
);

const App: React.FC = () => {
  const [visible, setVisible] = useState(false);

  const confirm = () => {
    Modal.confirm({
      title: 'Add to favorites?',
      content: 'This item will be added to your favorites.',
      icon: StarIcon,
    });
  };

  const confirmWithoutIcon = () => {
    Modal.confirm({
      title: 'Confirm without icon',
      content: 'Set icon to false to hide the default icon.',
      icon: false,
    });
  };

  return (
    <div style={{ display: 'flex', gap: 12 }}>
      <Button mode='outline' onClick={() => setVisible(true)}>
        component
      </Button>
      <Button mode='outline' onClick={confirm}>
        confirm
      </Button>
      <Button mode='outline' onClick={confirmWithoutIcon}>
        confirm without icon
      </Button>

      <Modal
        visible={visible}
        width={500}
        icon={StarIcon}
        title='Modal Title with Custom Icon'
        onClose={() => setVisible(false)}
        footer={
          <Button type='primary' onClick={() => setVisible(false)}>
            Ok
          </Button>
        }
      >
        The body is indented to align with the title when an icon is present.
      </Modal>
    </div>
  );
};

export default App;
