import React from 'react';
import '@testing-library/jest-dom';
import { act, cleanup, render } from '@testing-library/react';
import { useSpinStyle } from '@sheinx/shineout-style';
import { config, setConfig } from 'shineout';
import Spin from '../spin';

const {
  renderToStaticMarkup,
}: typeof import('react-dom/server') = require('react-dom/server.node');

describe('Spin indicator', () => {
  const saved = config.spin;
  afterEach(async () => {
    cleanup();
    await act(async () => setConfig({ spin: saved }));
  });

  it('subscribes to the style sheet once per render, independently of the item count', () => {
    const spin = jest.fn(useSpinStyle);
    const jssStyle = { spin };
    const { container, rerender } = render(<Spin name='default' jssStyle={jssStyle} size={50} />);
    const indicator = container.firstElementChild!;
    expect(indicator.children).toHaveLength(12);
    expect(indicator.firstElementChild!.firstElementChild).toHaveStyle({
      width: '4px',
      borderRadius: '4px',
    });
    expect(spin).toHaveBeenCalledTimes(1);

    spin.mockClear();
    rerender(<Spin name='three-bounce' jssStyle={jssStyle} size='12em' color='red' />);
    expect(indicator).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveStyle({ width: '24em', height: 'auto' });
    expect(container.querySelectorAll('svg')).toHaveLength(3);
    expect(container.querySelector('svg')).toHaveAttribute('width', '6em');
    expect(container.querySelector('circle')).toHaveAttribute('fill', 'red');
    expect(spin).toHaveBeenCalledTimes(1);

    spin.mockClear();
    rerender(<Spin name='ring' jssStyle={jssStyle} size={30} />);
    expect(container.firstElementChild).toHaveStyle({ borderWidth: '3px' });
    expect(container.querySelector('svg')).toBeNull();
    expect(spin).toHaveBeenCalledTimes(1);
  });

  it('uses CSS for the default spoke width', () => {
    const markup = renderToStaticMarkup(<Spin name='default' />);
    expect(markup).toContain('width:40px;height:40px');
    expect(markup).not.toContain('NaN');
    expect(markup.match(/width:/g)).toHaveLength(1);
  });

  it('keeps fractional spokes narrower than their container', () => {
    const { container, rerender } = render(<Spin name='default' size='2.5em' />);
    const spoke = () => container.firstElementChild!.firstElementChild!.firstElementChild!;
    expect(spoke()).toHaveStyle({ width: '0.2em', borderRadius: '0.2em' });
    rerender(<Spin name='default' size='.5em' />);
    expect(spoke()).toHaveStyle({ width: '0.04em' });
    rerender(<Spin name='default' size='50%' />);
    expect(container.firstElementChild).toHaveStyle({ width: '50%' });
    expect((spoke() as HTMLElement).style.width).toBe('');
  });

  it('scales three-bounce relative to the supplied CSS variable', () => {
    const markup = renderToStaticMarkup(<Spin name='three-bounce' size='var(--box)' />);
    expect(markup).toContain('width:calc(var(--box) * 2)');
    expect(markup).toContain('style="width:calc(var(--box) / 2);height:calc(var(--box) / 2)"');
    expect(markup).not.toMatch(/(?:width|height)="calc/);
  });

  it('sizes rings with fractional CSS units', () => {
    const { container, rerender } = render(<Spin name='ring' size='2.5em' />);
    expect(container.firstElementChild).toHaveStyle({
      width: '2.5em',
      height: '2.5em',
      borderWidth: '0.25em',
    });
    expect(renderToStaticMarkup(<Spin name='ring' size='var(--box)' />)).toContain(
      'width:var(--box);height:var(--box);border-width:4px',
    );
    rerender(<Spin name='ring' size='var(--box)' />);
    expect(container.firstElementChild).toHaveStyle({ borderWidth: '4px' });
    expect(container.firstElementChild?.getAttribute('style')).not.toContain('NaN');
  });

  it('updates a mounted indicator when switching between global and local variants', async () => {
    const jssStyle = { spin: useSpinStyle };
    await act(async () => setConfig({ spin: 'wave' }));
    const { container, rerender, queryByText } = render(<Spin jssStyle={jssStyle} />);
    expect(container.firstElementChild!.children).toHaveLength(5);
    await act(async () =>
      setConfig({
        spin: {
          name: 'scale-circle',
          tip: 'Waiting',
          size: 56,
          color: 'blue',
          classNames: { indicator: 'configured' },
        },
      }),
    );
    expect(queryByText('Waiting')).toBeInTheDocument();
    const indicator = container.querySelector('.configured')!;
    expect(indicator).toHaveStyle({ width: '56px', height: '56px' });
    expect(indicator.querySelectorAll('circle')).toHaveLength(12);
    expect(indicator.querySelector('circle')).toHaveAttribute('fill', 'blue');
    rerender(<Spin jssStyle={jssStyle} ignoreConfig name='ring' />);
    expect(container.firstElementChild).toHaveStyle({ width: '56px', borderWidth: '4px' });
    rerender(<Spin jssStyle={jssStyle} ignoreConfig name='chasing-ring' size={20} color='red' />);
    expect(queryByText('Waiting')).toBeNull();
    expect(container.querySelector('.configured')).toBeNull();
    const ring = container.firstElementChild!;
    expect(ring.children).toHaveLength(4);
    expect(ring.firstElementChild).toHaveStyle({ borderWidth: '2px', borderTopColor: 'red' });
  });
});
