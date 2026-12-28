import storage from 'expo-sqlite/kv-store';
const key = 'ocean.theme';
export const readTheme = () => storage.getItemSync(key);
export function writeTheme(mode: string) {
  storage.setItemSync(key, mode);
}
