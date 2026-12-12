import React from 'react';
import { getLearningEvents } from '../../src/storage/learningEvents';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render } from '@testing-library/react-native';
import { ALL_DECKS } from '../../src/data/decks';
import { accessibleDecks } from '../../src/billing/catalog';
import { availableSituations } from '../../src/exercises/situations';
import SituationsScreen from '../../src/screens/SituationsScreen';
import PhrasesScreen from '../../src/screens/PhrasesScreen';
import { normalizeSearch } from '../../src/utils/normalizeSearch';
import { getCardRegister } from '../../src/utils/register';

const mockSave = jest.fn(),
  mockPlay = jest.fn(),
  mockNavigate = jest.fn();
let mockDecks = accessibleDecks(ALL_DECKS, false);
let mockLanguage = 'en';
jest.mock('../../src/hooks/useDeck', () => ({
  useDeck: () => ({ ready: true, decks: mockDecks, toggleFavorite: mockSave }),
}));
jest.mock('../../src/context/LanguageContext', () => ({
  useLanguage: () => ({
    language: mockLanguage,
    t: (key: string, values: unknown) =>
      require('../../src/i18n/translations').translate(mockLanguage, key, values),
  }),
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: (cb: () => void) => require('react').useEffect(cb, [cb]),
}));
jest.mock('../../src/services/tts', () => ({
  speakDialogue: (...args: unknown[]) => {
    mockPlay(...args);
    return Promise.resolve();
  },
  speakCard: (...args: unknown[]) => mockPlay(...args),
  stop: jest.fn(),
}));
beforeEach(async () => {
  await AsyncStorage.clear();
  mockDecks = accessibleDecks(ALL_DECKS, false);
  mockLanguage = 'en';
  jest.clearAllMocks();
});
it('resolves only complete accessible scenes and unique answer choices', () => {
  const full = availableSituations(ALL_DECKS);
  expect(full).toHaveLength(15);
  expect(full.some((s) => s.id === 'plains')).toBe(false);
  expect(
    availableSituations(
      ALL_DECKS.map((deck) => ({
        ...deck,
        cards: deck.cards.map((card) => ({ ...card, flagged: false })),
      })),
    ),
  ).toHaveLength(15);
  expect(full.filter((s) => s.regional)).toHaveLength(7);
  expect(availableSituations(mockDecks)).toHaveLength(6);
  for (const scene of full) {
    expect(new Set(scene.turns.map((x) => x.card.front)).size).toBe(3);
    for (const turn of scene.turns) {
      expect(turn.en).toBeTruthy();
      expect(turn.es).toBeTruthy();
      expect(getCardRegister(turn.card)).not.toBe('vulgar');
    }
  }
  const candidate = require('../../docs/editorial/christmas-c0-candidate.json');
  const ids = new Set(
    candidate.proposedOffer.freeDecks.flatMap((deck: { cards: { id: string }[] }) =>
      deck.cards.map((c) => c.id),
    ),
  );
  const subset = ALL_DECKS.map((deck) => ({
    ...deck,
    cards: deck.cards.filter((c) => ids.has(c.id)),
  }));
  expect(availableSituations(subset).map((s) => s.id)).toEqual(['hello', 'breakfast', 'arrival']);
  expect(
    availableSituations(
      subset.map((d) => ({ ...d, cards: d.cards.filter((c) => c.id !== '0010') })),
    ),
  ).toHaveLength(2);
});
it('finds an accessible phrase, keeps its deck when saving and opens practice', () => {
  const ui = render(<PhrasesScreen />);
  const input = ui.getByPlaceholderText('Search in Spanish or English');
  fireEvent.changeText(input, 'BUENOS DIAS');
  fireEvent.press(ui.getByLabelText('Save buenos días'));
  expect(mockSave).toHaveBeenCalledWith('0010', 'deck-greetings');
  fireEvent.changeText(input, 'hacer una vaca');
  expect(ui.getByText('No matching cards in your library.')).toBeTruthy();
  fireEvent.press(ui.getByText('Clear search'));
  fireEvent.press(ui.getByText(/Real-life practice/));
  expect(mockNavigate).toHaveBeenCalledWith('Situations');
  expect(normalizeSearch('año')).not.toBe(normalizeSearch('ano'));
});
it('compares a mistake, plays and saves the model, then retries just that turn', () => {
  const ui = render(<SituationsScreen />);
  const tap = (label: string) => fireEvent.press(ui.getByText(label));
  tap('Meet your host');
  tap('hasta luego');
  expect(ui.getByText('hasta luego · see you later')).toBeTruthy();
  tap('Play buenos días');
  tap('Save buenos días');
  expect(mockPlay).toHaveBeenCalledWith(expect.objectContaining({ id: '0010' }));
  expect(mockSave).toHaveBeenCalledWith('0010', 'deck-greetings');
  tap('Next');
  tap('mucho gusto');
  tap('Next');
  tap('hasta luego');
  tap('See results');
  expect(ui.getByText('2 of 3 correct')).toBeTruthy();
  tap('Retry missed phrases');
  tap('buenos días');
  tap('See results');
  expect(ui.getByText('1 of 1 correct')).toBeTruthy();
  expect(ui.queryByText('Retry missed phrases')).toBeNull();
  tap('Try another situation');
  expect(ui.getByText('Catch your flight')).toBeTruthy();
});
it('withdraws a regional round immediately on loss of access in Spanish', () => {
  mockLanguage = 'es';
  mockDecks = ALL_DECKS;
  const ui = render(<SituationsScreen />);
  fireEvent.press(ui.getByText('Medellín · Una fiesta'));
  expect(ui.getByText('parce')).toBeTruthy();
  mockDecks = accessibleDecks(ALL_DECKS, false);
  ui.rerender(<SituationsScreen />);
  expect(ui.queryByText('parce')).toBeNull();
  expect(ui.getByText('Conoce a tu anfitrión')).toBeTruthy();
});

it('lets a free learner correct a driver, hear slower audio and distinguish assisted replies', async () => {
  const ui = render(<SituationsScreen />);
  const tap = (label: string) => fireEvent.press(ui.getByText(label));
  const type = (text: string) => {
    fireEvent.changeText(ui.getByPlaceholderText('Your reply in Spanish'), text);
    tap('Check reply');
  };
  expect(ui.queryByText('A morning in Tunja')).toBeNull();
  tap('The wrong turn');
  tap('Play slowly');
  expect(mockPlay).toHaveBeenCalledWith('driver1', 0.76);
  tap('Read along');
  expect(ui.getByText(/¿Sigo derecho/)).toBeTruthy();
  type('A la derecha, por favor');
  tap('Next');
  type('???');
  expect(ui.getByText('Type a reply or view an example.')).toBeTruthy();
  expect(ui.queryByText('Listen to the follow-up')).toBeNull();
  type('A la izquierda');
  tap('Listen to the follow-up');
  expect(mockPlay).toHaveBeenCalledWith('driver4', undefined);
  type('No a la derecha');
  tap('Next');
  tap('Show a suggested reply');
  tap('See results');
  expect(ui.getByText('First-try matches · 1 of 3')).toBeTruthy();
  expect(ui.getByText('Matched after trying again')).toBeTruthy();
  expect(ui.getByText('Suggested reply')).toBeTruthy();
  const events = await getLearningEvents();
  expect(events).toHaveLength(2);
  expect(events[0]).toMatchObject({
    outcome: 'correct',
    hintsUsed: 1,
    deckId: 'deck-useful-phrases',
    exercise: { id: 'dialogue:driver:0' },
  });
  expect(events[1]).toMatchObject({
    outcome: 'incorrect',
    hintsUsed: 0,
    exercise: { id: 'dialogue:driver:1' },
  });
  expect(JSON.stringify(events)).not.toMatch(/derecha|izquierda/);
  tap('Repeat conversation');
  expect(ui.getByText('Play line')).toBeTruthy();
  type('A la derecha');
  const repeated = await getLearningEvents();
  expect(repeated).toHaveLength(3);
  expect(repeated[2].sessionId).not.toEqual(events[0].sessionId);
});
it('keeps Tunja out of free practice and retires it during a session if access changes', () => {
  mockDecks = ALL_DECKS;
  const ui = render(<SituationsScreen />);
  fireEvent.press(ui.getByText('A morning in Tunja'));
  fireEvent.press(ui.getByText('Read along'));
  expect(ui.getByText(/amaneció sumercé/)).toBeTruthy();
  mockDecks = accessibleDecks(ALL_DECKS, false);
  ui.rerender(<SituationsScreen />);
  expect(ui.queryByText(/amaneció sumercé/)).toBeNull();
  expect(ui.queryByText('A morning in Tunja')).toBeNull();
});
