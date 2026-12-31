import React from 'react';
import { act, render } from '@testing-library/react';
import { Button, config, setConfig, setLocale } from 'shineout';
import { getDefaultContainer, useConfig } from '../index';

describe('Global configuration updates', () => {
  const saved = config;
  afterEach(async () => {
    await act(async () => setConfig(saved));
  });

  it('omits initially undefined options and preserves explicit resets of existing keys', async () => {
    expect(config).not.toHaveProperty('trim');
    await act(async () => setConfig({ popover: { positionPriority: undefined } }));
    expect(config.popover).not.toHaveProperty('positionPriority');
    await act(async () => setConfig({ delay: 80 }));
    expect(config.delay).toBe(80);
    await act(async () => setConfig({ delay: undefined }));
    expect(config).toHaveProperty('delay', undefined);
  });

  it('keeps the published snapshot separate from the next state update', async () => {
    await act(async () => setConfig({ direction: 'rtl' }));
    config.direction = 'ltr';
    await act(async () => setConfig({ delay: 25 }));
    expect(config.direction).toBe('rtl');
  });

  it('applies successive updates and keeps the previous snapshot intact', async () => {
    const view = render(<Button>Direction</Button>);
    const button = view.getByRole('button');
    expect(button.dir).toBe('ltr');
    const initial = config;
    const directions: ('left' | 'right')[] = ['left', 'right'];
    const opts = { positionPriority: directions };
    await act(async () => {
      setConfig({ direction: 'rtl', popover: opts });
      setConfig({ delay: 50 });
      setConfig({ delay: 7 });
      expect(config).toBe(initial);
      directions.reverse();
    });

    expect(button.dir).toBe('rtl');
    expect(initial.direction).toBe('ltr');
    expect(config.delay).toBe(7);
    expect(config.popover?.positionPriority).toEqual(['left', 'right']);
    expect(config.popover).not.toBe(opts);
    expect(config.button).toBe(initial.button);
    const latest = config;
    await act(async () => setConfig({ delay: 7, direction: 'rtl' }));
    expect(config).toBe(latest);
    view.unmount();
  });

  it('continues to notify mounted controls after StrictMode effect replay', async () => {
    const view = render(
      <React.StrictMode>
        <Button>Direction</Button>
      </React.StrictMode>,
    );
    const button = view.getByRole('button');
    await act(async () => setConfig({ direction: 'rtl' }));
    expect(button.dir).toBe('rtl');
    await act(async () => setConfig({ direction: 'ltr' }));
    expect(button.dir).toBe('ltr');
    view.unmount();
  });

  it('lets new subscribers read pending writes and skips unmounted listeners', async () => {
    const draw = jest.fn();
    const Current = () => {
      const { direction } = useConfig();
      draw(direction);
      return <span>{direction}</span>;
    };
    const first = render(<Current />);
    setConfig({ direction: 'rtl' });
    first.unmount();
    draw.mockClear();
    const second = render(<Current />);
    expect(second.container.textContent).toBe('rtl');
    await act(async () => {});
    expect(draw.mock.calls).toEqual([['rtl']]);
    second.unmount();
    await act(async () => setConfig({ direction: 'ltr' }));
    expect(draw).toHaveBeenCalledTimes(1);
  });

  it('retains callback references, supports live containers and ignores unknown keys', async () => {
    const holder = document.createElement('section');
    const container = () => holder;
    const options = { popupContainer: container, notAnOption: 1 };
    await act(async () => {
      setConfig(options);
      setLocale({ now: 'Current day' });
    });
    expect(config.popupContainer).toBe(container);
    expect(getDefaultContainer()).toBe(holder);
    expect(config).not.toHaveProperty('notAnOption');
    expect(config.locale).toMatchObject({ now: 'Current day' });
    await act(async () => setConfig({ popupContainer: holder }));
    expect(getDefaultContainer()).toBe(holder);
    await act(async () => setConfig({ popupContainer: null }));
    expect(getDefaultContainer()).toBe(document.body);
  });

  it('keeps the previous state if a nested option cannot be read', async () => {
    const initial = config;
    const popover = {
      get animation(): boolean {
        throw new Error('unavailable');
      },
    };
    expect(() => setConfig({ direction: 'rtl', popover })).toThrow('unavailable');
    await act(async () => {});
    expect(config).toBe(initial);
    expect(config.direction).toBe('ltr');
    const view = render(<Button>Unchanged</Button>);
    expect(view.getByRole('button').dir).toBe('ltr');
    view.unmount();
  });
});
