/**
 * cn - validate 未 catch
 *    -- 自定义表单组件（Form.Field）+ required 规则，通过外部按钮调用 formRef.validate()。校验失败时 validate 会 reject FormError，调用方不 catch 就会在控制台报 Uncaught (in promise) FormError
 *    -- 对比：validateFields 内部已吞掉 reject，不会报错；validate().catch / validateFieldsWithValue 由调用方处理
 * en - validate uncaught
 *    -- A custom component in Form.Field with a required rule, validated from an outside button. validate() rejects with FormError when it fails, so an uncaught call logs "Uncaught (in promise)" in the console
 */
import React, { useEffect, useRef, useState } from 'react';
import { Button, Form, Rule, TYPE } from 'shineout';

type FormRef = TYPE.Form.Ref<any>;

function CustomInput(props: any) {
  const { value = '', status, onChange } = props;
  const style = { border: `solid 1px ${status === 'error' ? 'red' : '#ccc'}`, outline: 'none' };
  return <input style={style} value={value} onChange={(e) => onChange(e.target.value)} />;
}

const rules = Rule();

const App: React.FC = () => {
  const formRef = useRef<FormRef>();
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (msg: string) => setLogs((prev) => [...prev, msg]);

  // 捕获未处理的 Promise rejection，页面上直接看到结果（同时控制台也会有 Uncaught 报错）
  useEffect(() => {
    const handler = (e: PromiseRejectionEvent) => {
      addLog(`[unhandledrejection] ${e.reason?.name}: ${e.reason?.message}`);
    };
    window.addEventListener('unhandledrejection', handler);
    return () => window.removeEventListener('unhandledrejection', handler);
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <Button
          type='danger'
          onClick={() => {
            addLog('点击：validate()（未 catch）');
            formRef.current?.validate();
          }}
        >
          validate()：未 catch，会报 Uncaught
        </Button>
        <Button
          onClick={() => {
            addLog('点击：validate().catch()');
            formRef.current
              ?.validate()
              .then(() => addLog('validate 成功'))
              .catch((e: Error) => addLog(`validate 失败，已 catch：${e.message}`));
          }}
        >
          validate().catch()
        </Button>
        <Button
          onClick={async () => {
            addLog('点击：async/await + try/catch');
            try {
              await formRef.current?.validate();
              addLog('validate 成功');
            } catch (e: any) {
              addLog(`validate 失败，已 try/catch：${e.message}`);
            }
          }}
        >
          try/catch 写法
        </Button>
        <Button
          onClick={() => {
            addLog('点击：validateFields()');
            formRef.current?.validateFields([]).then(() => addLog('validateFields 已 resolve（内部吞掉了 reject）'));
          }}
        >
          validateFields()：不报错
        </Button>
        <Button
          onClick={() => {
            addLog('点击：validateFieldsWithValue()');
            formRef.current
              ?.validateFieldsWithValue()
              .then(() => addLog('validateFieldsWithValue 成功'))
              .catch((e: any) =>
                addLog(`validateFieldsWithValue 失败：${JSON.stringify(e.errorFields)}`),
              );
          }}
        >
          validateFieldsWithValue()
        </Button>
        <Button onClick={() => formRef.current?.clearValidate()}>clearValidate</Button>
        <Button onClick={() => setLogs([])}>清空日志</Button>
      </div>

      <Form
        style={{ maxWidth: 500 }}
        formRef={(f) => (formRef.current = f)}
        onSubmit={(d) => addLog(`onSubmit 校验通过：${JSON.stringify(d)}`)}
        onError={(e) => addLog(`onError（submit 内部已处理 reject，不会报 Uncaught）：${e?.message}`)}
      >
        <Form.Item required label='自定义组件'>
          <Form.Field name='custom' rules={[rules.required('不能为空')]}>
            <CustomInput />
          </Form.Field>
        </Form.Item>
        <Form.Item label=''>
          <Form.Submit>Submit：不报错</Form.Submit>
        </Form.Item>
      </Form>

      <div style={{ marginTop: 12, fontFamily: 'monospace', fontSize: 12 }}>
        {logs.length === 0 ? '字段保持为空，依次点击按钮，对比页面日志与控制台' : null}
        {logs.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </div>
  );
};

export default App;
