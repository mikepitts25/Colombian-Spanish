import { setUpListTimers } from '../../testFixtures/listTimers';
import { renderWithTheme } from '../../testFixtures/renderWithTheme';
import ThemeIcon from '../../src/components/ThemeIcon';
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import PhrasesScreen, { PhraseTopicScreen } from '../../src/screens/PhrasesScreen';
import { Deck, FlashCard } from '../../src/types';

const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const weatherRoute = { params: { topicId: 'weather' } };
const mockToggleFavorite = jest.fn();
const mockSpeakCard = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: mockGoBack }),
}));

jest.mock('../../src/hooks/useDeck', () => ({
  useDeck: jest.fn(),
}));

jest.mock('../../src/services/tts', () => ({
  speakCard: (...args: unknown[]) => mockSpeakCard(...args),
}));

jest.mock('../../src/context/LanguageContext', () => {
  const { translate } = jest.requireActual('../../src/i18n/translations');
  return {
    useLanguage: () => ({
      t: (key: any, values?: Record<string, string | number>) => translate('en', key, values),
    }),
  };
});

import { useDeck } from '../../src/hooks/useDeck';

const mockUseDeck = useDeck as jest.Mock;
const NOW = Date.now();
const originalWindow = Dimensions.get('window');
afterEach(() => {
  act(() => Dimensions.set({ window: originalWindow }));
});

function makeCard(id: string, overrides: Partial<FlashCard> = {}): FlashCard {
  return {
    id,
    front: 'Hola',
    back: 'Hello',
    createdAt: NOW,
    due: NOW,
    reps: 0,
    interval: 0,
    ease: 2.5,
    ...overrides,
  };
}

const CONVERSATION_DECK: Deck = {
  id: 'deck-conversation',
  name: 'Conversation',
  cards: [makeCard('conversation-1')],
};

const WEATHER_DECK: Deck = {
  id: 'deck-weather',
  name: 'Weather',
  cards: [
    makeCard('weather-word', { front: 'nublado', tags: ['weather'] }),
    makeCard('weather-heat', {
      front: 'Hace mucho calor hoy',
      back: 'It is very hot today.',
      tags: ['weather', 'phrase'],
    }),
    makeCard('weather-sweat', {
      front: 'Estoy sudando',
      back: "I'm sweating.",
      tags: ['weather', 'phrase'],
    }),
    makeCard('weather-rain', {
      front: 'Está lloviendo afuera',
      back: "It's raining outside.",
      tags: ['weather', 'phrase'],
    }),
  ],
};

setUpListTimers();

beforeEach(() => {
  jest.clearAllMocks();
  Dimensions.set({ window: { ...Dimensions.get('window'), fontScale: 1 } });
  mockUseDeck.mockReturnValue({
    ready: true,
    decks: [CONVERSATION_DECK, WEATHER_DECK],
    toggleFavorite: mockToggleFavorite,
  });
});

describe('PhrasesScreen', () => {
  it('browses requested Weather phrases by topic', () => {
    const { getByText, queryByText, unmount } = render(<PhrasesScreen />);

    expect(getByText('Everyday conversation')).toBeTruthy();
    expect(getByText('Weather today')).toBeTruthy();
    expect(queryByText('Hace mucho calor hoy')).toBeNull();

    fireEvent.press(getByText('Weather today'));
    expect(mockNavigate).toHaveBeenCalledWith('PhraseTopic', { topicId: 'weather' });
    unmount();
    const detail = render(<PhraseTopicScreen route={weatherRoute} />);
    expect(detail.getByText('Hace mucho calor hoy')).toBeTruthy();
    expect(detail.getByText('Estoy sudando')).toBeTruthy();
    expect(detail.getByText('Está lloviendo afuera')).toBeTruthy();
    expect(detail.queryByText('nublado')).toBeNull();
  });

  it('plays, saves, studies, and opens Favorites from a selected topic', async () => {
    const { getByLabelText, getByText } = render(<PhraseTopicScreen route={weatherRoute} />);
    fireEvent.press(getByLabelText('Play Hace mucho calor hoy'));
    await act(async () => fireEvent.press(getByLabelText('Save Hace mucho calor hoy')));
    fireEvent.press(getByText('Study weather'));
    fireEvent.press(getByLabelText('Saved phrases'));

    expect(mockSpeakCard).toHaveBeenCalledWith(expect.objectContaining({ id: 'weather-heat' }));
    expect(mockToggleFavorite).toHaveBeenCalledWith('weather-heat', 'deck-weather');
    expect(mockNavigate).toHaveBeenCalledWith(
      'Root',
      {
        screen: 'Study',
        params: { autoStartDeckId: 'deck-weather' },
      },
      { pop: true },
    );
    expect(mockNavigate).toHaveBeenCalledWith('Phrasebook');
  });
});

test('keeps the selected topic and action destinations through live text resizing', () => {
  const screen = render(<PhraseTopicScreen route={weatherRoute} />);
  act(() => Dimensions.set({ window: { ...Dimensions.get('window'), fontScale: 3.2 } }));
  expect(screen.getByText('Hace mucho calor hoy')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Study weather' }));
  expect(mockNavigate).toHaveBeenCalledWith(
    'Root',
    { screen: 'Study', params: { autoStartDeckId: 'deck-weather' } },
    { pop: true },
  );
  fireEvent.press(screen.getByRole('button', { name: 'All topics' }));
  expect(mockGoBack).toHaveBeenCalledTimes(1);
  expect(mockToggleFavorite).not.toHaveBeenCalled();
  expect(mockSpeakCard).not.toHaveBeenCalled();
});

test('keeps one favorite request through live resizing and reflects the saved card state', async () => {
  let finish!: () => void;
  mockToggleFavorite.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const screen = render(<PhraseTopicScreen route={weatherRoute} />);
  const save = screen.getByRole('button', { name: 'Save Hace mucho calor hoy' });
  expect(save.props.accessibilityState).toEqual(expect.objectContaining({ selected: false }));
  fireEvent.press(save);
  act(() => Dimensions.set({ window: { ...Dimensions.get('window'), fontScale: 3.2 } }));
  expect(screen.getByText('Weather today')).toBeTruthy();
  const pending = screen.getByRole('button', { name: 'Save Hace mucho calor hoy' });
  expect(pending.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
  fireEvent.press(pending);
  expect(mockToggleFavorite).toHaveBeenCalledTimes(1);
  await act(async () => finish());
  mockUseDeck.mockReturnValue({
    ready: true,
    decks: [
      CONVERSATION_DECK,
      {
        ...WEATHER_DECK,
        cards: WEATHER_DECK.cards.map((card) => ({
          ...card,
          favorite: card.id === 'weather-heat',
        })),
      },
    ],
    toggleFavorite: mockToggleFavorite,
  });
  screen.rerender(<PhraseTopicScreen route={weatherRoute} />);
  expect(
    screen.getByRole('button', { name: 'Remove Hace mucho calor hoy' }).props.accessibilityState,
  ).toEqual(expect.objectContaining({ selected: true }));
  fireEvent.press(screen.getByRole('button', { name: 'Saved phrases' }));
  expect(mockNavigate).toHaveBeenCalledWith('Phrasebook');
  expect(mockToggleFavorite).toHaveBeenCalledTimes(1);
});

test('Barrio audio entry uses the common decorative icon while Classic retains its glyph', async () => {
  const screen = renderWithTheme(<PhraseTopicScreen route={weatherRoute} />);
  screen.applyTheme({ themeId: 'barrio', appearanceMode: 'light' });
  expect(screen.UNSAFE_getAllByType(ThemeIcon).some((icon) => icon.props.name === 'audio')).toBe(
    true,
  );
  expect(screen.queryAllByText('🔊')).toHaveLength(0);
  fireEvent.press(screen.getByLabelText('Play Hace mucho calor hoy'));
  expect(mockSpeakCard).toHaveBeenCalledWith(expect.objectContaining({ id: 'weather-heat' }));
  screen.applyTheme({ themeId: 'classic', appearanceMode: 'system' });
  expect(screen.getAllByText('🔊').length).toBeGreaterThan(0);
});
