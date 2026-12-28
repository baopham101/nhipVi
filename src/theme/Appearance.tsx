import {
  createContext,
  useContext,
  useState,
  type PropsWithChildren,
} from 'react';
import { useColorScheme } from 'react-native';
import { paletteFor, parseMode, type ThemeMode } from './index';
import { readTheme, writeTheme } from './preference';

interface Appearance {
  mode: ThemeMode;
  change: (mode: ThemeMode) => void;
  temporary: boolean;
  colors: ReturnType<typeof paletteFor>;
}
const Context = createContext<Appearance | null>(null);
export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [mode, set] = useState(() => {
    try {
      return parseMode(readTheme());
    } catch {
      return 'system' as const;
    }
  });
  const [temporary, warn] = useState(false);
  function change(next: ThemeMode) {
    set(next);
    try {
      writeTheme(next);
      warn(false);
    } catch {
      warn(true);
    }
  }
  return (
    <Context.Provider
      value={{ mode, change, temporary, colors: paletteFor(mode, system) }}
    >
      {children}
    </Context.Provider>
  );
}
export function useAppearance() {
  const appearance = useContext(Context);
  if (!appearance) throw Error('Missing ThemeProvider');
  return appearance;
}
export const useColors = () => useAppearance().colors;
