import React from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Sticky } from 'shineout';

const originalObserver = window.IntersectionObserver;
const watchers = new Map<Element, (visible: boolean, bounds: DOMRect, root: DOMRect) => void>();

class Observer {
  targets = new Set<Element>();
  constructor(private cb: IntersectionObserverCallback) {}
  observe(target: Element) {
    this.targets.add(target);
    watchers.set(target, (isIntersecting, boundingClientRect, rootBounds) => {
      this.cb(
        [{ target, boundingClientRect, rootBounds, isIntersecting } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
    });
  }
  unobserve(target: Element) {
    this.targets.delete(target);
    watchers.delete(target);
  }
  disconnect() {
    this.targets.forEach((target) => this.unobserve(target));
  }
}

beforeEach(() => {
  window.IntersectionObserver = Observer as unknown as typeof IntersectionObserver;
});

afterEach(() => {
  cleanup();
  watchers.clear();
  window.IntersectionObserver = originalObserver;
  jest.restoreAllMocks();
});

function rect(top: number, left = 20, height = 40) {
  return {
    x: left,
    y: top,
    top,
    left,
    bottom: top + height,
    right: left + 100,
    height,
    width: 100,
  } as DOMRect;
}

function intersect(target: Element, visible: boolean, box: DOMRect, bounds = rect(30, 10, 300)) {
  act(() => watchers.get(target)!(visible, box, bounds));
}

describe('Sticky positioning without CSS sticky', () => {
  it('pins at each edge, preserves its space and emits only real state changes', () => {
    const change = jest.fn();
    const { container, getByText, unmount } = render(
      <Sticky top={12} bottom={8} style={{ zIndex: 1100 }} onChange={change}>
        Actions
      </Sticky>,
    );
    const anchor = getByText('Actions');
    const bounds = jest.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(15));
    fireEvent.scroll(window);
    expect(container.children).toHaveLength(1);
    bounds.mockReturnValue(rect(12));
    fireEvent.scroll(window);
    expect(container.firstElementChild).toHaveStyle({
      position: 'fixed',
      left: '20px',
      top: '12px',
      zIndex: '1100',
    });
    expect(anchor).toHaveStyle({ opacity: '0', pointerEvents: 'none' });
    fireEvent.resize(window);
    bounds.mockReturnValue(rect(window.innerHeight - 45, 70));
    fireEvent.scroll(window);
    expect(container.firstElementChild).toHaveStyle({
      position: 'fixed',
      bottom: '8px',
      left: '70px',
    });
    bounds.mockReturnValue(rect(100));
    fireEvent.scroll(window);
    expect(container.children).toHaveLength(1);
    expect(anchor.style.opacity).toBe('');
    expect(change.mock.calls).toEqual([[false], [true], [false]]);
    unmount();
    bounds.mockClear();
    fireEvent.scroll(window);
    expect(bounds).not.toHaveBeenCalled();
    expect(watchers.size).toBe(0);
  });

  it('ignores empty viewports and hides the duplicate when its parent leaves view', () => {
    const parent = document.createElement('div');
    const { container, getByText, unmount, rerender } = render(
      <Sticky parent={parent} top={10} bottom={5}>
        Loading
      </Sticky>,
    );
    rerender(
      <Sticky parent={parent} top={10} bottom={5}>
        Heading
      </Sticky>,
    );
    const anchor = getByText('Heading');
    intersect(anchor, false, rect(-40), rect(0, 0, 0));
    expect(container.children).toHaveLength(1);
    intersect(anchor, false, rect(-40));
    expect(container.firstElementChild).toHaveStyle({ top: '10px', position: 'fixed' });
    intersect(parent, false, rect(-100));
    expect(container.children).toHaveLength(1);
    fireEvent.scroll(window);
    intersect(anchor, false, rect(360));
    expect(container.children).toHaveLength(1);
    intersect(parent, true, rect(80));
    intersect(anchor, false, rect(360));
    expect(container.firstElementChild).toHaveStyle({ bottom: '5px', position: 'fixed' });
    intersect(anchor, true, rect(60));
    expect(container.children).toHaveLength(1);
    unmount();
    expect(watchers.size).toBe(0);
  });

  it('moves the overlay at a container boundary and restores it when scrolling back', () => {
    const { container, getByText, unmount } = render(
      <div id='pane' style={{ paddingLeft: 10, borderLeft: '2px solid' }}>
        <Sticky scrollContainer='#pane' stickyBoundary={120} top={0} bottom={5}>
          Tools
        </Sticky>
      </div>,
    );
    const pane = container.querySelector<HTMLElement>('#pane')!;
    const anchor = getByText('Tools');
    const overlay = pane.previousElementSibling as HTMLElement;
    jest.spyOn(overlay, 'getBoundingClientRect').mockReturnValue(rect(5, 10));
    intersect(anchor, false, rect(-60, 45));
    expect(overlay.firstChild).toHaveTextContent('Tools');
    expect(overlay.firstChild).toHaveStyle({ top: '25px', left: '35px', position: 'absolute' });
    fireEvent.scroll(pane, { target: { scrollTop: 120 } });
    expect(pane.previousElementSibling).toBe(overlay);
    fireEvent.scroll(pane, { target: { scrollTop: 121 } });
    expect(pane.firstChild).toBe(overlay);
    expect(overlay.style.transform).toBe('translate(-12px, 120px)');
    fireEvent.scroll(pane, { target: { scrollTop: 180 } });
    fireEvent.scroll(pane, { target: { scrollTop: 80 } });
    expect(pane.previousElementSibling).toBe(overlay);
    expect(overlay.style.transform).toBe('none');
    intersect(anchor, true, rect(120));
    expect(overlay).toBeEmptyDOMElement();
    unmount();
    expect(document.body).not.toContainElement(overlay);
    expect(watchers.size).toBe(0);
  });

  it('repositions a bottom overlay on resize and removes the portal when switching to CSS', () => {
    const parent = document.createElement('div');
    parent.style.cssText = 'position:absolute;left:12px;top:20px';
    document.body.appendChild(parent);
    try {
      const { getByText, rerender } = render(
        <Sticky scrollContainer={parent} bottom={10}>
          Footer
        </Sticky>,
        { container: parent },
      );
      const anchor = getByText('Footer');
      const portal = parent.previousElementSibling as HTMLElement;
      expect(portal).toHaveStyle({ position: 'absolute', top: '20px', left: '12px' });
      intersect(anchor, false, rect(400));
      expect(portal.firstChild).toHaveStyle({ top: '330px', transform: 'translateY(-100%)' });
      jest.spyOn(parent, 'getBoundingClientRect').mockReturnValue(rect(20, 12, 500));
      jest.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(600, 42));
      fireEvent.resize(window);
      expect(portal.firstChild).toHaveStyle({ top: '490px', left: '30px' });
      rerender(
        <Sticky css bottom={10}>
          Footer
        </Sticky>,
      );
      expect(portal.isConnected).toBe(false);
      expect(getByText('Footer')).toHaveStyle({ position: 'sticky', bottom: '10px' });
      expect(watchers.size).toBe(0);
    } finally {
      cleanup();
      parent.remove();
    }
  });
});
