const key = 'ocean.theme';
export const readTheme = () => globalThis.localStorage?.getItem(key);
export function writeTheme(mode: string) {
  globalThis.localStorage.setItem(key, mode);
}
