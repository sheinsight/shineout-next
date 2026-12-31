import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Modal } from 'shineout';
import { createClassName, snapshotTestByClick as snapshotTest } from '../../tests/utils';
import ModalBase from '../__example__/01-base';
import ModalType from '../__example__/02-type';
import ModalConfirm from '../__example__/03-confirm';
import ModalFocus from '../__example__/04-focus';
import ModalContainer from '../__example__/06-container';
import ModalForm from '../__example__/07-form';
import ModalMove from '../__example__/08-move';
import ModalMultiple from '../__example__/09-multiple';
import ModalClose from '../__example__/10-close';
import ModalIcon from '../__example__/11-icon';
import ModalZoom from '../__example__/12-zoom';
import ModalPosition from '../__example__/13-position';

const { wrapper } = createClassName('modal', ['wrapper'], []);

afterEach(() => {
  cleanup();
  act(() => Modal.closeAll());
});

function openExample(example: JSX.Element, name?: string) {
  const { container } = render(example);
  const button = name
    ? within(container).getByRole('button', { name })
    : within(container).getByRole('button');
  fireEvent.click(button);
  const dialogs = document.querySelectorAll<HTMLElement>(wrapper);
  expect(dialogs).toHaveLength(1);
  return dialogs[0];
}

describe('Modal[SnapShot]', () => {
  snapshotTest(<ModalBase />, '', wrapper);
});

describe('Modal examples', () => {
  test('shows the requested message type', () => {
    const dialog = openExample(<ModalType />, 'success');
    expect(dialog).toHaveTextContent('This is a success message');
    expect(dialog.querySelector('.soui-alert-success-icon')).toBeInTheDocument();
  });

  test('uses the configured confirm and cancel labels', () => {
    const dialog = openExample(<ModalConfirm />);
    expect(within(dialog).getByRole('button', { name: 'Yes' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'No' })).toBeInTheDocument();
  });

  test('moves focus into the dialog, away from the trigger with the same label', () => {
    const dialog = openExample(<ModalFocus />, 'cancel');
    expect(within(dialog).getByRole('button', { name: 'cancel' })).toHaveFocus();
  });

  test('mounts inside the requested container', () => {
    const dialog = openExample(<ModalContainer />);
    expect(dialog.closest('.my-custom-modal-container')).toContainElement(dialog);
    expect(dialog).toHaveTextContent('Modal mount after Button');
  });

  test('shows the form fields and submit action', () => {
    const dialog = openExample(<ModalForm />);
    expect(within(dialog).getByText('Email')).toBeInTheDocument();
    expect(within(dialog).getByRole('textbox')).toBeInTheDocument();
    expect(dialog.querySelector('input[type="password"]')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Submit' })).toBeInTheDocument();
  });

  test('enables dragging by the title', () => {
    const dialog = openExample(<ModalMove />);
    expect(dialog).toHaveClass('soui-modal-wrapper-moveable');
    expect(dialog).toHaveTextContent('Moveable');
  });

  test('keeps the first level open when the second is opened', () => {
    const dialog = openExample(<ModalMultiple />);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Next Level' }));
    expect(document.querySelectorAll(wrapper)).toHaveLength(2);
    expect(screen.getByText('Modal Title 1')).toBeInTheDocument();
    expect(screen.getByText('Modal Title 2')).toBeInTheDocument();
  });

  test('ignores a mask click when mask closing is disabled but accepts explicit close', () => {
    const dialog = openExample(<ModalClose />, 'Open');
    fireEvent.click(dialog.querySelector('.soui-modal-mask')!);
    expect(dialog).toHaveClass('soui-modal-wrapper-show');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(dialog).toHaveClass('soui-modal-wrapper-hide');
  });

  test('renders the selected icon alongside its title', () => {
    const dialog = openExample(<ModalIcon />, 'click me');
    expect(dialog).toHaveTextContent('Modal Title with success Icon');
    expect(dialog.querySelector('.soui-alert-success-icon')).toBeInTheDocument();
  });

  test('enables zoom animation', () => {
    expect(openExample(<ModalZoom />)).toHaveClass('soui-modal-wrapper-zoom');
  });

  test('opens the form as a right drawer', () => {
    expect(openExample(<ModalPosition />, 'click me')).toHaveClass(
      'soui-modal-wrapper-drawer-right',
    );
  });
});
