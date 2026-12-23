/**
 * cn - 周选择器 startOfWeek 与 defaultValue
 *    -- 设置 `startOfWeek` 后，默认值的前置格式化需与输入框使用同一周起始日，Form 的值与输入框显示应一致
 * en - Week picker startOfWeek with defaultValue
 *    -- When `startOfWeek` is set, the default value should be formatted with the same week start as the input, so the Form value matches the display
 */
import React from 'react';
import { DatePicker, Form } from 'shineout';

const App: React.FC = () => {
  const [value, setValue] = React.useState<any>({});

  return (
    <Form value={value} onChange={setValue} style={{ maxWidth: 480 }}>
      <Form.Field label='startOfWeek=1（期望 2026-53）'>
        <DatePicker name='monday' type='week' startOfWeek={1} defaultValue='2027-01-01' />
      </Form.Field>
      <Form.Field label='startOfWeek=0（期望 2027-01）'>
        <DatePicker name='sunday' type='week' startOfWeek={0} defaultValue='2027-01-01' />
      </Form.Field>
      <pre>{JSON.stringify(value, null, 2)}</pre>
    </Form>
  );
};

export default App;
