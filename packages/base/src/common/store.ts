import { useSyncExternalStore } from 'use-sync-external-store/shim';

// Readers can see a write immediately. Notify once per microtask so updates
// made by several portals in one commit are observed together.
export function createStore<T extends object>(initial: T) {
  let snapshot = Object.preventExtensions(initial);
  let pending = false;
  const listeners = new Set<() => void>();

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function update(patch: Partial<T>) {
    const keys = Object.keys(patch) as Array<keyof T>;
    if (keys.every((key) => Object.is(snapshot[key], patch[key]))) return;
    snapshot = Object.preventExtensions({ ...snapshot, ...patch });
    if (pending) return;
    pending = true;
    Promise.resolve().then(() => {
      pending = false;
      listeners.forEach((listener) => listener());
    });
  }

  const getSnapshot = () => snapshot;
  function useSnapshot() {
    return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  }

  return { getSnapshot, subscribe, update, useSnapshot };
}
