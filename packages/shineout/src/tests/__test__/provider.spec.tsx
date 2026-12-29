import React from 'react';
import { render } from '@testing-library/react';
import { create, sheets } from 'jss';
import { jss } from 'react-jss';
import { Button, JssProvider, SheetsRegistry, setJssConfig } from 'shineout';

const elements = () =>
  Array.from(document.querySelectorAll<HTMLStyleElement>('style[data-provider-test]'));
const css = () =>
  elements()
    .map((element) => element.textContent)
    .join('\n');
const providers = (...prefixes: string[]) => (
  <>
    {prefixes.map((prefix) => (
      <JssProvider key={prefix} classNamePrefix={prefix}>
        <Button type='primary'>{prefix}</Button>
      </JssProvider>
    ))}
  </>
);

describe('JssProvider isolation', () => {
  beforeEach(() => {
    setJssConfig({ styleAttributes: { 'data-provider-test': 'present' } });
  });

  afterEach(() => {
    setJssConfig({ keepStyleSheet: false, styleAttributes: undefined });
  });

  it('preserves both sets of rules and only detaches the unmounted provider', () => {
    const view = render(providers('alpha-', 'beta-'));
    expect(view.getByRole('button', { name: 'alpha-' }).classList).toContain(
      'soui-alpha-button-primary',
    );
    expect(view.getByRole('button', { name: 'beta-' }).classList).toContain(
      'soui-beta-button-primary',
    );
    expect(css()).toContain('.soui-alpha-button-primary {');
    expect(css()).toContain('.soui-beta-button-primary {');
    view.rerender(providers('beta-'));
    expect(css()).not.toContain('alpha-');
    expect(css()).toContain('.soui-beta-button-primary {');
    view.unmount();
    expect(elements()).toHaveLength(0);
  });

  it('retains at most one unused sheet across provider remounts and resumes cleanup', () => {
    setJssConfig({ keepStyleSheet: true });
    const view = render(providers('alpha-'));
    for (let i = 0; i < 3; i++) {
      view.rerender(providers());
      expect(elements()).toHaveLength(1);
      view.rerender(providers('alpha-'));
      expect(elements()).toHaveLength(1);
    }
    view.rerender(providers('alpha-', 'beta-'));
    expect(css()).toContain('.soui-alpha-button-primary {');
    expect(css()).toContain('.soui-beta-button-primary {');
    view.rerender(providers());
    expect(elements()).toHaveLength(1);
    setJssConfig({ keepStyleSheet: false });
    view.rerender(providers('beta-'));
    expect(css()).toContain('.soui-beta-button-primary {');
    view.unmount();
    expect(elements()).toHaveLength(0);
  });

  it.each([true, false])('releases idle CSS and redeploys the same sheet (keep=%s)', (keep) => {
    setJssConfig({ keepStyleSheet: keep });
    const renderProvider = (active: boolean) => (
      <>
        <JssProvider classNamePrefix='first-' disableStylesGeneration={!active}>
          <Button type='primary'>First</Button>
        </JssProvider>
        {!active && providers('second-')}
      </>
    );
    const view = render(renderProvider(true));
    const first = elements()[0];
    expect(first.textContent).toContain('.soui-first-button-primary {');
    view.rerender(renderProvider(false));
    expect(first.isConnected).toBe(false);
    expect(first.textContent).toBe('');
    expect(css()).toContain('.soui-second-button-primary {');
    view.rerender(renderProvider(true));
    expect(first.isConnected).toBe(true);
    expect(first.textContent).toContain('.soui-first-button-primary {');
    expect(css()).not.toContain('second-');
    setJssConfig({ keepStyleSheet: false });
    view.unmount();
    expect(elements()).toHaveLength(0);
  });

  it('handles a replaced registry, disabled styles and reuse within one provider', () => {
    const first = new SheetsRegistry();
    const second = new SheetsRegistry();
    const pair = (
      registry: InstanceType<typeof SheetsRegistry>,
      disableStylesGeneration = false,
    ) => (
      <JssProvider
        registry={registry}
        disableStylesGeneration={disableStylesGeneration}
        classNamePrefix='pair-'
      >
        <Button type='primary'>First</Button>
        <Button type='primary'>Second</Button>
      </JssProvider>
    );
    const view = render(pair(first));
    expect(elements()).toHaveLength(1);
    expect(first.toString()).toContain('.soui-pair-button-primary {');
    view.rerender(pair(second, true));
    expect(elements()).toHaveLength(0);
    expect(view.getByRole('button', { name: 'First' }).classList).not.toContain(
      'soui-pair-button-primary',
    );
    view.rerender(pair(second));
    expect(second.toString()).toContain('.soui-pair-button-primary {');
    expect(elements()).toHaveLength(1);
    view.rerender(pair(second, true));
    view.rerender(pair(second));
    expect(css()).toContain('.soui-pair-button-primary {');
    view.unmount();
    expect(elements()).toHaveLength(0);
  });

  it.each([true, false])(
    'preserves unrelated sheets when removing a sheet (unmount first=%s)',
    (unmountFirst) => {
      const registry = new SheetsRegistry();
      const view = render(
        <JssProvider registry={registry}>
          <Button>Remove</Button>
        </JssProvider>,
      );
      const button = registry.registry[0];
      const outside = jss.createStyleSheet({ item: { color: 'blue' } }, { index: 100 }).attach();
      try {
        if (unmountFirst) view.unmount();
        jss.removeStyleSheet(button);
        expect(sheets.registry.includes(button)).toBe(false);
        expect(sheets.registry.includes(outside)).toBe(true);
        expect(outside.attached).toBe(true);
      } finally {
        if (!unmountFirst) view.unmount();
        if (sheets.registry.includes(outside)) jss.removeStyleSheet(outside);
        else outside.detach();
      }
    },
  );

  it('applies style attributes with a caller-provided JSS instance', () => {
    const view = render(
      <JssProvider jss={create()} classNamePrefix='custom-'>
        <Button type='primary'>Custom</Button>
      </JssProvider>,
    );
    expect(css()).toContain('.soui-custom-button-primary {');
    view.unmount();
    expect(elements()).toHaveLength(0);
  });
});
