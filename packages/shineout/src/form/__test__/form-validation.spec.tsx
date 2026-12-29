import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Form, Input, Rule, TYPE } from 'shineout';

afterEach(cleanup);

const rules = Rule();

describe('Form validation', () => {
  test('validating a parent includes its descendants and excludes similarly named siblings', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    render(
      <Form formRef={form} defaultValue={{ user: { email: '' }, username: '' }}>
        <Form.Item>
          <Input name='user.email' rules={[rules.required('Missing email')]} />
        </Form.Item>
        <Form.Item>
          <Input name='username' rules={[rules.required('Missing username')]} />
        </Form.Item>
      </Form>,
    );

    await act(async () => {
      await expect(form.current!.validateFieldsWithError('user')).rejects.toMatchObject({
        message: 'Missing email',
      });
    });
    expect(screen.getByText('Missing email')).toBeInTheDocument();
    expect(screen.queryByText('Missing username')).toBeNull();

    await act(async () => {
      await expect(form.current!.validateFieldsWithValue()).rejects.toEqual({
        values: { user: { email: '' }, username: '' },
        errorFields: [
          { name: 'user.email', errors: ['Missing email'] },
          { name: 'username', errors: ['Missing username'] },
        ],
      });
    });
    await act(async () => form.current!.clearValidate(['user.email']));
    expect(screen.queryByText('Missing email')).toBeNull();
    expect(screen.getByText('Missing username')).toBeInTheDocument();
    await act(async () => form.current!.clearValidate());
    expect(screen.queryByText('Missing username')).toBeNull();

    await act(async () => form.current!.set({ 'user.email': 'a@example.org' }));
    await act(async () => {
      await expect(form.current!.validateFieldsWithValue(['user'])).resolves.toEqual({
        user: { email: 'a@example.org' },
      });
      await expect(form.current!.validate()).rejects.toMatchObject({ message: 'Missing username' });
    });
    await act(async () => form.current!.set({ username: 'A' }, { validate: true }));
    expect(screen.queryByText('Missing username')).toBeNull();
    await act(async () => {
      await expect(form.current!.validate()).resolves.toBe(true);
    });
  });

  test('full validation includes a virtualized field after unmount, partial validation skips it', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const onError = jest.fn();
    const onSubmit = jest.fn();
    const view = (visible: boolean) => (
      <Form
        formRef={form}
        reserveAble
        defaultValue={{ title: 'Draft', contact: { name: '' } }}
        rules={{ contact: { name: [rules.required('Missing contact')] } }}
        onError={onError}
        onSubmit={onSubmit}
      >
        <Input name='title' />
        {visible && <Input name='contact.name' />}
      </Form>
    );
    const { rerender } = render(view(true));
    rerender(view(false));
    await act(async () => {
      await expect(form.current!.validateFieldsWithValue('title')).resolves.toEqual({
        title: 'Draft',
      });
      await expect(form.current!.validate()).rejects.toMatchObject({ message: 'Missing contact' });
      form.current!.submit();
    });
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'Missing contact' }));
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(view(true));
    await act(async () => {
      fireEvent.change(screen.getAllByRole('textbox')[1], { target: { value: 'Alex' } });
    });
    await act(async () => {
      await expect(form.current!.validateFieldsWithValue()).resolves.toEqual({
        title: 'Draft',
        contact: { name: 'Alex' },
      });
    });
  });

  test('a dependent field revalidates against the latest form values', async () => {
    const match: TYPE.Rule.ValidFunc = (value, data, done) =>
      done(value === data.code ? true : new Error('Mismatch'));
    render(
      <Form defaultValue={{ code: 'one', repeat: 'one' }}>
        <Input name='code' bind={['repeat']} />
        <Form.Item>
          <Input name='repeat' rules={[match]} />
        </Form.Item>
      </Form>,
    );
    const [code, repeat] = screen.getAllByRole('textbox');
    await act(async () => {
      fireEvent.change(code, { target: { value: 'two' } });
    });
    expect(screen.getByText('Mismatch')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(repeat, { target: { value: 'two' } });
    });
    expect(screen.queryByText('Mismatch')).toBeNull();
  });

  test('server errors can be replaced and editing one field preserves the other error', async () => {
    const view = (error?: Record<string, Error | string>) => (
      <Form error={error}>
        <Form.Item>
          <Input name='title' />
        </Form.Item>
        <Form.Item>
          <Input name='author' />
        </Form.Item>
      </Form>
    );
    const { rerender } = render(
      view({ title: 'Already exists', author: new Error('Unknown author') }),
    );
    expect(screen.getByText('Already exists')).toBeInTheDocument();
    expect(screen.getByText('Unknown author')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'New' } });
    });
    expect(screen.queryByText('Already exists')).toBeNull();
    expect(screen.getByText('Unknown author')).toBeInTheDocument();
    rerender(view({ title: 'Too short' }));
    expect(screen.queryByText('Unknown author')).toBeNull();
    expect(screen.getByText('Too short')).toBeInTheDocument();
    rerender(view());
    expect(screen.queryByText('Too short')).toBeNull();
  });

  test('custom controls preserve blur events and clear their errors on change', async () => {
    const onBlur = jest.fn();
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    render(
      <Form formRef={form} validateTrigger='change-blur' defaultValue={{ title: '' }}>
        <Form.Item>
          <Form.Field name='title' rules={[rules.required('Title required')]}>
            <input onBlur={onBlur} />
          </Form.Field>
        </Form.Item>
      </Form>,
    );
    const input = screen.getByRole('textbox');
    await act(async () => {
      fireEvent.blur(input);
    });
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Title required')).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(input, { target: { value: 'Example' } });
    });
    expect(screen.queryByText('Title required')).toBeNull();
    expect(form.current!.getValue()).toEqual({ title: 'Example' });
  });

  test('submission waits for asynchronous validation and reports rejection without submitting', async () => {
    let rejectCheck!: (error: Error) => void;
    const request = new Promise<never>((_, reject) => {
      rejectCheck = reject;
    });
    const onSubmit = jest.fn();
    const onError = jest.fn();
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    render(
      <Form formRef={form} onSubmit={onSubmit} onError={onError} defaultValue={{ code: 'Z' }}>
        <Form.Item>
          <Input name='code' rules={[() => request]} />
        </Form.Item>
      </Form>,
    );
    await act(async () => form.current!.submit());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    await act(async () => rejectCheck(new Error('Code is taken')));
    expect(screen.getByText('Code is taken')).toBeInTheDocument();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'Code is taken' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('Form submission and reset', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('native submit handles the latest edits and throttles repeated attempts', async () => {
    const onSubmit = jest.fn();
    const { container } = render(
      <Form onSubmit={onSubmit} throttle={200}>
        <Input name='title' />
        <Form.Submit>Save</Form.Submit>
      </Form>,
    );
    const form = container.querySelector('form')!;
    await act(async () => {
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Draft' } });
      fireEvent.submit(form);
      fireEvent.submit(form);
      jest.advanceTimersByTime(50);
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({ title: 'Draft' });
    await act(async () => {
      jest.advanceTimersByTime(200);
      fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Final' } });
      fireEvent.click(screen.getByText('Save'));
      jest.advanceTimersByTime(50);
    });
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(onSubmit).toHaveBeenLastCalledWith({ title: 'Final' });
  });

  test('reset restores defaults, clears errors and prevents a delayed edit from being reapplied', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const onReset = jest.fn();
    render(
      <Form formRef={form} onReset={onReset} defaultValue={{ title: 'Original' }}>
        <Form.Item>
          <Input name='title' rules={[rules.required('Missing title')]} />
        </Form.Item>
        <Input name='tag' defaultValue='First' />
        <Form.Reset>Restore</Form.Reset>
      </Form>,
    );
    const [title, tag] = screen.getAllByRole('textbox');
    await act(async () => {
      fireEvent.change(title, { target: { value: '' } });
      fireEvent.change(tag, { target: { value: 'Other' } });
    });
    expect(screen.getByText('Missing title')).toBeInTheDocument();
    await act(async () => {
      setTimeout(() => form.current!.set({ title: 'Late' }), 100);
      fireEvent.click(screen.getByText('Restore'));
      jest.advanceTimersByTime(100);
    });
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Missing title')).toBeNull();
    expect(title).toHaveValue('Original');
    expect(tag).toHaveValue('First');
    expect(form.current!.getValue()).toEqual({ title: 'Original', tag: 'First' });
    await act(async () => {
      jest.advanceTimersByTime(500);
      fireEvent.change(title, { target: { value: 'Next' } });
    });
    expect(form.current!.getValue('title')).toBe('Next');
  });

  test('disabled forms ignore submit and reset even through the ref', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const onSubmit = jest.fn();
    const onReset = jest.fn();
    const view = (disabled: boolean) => (
      <Form formRef={form} onSubmit={onSubmit} onReset={onReset} disabled={disabled}>
        <Input name='title' rules={[rules.required('Title required')]} />
        <Form.Submit>Save</Form.Submit>
      </Form>
    );
    const { rerender } = render(view(true));
    expect(screen.getByRole('button')).toBeDisabled();
    await act(async () => {
      form.current!.submit(false);
      form.current!.reset();
    });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onReset).not.toHaveBeenCalled();
    rerender(view(false));
    expect(screen.getByRole('button')).toBeEnabled();
    await act(async () => form.current!.submit(false));
    expect(onSubmit).toHaveBeenCalledWith({});
  });
});

describe('Form error presentation', () => {
  test('scrollToField keeps visible fields still and clamps both axes of a nested scroller', () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    const { container } = render(
      <div data-testid='panel' style={{ overflowY: 'auto', overflowX: 'auto' }}>
        <Form name='editor' formRef={form}>
          <Input name='user.name' />
        </Form>
      </div>,
    );
    const panel = screen.getByTestId('panel');
    const field = container.querySelector<HTMLElement>('[id="editor_user.name"]')!;
    Object.defineProperties(panel, {
      scrollHeight: { value: 800 },
      clientHeight: { value: 200 },
      scrollWidth: { value: 500 },
      clientWidth: { value: 200 },
    });
    panel.scrollTop = 100;
    panel.scrollLeft = 50;
    const rect = (top: number, left: number, height = 24, width = 120) =>
      ({ top, left, bottom: top + height, right: left + width, height, width } as DOMRect);
    panel.getBoundingClientRect = () => rect(20, 10, 200, 200);
    field.getBoundingClientRect = () => rect(32, 45);
    form.current!.scrollToField('user.name');
    expect([panel.scrollTop, panel.scrollLeft]).toEqual([100, 50]);

    field.getBoundingClientRect = () => rect(600, 300);
    form.current!.scrollToField('user.name');
    expect([panel.scrollTop, panel.scrollLeft]).toEqual([600, 300]);

    field.getBoundingClientRect = () => rect(-30, -20);
    form.current!.scrollToField('user.name');
    expect([panel.scrollTop, panel.scrollLeft]).toEqual([550, 270]);
  });

  test('a failed submit focuses the first invalid input and offsets the supplied scroll parent', async () => {
    jest.useFakeTimers();
    try {
      const onClick = jest.fn();
      const panel = document.createElement('div');
      panel.scrollTop = 125;
      const { container } = render(
        <Form scrollToError={25} scrollParent={() => panel} classNames={{ item: 'field' }}>
          <Form.Item>
            <Input name='optional' />
          </Form.Item>
          <Form.Item>
            <Input name='first' rules={[rules.required('Missing first')]} />
          </Form.Item>
          <Form.Item>
            <Input name='last' rules={[rules.required('Missing last')]} />
          </Form.Item>
          <Form.Button onClick={onClick}>Check</Form.Button>
        </Form>,
      );
      const first = container.querySelectorAll<HTMLElement>('.field')[1];
      first.scrollIntoView = jest.fn();
      await act(async () => {
        fireEvent.click(screen.getByText('Check'));
      });
      await act(async () => {
        jest.advanceTimersByTime(50);
      });
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(first.scrollIntoView).toHaveBeenCalledTimes(1);
      expect(panel.scrollTop).toBe(100);
      expect(screen.getAllByRole('textbox')[1]).toHaveFocus();
    } finally {
      jest.useRealTimers();
    }
  });

  test('an item deduplicates shared errors and restores its tip after the last field recovers', async () => {
    const form: { current?: TYPE.Form.Ref<Record<string, unknown>> } = {};
    render(
      <Form formRef={form} colon styles={{ label: { color: 'red' } }}>
        <Form.Item
          label={{ content: 'Period', tooltip: { tip: 'Choose both', icon: <span>Help</span> } }}
          tip='Select a period'
          styles={{ label: { color: 'blue' } }}
        >
          <Input name='start' rules={[rules.required('Both required')]} />
          <Input name='end' rules={[rules.required('Both required')]} />
        </Form.Item>
      </Form>,
    );
    const label = screen.getByText('Period').parentElement!;
    expect(label).toHaveTextContent('PeriodHelp:');
    expect(label).toHaveStyle({ color: 'blue' });
    expect(screen.getByText('Select a period')).toBeInTheDocument();
    await act(async () => {
      await form.current!.validateFields(['start', 'end']);
    });
    expect(screen.getAllByText('Both required')).toHaveLength(1);
    expect(screen.queryByText('Select a period')).toBeNull();
    await act(async () => form.current!.set({ start: '10' }, { validate: true }));
    expect(screen.getByText('Both required')).toBeInTheDocument();
    await act(async () => form.current!.set({ end: '11' }, { validate: true }));
    expect(screen.queryByText('Both required')).toBeNull();
    expect(screen.getByText('Select a period')).toBeInTheDocument();
  });
});
