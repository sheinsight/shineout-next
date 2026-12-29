const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const vm = require('node:vm');
const { parseSync, traverse, types: t } = require('@babel/core');
const React = require('react');
const ReactDOM = require('react-dom');
const { renderToString } = require('react-dom/server');

const peers = { react: React, 'react-dom': ReactDOM };

const components = `
  Alert Avatar Badge BorderBeam Breadcrumb Button Card CardGroup Carousel Cascader Checkbox Collapse
  DatePicker Descriptions Divider Drawer Dropdown EditableArea Empty Form Gap Grid Icon Image Input
  InputNumber Link List Menu Message Modal Pagination Popover Progress Radio Rate Rule Segmented
  Select Skeleton Slider Spin Steps Sticky Switch Table Tabs Tag Textarea Tooltip Transfer Tree
  TreeSelect Upload Watermark
`
  .trim()
  .split(/\s+/);
const helpers = `
  DarkTokens JssProvider SheetsRegistry TYPE Tokens color config default icons scopeNormalizeStyle
  setConfig setIcons setJssConfig setLocale setToken style useToken utils
`
  .trim()
  .split(/\s+/);

function checkModernUmd(source) {
  const script = new vm.Script(source, { filename: 'shineout.modern.min.js' });
  assert.ok(!/\b(?:eval|Function)\s*\(/.test(source), 'Unexpected dynamic code execution');

  // Inspect actual expressions, not examples or text in the license headers.
  const ast = parseSync(source, { sourceType: 'script', configFile: false, babelrc: false });
  traverse(ast, {
    UnaryExpression({ node, scope }) {
      if (node.operator !== 'typeof') return;
      // The banner already reads globalThis and the store requires Object.is.
      const arg = node.argument;
      if (t.isIdentifier(arg, { name: 'globalThis' }) && !scope.getBinding('globalThis'))
        assert.fail('Unexpected legacy probe for globalThis');
      if (
        (t.isMemberExpression(arg) || t.isOptionalMemberExpression(arg)) &&
        t.isIdentifier(arg.object, { name: 'Object' }) &&
        (arg.computed
          ? t.isStringLiteral(arg.property, { value: 'is' })
          : t.isIdentifier(arg.property, { name: 'is' })) &&
        !scope.getBinding('Object')
      )
        assert.fail('Unexpected legacy probe for Object.is');
    },
  });

  const notices = ast.comments.map(({ value }) => value.replace(/[\s*]+/g, ' '));
  function checkNotice(name, ...terms) {
    assert.ok(
      notices.some((notice) => terms.every((term) => term.test(notice))),
      'Missing notice for ' + name,
    );
  }
  checkNotice('classnames', /Copyright \(c\) 2018 Jed Watson\./, /Licensed under the MIT License/);
  checkNotice(
    'use-sync-external-store',
    /@license React use-sync-external-store-shim\.production\.js/,
    /Copyright \(c\) Meta Platforms, Inc\. and affiliates\./,
    /licensed under the MIT license found in the LICENSE file in the root directory of this source tree\./,
  );
  checkNotice(
    'jss',
    /@copyright Oleg Isonen \(Slobodskoi\) \/ Isonen 2014-present/,
    /@license MIT/,
  );
  for (const name of ['type-detect', 'deep-eql']) {
    checkNotice(name, new RegExp(name), /Copyright\(c\) 2013 Jake Luer/i, /MIT Licensed/);
  }
  assert.ok(!source.includes('chai/deep-eql__'), 'Unexpected legacy WeakMap fallback');

  assert.ok(!source.includes('__$immer_state'), 'Unexpected legacy Immer fallback');

  // A bundled React 18 JSX runtime reads this private field at startup.
  assert.ok(!source.includes('ReactCurrentOwner'), 'JSX must use the supplied React instance');

  // Rollup cannot identify a computed import until after constant folding.
  assert.doesNotMatch(source, /\bimport\s*\(/, 'Unexpected dynamic module import');

  for (const mode of ['global', 'amd', 'commonjs', 'exports']) {
    const requests = [];
    const load = (name) => {
      requests.push(name);
      return peers[name];
    };
    const context = { console, crypto: webcrypto };
    let createdButton = false;
    if (mode === 'global') {
      context.ReactDOM = ReactDOM;
      context.React = {
        ...React,
        createElement(type, ...args) {
          if (type === 'button') createdButton = true;
          return React.createElement(type, ...args);
        },
      };
    }
    if (mode === 'commonjs') {
      context.module = { exports: {} };
      context.exports = context.module.exports;
      context.require = load;
    }
    if (mode === 'exports') Object.assign(context, { exports: {}, require: load });
    if (mode === 'amd') {
      context.define = (dependencies, factory) => {
        context.Shineout = factory(...dependencies.map(load));
      };
      context.define.amd = true;
    }
    script.runInNewContext(context, { contextCodeGeneration: { strings: false, wasm: false } });
    assert.deepEqual(requests, mode === 'global' ? [] : ['react', 'react-dom']);
    const lib = context.module?.exports || context.exports?.Shineout || context.Shineout;
    assert.equal(lib.default.version, require('../../../package.json').version);
    assert.deepEqual(Object.keys(lib).sort(), [...components, ...helpers].sort());
    assert.equal(lib.utils.hash('🌿中文'), 's6x6t9');
    assert.equal(lib.utils.hash(42), '1a6');
    assert.equal(lib.utils.isJson(' [true, -2.3e+5]'), true);
    assert.equal(lib.utils.isJson('{"invalid":}'), false);
    assert.equal(lib.utils.isJson(0), false);
    // Exercise deep comparison with values from the host realm.
    const left = { entries: new Map([['key', new Set([1, 2])]]) };
    const right = { entries: new Map([['key', new Set([2, 1])]]) };
    left.self = left;
    right.self = right;
    Object.freeze(left);
    Object.freeze(right);
    const same = (a, b) => lib.utils.shallowEqual({ data: a }, { data: b }, { deep: 'data' });
    assert.equal(same(left, right), true);
    right.entries.get('key').delete(1);
    assert.equal(same(left, right), false);
    assert.equal(same([-0], [0]), false);
    const tagged = (tag) => Object.assign([], { [Symbol.toStringTag]: tag });
    assert.equal(same(tagged('Alpha'), tagged('Beta')), false);
    assert.equal(same(new Uint8Array([1, 2]), new Uint8Array([1, 3])), false);
    // Exercise the bundled Immer producer on frozen input from another realm.
    const row = Object.freeze({ id: 'root', children: Object.freeze([]) });
    const rows = Object.freeze([row]);
    const filtered = { data: rows, childrenKey: 'children', getKey: (item) => item.id };
    const raw = { getDataById: () => ({ children: [{ id: 'leaf' }] }) };
    const merge = lib.utils.tree.mergeFilteredTree;
    assert.equal(merge(filtered, raw, []), rows);
    const merged = merge({ ...filtered, getDataById: () => undefined }, raw, ['root']);
    assert.equal(merged[0].children[0].id, 'leaf');
    assert.equal(merged[0].children.length, 1);
    assert.equal(row.children.length, 0);
    assert.deepEqual(Reflect.ownKeys(lib.TYPE), [...components, Symbol.toStringTag]);
    const types = components.map((name) => {
      const entry = lib.TYPE[name];
      const descriptor = Object.getOwnPropertyDescriptor(lib.TYPE, name);
      assert.equal(descriptor.value, entry);
      assert.equal(descriptor.enumerable, true);
      assert.equal(descriptor.writable, false);
      assert.equal(descriptor.configurable, false);
      assert.deepEqual(Reflect.ownKeys(entry), [Symbol.toStringTag]);
      return entry;
    });
    assert.equal(new Set(types).size, components.length);
    for (const namespace of [lib.TYPE, ...types]) {
      assert.equal(Object.getPrototypeOf(namespace), null);
      assert.ok(Object.isFrozen(namespace));
      assert.deepEqual(Object.getOwnPropertyDescriptor(namespace, Symbol.toStringTag), {
        value: 'Module',
        writable: false,
        enumerable: false,
        configurable: false,
      });
    }
    for (const name of components) assert.ok(lib[name], `Missing component: ${name}`);
    assert.ok(Object.keys(lib.Tokens).length >= 2539);
    assert.ok(Object.keys(lib.DarkTokens).length >= 398);
    const objectPrototype = vm.runInContext('Object.prototype', context);
    for (const tokens of [lib.Tokens, lib.DarkTokens, lib.useToken().token]) {
      assert.equal(Object.getPrototypeOf(tokens), objectPrototype);
      assert.ok(!Object.hasOwn(tokens, '__proto__'));
    }
    assert.equal(
      lib.Tokens.buttonPrimaryBackgroundColor,
      'var(--soui-button-primary-background-color,var(--soui-brand-6,#197AFA))',
    );
    assert.equal(
      lib.useToken().token.backgroundPopup,
      'var(--soui-background-popup,var(--soui-neutral-fill-1,#FFFFFF))',
    );
    assert.equal(
      lib.Tokens.buttonWarningOutlineSplitHoverBackgroundColor,
      'var(--soui-button-warning-outline-split-hover-background-color,var(--soui-warning-4,#f9aa61))',
    );
    assert.equal(
      lib.Tokens.tagMagentaFillBackgroundColor,
      'var(--soui-tag-magenta-fill-background-color,var(--soui-magenta-6,#D84293))',
    );
    assert.equal(
      lib.Tokens.tagWarningFillIconFontColor,
      'var(--soui-tag-warning-fill-icon-font-color,var(--soui-warning-6,#F56C0A))',
    );
    assert.equal(lib.DarkTokens.tagPurpleDisabledFontColor, 'Purple-4');
    assert.equal(lib.DarkTokens.tagOrangeDisabledFontColor, 'Orange-3');
    assert.equal(lib.Tokens['Brand-6'], '#197AFA');
    assert.equal(lib.DarkTokens['Neutral-fill-1'], '#262626');
    assert.equal(lib.utils.color.hexToRgb('#f808'), 'rgba(255, 136, 0, 0.5)');
    assert.equal(lib.utils.color.rgbToHex('rgb(0, 50, 255)'), '#0032ff');
    assert.equal(lib.utils.number.sub(0.1, 0.2), 0.3);
    assert.equal(lib.utils.objects.deepGet({ rows: [{ id: 2 }] }, 'rows[0].id'), 2);

    // Exercise the bundled date plugins through the public entry point.
    const date = (type, format, value) =>
      renderToString(
        React.createElement(lib.DatePicker, {
          type,
          format,
          timeZone: '+00',
          value,
          startOfWeek: 1,
        }),
      );
    assert.match(
      date('date', 'MMMM Do YYYY', Date.UTC(2024, 1, 29, 12)),
      /value="February 29th 2024"/,
    );
    assert.match(date('quarter', 'YYYY [Q]Q', '2024 Q3'), /value="2024 Q3"/);
    assert.match(
      date('date', 'GGGG-WW gggg-ww', Date.UTC(2021, 0, 3, 12)),
      /value="2020-53 2020-53"/,
    );

    const sort = renderToString(lib.icons.SortAsc);
    assert.match(sort, /viewBox="0 0 8 5"/);
    assert.match(sort, /<path [^>]*d="m\.657 3\.872 2\.983-3\.68c/);
    const empty = renderToString(lib.icons.EmptyNoData);
    assert.match(empty, /viewBox="0 0 100 75"/);
    assert.equal((empty.match(/<path /g) || []).length, 18);
    assert.doesNotMatch(empty, /NaN|Infinity/);

    const registry = new lib.SheetsRegistry();
    createdButton = false;
    const button = React.createElement(
      lib.Button,
      { type: 'primary', className: 'extra', classNames: { root: 'semantic' } },
      'Continue',
    );
    const html = renderToString(
      React.createElement(lib.JssProvider, { registry, isSSR: true }, button),
    );
    if (mode === 'global') assert.ok(createdButton, 'Button must use the host React.createElement');
    assert.match(html, /class="extra [^"]*soui-button-primary[^"]* semantic"/);
    assert.match(html, />Continue</);
    const css = registry.toString();
    assert.ok(css.includes('display: inline-flex;'));
    assert.ok(
      css.includes('var(--soui-button-primary-background-color,var(--soui-brand-6,#197AFA))'),
    );
    assert.ok(!css.includes('[object Object]'));
    assert.equal(lib.useToken().token.colorPrimary, 'var(--soui-brand-6,#197AFA)');

    // A new provider represents a separate request, even in a shared process.
    lib.setJssConfig({ generateId: (rule, sheet) => sheet.options.classNamePrefix + rule.key });
    function request(classNamePrefix, disableStylesGeneration = false) {
      const registry = new lib.SheetsRegistry();
      const options = { registry, isSSR: true, classNamePrefix, disableStylesGeneration };
      const html = renderToString(React.createElement(lib.JssProvider, options, button));
      return { html, css: registry.toString() };
    }
    const first = request('alpha-');
    const second = request('beta-');
    const disabled = request('off-', true);
    assert.match(first.html, /alpha-button-primary/);
    assert.match(first.css, /\.alpha-button-primary\s*\{/);
    assert.match(second.html, /beta-button-primary/);
    assert.match(second.css, /\.beta-button-primary\s*\{/);
    assert.doesNotMatch(second.html, /alpha-/);
    assert.doesNotMatch(second.css, /alpha-/);
    assert.doesNotMatch(disabled.html, /alpha-|beta-|off-|soui-button-primary/);
    assert.equal(disabled.css, '');

    // A provider can supply a custom engine, including plugins that assign
    // class names on attachment. The server must register one sheet eagerly.
    const custom = new lib.SheetsRegistry();
    const events = [];
    const jss = {
      createStyleSheet(rules, options) {
        events.push('create');
        assert.ok(Object.hasOwn(rules, 'primary'));
        assert.equal(options.link, false);
        assert.equal(options.meta, 'button, Unthemed');
        assert.equal(options.classNamePrefix, 'sample-button-');
        assert.equal(typeof options.generateId, 'function');
        assert.ok(Number.isSafeInteger(options.index) && options.index < 0);
        return {
          options,
          classes: { button: 'custom-base' },
          attach() {
            events.push('attach');
            this.classes.primary = 'custom-primary';
          },
        };
      },
    };
    const provider = { registry: custom, isSSR: true, classNamePrefix: 'sample-', jss };
    const pair = renderToString(React.createElement(lib.JssProvider, provider, button, button));
    assert.deepEqual(events, ['create', 'attach']);
    assert.equal(custom.registry.length, 1);
    assert.equal(pair.match(/custom-primary/g)?.length, 2);
    assert.equal(pair.match(/custom-base/g)?.length, 2);

    const tableRegistry = new lib.SheetsRegistry();
    const table = React.createElement(lib.Table, {
      keygen: 'id',
      columns: [{ title: 'Name', render: 'name', width: 180 }],
      data: [{ id: 1, name: 'Sample' }],
      width: 800,
      height: 240,
    });
    const options = { registry: tableRegistry, isSSR: true, classNamePrefix: 'grid-' };
    const grid = renderToString(React.createElement(lib.JssProvider, options, table));
    assert.match(grid, /grid-table-wrapper/);
    const gridCss = tableRegistry.toString();
    const wrapper = gridCss.match(/\.grid-table-wrapper \{([^}]+)\}/)?.[1] || '';
    assert.ok(wrapper.includes('display: flex;'));
    assert.ok(wrapper.includes('min-height: 0;'));
    assert.ok(wrapper.includes('min-width: 0;'));
    assert.match(gridCss, /\.grid-table-wrapper table \{[^}]*table-layout: fixed;/);
  }
}

module.exports = checkModernUmd;
