import type { Breakpoint, BreakpointMap, ScreenMap, SubscribeFunc } from './responsiveObserve.type';

export const responsiveArray: Breakpoint[] = ['xxxl', 'xxl', 'xl', 'lg', 'md', 'sm', 'xs'];

export const responsiveMap: BreakpointMap = {
  xs: '(max-width: 575px)',
  sm: '(min-width: 576px)',
  md: '(min-width: 768px)',
  lg: '(min-width: 992px)',
  xl: '(min-width: 1200px)',
  xxl: '(min-width: 1600px)',
  xxxl: '(min-width: 2000px)',
};

let subscribers: Array<{
  token: string;
  func: SubscribeFunc;
}> = [];

let subUid = -1;
let screens = {};

const responsiveObserve: {
  matchHandlers: any;
  dispatch: (screenMap: ScreenMap, breakpointChecked: Breakpoint) => boolean;
  register: () => void;
  subscribe: (func: SubscribeFunc) => string;
  unregister: () => void;
  unsubscribe: (token: string) => void;
} = {
  matchHandlers: {},
  dispatch(screenMap: ScreenMap, breakpointChecked: Breakpoint) {
    screens = screenMap;
    if (subscribers.length < 1) return false;
    subscribers.forEach((item) => item.func(screens, breakpointChecked));
    return true;
  },
  register() {
    (Object.keys(responsiveMap) as Breakpoint[]).forEach((screen) => {
      const content = responsiveMap[screen]!;
      if (this.matchHandlers[content]) return;
      const status = window.matchMedia(content);
      const listener = ({ matches }: { matches: boolean }) => {
        // Ignore a queued change from a previous registration.
        if (this.matchHandlers[content]?.listener === listener)
          this.dispatch({ ...screens, [screen]: matches }, screen);
      };
      let legacy = false;
      try {
        status.addEventListener('change', listener);
      } catch {
        legacy = true;
        status.addListener(listener);
      }
      this.matchHandlers[content] = { status, listener, legacy };
      listener(status);
    });
  },
  subscribe(func: SubscribeFunc) {
    if (subscribers.length === 0) this.register();
    const token = (++subUid).toString();
    subscribers.push({
      token,
      func,
    });
    func(screens);
    return token;
  },
  unregister() {
    Object.keys(this.matchHandlers).forEach((content) => {
      const { status, listener, legacy } = this.matchHandlers[content];
      delete this.matchHandlers[content];
      if (legacy) status.removeListener(listener);
      else status.removeEventListener('change', listener);
    });
  },
  unsubscribe(token: string) {
    subscribers = subscribers.filter((item) => item.token !== token);
    if (subscribers.length === 0) this.unregister();
  },
};

export default responsiveObserve;
