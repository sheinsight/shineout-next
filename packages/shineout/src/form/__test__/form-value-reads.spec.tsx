import React from 'react';
import { render } from '@testing-library/react';
import { Form } from 'shineout';
import type { FormRef } from '../form.type';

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
});
