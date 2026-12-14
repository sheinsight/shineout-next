/**
 * cn - 遮罩跟随最上层
 *    -- 多层 Modal 场景下，给每一层 Modal 设置 `maskFollowTop`，遮罩会始终跟随最上层的 Modal 显示，下层 Modal 不再显示遮罩。上层关闭后，下层遮罩自动恢复
 *    -- 需要在每一层上都设置，未设置的 Modal 仍按默认规则显示遮罩，可能出现两层遮罩叠加；与 `forceMask` 同时设置时以 `maskFollowTop` 为准
 * en - Mask follows the top layer
 *    -- In multi-layer Modal scenarios, set `maskFollowTop` on every Modal. The mask always follows the topmost Modal and lower Modals hide their mask. When the upper Modal closes, the mask of the lower one is shown again
 *    -- Set it on every layer. A Modal without it still shows the mask by the default rule, so two masks may overlap. When used together with `forceMask`, `maskFollowTop` takes precedence
 */
import React, { useState } from 'react';
import { Modal, Button } from 'shineout';

const App: React.FC = () => {
  const [current, setCurrent] = useState(0);

  const show = (v: number) => setCurrent(v);

  return (
    <div>
      <Button mode='outline' onClick={() => show(1)}>
        click me
      </Button>

      {[1, 2, 3].map((i) => (
        <Modal
          key={i}
          maskFollowTop
          width={400}
          top={`calc(10vh + ${(i - 1) * 60}px)`}
          style={{ left: (i - 2) * 100 }}
          visible={current >= i}
          title={`Modal Title ${i}`}
          onClose={() => show(i - 1)}
          footer={
            i < 3 && (
              <Button type='primary' onClick={() => show(i + 1)}>
                Next Level
              </Button>
            )
          }
        >
          <p>{`Level ${i}`}. Only the topmost Modal shows the mask.</p>
        </Modal>
      ))}
    </div>
  );
};

export default App;
