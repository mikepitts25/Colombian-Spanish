import { resolveAppTheme } from '../../src/styles/appTheme';
import ThemeIcon from '../../src/components/ThemeIcon';
import { renderWithTheme } from '../../testFixtures/renderWithTheme';
import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, AppStateStatus, Dimensions } from 'react-native';
import HomeScreen from '../../src/screens/HomeScreen';
import { Deck, FlashCard } from '../../src/types';
import * as adventureContent from '../../src/adventures/content';
import { emptyAdventures } from '../../src/adventures/state';
import * as adventureStorage from '../../src/storage/adventures';
import * as dailyPlanStorage from '../../src/storage/dailyPlans';

const mockNavigate = jest.fn();
const mockReload = jest.fn().mockResolvedValue(undefined);
let mockLanguage: 'es' | 'en' = 'en';

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: (callback: () => void) => {
    require('react').useEffect(callback, [callback]);
  },
}));

jest.mock('../../src/hooks/useDeck', () => ({
  useDeck: jest.fn(),
}));

jest.mock('../../src/storage/storage', () => ({
  getDailyProgress: jest.fn().mockResolvedValue({ count: 0, target: 10, newCount: 0 }),
  getStudyStreak: jest.fn().mockResolvedValue(0),
  getLastStudyDay: jest.fn().mockResolvedValue(undefined),
  getLastStudySession: jest.fn().mockResolvedValue(undefined),
  getStreakState: jest.fn().mockResolvedValue({ streak: 0, freezes: 0 }),
}));

jest.mock('../../src/storage/prefs', () => ({
  getPrefs: jest.fn().mockResolvedValue({ newCardsPerDay: 10 }),
}));
jest.mock('../../src/storage/learningEvents', () => ({
  getLearningEvents: jest.fn().mockResolvedValue([]),
}));

jest.mock('../../src/services/tts', () => ({
  speakCard: jest.fn(),
}));

jest.mock('../../src/context/LanguageContext', () => {
  const { translate } = jest.requireActual('../../src/i18n/translations');
  return {
    useLanguage: () => ({
      language: mockLanguage,
      setLanguage: jest.fn(),
      toggleLanguage: jest.fn(),
      t: (key: any, values?: Record<string, string | number>) =>
        translate(mockLanguage, key, values),
    }),
  };
});

import { useDeck } from '../../src/hooks/useDeck';
import { speakCard } from '../../src/services/tts';

const mockUseDeck = useDeck as jest.Mock;
const mockSpeakCard = speakCard as jest.Mock;
const NOW = Date.now();

function makeCard(id: string, overrides: Partial<FlashCard> = {}): FlashCard {
  return {
    id,
    front: 'hola',
    back: 'hello',
    createdAt: NOW,
    due: NOW - 1000,
    reps: 0,
    interval: 0,
    ease: 2.5,
    ...overrides,
  };
}

const DECK: Deck = {
  id: 'deck-greetings',
  name: 'Saludos',
  cards: [makeCard('c1', { reps: 1, interval: 1 })],
};

const SLANG_DECK: Deck = {
  id: 'deck-slang',
  name: 'Jerga Colombiana',
  cards: [
    makeCard('slang-1', { front: 'chimba', back: 'awesome', tags: ['slang'] }),
    makeCard('slang-2', { front: 'parce', back: 'buddy', tags: ['slang'] }),
  ],
};

const RESTED_DECK: Deck = {
  id: 'deck-rested',
  name: 'Rested deck',
  cards: [
    {
      ...makeCard('c2'),
      due: NOW + 1000 * 60 * 60 * 48,
    },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
  (AccessibilityInfo.isReduceMotionEnabled as jest.Mock).mockResolvedValue(true);
  require('../../src/storage/storage').getLastStudyDay.mockResolvedValue(undefined);
  require('../../src/storage/learningEvents').getLearningEvents.mockResolvedValue([]);
  jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  mockLanguage = 'en';
  mockReload.mockResolvedValue(undefined);
  require('../../src/storage/prefs').getPrefs.mockResolvedValue({ newCardsPerDay: 10 });
  require('../../src/storage/storage').getDailyProgress.mockResolvedValue({
    count: 0,
    target: 10,
    newCount: 0,
  });
  mockUseDeck.mockReturnValue({
    ready: true,
    decks: [DECK, SLANG_DECK],
    activeDeckId: DECK.id,
    activeDeck: DECK,
    setActiveDeckId: jest.fn(),
    reload: mockReload,
  });
});

afterEach(() => jest.restoreAllMocks());

it('offers only an eligible accepted visit and ignores preview milestones', async () => {
  const [first, second] = adventureContent.ADVENTURES;
  const resolve = jest.spyOn(adventureContent, 'resolveAdventure');
  resolve.mockImplementation((id, _decks, mode) => {
    const found = [first, second].find(({ pack }) => pack.id === id);
    return found && mode === 'accepted' ? { ...found, mode, fingerprint: id } : undefined;
  });
  const row = {
    mode: 'preview' as const,
    missionId: first.pack.id,
    fingerprint: 'preview',
    contentVersion: first.pack.contentVersion,
    runId: 'previous-beta-run',
    completedAt: NOW,
  };
  const storage = jest.spyOn(adventureStorage, 'readAdventures');
  storage.mockResolvedValue({ ...emptyAdventures(), milestones: [row] });
  const ui = render(<HomeScreen />);
  await ui.findByText(first.pack.title.en);
  expect(ui.queryByText(second.pack.title.en)).toBeNull();
  expect(ui.queryByText('Review cards')).toBeNull();
  fireEvent.press(ui.getByTestId('home-primary'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenLastCalledWith('Adventure', {
      id: first.pack.id,
      mode: 'accepted',
    }),
  );
  ui.unmount();

  storage.mockResolvedValue({ ...emptyAdventures(), milestones: [{ ...row, mode: 'accepted' }] });
  const returning = render(<HomeScreen />);
  await returning.findByText(second.pack.title.en);
  expect(returning.getAllByTestId('home-primary')).toHaveLength(1);
  fireEvent.press(returning.getByTestId('home-primary'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenLastCalledWith('Adventure', {
      id: second.pack.id,
      mode: 'accepted',
    }),
  );

  const saved = { id: 'newly-saved', phase: 'review' } as Awaited<
    ReturnType<typeof dailyPlanStorage.readDailyPlan>
  >;
  jest.spyOn(dailyPlanStorage, 'readDailyPlan').mockResolvedValue(saved);
  fireEvent.press(returning.getByTestId('home-primary'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenLastCalledWith('Study', { dailyPlanId: 'newly-saved' }),
  );
});

it('uses measured active review pace for Home limits and labels it as an estimate', async () => {
  const events = Array.from({ length: 6 }, (_, i) => ({
    id: `e${i}`,
    sessionId: `s${i % 2}`,
    occurredAt: Date.now() - i,
    modality: 'recall',
    evidence: 'self-rated',
    durationMs: 20000,
  }));
  require('../../src/storage/learningEvents').getLearningEvents.mockResolvedValue(events);
  require('../../src/storage/prefs').getPrefs.mockResolvedValue({
    newCardsPerDay: 10,
    studyMinutes: 3,
    learningLevel: 'beginner',
  });
  mockUseDeck.mockReturnValue({
    ready: true,
    decks: [
      {
        ...DECK,
        cards: Array.from({ length: 20 }, (_, i) => makeCard(`due${i}`, { reps: 2, interval: 1 })),
      },
    ],
    activeDeckId: DECK.id,
    setActiveDeckId: jest.fn(),
    reload: mockReload,
  });
  const ui = render(<HomeScreen />);
  await ui.findByText('Suggested: Greetings · up to 9 cards · about 3 min');
  expect(ui.getByText('Time estimate uses your recent active review pace.')).toBeTruthy();
  fireEvent.press(ui.getByText('Review cards'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith(
      'Study',
      expect.objectContaining({ sessionCardLimit: 9, sessionNewLimit: 0 }),
    ),
  );
});

describe('HomeScreen quick actions', () => {
  it('navigates to quiz, difficult words, phrases, and add-card flows', async () => {
    const { getByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Quiz')).toBeTruthy());

    fireEvent.press(getByText('Quiz'));
    fireEvent.press(getByText('Tricky words'));
    fireEvent.press(getByText('Phrases'));
    fireEvent.press(getByText('Add Card'));

    expect(mockNavigate).toHaveBeenCalledWith('Quiz');
    expect(mockNavigate).toHaveBeenCalledWith('DifficultWords');
    expect(mockNavigate).toHaveBeenCalledWith('Phrases');
    expect(mockNavigate).toHaveBeenCalledWith('AddCard');
  });

  it('does not show the manage-decks floating plus action', async () => {
    const { getByText, queryByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Quiz')).toBeTruthy());

    expect(queryByText('+')).toBeNull();
  });

  it('keeps full deck browsing out of Home and links to Study instead', async () => {
    mockUseDeck.mockReturnValue({
      ready: true,
      decks: [DECK, RESTED_DECK],
      activeDeckId: DECK.id,
      activeDeck: DECK,
      setActiveDeckId: jest.fn(),
      reload: mockReload,
    });

    const { getByText, queryByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Browse all topics')).toBeTruthy());

    expect(queryByText('Todos los Decks')).toBeNull();
    expect(queryByText('Rested deck')).toBeNull();

    fireEvent.press(getByText('Browse all topics'));

    expect(mockNavigate).toHaveBeenCalledWith('Study', { topicBrowserRequest: expect.any(Number) });
  });

  it('shows one primary study action for due cards', async () => {
    const { getByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Review cards')).toBeTruthy());
  });

  it('does not render the standalone summary stats strip', async () => {
    const { getByText, queryByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Review cards')).toBeTruthy());

    expect(queryByText('mastered')).toBeNull();
    expect(queryByText('decks')).toBeNull();
  });

  it('renders key Home labels in Spanish when UI language is Spanish', async () => {
    mockLanguage = 'es';

    const { getByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Repasar tarjetas')).toBeTruthy());
    expect(getByText('Herramientas')).toBeTruthy();
    expect(getByText('Mazos para repasar')).toBeTruthy();
    expect(getByText('Ver todos los temas')).toBeTruthy();
  });

  it('renders exactly one Word of the Day card from slang content', async () => {
    const { getByText, queryByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Word of the Day')).toBeTruthy());

    // The pick is date-seeded, so exactly one of the slang cards is shown.
    const showsChimba = queryByText('chimba') !== null;
    const showsParce = queryByText('parce') !== null;
    expect(showsChimba !== showsParce).toBe(true);
  });

  it('is stable across re-renders on the same day', async () => {
    const first = render(<HomeScreen />);
    await waitFor(() => expect(first.getByText('Word of the Day')).toBeTruthy());
    const firstShowsChimba = first.queryByText('chimba') !== null;
    first.unmount();

    const second = render(<HomeScreen />);
    await waitFor(() => expect(second.getByText('Word of the Day')).toBeTruthy());
    expect(second.queryByText('chimba') !== null).toBe(firstShowsChimba);
  });

  it('falls back to general content when no slang content exists', async () => {
    mockUseDeck.mockReturnValue({
      ready: true,
      decks: [DECK],
      activeDeckId: DECK.id,
      activeDeck: DECK,
      setActiveDeckId: jest.fn(),
      reload: mockReload,
    });

    const { getByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Word of the Day')).toBeTruthy());

    expect(getByText('hola')).toBeTruthy();
  });

  it('plays the Word of the Day audio', async () => {
    const { getByText } = render(<HomeScreen />);

    await waitFor(() => expect(getByText('Word of the Day')).toBeTruthy());

    fireEvent.press(getByText('🔊'));

    expect(mockSpeakCard).toHaveBeenCalledTimes(1);
    const spoken = mockSpeakCard.mock.calls[0][0];
    expect(SLANG_DECK.cards.map((c) => c.id)).toContain(spoken.id);
  });
});

it('refreshes daily progress and streak when the app returns to the foreground', async () => {
  const { getDailyProgress, getStreakState } = require('../../src/storage/storage');
  let listener: (state: AppStateStatus) => void = () => {};
  const subscription = jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_, callback) => {
      listener = callback;
      return { remove: jest.fn() };
    });
  try {
    getDailyProgress.mockResolvedValue({ count: 0, target: 10, newCount: 0 });
    const screen = render(<HomeScreen />);
    await screen.findByText('0 of 10 cards studied');
    const goal = () => screen.getByRole('progressbar', { name: 'Today’s Goal' });
    expect(goal()).toHaveAccessibilityValue({ min: 0, max: 100, now: 0 });
    getDailyProgress.mockResolvedValue({ count: 7, target: 10, newCount: 0 });
    getStreakState.mockResolvedValue({ streak: 3, freezes: 0 });
    await act(async () => {
      listener('active');
    });
    expect(screen.getByText('7 of 10 cards studied')).toBeTruthy();
    expect(goal()).toHaveAccessibilityValue({ now: 70, text: '7 of 10 cards studied' });
    expect(screen.getByText(/🔥 3/)).toBeTruthy();
    expect(screen.getByLabelText('3-day streak')).toBeTruthy();
    getDailyProgress.mockResolvedValue({ count: 12, target: 10, newCount: 0 });
    getStreakState.mockResolvedValue({ streak: 3, freezes: 1 });
    await act(async () => {
      listener('active');
    });
    expect(screen.getByText('12 of 10 cards studied')).toBeTruthy();
    expect(goal()).toHaveAccessibilityValue({ now: 100, text: '12 of 10 cards studied' });
    expect(screen.getByLabelText('3-day streak, 1 streak freeze available')).toBeTruthy();
  } finally {
    subscription.mockRestore();
  }
});

describe('Home workload honesty', () => {
  function useCards(cards: FlashCard[]) {
    const deck = { ...DECK, cards };
    const setActiveDeckId = jest.fn();
    mockUseDeck.mockReturnValue({
      ready: true,
      decks: [deck],
      activeDeckId: deck.id,
      activeDeck: deck,
      setActiveDeckId,
      reload: mockReload,
    });
    return setActiveDeckId;
  }

  it('separates new cards, reviews due now, and reviews scheduled later today', async () => {
    useCards([
      makeCard('new'),
      makeCard('due', { reps: 1, interval: 1 }),
      makeCard('later', { reps: 1, interval: 1, due: NOW + 3600000 }),
      makeCard('failed-before', { ease: 2.1, due: NOW - 1 }),
    ]);
    const screen = render(<HomeScreen />);
    expect(await screen.findAllByText('2 reviews due')).toHaveLength(2);
    expect(screen.getByText('1 new in library')).toBeTruthy();
    expect(await screen.findByText('New cards available today: 1')).toBeTruthy();
  });

  it('shows a fresh library without presenting every new card as overdue', async () => {
    useCards([makeCard('a'), makeCard('b')]);
    const screen = render(<HomeScreen />);
    expect(await screen.findByText('0 reviews due')).toBeTruthy();
    expect(screen.getByText('2 new in library')).toBeTruthy();
    fireEvent.press(await screen.findByText('Review cards'));
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith('Study', {
        autoStartDeckId: DECK.id,
        sessionCardLimit: 6,
        sessionNewLimit: 2,
      }),
    );
  });

  it('starts due reviews directly instead of opening the Study landing', async () => {
    const setActive = useCards([makeCard('due', { reps: 1, interval: 1 })]);
    const screen = render(<HomeScreen />);
    fireEvent.press(await screen.findByText('Review cards'));
    await waitFor(() => expect(setActive).toHaveBeenCalledWith(DECK.id));
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith('Study', {
        autoStartDeckId: DECK.id,
        sessionCardLimit: 6,
        sessionNewLimit: 0,
      }),
    );
  });

  it('offers browsing when the new-card allowance is exhausted', async () => {
    useCards([makeCard('new')]);
    require('../../src/storage/storage').getDailyProgress.mockResolvedValue({
      count: 10,
      target: 10,
      newCount: 10,
    });
    const screen = render(<HomeScreen />);
    expect(await screen.findByText('New cards available today: 0')).toBeTruthy();
    fireEvent.press(screen.getByText('Choose a topic'));
    expect(mockNavigate).toHaveBeenCalledWith('Study', { topicBrowserRequest: expect.any(Number) });
    expect(screen.queryByText('Review cards')).toBeNull();
  });

  it('keeps the empty-library route usable', async () => {
    mockUseDeck.mockReturnValue({ ready: true, decks: [], setActiveDeckId: jest.fn() });
    const screen = render(<HomeScreen />);
    expect(await screen.findByText('0 reviews due')).toBeTruthy();
    fireEvent.press(await screen.findByText('Choose a topic'));
    expect(mockNavigate).toHaveBeenCalledWith('Study', { topicBrowserRequest: expect.any(Number) });
  });
});

it('refreshes the remaining new-card budget from preferences on foreground', async () => {
  const prefs = require('../../src/storage/prefs').getPrefs;
  const daily = require('../../src/storage/storage').getDailyProgress;
  const deck = {
    ...DECK,
    cards: Array.from({ length: 8 }, (_, index) => makeCard(`new-${index}`)),
  };
  mockUseDeck.mockReturnValue({
    ready: true,
    decks: [deck],
    activeDeckId: deck.id,
    setActiveDeckId: jest.fn(),
    reload: mockReload,
  });
  prefs.mockResolvedValue({ newCardsPerDay: 5 });
  daily.mockResolvedValue({ count: 3, target: 10, newCount: 3 });
  const screen = render(<HomeScreen />);
  await screen.findByText('New cards available today: 2');
  prefs.mockResolvedValue({ newCardsPerDay: 7 });
  const listener = (state: string) =>
    (AppState.addEventListener as jest.Mock).mock.calls.forEach(([, listener]) => listener(state));
  await act(async () => listener('active'));
  expect(screen.getByText('New cards available today: 4')).toBeTruthy();
});

it('waits for a fresh provider budget before starting a session', async () => {
  let finish!: () => void;
  mockReload.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  const screen = render(<HomeScreen />);
  fireEvent.press(await screen.findByText('Review cards'));
  expect(mockReload).toHaveBeenCalledTimes(1);
  expect(mockNavigate).not.toHaveBeenCalled();
  await act(async () => finish());
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith('Study', {
      autoStartDeckId: DECK.id,
      sessionCardLimit: 6,
      sessionNewLimit: 2,
    }),
  );
});

it('shows a retryable preparation failure without navigating', async () => {
  mockReload.mockRejectedValueOnce(new Error('storage unavailable'));
  const screen = render(<HomeScreen />);
  fireEvent.press(await screen.findByText('Review cards'));
  expect(
    await screen.findByText('Could not open your practice. Try opening it again.'),
  ).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Retry'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith('Study', {
      autoStartDeckId: DECK.id,
      sessionCardLimit: 6,
      sessionNewLimit: 2,
    }),
  );
});

it('uses saved purpose/time and refreshes the recommendation after foreground preference changes', async () => {
  const business: Deck = {
    id: 'deck-business',
    name: 'Business',
    cards: Array.from({ length: 10 }, (_, i) => makeCard(`work-${i}`)),
  };
  const travel: Deck = {
    id: 'deck-travel',
    name: 'Travel',
    cards: Array.from({ length: 10 }, (_, i) => makeCard(`travel-${i}`)),
  };
  mockUseDeck.mockReturnValue({
    ready: true,
    decks: [travel, business],
    activeDeckId: travel.id,
    setActiveDeckId: jest.fn(),
    reload: mockReload,
  });
  const prefs = require('../../src/storage/prefs').getPrefs;
  prefs.mockResolvedValue({
    newCardsPerDay: 10,
    learningReason: 'work',
    homeRegion: 'paisa',
    studyMinutes: 3,
    learningLevel: 'basic',
  });
  const ui = render(<HomeScreen />);
  await ui.findByText('Suggested: Business · up to 3 cards · about 2 min');
  fireEvent.press(ui.getByText('Review cards'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith('Study', {
      autoStartDeckId: business.id,
      sessionCardLimit: 5,
      sessionNewLimit: 3,
      sessionPreferredRegion: 'paisa',
    }),
  );
  prefs.mockResolvedValue({
    newCardsPerDay: 10,
    learningReason: 'travel',
    homeRegion: 'all',
    studyMinutes: 10,
    learningLevel: 'basic',
  });
  const listener = (state: string) =>
    (AppState.addEventListener as jest.Mock).mock.calls.forEach(([, listener]) => listener(state));
  await act(async () => listener('active'));
  expect(ui.getByText('Suggested: Travel · up to 8 cards · about 5 min')).toBeTruthy();
  fireEvent.press(ui.getByText('Review cards'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith('Study', {
      autoStartDeckId: travel.id,
      sessionCardLimit: 15,
      sessionNewLimit: 8,
    }),
  );
});

it('keeps the due count and full translated unit accessible when text grows', async () => {
  const window = Dimensions.get('window');
  const screenMetrics = Dimensions.get('screen');
  const screen = render(<HomeScreen />);
  await screen.findAllByText('1 review due');
  try {
    await act(async () =>
      Dimensions.set({
        window: { ...window, fontScale: 3 },
        screen: { ...screenMetrics, fontScale: 3 },
      }),
    );
    expect(screen.getByText('review due')).toBeTruthy();
    expect(screen.getByLabelText('1 review due')).toBeTruthy();
  } finally {
    screen.unmount();
    act(() => Dimensions.set({ window, screen: screenMetrics }));
  }
});

it('resumes the persisted plan phase directly instead of replacing it with a new suggestion', async () => {
  const plan = {
    id: 'saved-plan',
    phase: 'review',
    minutes: 3,
    review: { session: { deckId: DECK.id, queue: { cardIds: ['c1'] } } },
  };
  const read = jest
    .spyOn(require('../../src/storage/dailyPlans'), 'readDailyPlan')
    .mockResolvedValue(plan);
  const open = jest
    .spyOn(require('../../src/storage/recommendedPlan'), 'openRecommendedPlan')
    .mockResolvedValue(plan);
  const ui = render(<HomeScreen />);
  await ui.findByText('Continue your review');
  fireEvent.press(ui.getByText('Continue your review'));
  await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('Study', { dailyPlanId: plan.id }));
  expect(open).toHaveBeenCalledTimes(1);
  expect(ui.getByText('Manage plan')).toBeTruthy();
  expect(mockUseDeck().setActiveDeckId).not.toHaveBeenCalled();
  read.mockRestore();
  open.mockRestore();
});

it('a failed initial plan read offers Retry without opening unlinked practice', async () => {
  const read = jest
    .spyOn(require('../../src/storage/dailyPlans'), 'readDailyPlan')
    .mockRejectedValueOnce(new Error('disk'))
    .mockResolvedValue(undefined);
  const ui = render(<HomeScreen />);
  fireEvent.press(await ui.findByText('Retry'));
  await ui.findByText('Review cards');
  expect(mockNavigate).not.toHaveBeenCalled();
  fireEvent.press(ui.getByText('Review cards'));
  await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
  read.mockRestore();
});

it('uses the same calibrated written-response allowance in the Home preview', async () => {
  const { DAILY_RESPONSE } = require('../../src/missions/dailyResponse');
  jest.spyOn(require('../../src/storage/missions'), 'readActivityTimings').mockResolvedValue(
    Array.from({ length: 5 }, (_, i) => ({
      runId: `r${i}`,
      missionId: DAILY_RESPONSE.id,
      contentVersion: 1,
      occurredAt: Date.now() - i,
      durationMs: 20000,
    })),
  );
  require('../../src/storage/prefs').getPrefs.mockResolvedValue({
    newCardsPerDay: 10,
    studyMinutes: 3,
    learningLevel: 'beginner',
  });
  const deck = {
    ...DECK,
    cards: [
      makeCard('0010', { reps: 1 }),
      ...Array.from({ length: 10 }, (_, i) => makeCard(`due${i}`, { reps: 1 })),
    ],
  };
  mockUseDeck.mockReturnValue({
    ready: true,
    decks: [deck],
    activeDeckId: deck.id,
    reload: mockReload,
    setActiveDeckId: jest.fn(),
  });
  const ui = render(<HomeScreen />);
  await ui.findByText('Suggested: Greetings · up to 3 cards · about 3 min');
  expect(ui.getByText('The reply estimate uses your recent active practice.')).toBeTruthy();
});

it.each(['en', 'es'] as const)(
  'shows familiar-only catch-up in %s without hiding the new-card allowance',
  async (language) => {
    mockLanguage = language;
    const last = new Date();
    last.setDate(last.getDate() - 7);
    require('../../src/storage/storage').getLastStudyDay.mockResolvedValue(
      require('../../src/utils/calendarDay').localDayKey(last),
    );
    require('../../src/storage/prefs').getPrefs.mockResolvedValue({
      newCardsPerDay: 10,
      studyMinutes: 3,
      learningLevel: 'beginner',
    });
    const ui = render(<HomeScreen />);
    await ui.findByText(
      language === 'en'
        ? 'Ease back into reviews. This plan uses familiar cards; new cards remain available separately.'
        : 'Retoma el repaso con calma. Este plan usa tarjetas conocidas; las nuevas siguen disponibles por separado.',
    );
    expect(
      ui.getByText(
        language === 'en' ? 'New cards available today: 2' : 'Tarjetas nuevas disponibles hoy: 2',
      ),
    ).toBeTruthy();
    fireEvent.press(ui.getByText(language === 'en' ? 'Review cards' : 'Repasar tarjetas'));
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith(
        'Study',
        expect.objectContaining({ sessionNewLimit: 0, sessionCardLimit: 4 }),
      ),
    );
  },
);

it('refreshes the catch-up boundary when Start crosses midnight after Home loads', async () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(new Date(2026, 2, 28, 23, 59).getTime());
  require('../../src/storage/storage').getLastStudyDay.mockResolvedValue('2026-03-22');
  mockUseDeck.mockReturnValue({
    ...mockUseDeck(),
    decks: [
      { ...DECK, cards: [makeCard('due', { reps: 3, interval: 4, due: 0 }), makeCard('new')] },
    ],
  });
  const ui = render(<HomeScreen />);
  await ui.findByText('Review cards');
  expect(
    ui.queryByText(
      'Ease back into reviews. This plan uses familiar cards; new cards remain available separately.',
    ),
  ).toBeNull();
  clock.mockReturnValue(new Date(2026, 2, 29, 0, 1).getTime());
  fireEvent.press(ui.getByText('Review cards'));
  await waitFor(() =>
    expect(mockNavigate).toHaveBeenCalledWith(
      'Study',
      expect.objectContaining({ sessionNewLimit: 0 }),
    ),
  );
});

it('theme identity changes Home composition while preserving recommendation routes and Classic return', async () => {
  const ui = renderWithTheme(<HomeScreen />);
  await ui.findByText('Review cards');
  ui.applyTheme({ themeId: 'barrio', appearanceMode: 'light' });
  expect(ui.getByRole('button', { name: 'Review cards' })).toBeTruthy();
  const primary = ui.getByRole('button', { name: 'Review cards' });
  const light = resolveAppTheme({ themeId: 'barrio', appearanceMode: 'light' }, null).colors;
  expect(ui.getByTestId('home-surface')).toHaveStyle({ backgroundColor: light.bg });
  expect(ui.getByTestId('home-primary')).toHaveStyle({ backgroundColor: light.brand });
  expect(ui.getByText('Review cards')).toHaveStyle({ color: light.onBrand });
  await act(async () => fireEvent.press(primary));
  await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
  const barrioRoute = mockNavigate.mock.calls[0];
  mockNavigate.mockClear();
  ui.applyTheme({ themeId: 'classic', appearanceMode: 'dark' });
  const classic = ui.getByText('Review cards');
  const dark = resolveAppTheme({ themeId: 'classic', appearanceMode: 'dark' }, null).colors;
  expect(ui.getByTestId('home-surface')).toHaveStyle({ backgroundColor: dark.bg });
  expect(ui.getByTestId('home-primary')).toHaveStyle({ backgroundColor: dark.brand });
  expect(classic).toHaveStyle({ color: dark.onBrand });
  await act(async () => fireEvent.press(classic));
  await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith(...barrioRoute));
});

test('Barrio audio entry uses the common decorative icon while Classic retains its glyph', async () => {
  const screen = renderWithTheme(<HomeScreen />);
  await screen.findByText('Review cards');
  screen.applyTheme({ themeId: 'barrio', appearanceMode: 'light' });
  expect(screen.UNSAFE_getAllByType(ThemeIcon).some((icon) => icon.props.name === 'audio')).toBe(
    true,
  );
  expect(screen.queryAllByText('🔊')).toHaveLength(0);
  const listen = screen.getByRole('button', { name: /^Listen: / });
  expect(listen).toHaveStyle({ width: 48, height: 48 });
  fireEvent.press(listen);
  expect(mockSpeakCard).toHaveBeenCalledTimes(1);
  screen.applyTheme({ themeId: 'classic', appearanceMode: 'system' });
  expect(screen.getAllByText('🔊').length).toBeGreaterThan(0);
});

it('Barrio keeps one held production start through theme, language and live text changes', async () => {
  require('../../src/storage/prefs').getPrefs.mockResolvedValue({
    newCardsPerDay: 2,
    studyMinutes: 3,
    learningLevel: 'basic',
  });
  let release!: () => void;
  mockReload.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  const ui = renderWithTheme(<HomeScreen />);
  await ui.findByText('Review cards');
  ui.applyTheme({ themeId: 'barrio', appearanceMode: 'light' });
  const startButton = ui.getByRole('button', { name: 'Review cards' });
  act(() => {
    fireEvent.press(startButton);
    fireEvent.press(startButton);
  });
  fireEvent.press(ui.getByRole('button', { name: 'Loading...' }));
  expect(mockReload).toHaveBeenCalledTimes(1);
  expect(ui.getByRole('button', { name: 'Loading...' }).props.accessibilityState).toMatchObject({
    disabled: true,
    busy: true,
  });
  const window = Dimensions.get('window'),
    screen = Dimensions.get('screen');
  try {
    mockLanguage = 'es';
    ui.applyTheme({ themeId: 'barrio', appearanceMode: 'dark' });
    act(() =>
      Dimensions.set({ window: { ...window, fontScale: 3 }, screen: { ...screen, fontScale: 3 } }),
    );
    expect(ui.getByRole('button', { name: 'Cargando...' })).toBeDisabled();
    ui.applyTheme({ themeId: 'classic', appearanceMode: 'system' });
    ui.applyTheme({ themeId: 'barrio', appearanceMode: 'system' });
    expect(ui.getByRole('button', { name: 'Cargando...' })).toBeDisabled();
    expect(mockReload).toHaveBeenCalledTimes(1);
    await act(async () => release());
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
    expect(mockNavigate).toHaveBeenCalledWith('Study', {
      autoStartDeckId: DECK.id,
      sessionCardLimit: 5,
      sessionNewLimit: 2,
    });
  } finally {
    ui.unmount();
    act(() => Dimensions.set({ window, screen }));
  }
});

it('Barrio retries a rejected start while its original controller remains mounted', async () => {
  mockReload.mockRejectedValueOnce(new Error('budget failure'));
  const ui = renderWithTheme(<HomeScreen />);
  await ui.findByText('Review cards');
  ui.applyTheme({ themeId: 'barrio', appearanceMode: 'light' });
  fireEvent.press(ui.getByRole('button', { name: 'Review cards' }));
  await ui.findByText('Could not open your practice. Try opening it again.');
  expect(mockNavigate).not.toHaveBeenCalled();
  ui.applyTheme({ themeId: 'classic', appearanceMode: 'system' });
  expect(ui.getByText('Could not open your practice. Try opening it again.')).toBeTruthy();
  ui.applyTheme({ themeId: 'barrio', appearanceMode: 'dark' });
  fireEvent.press(ui.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
  expect(mockReload).toHaveBeenCalledTimes(2);
});

it('Barrio read failure overrides a pending presentation snapshot', async () => {
  let release!: () => void;
  mockReload.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  const ui = renderWithTheme(<HomeScreen />);
  await ui.findByText('Review cards');
  ui.applyTheme({ themeId: 'barrio', appearanceMode: 'light' });
  fireEvent.press(ui.getByRole('button', { name: 'Review cards' }));
  require('../../src/storage/storage').getDailyProgress.mockRejectedValueOnce(
    new Error('read failed'),
  );
  const foreground = (state: string) =>
    (AppState.addEventListener as jest.Mock).mock.calls.forEach(([, listener]) => listener(state));
  await act(async () => foreground('active'));
  try {
    expect(ui.queryByText('Could not read your plan')).not.toBeNull();
    expect(ui.queryByText('One step for today')).toBeNull();
    expect(ui.queryByRole('button', { name: /Greetings,.*review/ })).toBeNull();
    fireEvent.press(ui.getByRole('button', { name: 'Loading...' }));
    expect(mockReload).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => release());
    ui.unmount();
  }
});
it('Barrio Retry repeats the selected direct deck start', async () => {
  const other = {
    ...DECK,
    id: 'other-deck',
    name: 'Other deck',
    cards: [makeCard('other', { reps: 1, interval: 1 })],
  };
  mockUseDeck.mockReturnValue({
    ready: true,
    decks: [DECK, other],
    activeDeckId: DECK.id,
    activeDeck: DECK,
    setActiveDeckId: jest.fn(),
    reload: mockReload,
  });
  mockReload.mockRejectedValueOnce(new Error('read failed'));
  const ui = renderWithTheme(<HomeScreen />);
  await ui.findByText('Review cards');
  ui.applyTheme({ themeId: 'barrio', appearanceMode: 'light' });
  fireEvent.press(ui.getByRole('button', { name: /Other deck/ }));
  await ui.findByText('Could not open your practice. Try opening it again.');
  fireEvent.press(ui.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(mockNavigate).toHaveBeenCalledTimes(1));
  expect(mockNavigate).toHaveBeenCalledWith('Study', { autoStartDeckId: 'other-deck' });
  ui.unmount();
});

test('greeting follows the current clock when Date hour getters retain an old zone', async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 9, 19, 22));
  jest.spyOn(Date.prototype, 'getHours').mockReturnValue(8);
  try {
    const ui = renderWithTheme(<HomeScreen />);
    await waitFor(() => expect(ui.getByText('BUENAS NOCHES')).toBeTruthy());
    ui.unmount();
  } finally {
    jest.useRealTimers();
  }
});

it.each(['classic', 'barrio'] as const)(
  'offers a direct topic chooser in the %s Home hero',
  async (id) => {
    const ui = renderWithTheme(<HomeScreen />);
    ui.applyTheme({ themeId: id, appearanceMode: 'dark' });
    const chooser = await ui.findByText('Choose a topic');
    fireEvent.press(chooser);
    expect(mockNavigate).toHaveBeenCalledWith('Study', { topicBrowserRequest: expect.any(Number) });
    expect(mockReload).not.toHaveBeenCalled();
  },
);

it.each(['classic', 'barrio'] as const)(
  'opens café practice and topics with American English in %s',
  async (themeId) => {
    const ui = renderWithTheme(<HomeScreen />);
    ui.applyTheme({ themeId, appearanceMode: 'dark' });
    expect(await ui.findByText('A little Spanish, over coffee')).toBeTruthy();
    const practice = await ui.findByRole('button', { name: 'Review cards' });
    fireEvent.press(practice);
    await waitFor(() =>
      expect(mockNavigate).toHaveBeenCalledWith(
        'Study',
        expect.objectContaining({ autoStartDeckId: DECK.id, sessionNewLimit: 2 }),
      ),
    );
    expect(ui.queryByText(/practise/i)).toBeNull();
  },
);

it('keeps favorites and card exploration available from the café in both themes', async () => {
  const ui = renderWithTheme(<HomeScreen />);
  await ui.findByRole('button', { name: 'Review cards' });
  for (const themeId of ['classic', 'barrio'] as const) {
    ui.applyTheme({ themeId, appearanceMode: 'light' });
    fireEvent.press(ui.getByRole('button', { name: 'Saved phrases' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('Phrasebook');
    fireEvent.press(ui.getByRole('button', { name: 'Cards & decks' }));
    expect(mockNavigate).toHaveBeenLastCalledWith('Explore');
  }
});

it('offers an optional reminder after saved correct practice without replacing Home’s primary action', async () => {
  const notifications =
    require('../../src/services/notifications') as typeof import('../../src/services/notifications');
  const offer = jest.spyOn(notifications, 'canOfferReminders').mockResolvedValue(true);
  const storage = require('../../src/storage/learningEvents');
  const result = {
    schemaVersion: 1,
    id: 'finished-first-card',
    cardId: DECK.cards[0].id,
    deckId: DECK.id,
    sessionId: 'first-session',
    modality: 'recall',
    evidence: 'self-rated',
    occurredAt: NOW,
    hintsUsed: null,
    durationMs: null,
  };
  storage.getLearningEvents.mockResolvedValue([{ ...result, outcome: 'incorrect', quality: 1 }]);
  const before = render(<HomeScreen />);
  await before.findByTestId('home-primary');
  expect(before.queryByRole('button', { name: 'Remind me' })).toBeNull();
  expect(offer).not.toHaveBeenCalled();
  before.unmount();

  storage.getLearningEvents.mockResolvedValue([{ ...result, outcome: 'correct', quality: 4 }]);
  const after = render(<HomeScreen />);
  const remind = await after.findByRole('button', { name: 'Remind me' });
  const buttons = after.getAllByRole('button');
  // The permission check can resolve after a learner starts tapping the other controls.
  for (const name of ['Saved phrases', 'Browse all topics']) {
    const control = after.getByRole('button', { name });
    expect(buttons.indexOf(control)).toBeGreaterThanOrEqual(0);
    expect(buttons.indexOf(remind)).toBeGreaterThan(buttons.indexOf(control));
  }
  expect(after.getByRole('button', { name: 'Maybe later' })).toBeTruthy();
  expect(after.getAllByTestId('home-primary')).toHaveLength(1);
});

test('saves the daily word in its original deck without opening a new study session', async () => {
  const toggleFavorite = jest.fn().mockResolvedValue(undefined);
  mockUseDeck.mockReturnValue({ ...mockUseDeck(), toggleFavorite });
  const ui = render(<HomeScreen />);
  const control = await ui.findByRole('button', { name: /^Save (chimba|parce)$/ });
  const picked = SLANG_DECK.cards.find((card) => ui.queryByText(card.front))!;
  await act(async () => fireEvent.press(control));
  expect(toggleFavorite).toHaveBeenCalledWith(picked.id, SLANG_DECK.id);
  expect(mockNavigate).not.toHaveBeenCalled();
});
