import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { Steps as BaseSteps, Step } from '@sheinx/base';
import type { StepsClasses } from '@sheinx/base';
import Steps from '..';

afterEach(cleanup);

type Variant = 'default' | 'dot' | 'arrow';

test.each(['default', 'dot', 'arrow'] as const)(
  '%s forwards one click per action and respects a change to disabled',
  (type) => {
    const events: string[] = [];
    const tree = (disabled: boolean, id = 'review', prefix = '') => (
      <Steps type={type} onChange={(index) => events.push(prefix + 'change-' + index)}>
        <Steps.Step title='First' />
        <Steps.Step
          title='Second'
          id={id}
          description='Details'
          disabled={disabled}
          onClick={(_, index, id) => events.push(prefix + 'click-' + index + '-' + id)}
        />
      </Steps>
    );
    const view = render(tree(false));
    fireEvent.click(view.getByText('Second'));
    expect(events).toEqual(['click-1-review', 'change-1']);
    view.rerender(tree(true));
    fireEvent.click(view.getByText('Details'));
    expect(events).toEqual(['click-1-review', 'change-1']);
    view.rerender(tree(false, 'publish', 'new-'));
    fireEvent.click(view.getByText('Details'));
    expect(events).toEqual(['click-1-review', 'change-1', 'new-click-1-publish', 'new-change-1']);
  },
);

test('dot icons remain clickable outside the content area', () => {
  const onChange = jest.fn();
  const view = render(
    <Steps type='dot' onChange={onChange}>
      <Steps.Step title='Start' classNames={{ icon: 'step-icon', content: 'step-body' }} />
    </Steps>,
  );
  const icon = view.container.querySelector('.step-icon')!;
  const body = view.container.querySelector('.step-body')!;
  expect(body.contains(view.getByText('Start'))).toBe(true);
  expect(body.contains(icon)).toBe(false);
  fireEvent.click(icon);
  expect(onChange.mock.calls).toEqual([[0]]);
});

test('keeps title state on status updates and resets it when switching variants', () => {
  const icon = jest.fn(() => <span>Marker</span>);
  const title = jest.fn((index: number, status: string) => (
    <input aria-label={index + '-' + status} defaultValue='initial' />
  ));
  const tree = (type: Variant, current: number) => (
    <Steps type={type} current={current} renderIcon={icon}>
      <Steps.Step
        title={title}
        classNames={{ title: ({ index, status }) => 'label-' + index + '-' + status }}
        styles={{ title: { marginTop: 7 } }}
      />
    </Steps>
  );
  const view = render(tree('default', 0));
  const input = view.getByLabelText('0-process') as HTMLInputElement;
  expect(title).toHaveBeenCalledTimes(1);
  expect(icon).toHaveBeenCalledWith(0, 'process');
  expect(view.getByText('Marker').tagName).toBe('SPAN');
  fireEvent.change(input, { target: { value: 'edited' } });
  view.rerender(tree('default', 1));
  expect(view.getByLabelText('0-finish')).toBe(input);
  expect(input.value).toBe('edited');
  expect(input.parentElement?.classList.contains('label-0-finish')).toBe(true);
  expect(input.parentElement?.style.marginTop).toBe('7px');
  expect(icon.mock.calls).toEqual([
    [0, 'process'],
    [0, 'finish'],
  ]);
  icon.mockClear();
  view.rerender(tree('dot', 0));
  const dot = view.getByLabelText('0-process') as HTMLInputElement;
  expect(dot).not.toBe(input);
  expect(dot.value).toBe('initial');
  expect(view.queryByText('Marker')).toBeNull();
  view.rerender(tree('arrow', 0));
  expect(view.getByLabelText('0-process')).not.toBe(dot);
  expect(view.container.querySelectorAll('svg[aria-hidden=true]')).toHaveLength(2);
  expect(icon).not.toHaveBeenCalled();
  expect(title.mock.calls).toEqual([
    [0, 'process'],
    [0, 'finish'],
    [0, 'process'],
    [0, 'process'],
  ]);
});

test.each(['default', 'dot', 'arrow'] as const)(
  '%s reads the sheet once per step in addition to the container',
  (type) => {
    const useSteps = jest.fn(() => ({} as StepsClasses));
    render(
      <BaseSteps type={type} jssStyle={{ steps: useSteps }}>
        <Step title='One' />
        <Step title='Two' />
      </BaseSteps>,
    );
    expect(useSteps).toHaveBeenCalledTimes(3);
  },
);
