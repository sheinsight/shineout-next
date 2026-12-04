/**
 * cn - 在 Form 中使用
 *    -- 通过 `name` 与 Form 绑定，`value` 由 Form 接管，支持校验规则
 * en - In Form
 *    -- Bind to Form through `name`. The `value` is taken over by Form and rules are supported
 */
import React from 'react';
import { Form, Segmented } from 'shineout';

const App: React.FC = () => (
  <Form
    labelWidth={80}
    initValidate
    value={{ period: 'Weekly' }}
    onSubmit={(v) => console.log(v)}
  >
    <Form.Item label='Period'>
      <Segmented name='period' keygen data={['Daily', 'Weekly', 'Monthly']} />
    </Form.Item>
    <Form.Item label=''>
      <Form.Submit>Submit</Form.Submit>
    </Form.Item>
  </Form>
);

export default App;
