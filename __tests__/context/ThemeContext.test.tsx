import React from 'react';
import * as RN from 'react-native';
import { act, render } from '@testing-library/react-native';
import {
  ThemeProvider,
  useAppTheme,
  useThemeSelection,
  useThemedStyles,
} from '../../src/context/ThemeContext';

let current: ReturnType<typeof useThemeSelection>;
let styles: ReturnType<typeof factory>;
const factory = (theme: ReturnType<typeof useAppTheme>) => ({
  wrap: { backgroundColor: theme.colors.bg },
});
function Probe({ mount }: { mount: () => () => void }) {
  const next = useThemeSelection();
  const theme = useAppTheme();
  const paintedStyles = useThemedStyles(factory);
  React.useLayoutEffect(() => {
    current = next;
    styles = paintedStyles;
  }, [next, paintedStyles]);
  React.useEffect(mount, [mount]);
  return (
    <RN.Text testID="paint" style={paintedStyles.wrap}>
      {theme.id}:{theme.appearance}
    </RN.Text>
  );
}
afterEach(() => jest.restoreAllMocks());
test('Classic default and live identity/OS changes retain the mounted child and memoized paint', () => {
  const scheme = jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
  const unmount = jest.fn();
  const mount = jest.fn(() => unmount);
  const tree = () => (
    <ThemeProvider>
      <Probe mount={mount} />
    </ThemeProvider>
  );
  const ui = render(tree());
  expect(ui.getByText('classic:dark')).toHaveStyle({ backgroundColor: '#020617' });
  const classicStyles = styles;
  scheme.mockReturnValue('dark');
  ui.rerender(tree());
  expect(styles).toBe(classicStyles);
  act(() => current.applySelection({ themeId: 'barrio', appearanceMode: 'system' }));
  expect(ui.getByText('barrio:dark')).toHaveStyle({ backgroundColor: '#202725' });
  scheme.mockReturnValue('light');
  ui.rerender(tree());
  expect(ui.getByText('barrio:light')).toHaveStyle({ backgroundColor: '#FFF7EA' });
  act(() => current.applySelection({ themeId: 'barrio', appearanceMode: 'dark' }));
  expect(ui.getByText('barrio:dark')).toBeTruthy();
  scheme.mockReturnValue('unspecified');
  ui.rerender(tree());
  expect(ui.getByText('barrio:dark')).toBeTruthy();
  act(() => current.applySelection({ themeId: 'classic', appearanceMode: 'dark' }));
  expect(ui.getByText('classic:dark')).toBeTruthy();
  expect(current.selection).toEqual({ themeId: 'classic', appearanceMode: 'dark' });
  expect(mount).toHaveBeenCalledTimes(1);
  expect(unmount).not.toHaveBeenCalled();
});
test('isolated read-only consumers retain Classic without a provider', () => {
  function Paint() {
    return <RN.Text>{useAppTheme().id}</RN.Text>;
  }
  expect(render(<Paint />).getByText('classic')).toBeTruthy();
});

test('a fresh System launch does not push a temporary dark preference into iOS', () => {
  jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
  const native = jest.spyOn(RN.Appearance, 'setColorScheme').mockImplementation(() => {});
  const ui = render(
    <ThemeProvider>
      <Probe mount={() => () => {}} />
    </ThemeProvider>,
  );
  expect(native).not.toHaveBeenCalled();
  act(() => current.applySelection({ themeId: 'barrio', appearanceMode: 'system' }));
  expect(ui.getByText('barrio:light')).toBeTruthy();
  expect(native).not.toHaveBeenCalledWith('dark');
  ui.unmount();
});

test('native dialogs follow the app override and System releases the app-only override', () => {
  jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
  const native = jest.spyOn(RN.Appearance, 'setColorScheme').mockImplementation(() => {});
  const mount = jest.fn(() => jest.fn());
  const ui = render(
    <ThemeProvider>
      <Probe mount={mount} />
    </ThemeProvider>,
  );
  act(() => current.applySelection({ themeId: 'classic', appearanceMode: 'system' }));
  expect(native).toHaveBeenLastCalledWith('dark');
  act(() => current.applySelection({ themeId: 'barrio', appearanceMode: 'light' }));
  expect(native).toHaveBeenLastCalledWith('light');
  act(() => current.applySelection({ themeId: 'barrio', appearanceMode: 'dark' }));
  expect(native).toHaveBeenLastCalledWith('dark');
  act(() => current.applySelection({ themeId: 'barrio', appearanceMode: 'system' }));
  expect(native).toHaveBeenLastCalledWith('unspecified');
  expect(ui.getByText('barrio:light')).toBeTruthy();
  expect(mount).toHaveBeenCalledTimes(1);
  ui.unmount();
  expect(native).toHaveBeenLastCalledWith('unspecified');
});
