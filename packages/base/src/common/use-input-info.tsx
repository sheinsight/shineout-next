import React, { useMemo } from 'react';
import type { TextareaInfo, TextareaInfoOption } from '../textarea/textarea.type';
import useTip, { BaseTipProps } from './use-tip';

function count(limit: number, value: string) {
  if (!value || value.length === 0) return null;
  const text = `${value.length} / ${limit}`;
  return value.length <= limit ? text : new Error(text);
}

export default function useInputInfo(
  info: TextareaInfo | TextareaInfoOption | undefined,
  value: string,
  focused: boolean,
  rootRef: React.RefObject<HTMLElement>,
  { popover, popoverProps, jssStyle }: BaseTipProps,
  className?: string,
) {
  const state = useMemo(() => {
    const content = typeof info === 'object' ? info.content : info;
    if (typeof content !== 'number' && typeof content !== 'function') return null;
    const result = typeof content === 'number' ? count(content, value) : content(value);
    if (!result) return null;
    if (result instanceof Error) return { text: result.message, error: result };
    return focused ? { text: result } : null;
  }, [info, value, focused]);

  const node = useTip({
    popover: popover || (typeof info === 'object' ? info.position : 'bottom-right'),
    popoverProps: Object.assign(
      { style: { width: 'auto', fontSize: 12 }, adjust: true },
      popoverProps,
    ),
    error: state?.error?.message,
    tip: <div className={className}>{state?.text}</div>,
    focused,
    rootRef,
    jssStyle,
  });
  return state?.text && node;
}
