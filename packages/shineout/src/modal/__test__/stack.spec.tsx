import React from 'react';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { Drawer, Modal } from 'shineout';

describe('Modal stack', () => {
  const html = document.documentElement;
  const originalStyle = html.style.cssText;
  afterEach(() => {
    cleanup();
    html.style.cssText = originalStyle;
  });

  it('keeps the scroll lock until the last masked modal leaves', () => {
    html.style.overflow = 'scroll';
    html.style.paddingRight = '7px';
    const background = render(
      <Modal visible mask={false}>
        Background
      </Modal>,
    );
    expect(html.style.overflow).toBe('scroll');
    const first = render(<Modal visible>First</Modal>);
    const second = render(<Modal visible>Second</Modal>);
    expect(html.style.overflow).toBe('hidden');
    first.unmount();
    expect(html.style.overflow).toBe('hidden');
    second.unmount();
    expect(html.style.overflow).toBe('scroll');
    expect(html.style.paddingRight).toBe('7px');
    background.unmount();
  });

  it('captures the current page styles on each open and handles a cancelled exit', () => {
    html.style.overflow = 'scroll';
    const view = render(
      <Modal visible rootClassName='exit-target'>
        Contents
      </Modal>,
    );
    const wrapper = document.querySelector('.exit-target')!;
    view.rerender(
      <Modal visible={false} rootClassName='exit-target'>
        Contents
      </Modal>,
    );
    expect(html.style.overflow).toBe('hidden');
    view.rerender(
      <Modal visible rootClassName='exit-target'>
        Contents
      </Modal>,
    );
    fireEvent.animationEnd(wrapper);
    expect(html.style.overflow).toBe('hidden');
    view.unmount();
    expect(html.style.overflow).toBe('scroll');
    html.style.overflow = 'auto';
    html.style.paddingRight = '11px';
    const next = render(<Modal visible>Next</Modal>);
    expect(html.style.overflow).toBe('hidden');
    next.rerender(
      <Modal visible mask={false}>
        Next
      </Modal>,
    );
    expect(html.style.overflow).toBe('auto');
    expect(html.style.paddingRight).toBe('11px');
    next.unmount();
  });

  it('moves the mask and offset between independent portals without stale entries', async () => {
    const first = render(
      <Drawer visible maskFollowTop rootClassName='first-panel' cascade={{ width: 144 }}>
        First
      </Drawer>,
    );
    const second = render(
      <Drawer visible maskFollowTop rootClassName='second-panel'>
        Second
      </Drawer>,
    );
    const wrapper = document.querySelector('.first-panel')!;
    const panel = wrapper.querySelector<HTMLElement>('.soui-modal-panel')!;
    await waitFor(() => expect(panel.style.marginRight).toBe('144px'));
    expect(wrapper.classList.contains('soui-modal-wrapper-is-mask')).toBe(false);
    expect(document.querySelector('.second-panel.soui-modal-wrapper-is-mask')).toBeTruthy();
    second.unmount();
    await waitFor(() => expect(panel.style.marginRight).toBe('0px'));
    expect(wrapper.classList.contains('soui-modal-wrapper-is-mask')).toBe(true);
    first.unmount();
    expect(html.style.overflow).not.toBe('hidden');
  });

  it('preserves the original overflow and padding priorities when unlocking', () => {
    html.style.cssText = 'overflow: auto !important; padding-right: 7px !important;';
    const modal = render(<Modal visible>Contents</Modal>);
    expect(html.style.overflow).toBe('hidden');
    modal.unmount();
    expect(html.style.overflow).toBe('auto');
    expect(html.style.getPropertyPriority('overflow')).toBe('important');
    expect(html.style.paddingRight).toBe('7px');
    expect(html.style.getPropertyPriority('padding-right')).toBe('important');
  });

  it('keeps the upper drawer in front across changes to the lower drawer', async () => {
    const drawer = (name: string, position: 'left' | 'right', mask = true) => (
      <Drawer
        visible
        maskFollowTop
        mask={mask}
        cascade={{ width: 100 }}
        position={position}
        rootClassName={name}
      >
        {name}
      </Drawer>
    );
    const lower = render(drawer('under', 'right'));
    const upper = render(drawer('over', 'right'));
    const front = document.querySelector<HTMLElement>('.over .soui-modal-panel')!;
    const back = document.querySelector<HTMLElement>('.under .soui-modal-panel')!;
    await waitFor(() => expect(back.style.marginRight).toBe('100px'));
    lower.rerender(drawer('under', 'left', false));
    await waitFor(() => expect(back.style.marginLeft).toBe('0px'));
    await act(async () => lower.rerender(drawer('under', 'right')));
    expect(front.style.marginRight).toBe('0px');
    expect(back.style.marginRight).toBe('100px');
    expect(document.querySelector('.over.soui-modal-wrapper-is-mask')).toBeTruthy();
    expect(document.querySelector('.under.soui-modal-wrapper-is-mask')).toBeNull();
    upper.unmount();
    await waitFor(() => expect(back.style.marginRight).toBe('0px'));
    expect(document.querySelector('.under.soui-modal-wrapper-is-mask')).toBeTruthy();
  });

  it('puts a child opened with its parent on top even when the child effect runs first', async () => {
    render(
      <Drawer visible maskFollowTop cascade={{ width: 100 }} rootClassName='parent'>
        <Drawer visible maskFollowTop cascade={{ width: 100 }} rootClassName='child'>
          Child
        </Drawer>
      </Drawer>,
    );
    const parent = document.querySelector<HTMLElement>('.parent .soui-modal-panel')!;
    const child = document.querySelector<HTMLElement>('.child .soui-modal-panel')!;
    await waitFor(() => expect(parent.style.marginRight).toBe('100px'));
    expect(child.style.marginRight).toBe('0px');
    expect(document.querySelector('.child.soui-modal-wrapper-is-mask')).toBeTruthy();
    expect(document.querySelector('.parent.soui-modal-wrapper-is-mask')).toBeNull();
  });

  it('closes cached child portals with their parent and releases the page lock', async () => {
    const drawers = (visible: boolean) => (
      <Drawer visible={visible} rootClassName='parent'>
        <Drawer visible={visible} rootClassName='child'>
          Child
        </Drawer>
      </Drawer>
    );
    const view = render(drawers(true));
    const parent = document.querySelector<HTMLElement>('.parent')!;
    const child = document.querySelector<HTMLElement>('.child')!;
    expect(html.style.overflow).toBe('hidden');
    view.rerender(drawers(false));
    fireEvent.animationEnd(parent);
    fireEvent.animationEnd(child);
    expect(child.style.display).toBe('none');
    expect(html.style.overflow).not.toBe('hidden');
    view.rerender(drawers(true));
    await waitFor(() => expect(child.style.display).not.toBe('none'));
    expect(html.style.overflow).toBe('hidden');
  });

  it('does not lock the page when a hidden parent first mounts a child portal', async () => {
    let showChild: () => void;
    function Child() {
      const [show, setShow] = React.useState(false);
      showChild = () => setShow(true);
      return (
        <Drawer visible={show} rootClassName='late-child'>
          Child
        </Drawer>
      );
    }
    const parent = (visible: boolean) => (
      <Drawer visible={visible} rootClassName='parent'>
        <Child />
      </Drawer>
    );
    const view = render(parent(true));
    view.rerender(parent(false));
    fireEvent.animationEnd(document.querySelector('.parent')!);
    expect(html.style.overflow).not.toBe('hidden');
    await act(async () => showChild());
    expect(document.querySelector('.late-child')).toBeNull();
    expect(html.style.overflow).not.toBe('hidden');
    view.rerender(parent(true));
    await waitFor(() => expect(document.querySelector('.late-child')).toBeTruthy());
    expect(html.style.overflow).toBe('hidden');
  });

  it('tracks drawer side and width changes and retains offsets after a vetoed close', async () => {
    const first = (width: number) => (
      <Drawer visible position='right' rootClassName='under' cascade={{ width }}>
        Under
      </Drawer>
    );
    const onClose = jest.fn();
    const second = (position: 'left' | 'right') => (
      <Drawer visible position={position} onClose={onClose} rootClassName='over'>
        Over
      </Drawer>
    );
    const under = render(first(180));
    const over = render(second('right'));
    const panel = document.querySelector<HTMLElement>('.under .soui-modal-panel')!;
    await waitFor(() => expect(panel.style.marginRight).toBe('180px'));
    under.rerender(first(210));
    expect(panel.style.marginRight).toBe('210px');
    over.rerender(second('left'));
    await waitFor(() => expect(panel.style.marginRight).toBe('0px'));
    over.rerender(second('right'));
    await waitFor(() => expect(panel.style.marginRight).toBe('210px'));
    fireEvent.click(document.querySelector('.over .soui-modal-mask')!);
    expect(onClose).toHaveBeenCalledTimes(1);
    await act(async () => {});
    expect(panel.style.marginRight).toBe('210px');
    over.unmount();
    under.unmount();
  });
});
