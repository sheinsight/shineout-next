import React from 'react';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { useFormFunc, util } from '@sheinx/hooks';
import { Form, utils } from 'shineout';

afterEach(cleanup);

describe.each([
  ['public', utils.flat],
  ['hooks', util.flat],
] as const)('%s flattened row indices', (_, flat) => {
  it('moves each value exactly once when crossing single and double digit indices', () => {
    const obj = {
      'rows[9].id': 'nine',
      'rows[10].id': 'ten',
      'rows[11].id': 'eleven',
      'rows[9].cell[3]': 0,
      'rows[10].on': false,
      'rows[11].text': '',
      'rows[12].value': null,
      'rows[13].value': undefined,
    };
    flat.insertValue(obj, 'rows', 9, { id: 'added' });
    expect(obj).toStrictEqual({
      'rows[9].id': 'added',
      'rows[10].id': 'nine',
      'rows[11].id': 'ten',
      'rows[12].id': 'eleven',
      'rows[10].cell[3]': 0,
      'rows[11].on': false,
      'rows[12].text': '',
      'rows[13].value': null,
      'rows[14].value': undefined,
    });
  });

  it('deletes only the requested row even when shifted fields already exist', () => {
    const obj: Record<string, any> = {
      'rows[10].id': 'ten',
      'rows[11].id': 'eleven',
      'rows[8].id': 'eight',
      'rows[9].id': 'nine',
      'rows[101].id': 'last',
      'rows[9].detail[1]': false,
      'other[9].id': 'other',
    };
    flat.spliceValue(obj, 'rows', 8);
    expect(obj).toEqual({
      'rows[8].id': 'nine',
      'rows[9].id': 'ten',
      'rows[10].id': 'eleven',
      'rows[100].id': 'last',
      'rows[8].detail[1]': false,
      'other[9].id': 'other',
    });
  });

  it('treats the requested field as a literal and preserves unrelated and malformed keys', () => {
    const obj: Record<string, any> = {
      'group[1].a+b$[2].x': 1,
      'group[1].a+b$[name]': 2,
      'group[1].a+b$[3': 3,
      'group[1].a+b$[01].x': 4,
      'group[1].a+b$[2]x': 5,
      'group[1].a+b$2[2]': 4,
      'group[1].a+b$[2][0]': 5,
    };
    flat.insertValue(obj, 'group[1].a+b$', 1, undefined);
    expect(obj).toEqual({
      'group[1].a+b$[3].x': 1,
      'group[1].a+b$[name]': 2,
      'group[1].a+b$[3': 3,
      'group[1].a+b$[01].x': 4,
      'group[1].a+b$[2]x': 5,
      'group[1].a+b$2[2]': 4,
      'group[1].a+b$[3][0]': 5,
    });
    const values = ['a', 'b', 'c'];
    flat.spliceValue({ rows: values } as Record<string, any>, 'rows', 1);
    expect(values).toEqual(['a', 'c']);
  });

  it('does not remove rows when reading a later field fails', () => {
    const obj: Record<string, any> = {
      rows: ['a', 'b'],
      'rows[0].id': 10,
      get 'rows[1].id'() {
        throw new Error('unreadable');
      },
    };
    expect(() => flat.spliceValue(obj, 'rows', 0)).toThrow('unreadable');
    expect(obj.rows).toEqual(['a', 'b']);
    expect(obj['rows[0].id']).toBe(10);
  });

  it('does not overwrite an adjacent key if the destination index cannot be represented', () => {
    const obj = { 'rows[9007199254740991]': 1, 'rows[9007199254740992]': 2 };
    expect(() => flat.insertValue(obj, 'rows', 0, 3)).toThrow(RangeError);
    expect(obj).toEqual({ 'rows[9007199254740991]': 1, 'rows[9007199254740992]': 2 });
  });
  it('rejects a move that needs a new property before removing existing values', () => {
    const obj = Object.preventExtensions({ 'rows[0]': 1, 'rows[1]': 2 });
    expect(() => flat.insertValue(obj, 'rows', 0, 3)).toThrow(TypeError);
    expect(obj).toEqual({ 'rows[0]': 1, 'rows[1]': 2 });
    const sparse: Record<string, any> = Object.preventExtensions({ rows: [1, 2], 'rows[1]': 2 });
    expect(() => flat.spliceValue(sparse, 'rows', 0)).toThrow(TypeError);
    expect(sparse).toEqual({ rows: [1, 2], 'rows[1]': 2 });
  });

  it('keeps existing rows intact when a later key cannot be removed', () => {
    const obj: Record<string, any> = { 'rows[0]': 1, 'rows[2]': 2 };
    Object.defineProperty(obj, 'rows[2]', { configurable: false });
    expect(() => flat.spliceValue(obj, 'rows', 0)).toThrow(TypeError);
    expect(obj).toEqual({ 'rows[0]': 1, 'rows[2]': 2 });
  });
});

it('keeps validation errors attached to the same items after fieldset insert and remove', () => {
  const nine = new Error('Nine');
  const ten = new Error('Ten');
  let form: NonNullable<ReturnType<typeof useFormFunc>>;
  function Capture() {
    form = useFormFunc()!;
    return null;
  }
  const view = render(
    <Form defaultValue={{ rows: Array.from({ length: 12 }, (_, id) => ({ id })) }}>
      <Capture />
      <Form.FieldSet<{ id: number }[]> name='rows'>
        {({ index, onInsert, onRemove }) =>
          index === 0 && (
            <>
              <button type='button' onClick={() => onInsert({ id: 99 })}>
                Insert
              </button>
              <button type='button' onClick={onRemove}>
                Remove
              </button>
            </>
          )
        }
      </Form.FieldSet>
    </Form>,
  );
  act(() => {
    form.setError('rows[9].id', nine);
    form.setError('rows[10].id', ten);
  });
  fireEvent.click(view.getByText('Insert'));
  expect(form!.getValue('rows[10].id')).toBe(9);
  expect(form!.getErrors()['rows[10].id']).toBe(nine);
  expect(form!.getErrors()['rows[11].id']).toBe(ten);
  fireEvent.click(view.getByText('Remove'));
  expect(form!.getValue('rows[10].id')).toBe(10);
  expect(form!.getErrors()['rows[9].id']).toBe(nine);
  expect(form!.getErrors()['rows[10].id']).toBe(ten);
  expect(form!.getErrors()).not.toHaveProperty(['rows[11].id']);
});

it('removes a literal non-index field without splicing a different row', () => {
  const obj = { 'rows[1].id': 1, 'rows[2].id': 2, 'rows[01].id': 3 };
  utils.flat.removeSthByName('rows[01]', obj);
  expect(obj).toEqual({ 'rows[1].id': 1, 'rows[2].id': 2 });
  utils.flat.removeSthByName('rows[1]', obj);
  expect(obj).toEqual({ 'rows[1].id': 2 });
});

it('does not lose any values when a destination is inherited and read-only', () => {
  const obj = Object.assign(Object.create(Object.freeze({ 'rows[2]': 'reserved' })), {
    'rows[0]': 'one',
    'rows[1]': 'two',
  });
  expect(() => utils.flat.insertValue(obj, 'rows', 0, 'new')).toThrow(TypeError);
  expect(obj).toEqual({ 'rows[0]': 'one', 'rows[1]': 'two' });
});

it('renders each rule error with its original value after a nested insertion', async () => {
  let form: NonNullable<ReturnType<typeof useFormFunc>>;
  function Capture() {
    form = useFormFunc()!;
    return null;
  }
  const parts = Array.from({ length: 11 }, (_, i) => ({ id: String(i) }));
  const view = render(
    <Form defaultValue={{ rows: [{ parts }] }}>
      <Capture />
      <Form.FieldSet name='rows'>
        {() => (
          <Form.FieldSet<typeof parts> name='parts'>
            {({ index, onInsert, onRemove }) => (
              <>
                {index === 8 && (
                  <>
                    <button type='button' onClick={() => onInsert({ id: 'added' })}>
                      Insert
                    </button>
                    <button type='button' onClick={onRemove}>
                      Remove
                    </button>
                  </>
                )}
                <Form.Field<string>
                  name='id'
                  rules={[
                    (value: string, _data: unknown, done: (v: boolean | Error) => void) =>
                      done(value === '9' || value === '10' ? new Error('invalid ' + value) : true),
                  ]}
                >
                  {({ value, error }) => (
                    <span data-testid={'row-' + index}>
                      {value}/{typeof error === 'string' ? error : error?.message}
                    </span>
                  )}
                </Form.Field>
              </>
            )}
          </Form.FieldSet>
        )}
      </Form.FieldSet>
    </Form>,
  );
  await act(async () => {
    await form.validateFields().catch(() => undefined);
  });
  await waitFor(() => expect(view.getByTestId('row-9').textContent).toBe('9/invalid 9'));
  fireEvent.click(view.getByText('Insert'));
  await waitFor(() => {
    expect(view.getByTestId('row-8').textContent).toBe('added/');
    expect(view.getByTestId('row-10').textContent).toBe('9/invalid 9');
    expect(view.getByTestId('row-11').textContent).toBe('10/invalid 10');
  });
  fireEvent.click(view.getByText('Remove'));
  await waitFor(() => {
    expect(view.getByTestId('row-9').textContent).toBe('9/invalid 9');
    expect(view.getByTestId('row-10').textContent).toBe('10/invalid 10');
    expect(view.queryByTestId('row-11')).toBeNull();
  });
});
