import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { addResizeObserver } from '../../utils/dom/element';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface UseResizeProps {
  targetRef: { current: HTMLElement | null };
  cb?: (width: number, height: number) => void;
  timer?: number;
}

interface Subscription {
  el: HTMLElement;
  timer: number;
  cb?: UseResizeProps['cb'];
  retry: boolean;
  off: () => void;
}

export const useResize = ({ targetRef, timer = 100, cb }: UseResizeProps) => {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const subscription = useRef<Subscription>();

  // Read the committed node and callback together. A suspended render can
  // supply a different callback while the previous view is still visible.
  useBrowserLayoutEffect(() => {
    const el = targetRef.current;
    const last = subscription.current;
    if (last && last.el === el && last.timer === timer) {
      last.cb = cb;
      // A hidden viewport can become measurable on the next commit, before
      // its first resize notification. Avoid layout reads on later renders.
      if (!last.retry) return;
      last.retry = false;
    } else {
      last?.off();
      subscription.current = undefined;
      if (!el) return;
      const off = addResizeObserver(
        el,
        (entries: ResizeObserverEntry[] | UIEvent) => {
          const current = subscription.current;
          if (current?.el !== el) return;
          const rect = Array.isArray(entries) && entries[0].contentRect;
          const width = rect ? rect.width : el.clientWidth;
          const height = rect ? rect.height : el.clientHeight;
          current.retry = false;
          setSize({ width, height });
          current.cb?.(width, height);
        },
        { timer },
      );
      subscription.current = { el, timer, cb, off, retry: !el.clientHeight };
    }
    const { clientWidth: width, clientHeight: height } = el;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  });
  useBrowserLayoutEffect(
    () => () => {
      subscription.current?.off();
      subscription.current = undefined;
    },
    [],
  );
  return size;
};

export default useResize;
