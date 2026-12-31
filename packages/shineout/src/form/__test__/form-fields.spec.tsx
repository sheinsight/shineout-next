import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Form, Input, Rule, TYPE } from 'shineout';

const rules = Rule();
afterEach(cleanup);

describe('Form.FieldSet', () => {
  test('inserts on both sides of a row, edits the shifted row and returns to the empty state', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    render(
      <Form formRef={form} defaultValue={{ people: [] }}>
        <Form.FieldSet<{ name: string; active?: boolean }[]>
          name='people'
          empty={(insert) => (
            <button type='button' onClick={() => insert({ name: 'B' })}>
              Add first
            </button>
          )}
        >
          {({ value, index, onAppend, onInsert, onChange, onRemove }) => (
            <>
              <Input name='name' />
              <button type='button' onClick={() => onInsert({ name: 'A' })}>
                Before {index}
              </button>
              <button type='button' onClick={() => onAppend({ name: 'C' })}>
                After {index}
              </button>
              <button type='button' onClick={() => onChange({ ...value, active: true })}>
                Activate {index}
              </button>
              <button type='button' onClick={onRemove}>
                Remove {index}
              </button>
            </>
          )}
        </Form.FieldSet>
      </Form>,
    );
    const click = async (text: string) => {
      await act(async () => {
        fireEvent.click(screen.getByText(text));
      });
    };
    await click('Add first');
    expect(screen.getByRole('textbox')).toHaveValue('B');
    await click('Before 0');
    await click('After 1');
    expect(form.current!.getValue('people')).toEqual([{ name: 'A' }, { name: 'B' }, { name: 'C' }]);
    await act(async () => {
      fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: 'Updated' } });
    });
    await click('Activate 1');
    expect(form.current!.getValue('people[1]')).toEqual({ name: 'Updated', active: true });
    await click('Remove 0');
    expect(screen.getAllByRole('textbox')[0]).toHaveValue('Updated');
    expect(form.current!.getValue('people')).toEqual([
      { name: 'Updated', active: true },
      { name: 'C' },
    ]);
    await click('Remove 1');
    await click('Remove 0');
    expect(form.current!.getValue('people')).toEqual([]);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('Add first')).toBeInTheDocument();
  });

  test('skipping child validation for a row update does not suppress later validation', async () => {
    jest.useFakeTimers();
    try {
      const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
      render(
        <Form formRef={form} defaultValue={{ rows: [{ name: 'A' }] }}>
          <Form.FieldSet<{ name: string }[]> name='rows'>
            {({ onChange }) => (
              <Form.Item>
                <Input name='name' rules={[rules.required('Name required')]} />
                <button type='button' onClick={() => onChange({ name: '' }, { validate: false })}>
                  Edit later
                </button>
              </Form.Item>
            )}
          </Form.FieldSet>
        </Form>,
      );
      await act(async () => {
        fireEvent.click(screen.getByText('Edit later'));
      });
      expect(screen.getByRole('textbox')).toHaveValue('');
      expect(screen.queryByText('Name required')).toBeNull();
      await act(async () => {
        jest.advanceTimersByTime(1);
        await expect(form.current!.validateFieldsWithError('rows')).rejects.toMatchObject({
          message: 'Name required',
        });
      });
      expect(screen.getByText('Name required')).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  test('a nested custom range writes both values before either is validated', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const validate = jest.fn((_value, data, done) => {
      done(data.slot.start < data.slot.end ? true : new Error('Invalid period'));
    });
    render(
      <Form
        formRef={form}
        defaultValue={{ slot: { start: '08', end: '09' } }}
        rules={{ slot: { start: [validate] } }}
      >
        <Form.FieldSet name='slot'>
          <Form.Item>
            <Form.Field<string[]> name={['start', 'end']} defaultValue={['06', '07']}>
              {({ value, onChange }) => (
                <button type='button' onClick={() => onChange(['10', '11'])}>
                  {value?.join('–')}
                </button>
              )}
            </Form.Field>
          </Form.Item>
        </Form.FieldSet>
      </Form>,
    );
    await act(async () => {
      fireEvent.click(screen.getByText('08–09'));
    });
    expect(validate).toHaveBeenCalledWith(
      '10',
      { slot: { start: '10', end: '11' } },
      expect.any(Function),
      expect.anything(),
    );
    expect(screen.queryByText('Invalid period')).toBeNull();
    expect(screen.getByText('10–11')).toBeInTheDocument();
    await act(async () => form.current!.set({ 'slot.end': undefined }, { forceUpdate: true }));
    expect(screen.getByText('10–07')).toBeInTheDocument();
  });
});

describe('Form.Field and Form.Flow', () => {
  test('clearing a pair to undefined removes both defaults and the server error', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    render(
      <Form
        formRef={form}
        defaultValue={{ start: '09', end: '12' }}
        error={{ end: 'Unavailable' }}
        removeUndefined={false}
      >
        <Form.Item>
          <Form.Field<string[]>
            name={['start', 'end']}
            defaultValue={['05', '06']}
            clearToUndefined
          >
            {({ value, onChange }) => (
              <button type='button' onClick={() => onChange([])}>
                Clear {value?.join('–')}
              </button>
            )}
          </Form.Field>
        </Form.Item>
      </Form>,
    );
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByText('Clear 09–12'));
    });
    expect(form.current!.getValue()).toStrictEqual({ start: undefined, end: undefined });
    expect(screen.getByText('Clear –')).toBeInTheDocument();
    expect(screen.queryByText('Unavailable')).toBeNull();
  });

  test('an unmounted control loses its value and errors while a reserved sibling keeps its value', async () => {
    jest.useFakeTimers();
    try {
      const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
      const view = (visible: boolean) => (
        <Form formRef={form} defaultValue={{ detail: '', note: 'Keep' }}>
          {visible && (
            <>
              <Form.Item>
                <Input
                  name='detail'
                  reserveAble={false}
                  rules={[rules.required('Missing detail')]}
                />
              </Form.Item>
              <Input name='note' reserveAble />
            </>
          )}
        </Form>
      );
      const { rerender } = render(view(true));
      await act(async () => {
        await expect(form.current!.validate()).rejects.toMatchObject({ message: 'Missing detail' });
      });
      expect(screen.getByText('Missing detail')).toBeInTheDocument();
      rerender(view(false));
      await act(async () => {
        jest.advanceTimersByTime(100);
      });
      expect(form.current!.getValue()).toStrictEqual({ note: 'Keep' });
      rerender(view(true));
      expect(screen.queryByText('Missing detail')).toBeNull();
      expect(screen.getAllByRole('textbox')[1]).toHaveValue('Keep');
    } finally {
      jest.useRealTimers();
    }
  });

  test('the parent and nested form hooks share current values with a strict flow', async () => {
    const Fill = () => {
      const form = Form.useFormInstance();
      return (
        <button type='button' onClick={() => form.set({ city: 'Oslo' })}>
          Fill
        </button>
      );
    };
    const Demo = () => {
      const [form, setForm] = Form.useForm();
      return (
        <Form setForm={setForm} defaultValue={{ city: 'Roma', country: 'IT' }}>
          <Input name='city' />
          <Fill />
          <Form.Flow strict names={['city', 'country']}>
            {(datum) => (
              <button type='button' onClick={() => datum!.set({ city: 'Lima', country: 'PE' })}>
                {datum!.get('city')} / {datum!.get('country')}
              </button>
            )}
          </Form.Flow>
          <button type='button' onClick={() => form.set({ country: 'NO' })}>
            Update country
          </button>
        </Form>
      );
    };
    render(<Demo />);
    expect(screen.getByText('Roma / IT')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Fill'));
    fireEvent.click(screen.getByText('Update country'));
    expect(screen.getByRole('textbox')).toHaveValue('Oslo');
    fireEvent.click(screen.getByText('Oslo / NO'));
    expect(screen.getByText('Lima / PE')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('Lima');
  });
});

describe('Form field lifecycle', () => {
  test('array validation maps a row error to its child and recovers on edit', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const validateRows: TYPE.Rule.ValidFunc = async (rows) => {
      if (!rows[1].name) {
        return Promise.reject([undefined, { name: new Error('Missing second name') }]);
      }
    };
    render(
      <Form formRef={form} defaultValue={{ rows: [{ name: 'First' }, { name: '' }] }}>
        <Form.FieldSet name='rows' rules={[validateRows]}>
          {({ index }) => (
            <Form.Item label={'Row ' + index} classNames={{ item: 'row' }}>
              <Input name='name' />
            </Form.Item>
          )}
        </Form.FieldSet>
      </Form>,
    );
    await act(async () => {
      await expect(form.current!.validateFieldsWithValue('rows')).rejects.toMatchObject({
        errorFields: [{ name: 'rows[1].name', errors: ['Missing second name'] }],
      });
    });
    expect(screen.getByText('Missing second name').closest('.row')).toHaveTextContent('Row 1');
    await act(async () => {
      fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: 'Second' } });
    });
    await act(async () => {
      await expect(form.current!.validate()).resolves.toBe(true);
    });
    expect(screen.queryByText('Missing second name')).toBeNull();
    expect(form.current!.getValue('rows')).toEqual([{ name: 'First' }, { name: 'Second' }]);
  });

  test('clearing a custom control to undefined does not restore its default until reset', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    render(
      <Form formRef={form}>
        <Form.Field<string | undefined> name='color' defaultValue='blue' clearToUndefined>
          {({ value, onChange }) => (
            <button type='button' onClick={() => onChange(undefined)}>
              {value || 'Empty'}
            </button>
          )}
        </Form.Field>
      </Form>,
    );
    await act(async () => {
      fireEvent.click(screen.getByText('blue'));
    });
    expect(screen.getByText('Empty')).toBeInTheDocument();
    expect(form.current!.getValue()).not.toHaveProperty('color');
    await act(async () => form.current!.reset());
    expect(screen.getByText('blue')).toBeInTheDocument();
    expect(form.current!.getValue('color')).toBe('blue');
  });

  test('a controlled replacement with missing fields restores defaults without overwriting supplied values', async () => {
    jest.useFakeTimers();
    try {
      const onChange = jest.fn();
      const view = (value: { city?: string; id: number }) => (
        <Form value={value} onChange={onChange}>
          <Input name='city' defaultValue='Helsinki' />
        </Form>
      );
      const { rerender } = render(view({ id: 1 }));
      expect(onChange).toHaveBeenCalledWith({ id: 1, city: 'Helsinki' });
      rerender(view({ id: 2, city: 'Paris' }));
      await act(async () => {
        jest.advanceTimersByTime(10);
      });
      expect(screen.getByRole('textbox')).toHaveValue('Paris');
      expect(onChange).toHaveBeenCalledTimes(1);
      rerender(view({ id: 3 }));
      await act(async () => {
        jest.advanceTimersByTime(10);
      });
      expect(onChange).toHaveBeenLastCalledWith({ id: 3, city: 'Helsinki' });
      expect(screen.getByRole('textbox')).toHaveValue('Helsinki');
    } finally {
      jest.useRealTimers();
    }
  });
});
