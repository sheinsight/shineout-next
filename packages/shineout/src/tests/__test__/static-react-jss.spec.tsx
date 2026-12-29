import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { create } from 'jss';
import { jss, JssProvider, SheetsRegistry } from 'react-jss';

// Jest skips the ESM sources under node_modules. Use the same public context,
// engine and provider from the CommonJS entry for these mounting tests.
jest.mock('react-jss/src/JssContext', () => jest.requireActual('react-jss').JssContext);
jest.mock('react-jss/src/JssProvider', () => jest.requireActual('react-jss').JssProvider);
jest.mock('react-jss/src/jss', () => jest.requireActual('react-jss').jss);
jest.mock('react-jss/src/utils/getSheetIndex', () => {
  let index = Number.MIN_SAFE_INTEGER;
  return () => index++;
});

const { createUseStyles } = require('../../../scripts/static-react-jss');
const options = { name: 'Sample List', generateId: () => 'sample-row' };

describe('Modern UMD static sheets', () => {
  afterEach(cleanup);

  it('passes static declarations straight to the engine without scanning nested values', () => {
    const color = jest.fn(() => 'red');
    const rules = {
      row: {
        get color() {
          return color();
        },
      },
    };
    const useStyles = createUseStyles(rules, options);
    const engine = create();
    const sheet = engine.createStyleSheet({ row: {}, nested: {} }, options);
    const createSheet = jest.spyOn(engine, 'createStyleSheet').mockReturnValue(sheet);
    const Item = () => <span>{Object.keys(useStyles()).join(',')}</span>;
    const view = render(
      <JssProvider jss={engine} classNamePrefix='one-'>
        <Item />
      </JssProvider>,
    );
    expect(view.container.textContent).toBe('row');
    expect(createSheet).toHaveBeenCalledTimes(1);
    expect(createSheet.mock.calls[0][0]).toBe(rules);
    expect(createSheet.mock.calls[0][1]).toMatchObject({
      generateId: options.generateId,
      link: false,
      meta: 'Sample List, Unthemed',
      classNamePrefix: 'one-Sample-List-',
    });
    expect(color).not.toHaveBeenCalled();
  });

  it('shares one sheet until the last consumer leaves, then handles disabling and new registries', () => {
    const useStyles = createUseStyles({ row: { color: 'red' } }, options);
    const engine = create();
    const createSheet = jest.spyOn(engine, 'createStyleSheet');
    const Item = () => <span className={useStyles().row} />;
    const list = (registry: SheetsRegistry, count: number, disabled = false) => (
      <React.StrictMode>
        <JssProvider
          jss={engine}
          registry={registry}
          classNamePrefix='list-'
          id={{ minify: true }}
          disableStylesGeneration={disabled}
        >
          {Array.from({ length: count }, (_, key) => (
            <Item key={key} />
          ))}
        </JssProvider>
      </React.StrictMode>
    );
    const first = new SheetsRegistry();
    const view = render(list(first, 2));
    expect(createSheet).toHaveBeenCalledTimes(1);
    expect(first.registry).toHaveLength(1);
    const sheet = first.registry[0];
    expect(sheet.options.classNamePrefix).toBe('list-');
    expect(sheet.attached).toBe(true);
    expect(view.container.querySelectorAll('.sample-row')).toHaveLength(2);
    view.rerender(list(first, 1));
    expect(sheet.attached).toBe(true);
    view.rerender(list(first, 1, true));
    expect(sheet.attached).toBe(false);
    expect(view.container.querySelector('.sample-row')).toBeNull();
    view.rerender(list(first, 1));
    expect(sheet.attached).toBe(true);
    expect(createSheet).toHaveBeenCalledTimes(1);
    const second = new SheetsRegistry();
    view.rerender(list(second, 1));
    expect(sheet.attached).toBe(false);
    expect(second.registry).toHaveLength(1);
    expect(second.registry[0]).not.toBe(sheet);
    expect(second.registry[0].attached).toBe(true);
    view.unmount();
    expect(second.registry[0].attached).toBe(false);
  });

  it('has both sheets in declaration order before layout even when mounted in reverse', () => {
    const useFirst = createUseStyles({ row: { color: 'red' } }, { ...options, name: 'First' });
    const useSecond = createUseStyles({ row: { color: 'blue' } }, { ...options, name: 'Second' });
    const registry = new SheetsRegistry();
    const atLayout = jest.fn();
    const Items = () => {
      useSecond();
      useFirst();
      React.useLayoutEffect(() => {
        atLayout(
          registry.registry.filter((sheet) => sheet.attached).map((sheet) => sheet.options.meta),
        );
      }, []);
      return null;
    };
    render(
      <JssProvider registry={registry}>
        <Items />
      </JssProvider>,
    );
    expect(atLayout).toHaveBeenCalledWith(['First, Unthemed', 'Second, Unthemed']);
    expect(registry.registry[0].options.index).toBeLessThan(registry.registry[1].options.index);
  });

  it('shares the default sheet across independent roots without a provider', () => {
    const useStyles = createUseStyles({ row: { color: 'red' } }, options);
    const Item = () => <span className={useStyles().row} />;
    const spy = jest.spyOn(jss, 'createStyleSheet');
    try {
      const first = render(<Item />);
      const second = render(<Item />);
      expect(spy).toHaveBeenCalledTimes(1);
      const sheet = spy.mock.results[0].value;
      first.unmount();
      expect(sheet.attached).toBe(true);
      second.unmount();
      expect(sheet.attached).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });

  it('keeps the commit hook stable when a mounted provider switches collection modes', () => {
    const useStyles = createUseStyles({ row: { color: 'red' } }, options);
    const registry = new SheetsRegistry();
    const Item = () => <span className={useStyles().row} />;
    const tree = (isSSR: boolean) => (
      <JssProvider registry={registry} isSSR={isSSR}>
        <Item />
      </JssProvider>
    );
    const view = render(tree(false));
    const errors = jest.spyOn(console, 'error');
    try {
      view.rerender(tree(true));
      view.rerender(tree(false));
      expect(errors).not.toHaveBeenCalled();
      expect(registry.registry).toHaveLength(1);
      expect(registry.registry[0].attached).toBe(true);
      view.unmount();
      expect(registry.registry[0].attached).toBe(false);
    } finally {
      errors.mockRestore();
    }
  });

  it('releases a sheet after a client mount with explicit server collection', () => {
    const useStyles = createUseStyles({ row: { color: 'red' } }, options);
    const registry = new SheetsRegistry();
    const Item = () => <span className={useStyles().row} />;
    const view = render(
      <JssProvider isSSR registry={registry}>
        <Item />
        <Item />
      </JssProvider>,
    );
    expect(registry.registry).toHaveLength(1);
    expect(registry.registry[0].attached).toBe(true);
    view.unmount();
    expect(registry.registry[0].attached).toBe(false);
  });
});
