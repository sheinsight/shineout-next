import React, { useState } from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { Form, Input } from 'shineout';
import type { FormRef } from '../form.type';

afterEach(cleanup);

function data(read: () => string) {
  return {
    rows: [
      {
        get label() {
          return read();
        },
      },
    ],
  };
}

describe('Form value snapshots', () => {
  it('clones a value obtained from a different empty form on mount', () => {
    const formRef: { current?: FormRef<Record<string, string>> } = {};
    const { rerender } = render(<Form key='initial' formRef={formRef} />);
    const value = formRef.current!.getValue();
    expect(value).toEqual({});
    rerender(<Form key='next' formRef={formRef} value={value} />);
    expect(formRef.current!.getValue()).not.toBe(value);
    expect(formRef.current!.getValue()).toEqual({});

    rerender(<Form key='next' formRef={formRef} value={undefined} />);
    const cleared = formRef.current!.getValue();
    expect(cleared).toEqual({});
    rerender(<Form key='final' formRef={formRef} value={cleared} />);
    expect(formRef.current!.getValue()).not.toBe(cleared);
  });

  it('reads nested data only when adopting an external value', () => {
    const first = jest.fn(() => 'one');
    const second = jest.fn(() => 'two');
    const a = data(first);
    const b = data(second);
    const formRef: { current?: FormRef<typeof a> } = {};
    const { rerender } = render(<Form formRef={formRef} value={a} />);
    expect(formRef.current!.getValue('rows[0].label')).toBe('one');
    expect(formRef.current!.getValue('rows')).not.toBe(a.rows);
    first.mockClear();

    rerender(<Form formRef={formRef} value={a} disabled />);
    expect(first).not.toHaveBeenCalled();
    rerender(<Form formRef={formRef} value={b} />);
    expect(second).toHaveBeenCalledTimes(1);
    expect(formRef.current!.getValue('rows[0].label')).toBe('two');
    expect(formRef.current!.getValue('rows')).not.toBe(b.rows);
    rerender(<Form formRef={formRef} value={a} />);
    expect(first).toHaveBeenCalledTimes(1);
    expect(formRef.current!.getValue('rows[0].label')).toBe('one');
  });

  it('handles null, undefined, and object transitions without losing updates (PR #548 / #285)', () => {
    const onChange = jest.fn();
    let form: FormRef<Record<string, any>>;
    const { container, rerender } = render(
      <Form value={null as any} onChange={onChange} formRef={(f: any) => (form = f)}>
        <Input name='a' delay={0} />
      </Form>,
    );
    expect(form!.getValue()).toEqual({});
    expect(container.querySelector('input')!.value).toBe('');

    rerender(
      <Form value={{ a: 'hello' }} onChange={onChange} formRef={(f: any) => (form = f)}>
        <Input name='a' delay={0} />
      </Form>,
    );
    expect(form!.getValue()).toEqual({ a: 'hello' });
    expect(container.querySelector('input')!.value).toBe('hello');

    rerender(
      <Form value={null as any} onChange={onChange} formRef={(f: any) => (form = f)}>
        <Input name='a' delay={0} />
      </Form>,
    );
    expect(form!.getValue()).toEqual({});
    expect(container.querySelector('input')!.value).toBe('');

    rerender(
      <Form value={undefined} onChange={onChange} formRef={(f: any) => (form = f)}>
        <Input name='a' delay={0} />
      </Form>,
    );
    expect(form!.getValue()).toEqual({});
    fireEvent.change(container.querySelector('input')!, { target: { value: 'typed' } });
    expect(form!.getValue()).toEqual({ a: 'typed' });

    rerender(
      <Form value={{ a: 'again' }} onChange={onChange} formRef={(f: any) => (form = f)}>
        <Input name='a' delay={0} />
      </Form>,
    );
    expect(form!.getValue()).toEqual({ a: 'again' });
    expect(container.querySelector('input')!.value).toBe('again');
  });

  it('does not re-clone untouched nested fields when onChange returns the internal value (PR #506)', () => {
    const bReads = jest.fn(() => 'keep');
    const initial = {
      a: 'init',
      nested: {
        get b() {
          return bReads();
        },
      },
    };
    let form: FormRef<typeof initial>;
    const App = () => {
      const [val, setVal] = useState<any>(initial);
      return (
        <Form value={val} onChange={setVal} formRef={(f: any) => (form = f)}>
          <Input name='a' delay={0} />
        </Form>
      );
    };
    const { container } = render(<App />);
    expect(bReads).toHaveBeenCalledTimes(1);
    bReads.mockClear();

    fireEvent.change(container.querySelector('input')!, { target: { value: 'changed' } });
    expect(form!.getValue()).toEqual({ a: 'changed', nested: { b: 'keep' } });
    expect(bReads).not.toHaveBeenCalled();
  });

  it('keeps independent empty objects per form and preserves deepClone=false reference and field defaultValue', () => {
    let f1: FormRef<Record<string, any>>;
    let f2: FormRef<Record<string, any>>;
    const { container, rerender } = render(
      <>
        <Form formRef={(f: any) => (f1 = f)}>
          <Input name='a' defaultValue='def' />
        </Form>
        <Form formRef={(f: any) => (f2 = f)}>
          <Input name='a' />
        </Form>
      </>,
    );
    expect(container.querySelector('input')!.value).toBe('def');
    expect(f1!.getValue()).toEqual({ a: 'def' });
    expect(f2!.getValue()).toEqual({});
    expect(f1!.getValue()).not.toBe(f2!.getValue());

    const obj = { a: 'shared' };
    rerender(
      <Form deepClone={false} value={undefined} formRef={(f: any) => (f1 = f)}>
        <Input name='a' />
      </Form>,
    );
    expect(f1!.getValue()).toEqual({});
    rerender(
      <Form deepClone={false} value={obj} formRef={(f: any) => (f1 = f)}>
        <Input name='a' />
      </Form>,
    );
    expect(f1!.getValue()).toBe(obj);
  });
});
