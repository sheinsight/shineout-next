import React from 'react';
import { debounce } from '../func';
import { isBrowser } from '../is';

/**
 * 判断是否是两个中文字符
 *
 * @param str 文本内容
 * @returns boolean
 */
const isTwoCNChar = (str: string) => /^[\u4e00-\u9fa5]{2}$/.test(str);
const SPACE = ' ';

/**
 * 处理文本内容，如果是两个中文字符，插入空格
 *
 * @param children ReactNode
 * @param insertSpace 是否需要插入空格
 * @returns 处理后的 ReactNode
 */
export function wrapSpan(
  children: React.ReactNode,
  insertSpace = false,
  className?: string,
): React.ReactNode {
  if (!children) return children;
  return React.Children.map(children, (item) => {
    if (typeof item === 'string') {
      if (insertSpace && isTwoCNChar(item)) return <span>{item.split('').join(SPACE)}</span>;
      return <span className={className}>{item}</span>;
    }
    return item;
  });
}
interface ResizeOptions {
  direction?: 'x' | 'y' | boolean;
  timer?: number;
  // Kept for callers. Unchanged sizes after display:none are now ignored
  // without putting a shared marker on the DOM node.
  lazy?: boolean;
  // Public DOM utility also reports initial sizes and native callbacks.
  notifyUnchanged?: boolean;
}

export const addResizeObserver = (el: HTMLElement, handler: any, options: ResizeOptions = {}) => {
  const { direction, timer, notifyUnchanged } = options;
  const Observer = window.ResizeObserver;
  if (!Observer) {
    const [resize, cancel] = debounce(handler, timer);
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      cancel();
    };
  }

  const raw = notifyUnchanged && !direction;
  let lastWidth = raw ? 0 : el.clientWidth;
  let lastHeight = raw ? 0 : el.clientHeight;

  // Compare with the last delivered size. A height change during the
  // debounce interval must not erase an earlier column width change.
  const report = (entries: ResizeObserverEntry[]) => {
    const { width, height } = entries[0].contentRect;
    const x = width !== lastWidth;
    const y = height !== lastHeight;
    lastWidth = width;
    lastHeight = height;
    if (direction === 'x' || direction === 'y') {
      if (direction === 'x' ? width && x : height && y) handler(entries);
    } else if (notifyUnchanged ? width && height : x || y) {
      handler(entries, { x, y });
    }
  };

  const [notify, cancel] = debounce(raw ? handler : report, timer);
  let pending: number | undefined;
  let observer: ResizeObserver | undefined = new Observer((entries, source) => {
    if (!observer) return;
    if (raw) return notify.call(source, entries, source);
    const { width, height } = entries[0].contentRect;
    if (!notifyUnchanged && !width && !height && el.offsetParent === null) {
      pending = undefined;
      cancel();
      return;
    }
    // Changes on the other axis should not restart a delayed callback.
    if (timer && (direction === 'x' || direction === 'y')) {
      const next = direction === 'x' ? width : height;
      if (next === pending) return;
      pending = next;
    }
    notify(entries);
  });
  observer.observe(el);
  return () => {
    observer?.disconnect();
    observer = undefined;
    cancel();
  };
};

export function getParent(el: HTMLElement | null | Element, target?: string | HTMLElement) {
  if (!target) {
    return null;
  }

  let temp: HTMLElement | Element | null = el;
  while (temp) {
    if (typeof target === 'string') {
      if (temp.matches && temp.matches(target)) {
        return temp;
      }
    } else if (temp === target) {
      return temp;
    }

    temp = temp.parentElement;
  }

  return null;
}

export function isScrollable(el: HTMLElement) {
  const style = window.getComputedStyle(el);
  const overflowX = style.overflowX;
  const overflowY = style.overflowY;
  return (
    (overflowX === 'auto' ||
      overflowX === 'scroll' ||
      overflowY === 'auto' ||
      overflowY === 'scroll') &&
    (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth)
  );
}

export function getClosestScrollContainer(element: HTMLElement | null): HTMLElement | null {
  if (!element) {
    return null;
  }

  let parent: HTMLElement | null = element;
  while (parent) {
    if (isScrollable(parent)) {
      return parent;
    }
    parent = parent.parentElement;
  }

  // 如果没有找到可滚动的祖先，返回 body 或 documentElement
  return (document.scrollingElement || document.documentElement) as HTMLElement;
}

export function getClosestPositionedContainer(
  element: Element | HTMLElement | null,
  positions: React.CSSProperties['position'][] = ['fixed', 'absolute'],
) {
  if (!element) {
    return null;
  }

  let parent = element.parentElement;
  while (parent) {
    if (
      positions.includes(
        window.getComputedStyle(parent).position as React.CSSProperties['position'],
      )
    )
      return parent;
    parent = parent.parentElement;
  }
  return null;
}

export function cssSupport(attr: keyof CSSStyleDeclaration, value: string) {
  if (isBrowser()) {
    const element = document.createElement('div');
    if (attr in element.style) {
      if (attr !== 'length' && attr !== 'parentRule') {
        const attrs = element.style[attr];
        element.style[attr] = value as keyof typeof attrs;
      }
      return element.style[attr] === value;
    }
  }
  return false;
}

export function getCssVarValue(varName: string) {
  if (isBrowser()) {
    const style = getComputedStyle(document.documentElement);
    return style.getPropertyValue(varName).trim();
  }
  return '';
}

export const parsePxToNumber = (str: string) => Number(str.replace(/\s+|px/gi, ''));

let _baseFontSizeDiff: number = 0;
const BASE_FONT_SIZE = 14;
export function getBaseFontSizeDiff() {
  if (_baseFontSizeDiff) return _baseFontSizeDiff;
  const currentBaseFontSizeStr = getCssVarValue('--soui-font-14');
  if (currentBaseFontSizeStr) {
    const currentBaseFontSize = parsePxToNumber(currentBaseFontSizeStr);
    _baseFontSizeDiff = BASE_FONT_SIZE - currentBaseFontSize;
    return _baseFontSizeDiff
  }
  return 0;
}


export const getFieldId = (name?: string, formName?: string) => {
  if (!name) return undefined;
  return `${formName ? `${formName}_` : ''}${name}`;
};

export const getOriginField = (name?: string, formName?: string) => {
  if (!name || !formName) return '';
  return name.replace(`${formName}_`, '');
};
