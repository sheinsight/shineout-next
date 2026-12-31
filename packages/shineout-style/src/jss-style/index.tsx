import { useContext } from 'react';
import { createUseStyles, JssContext, JssProvider, SheetsRegistry, jss } from 'react-jss';
import { JssStyle, GenerateId, Classes, Plugin, StyleSheet } from 'jss';
import handleStyle from './handleStyle';
import version from '../version';

export { JssProvider, SheetsRegistry, jss };
export const prefix = 'soui';

interface JssConfig {
  generateId?: GenerateId;
  styleAttributes?: Record<string, string>;
  // 组件样式表挂载后常驻，不随最后一个使用者卸载而移除
  keepStyleSheet?: boolean;
}

const config: JssConfig = {};

export const setJssConfig = (newConfig: JssConfig) => {
  Object.assign(config, newConfig);
};

export const getJssConfig = () => config;

const stringToHash = (str: string) => {
  let hash = 0;
  if (str.length === 0) return '';
  for (let i = 0; i < str.length; i += 1) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'c' + hash.toString(36);
};

const camelToDash = (str: string) => str.replace(/([A-Z])/g, '-$1').toLowerCase();

export function generateClassName(version: string, prefix: string, ns: string, key: string) {
  const name = `${version}-${prefix}-${ns}-${key}`;
  return stringToHash(name);
  // return `${prefix}-${ns}${key}`;
}

// The DOM renderer owns one element per sheet. Configure it before attachment,
// including when the provider supplies a separate JSS instance.
type DomSheet = StyleSheet & { renderer?: { element?: HTMLStyleElement } };
const configured = new WeakSet<HTMLStyleElement>();
const createClassname = (rule: any, sheet: any) => {
  const element = (sheet as DomSheet).renderer?.element;
  if (config.styleAttributes && element?.setAttribute && !configured.has(element)) {
    for (const [name, value] of Object.entries(config.styleAttributes)) {
      element.setAttribute(name, value);
    }
    configured.add(element);
  }

  const options = sheet.options;
  const ns = options.classNamePrefix;
  if (!ns) {
    console.warn('[sheinx/base]: styled should give namespace');
  }

  if (config.generateId) return config.generateId(rule, sheet);
  return generateClassName(version, prefix, ns, rule.key);
  // return `${prefix}${ns}${camelToDash(rule.key)}`;
};
// export const StyleProvider: FC<{ children?: any; prefix?: string }> = function ({ children }) {
//   return <JssProvider generateId={createClassname}>{children}</JssProvider>;
// };

// react-jss allocates an index per hook and a sheet per provider. Keep at
// most one idle sheet per hook, without detaching a different live provider.
const retained = new Map<number, () => void>();
const keepStyleSheetPlugin: Plugin = {
  onProcessSheet(sheet) {
    if (!sheet || sheet.options.generateId !== createClassname || sheet.options.link) return;
    const element = (sheet as DomSheet).renderer?.element;
    if (!element) return;
    // JSS owns registry membership. Removing a sheet here as well as in
    // jss.removeStyleSheet would remove an unrelated entry in JSS 10.
    const { index } = sheet.options;
    const attach = sheet.attach.bind(sheet);
    const detach = sheet.detach.bind(sheet);
    // Only keep the CSS text of the last idle sheet for fast reattachment.
    // A new provider may replace it even when the original manager survives.
    let cleared = false;
    const release = () => {
      detach();
      element.textContent = '';
      cleared = true;
    };
    const clearIdle = () => {
      const previous = retained.get(index);
      if (previous && previous !== release) previous();
      retained.delete(index);
    };
    sheet.attach = () => {
      clearIdle();
      if (cleared) {
        sheet.deploy();
        cleared = false;
      }
      return attach();
    };
    sheet.detach = () => {
      if (!sheet.attached) return sheet;
      clearIdle();
      retained.set(index, release);
      return config.keepStyleSheet ? sheet : detach();
    };
  },
};
jss.use(keepStyleSheetPlugin);

export type JsStyles<Name extends string = string> = Record<Name, JssStyle<undefined> | string>;

export type ClassStyle<K extends Record<string, any>> = {
  [P in keyof K]: Record<string, any>;
};

export const styled = <C extends string>(style: JsStyles<C>, ns: string) => {
  const useStyles = createUseStyles(handleStyle(style), { name: ns, generateId: createClassname });
  // Each provider may generate different class names for the same namespace.
  // Let the entry go when the provider (or SSR request) goes away.
  const cache = new WeakMap<object, Classes<C>>();

  const useClasses = () => {
    const context = useContext(JssContext);
    const classes = useStyles();
    const cached = cache.get(context);
    if (cached) return cached;

    const result = Object.keys(classes).reduce((acc, key) => {
      const k = key as C;
      if (k === 'rootClass') {
        acc[k] = `${prefix}-${camelToDash(ns)}`;
      } else {
        const oldClass = classes[k];
        const constClass = `${prefix}-${ns}-${camelToDash(k)}`;
        acc[k] = constClass === oldClass ? oldClass : `${oldClass} ${constClass}`;
      }
      return acc;
    }, {} as Classes<C>);
    cache.set(context, result);
    return result;
  };
  return useClasses;
};
