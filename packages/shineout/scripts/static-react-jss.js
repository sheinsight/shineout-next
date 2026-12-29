import React, { useContext, useEffect, useLayoutEffect, useMemo } from 'react';
import JssContext from 'react-jss/src/JssContext';
import jss from 'react-jss/src/jss';
import getSheetIndex from 'react-jss/src/utils/getSheetIndex';

export { JssContext, jss };
export { default as JssProvider } from 'react-jss/src/JssProvider';
export { SheetsRegistry } from 'jss';

// A provider can switch collection modes without remounting its children.
// Select the commit hook once so the order of hooks stays stable.
const useAttach =
  React.useInsertionEffect || (typeof document === 'undefined' ? useEffect : useLayoutEffect);

function register(entry, context) {
  if (!entry.active) {
    entry.sheet.attach();
    entry.active = true;
  }
  if (context.registry) context.registry.add(entry.sheet);
}

// Private to styled() in the standalone build. The built-in rules are static
// objects, so no theme lookup, per-instance dynamic rules or updates are needed.
export function createUseStyles(styles, { name, generateId }) {
  const index = getSheetIndex();
  const sheets = new WeakMap();
  return function useStyles() {
    const context = useContext(JssContext);
    const entry = useMemo(() => {
      if (context.disableStylesGeneration) return;
      // JssProvider resets managers for a new request. The default context
      // has no managers and owns its own sheets.
      const owner = context.managers || context;
      let item = sheets.get(owner);
      if (!item) {
        const prefix = context.classNamePrefix || '';
        const sheet = (context.jss || jss).createStyleSheet(styles, {
          generateId,
          index,
          meta: name + ', Unthemed',
          classNamePrefix: context.id?.minify ? prefix : prefix + name.replace(/\s/g, '-') + '-',
          link: false,
        });
        item = { sheet, refs: 0, active: false };
        sheets.set(owner, item);
      }
      // Server rendering has no commit phase. Only committed consumers
      // count towards client cleanup, even when collecting styles eagerly.
      if (context.isSSR) register(item, context);
      return item;
    }, [context]);

    useAttach(() => {
      if (!entry) return;
      register(entry, context);
      entry.refs += 1;
      return () => {
        entry.refs -= 1;
        if (!entry.refs) {
          entry.sheet.detach();
          entry.active = false;
        }
      };
    }, [entry]);

    return useMemo(() => {
      // JSS can also expose classes for rules added by plugins.
      const classes = {};
      if (entry) for (const key of Object.keys(styles)) classes[key] = entry.sheet.classes[key];
      return classes;
    }, [entry]);
  };
}
