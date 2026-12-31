import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { AppTheme, resolveAppTheme } from '../styles/appTheme';
import { normalizeThemeSelection, ThemeSelection } from '../utils/themePreference';

type ThemeState = {
  theme: AppTheme;
  selection: ThemeSelection;
  applySelection: (next: ThemeSelection) => void;
};
const ThemeContext = createContext<ThemeState | undefined>(undefined);
const startupSelection = normalizeThemeSelection(null);
const fallback = resolveAppTheme(startupSelection, null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [loadedSelection, setSelection] = useState<ThemeSelection>();
  const selection = loadedSelection ?? startupSelection;
  const applySelection = useCallback((next: ThemeSelection) => {
    const copy = normalizeThemeSelection(next);
    setSelection((current) =>
      current?.themeId === copy.themeId && current.appearanceMode === copy.appearanceMode
        ? current
        : copy,
    );
  }, []);
  const theme = resolveAppTheme(
    selection,
    system === 'dark' ? 'dark' : system === 'light' ? 'light' : null,
  );
  // The storage gate uses Classic paint while preferences load. Forcing a dark
  // window here would also change the system appearance reported to Barrio.
  const nativePreference =
    selection.themeId === 'classic'
      ? 'dark'
      : selection.appearanceMode === 'system'
        ? 'unspecified'
        : selection.appearanceMode;
  const loaded = !!loadedSelection;
  useEffect(() => {
    if (loaded) Appearance.setColorScheme(nativePreference);
  }, [loaded, nativePreference]);
  useEffect(() => () => Appearance.setColorScheme('unspecified'), []);
  const value = useMemo(
    () => ({ theme, selection, applySelection }),
    [theme, selection, applySelection],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Existing standalone read-only consumers keep Classic without test-only providers. */
export function useAppTheme(): AppTheme {
  return useContext(ThemeContext)?.theme ?? fallback;
}
export function useThemeSelection() {
  const state = useContext(ThemeContext);
  if (!state) throw new Error('Theme selection requires ThemeProvider');
  const { selection, applySelection } = state;
  return { selection, applySelection };
}
export function useThemedStyles<T>(factory: (theme: AppTheme) => T): T {
  const theme = useAppTheme();
  return useMemo(() => factory(theme), [factory, theme]);
}

/** Default lets an already-open iOS keyboard follow live System trait changes.
 * RN's explicit keyboardAppearance setter does not reload the active keyboard. */
export function useAppKeyboardAppearance(): 'default' | 'light' | 'dark' {
  const state = useContext(ThemeContext);
  return state?.selection.themeId === 'barrio' && state.selection.appearanceMode === 'system'
    ? 'default'
    : (state?.theme ?? fallback).appearance;
}
