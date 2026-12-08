import { useCallback, useState } from 'react';

/** A small preference kept in localStorage: grid density, inches or centimetres. Falls back quietly if storage is blocked. */
export const useLocalStorage = <T>(key: string, initial: T) => {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });
  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // private mode or storage full: keep it for this visit only
      }
    },
    [key],
  );
  return [value, set] as const;
};
