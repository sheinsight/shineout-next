import { act, cleanup, fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Button } from 'shineout';
import Message from '..';
import type { MessageOptions } from '../message.type';
import { createClassName, snapshotTest } from '../../tests/utils';
import MessageBase from '../__example__/01-base';
import MessageDuration from '../__example__/02-duration';
import MessagePosition from '../__example__/03-position';
import MessageContainer from '../__example__/06-container';

const { wrapper, item, itemShow, itemDismissed, message } = createClassName(
  'message',
  ['wrapper', 'item', 'message'],
  ['itemDismissed', 'itemShow'],
);
const { content, close, alert, info, success, warning, danger } = createClassName(
  'alert',
  ['content', 'close'],
  ['alert', 'info', 'success', 'warning', 'danger'],
);

const MessageTest = ({ duration, options }: { duration?: number; options?: MessageOptions }) => (
  <Button onClick={() => Message.show('Test', duration, options)}>Test</Button>
);

// Message mounts a separate React root and appends each item after its ref resolves.
const show = async (button: HTMLElement) => {
  await act(async () => {
    fireEvent.click(button);
  });
};

const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

beforeEach(() => jest.useFakeTimers());
afterEach(async () => {
  await act(async () => {
    Message.close();
  });
  Message.setOptions({});
  jest.clearAllTimers();
  jest.useRealTimers();
  cleanup();
});

describe('Message[Base]', () => {
  snapshotTest(<MessageBase />);
  snapshotTest(<MessageDuration />);
  snapshotTest(<MessagePosition />);
  test('should start with Shineout display', () => {
    expect(Message.displayName).toBe('ShineoutMessage');
  });

  test('should render default', async () => {
    const { getByRole } = render(<MessageTest />);
    const button = getByRole('button');
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
    await show(button);
    const root = document.querySelector(wrapper)!;
    expect(root).toHaveAttribute('data-soui-position', 'top');
    expect(root.querySelector(item)).toHaveClass(itemShow);
    expect(root.querySelector(message)).toHaveClass(alert, warning);
    expect(root.querySelector(content)).toHaveTextContent('Test');
    await advance(2999);
    expect(root.querySelector(item)).toHaveClass(itemShow);
    await advance(201);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();

    await show(button);
    expect(document.querySelectorAll(item)).toHaveLength(1);
    await show(button);
    expect(document.querySelectorAll(item)).toHaveLength(2);
    expect(document.querySelector(wrapper)).toMatchSnapshot();
    await advance(2999);
    expect(document.querySelector(wrapper)).toMatchSnapshot();
    await advance(201);
    expect(document.querySelectorAll(item)).toHaveLength(0);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();

    await show(button);
    fireEvent.click(document.querySelector(close)!);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });

  test.each([
    ['info', info],
    ['success', success],
    ['warn', warning],
    ['error', danger],
  ] as const)('should render when set method is %s', async (type, expectedClass) => {
    const { getByRole } = render(<Button onClick={() => Message[type](type, 0)}>Test</Button>);
    await show(getByRole('button'));
    expect(document.querySelector(message)).toHaveClass(expectedClass);
    expect(document.querySelector(content)).toHaveTextContent(type);
    fireEvent.click(document.querySelector(close)!);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });

  test('should render when set method is close', async () => {
    await act(async () => {
      Message.success('Saved', 0);
    });
    await act(async () => {
      Message.warn('Check input', 0);
    });
    expect(document.querySelectorAll(item)).toHaveLength(2);
    expect(document.querySelector(wrapper)).toHaveTextContent('Saved');
    expect(document.querySelector(wrapper)).toHaveTextContent('Check input');
    await act(async () => {
      Message.close();
    });
    expect(document.querySelectorAll(item)).toHaveLength(0);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });

  test('should render when use setOptions', async () => {
    Message.setOptions({ className: 'test' });
    const { getByRole, rerender } = render(<MessageTest duration={0} />);
    await show(getByRole('button'));
    expect(document.querySelector(item)).toHaveClass('test');
    rerender(<MessageTest duration={0} options={{ className: 'custom' }} />);
    await show(getByRole('button'));
    const items = document.querySelectorAll(item);
    expect(items[1]).toHaveClass('custom');
    expect(items[1]).not.toHaveClass('test');
    fireEvent.click(items[0].querySelector(close)!);
    await advance(200);
    expect(document.querySelectorAll(item)).toHaveLength(1);
    expect(document.querySelector(item)).toBe(items[1]);
    fireEvent.click(items[1].querySelector(close)!);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });

  test('should render when set duration', async () => {
    const { getByRole, rerender } = render(<MessageTest duration={0} />);
    await show(getByRole('button'));
    await advance(10000);
    expect(document.querySelector(item)).toHaveClass(itemShow);
    fireEvent.click(document.querySelector(close)!);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();

    rerender(<MessageTest duration={5} />);
    await show(getByRole('button'));
    await advance(4999);
    expect(document.querySelector(item)).toHaveClass(itemShow);
    await advance(1);
    expect(document.querySelector(item)).toHaveClass(itemDismissed);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });

  test('should hover message when mouseenter', async () => {
    const { getByRole } = render(<MessageTest duration={5} />);
    await show(getByRole('button'));
    const current = document.querySelector(item)!;
    await advance(2000);
    fireEvent.mouseEnter(current);
    await advance(6000);
    expect(current).toBeInTheDocument();
    expect(current).toHaveClass(itemShow);
    fireEvent.mouseLeave(current);
    await advance(4999);
    expect(current).toHaveClass(itemShow);
    await advance(1);
    expect(current).toHaveClass(itemDismissed);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });
});

describe('Message[Option]', () => {
  test('should render when set className', async () => {
    const { getByRole } = render(<MessageTest options={{ className: 'demo' }} />);
    await show(getByRole('button'));
    expect(document.querySelector(item)).toHaveClass('demo');
    fireEvent.click(document.querySelector(close)!);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });

  test('should render when set container', async () => {
    const { container, getByRole } = render(<MessageContainer />);
    await show(getByRole('button'));
    const target = container.querySelector('#container')!;
    expect(document.querySelectorAll(wrapper)).toHaveLength(1);
    expect(target).toContainElement(document.querySelector(wrapper));
    expect(target.querySelector(content)).toHaveTextContent('Some message.');
    fireEvent.click(target.querySelector(close)!);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
    expect(target).toBeInTheDocument();
  });

  test('should render when set hideClose is true', async () => {
    const { getByRole } = render(<MessageTest duration={5} options={{ hideClose: true }} />);
    await show(getByRole('button'));
    const current = document.querySelector(item)!;
    expect(current).toHaveTextContent('Test');
    expect(current.querySelector(close)).not.toBeInTheDocument();
    await advance(5200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });
});
