import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import Message from '..';
import MessageManualClose from '../__example__/05-manual-close';
import { createClassName } from '../../tests/utils';

const { wrapper, message, item, itemDismissed } = createClassName(
  'message',
  ['wrapper', 'message', 'item'],
  ['itemDismissed'],
);
const { close, title } = createClassName('alert', ['close', 'title'], []);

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
  jest.clearAllTimers();
  jest.useRealTimers();
  cleanup();
});

describe('Message[Close]', () => {
  test('should render when set onClose', async () => {
    const onClose = jest.fn();
    const { container } = render(<div />);
    await act(async () => {
      Message.show('Test', 0, { onClose, container });
    });
    expect(container.querySelector(message)).toHaveTextContent('Test');
    fireEvent.click(container.querySelector(close)!);
    expect(container.querySelector(item)).toHaveClass(itemDismissed);
    await advance(199);
    expect(onClose).not.toHaveBeenCalled();
    await advance(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
    expect(container).toBeInTheDocument();
  });

  test('should render when set title', async () => {
    await act(async () => {
      Message.show('Test', 5, { title: 'hello' });
    });
    expect(document.querySelector(title)).toHaveTextContent('hello');
    expect(document.querySelector(message)).toHaveTextContent('Test');
    fireEvent.click(document.querySelector(close)!);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });

  test('should render manual close', async () => {
    const { getByRole } = render(<MessageManualClose />);
    await act(async () => {
      fireEvent.click(getByRole('button'));
    });
    await advance(10000);
    expect(document.querySelector(title)).toHaveTextContent('Manual Close');
    fireEvent.click(screen.getByText('manually closed'));
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });
});

describe('Message[Options]', () => {
  test('should render when set top', async () => {
    await act(async () => {
      Message.show('Test', 5, { top: '-20px' });
    });
    expect(document.querySelector(message)).toHaveStyle({ top: '-20px' });
    fireEvent.click(document.querySelector(close)!);
    await advance(200);
    expect(document.querySelector(wrapper)).not.toBeInTheDocument();
  });
});
