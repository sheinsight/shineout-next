import React from 'react';
import { cleanup, render } from '@testing-library/react';
import {
  Checkbox,
  DatePicker,
  Form,
  Input,
  Radio,
  Select,
  Slider,
  Switch,
  Textarea,
  TYPE,
} from 'shineout';

afterEach(cleanup);

describe('Form.getFormSchema', () => {
  test('merges nested paths, repeated rows and required rules without leaking to the root', () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const view = (required: boolean) => (
      <Form name='Order' formRef={form} defaultValue={{ items: [{}, {}] }}>
        <Form.Item label='Customer'>
          <Input name='user.name' rules={[{ required, message: 'Enter a name' }]} />
        </Form.Item>
        <Input.Password name='user.code' />
        <Form.FieldSet name='items'>
          {() => (
            <>
              <Input.Number name='quantity' />
              <Textarea name='notes' />
            </>
          )}
        </Form.FieldSet>
        <Switch name='paid' />
        <Slider name='rating' />
      </Form>
    );
    const { rerender } = render(view(true));
    expect(form.current!.getFormSchema()).toMatchObject({
      title: 'Order',
      type: 'object',
      properties: {
        user: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', description: expect.stringContaining('Enter a name') },
            code: { type: 'string' },
          },
        },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: { quantity: { type: 'number' }, notes: { type: 'string' } },
          },
        },
        paid: { type: 'boolean' },
        rating: { type: 'number' },
      },
    });
    expect(form.current!.getFormSchema()).not.toHaveProperty('required');
    rerender(view(false));
    expect(form.current!.getFormSchema().properties.user).not.toHaveProperty('required');
  });

  test('enumerates the submitted keys, including zero, for single and multiple selections', () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const choices = [
      { id: 0, title: 'Small' },
      { id: 2, title: 'Large' },
    ];
    render(
      <Form name='Sizes' formRef={form}>
        <Select name='single' data={choices} keygen='id' format='id' renderItem='title' />
        <Select
          name='multiple'
          data={choices}
          keygen='id'
          format={(x) => x.title}
          renderItem='title'
          multiple
        />
        <Select name='pending' data={[]} keygen multiple />
        <Checkbox.Group name='ids' data={choices} keygen='id' format='id' renderItem='title' />
        <Radio.Group
          name='selected'
          data={choices}
          keygen='id'
          format={(x) => x.id}
          renderItem='title'
        />
        <Checkbox.Group name='colors' data={['red', 'blue']} keygen />
        <Radio.Group name='count' data={[0, 1]} keygen />
      </Form>,
    );
    expect(form.current!.getFormSchema().properties).toMatchObject({
      single: { type: 'number', enum: [0, 2] },
      multiple: { type: 'array', items: { type: 'string', enum: ['Small', 'Large'] } },
      pending: { type: 'array', items: { type: 'string' } },
      ids: { type: 'array', items: { type: 'number', enum: [0, 2] } },
      selected: { type: 'number', enum: [0, 2] },
      colors: { type: 'array', items: { type: 'string', enum: ['red', 'blue'] } },
      count: { type: 'number', enum: [0, 1] },
    });
  });

  test('object-valued options retain both their label and their complete value', () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const choices = [
      { id: 1, title: 'Red' },
      { id: 2, title: 'Blue' },
    ];
    const options = {
      data: choices,
      keygen: 'id',
      format: (value: typeof choices[number]) => value,
      renderItem: 'title',
    } as const;
    render(
      <Form name='Colors' formRef={form}>
        <Select name='single' {...options} />
        <Select name='multiple' {...options} multiple />
        <Checkbox.Group name='checks' {...options} />
        <Radio.Group name='radio' {...options} />
      </Form>,
    );
    const oneOf = [
      { const: { id: 1, title: 'Red' }, title: 'Red' },
      { const: { id: 2, title: 'Blue' }, title: 'Blue' },
    ];
    expect(form.current!.getFormSchema().properties).toMatchObject({
      single: { type: 'object', oneOf },
      multiple: { type: 'array', items: { type: 'object', oneOf } },
      checks: { type: 'array', items: { type: 'object', oneOf } },
      radio: { type: 'object', oneOf },
    });
  });

  test('distinguishes a range stored in one array from two separately named dates', () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    render(
      <Form name='Booking' formRef={form}>
        <DatePicker name={['start', 'end']} range />
        <DatePicker
          name='window'
          range
          type='datetime'
          min='2024-01-01'
          max='2024-12-31'
          defaultTime={['09:00:00', '17:00:00']}
        />
        <DatePicker name='period' type='quarter' />
        <DatePicker name='year' type='year' />
        <DatePicker name='month' type='month' />
        <DatePicker name='alarm' type='time' />
        <DatePicker name='custom' format='DD/MM/YYYY' />
      </Form>,
    );
    const { properties } = form.current!.getFormSchema();
    expect(properties).toMatchObject({
      start: { type: 'string', format: 'date' },
      end: { type: 'string', format: 'date' },
      window: { type: 'array', items: { type: 'string', format: 'date' } },
      period: { description: expect.stringContaining('YYYY-[Q]Q') },
      year: { description: expect.stringContaining('YYYY') },
      month: { description: expect.stringContaining('YYYY-MM') },
      alarm: { description: expect.stringContaining('HH:mm:ss') },
      custom: { description: expect.stringContaining('DD/MM/YYYY') },
    });
    expect(properties.window.description).toContain('YYYY-MM-DD HH:mm:ss');
    expect(properties.window.description).toContain('2024-01-01');
    expect(properties.window.description).toContain('2024-12-31');
    expect(properties.window.description).toContain('09:00:00,17:00:00');
  });
});
