import React from 'react';
import { Image } from 'react-native';
import { act, render } from '@testing-library/react-native';
import ThemeIcon, { TopicIcon } from '../../src/components/ThemeIcon';
import { CATEGORY_DISPLAY } from '../../src/utils/deckCategories';
import { ThemeProvider, useThemeSelection } from '../../src/context/ThemeContext';
test('Classic retains emoji while Barrio uses a fixed-size decorative image in the selected ink', () => {
  let current!: ReturnType<typeof useThemeSelection>;
  function Probe() {
    const next = useThemeSelection();
    React.useLayoutEffect(() => {
      current = next;
    }, [next]);
    return <ThemeIcon name="home" size={18} color="#18352F" />;
  }
  const ui = render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  expect(ui.getByText('🏠')).toHaveProp('allowFontScaling', false);
  act(() => current.applySelection({ themeId: 'barrio', appearanceMode: 'light' }));
  expect(ui.queryByText('🏠')).toBeNull();
  const icon = ui.UNSAFE_getByType(Image);
  expect(icon).toHaveStyle({ width: 18, height: 18, tintColor: '#18352F' });
  expect(icon.props.accessible).toBe(false);
  act(() => current.applySelection({ themeId: 'classic', appearanceMode: 'light' }));
  expect(ui.getByText('🏠')).toBeTruthy();
});

test('preserves the flag while every other Barrio topic uses a tinted decorative icon', () => {
  let current!: ReturnType<typeof useThemeSelection>;
  function Topics() {
    current = useThemeSelection();
    return (
      <>
        {CATEGORY_DISPLAY.map((category) => (
          <TopicIcon key={category.key} category={category} color="#18352F" />
        ))}
      </>
    );
  }
  const ui = render(
    <ThemeProvider>
      <Topics />
    </ThemeProvider>,
  );
  act(() => current.applySelection({ themeId: 'barrio', appearanceMode: 'dark' }));
  expect(ui.getByText('🇨🇴')).toHaveProp('accessible', false);
  expect(ui.queryByText('🩺')).toBeNull();
  const images = ui.UNSAFE_getAllByType(Image);
  expect(images).toHaveLength(CATEGORY_DISPLAY.length - 1);
  for (const image of images) {
    expect(image).toHaveStyle({ tintColor: '#18352F' });
    expect(image.props.accessible).toBe(false);
  }
  act(() => current.applySelection({ themeId: 'classic', appearanceMode: 'light' }));
  expect(ui.getByText('🩺')).toBeTruthy();
});
