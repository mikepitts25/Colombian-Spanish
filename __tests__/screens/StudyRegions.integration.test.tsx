import { accessibleDecks } from '../../src/billing/catalog';
import { translations } from '../../src/i18n/translations';
import {
  CATEGORY_DISPLAY,
  getDecksForCategory,
  studyRegionDecks,
} from '../../src/utils/deckCategories';
import { cardMatchesRegion, REGION_FILTERS, REGION_LABEL_KEYS } from '../../src/utils/regions';
import React from 'react';
import { render, waitFor, fireEvent, screen, within } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeckProvider } from '../../src/context/DeckContext';
import StudyScreen from '../../src/screens/StudyScreen';
import { ALL_DECKS } from '../../src/data/decks';
import {
  getLastStudySession,
  getDailyProgress,
  incrementDailyNewCount,
  loadDecks,
} from '../../src/storage/storage';
import { getLearningEvents } from '../../src/storage/learningEvents';

import { revealStudyCard } from '../../testFixtures/revealStudyCard';

jest.mock('../../src/context/PurchaseContext', () => ({
  usePurchases: () => ({ ready: true, fullLibrary: true }),
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: jest.fn(), setParams: jest.fn() }),
  useRoute: () => ({ params: {} }),
  useFocusEffect: (cb: any) => require('react').useEffect(cb, [cb]),
}));
jest.mock('../../src/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));

const open = () =>
  render(
    <DeckProvider>
      <StudyScreen />
    </DeckProvider>,
  );
beforeEach(async () => {
  await AsyncStorage.clear();
});

async function select(label: string) {
  fireEvent.press(await screen.findByTestId('study-region-filter'));
  const chip = within(screen.getByTestId('region-filters')).getByRole('button', { name: label });
  await waitFor(() => expect(chip).not.toBeDisabled());
  fireEvent.press(chip);
}

it('opens each actual regional collection via the slang tile, grades Boyacá and resumes the same queue after relaunch', async () => {
  const ui = open();
  fireEvent.press(await screen.findByText('Jerga Colombiana'));
  for (const [label, region, id] of [
    ['Paisa', 'paisa', 'deck-paisa'],
    ['Rolo', 'rolo', 'deck-rolo'],
    ['Costeño', 'costeno', 'deck-costeno'],
    ['Valluno', 'valluno', 'deck-valluno'],
    ['Llanero', 'llanero', 'deck-llanero'],
    ['General', 'general', 'deck-slang'],
    ['Boyacá', 'boyacense', 'deck-boyacense'],
    ['Todo', 'all', 'deck-slang'],
    ['Boyacá', 'boyacense', 'deck-boyacense'],
  ]) {
    await select(label);
    await waitFor(async () =>
      expect(await getLastStudySession()).toMatchObject({ deckId: id, queue: { region } }),
    );
    const saved = await getLastStudySession();
    const deck = ALL_DECKS.find((d) => d.id === id)!;
    expect(saved?.queue?.cardIds).toHaveLength(10);
    expect(saved?.queue?.cardIds.every((cardId) => deck.cards.some((c) => c.id === cardId))).toBe(
      true,
    );
    expect(screen.getByText(deck.cards.find((c) => c.id === saved?.cardId)!.front)).toBeTruthy();
  }
  await revealStudyCard(screen);
  fireEvent.press(screen.getByText('Bien'));
  await waitFor(async () => expect((await getLastStudySession())?.queue?.cardIds).toHaveLength(9));
  const saved = await getLastStudySession();
  expect((await getDailyProgress()).newCount).toBe(1);
  expect((await getLearningEvents())[0].deckId).toBe('deck-boyacense');
  ui.unmount();
  open();
  fireEvent.press(await screen.findByText('Continuar'));
  const next = ALL_DECKS.find((d) => d.id === 'deck-boyacense')!.cards.find(
    (c) => c.id === saved!.cardId,
  )!;
  await screen.findByText(next.front);
  expect((await getLastStudySession())?.queue).toEqual(saved?.queue);
}, 15000);

it('allows ungraded regional practice at the daily limit without changing progress', async () => {
  await incrementDailyNewCount(10);
  open();
  fireEvent.press(await screen.findByText('Jerga Colombiana'));
  await select('Boyacá');
  await screen.findByText('Práctica libre');
  const before = await loadDecks();
  const deck = before.find((d) => d.id === 'deck-boyacense')!;
  expect(deck.cards.some((c) => screen.queryByText(c.front))).toBe(true);
  fireEvent.press(screen.getByTestId('study-reveal'));
  fireEvent.press(await screen.findByText('Siguiente tarjeta'));
  await select('Llanero');
  await waitFor(() =>
    expect(
      before.find((d) => d.id === 'deck-llanero')!.cards.some((c) => screen.queryByText(c.front)),
    ).toBe(true),
  );
  expect(await loadDecks()).toEqual(before);
  expect(await getLearningEvents()).toHaveLength(0);
  expect((await getDailyProgress()).newCount).toBe(10);
});

it.each([false, true])(
  'only routes to matching accessible collections from every deck (unlocked %s)',
  (full) => {
    const decks = accessibleDecks(ALL_DECKS, full);
    for (const category of CATEGORY_DISPLAY) {
      const siblings = getDecksForCategory(decks, category.key);
      for (const deck of siblings) {
        const targets = studyRegionDecks(decks, deck);
        for (const { id } of REGION_FILTERS) {
          const matches = siblings.filter((d) =>
            d.cards.some((c) => cardMatchesRegion(c, id, d.name)),
          );
          if (matches.length) expect(matches).toContain(targets.get(id));
          else expect(targets.has(id)).toBe(false);
        }
      }
    }
  },
);

it.each([false, true])(
  'opens every category and every offered region with real cards (daily limit reached %s)',
  async (capped) => {
    if (capped) await incrementDailyNewCount(10);
    const t = translations.es;
    for (const category of CATEGORY_DISPLAY) {
      const decks = getDecksForCategory(ALL_DECKS, category.key);
      if (!decks.length) continue;
      const ui = open();
      fireEvent.press(await screen.findByRole('button', { name: t[category.labelKey] }));
      const check = async (region: (typeof REGION_FILTERS)[number]['id']) => {
        await waitFor(async () => {
          const saved = await getLastStudySession();
          const deck = decks.find((d) => d.id === saved?.deckId);
          expect(deck).toBeDefined();
          expect(saved?.queue?.region).toBe(region);
          expect(
            deck?.cards.some(
              (c) => cardMatchesRegion(c, region, deck.name) && screen.queryByText(c.front),
            ),
          ).toBe(true);
          if (capped) expect(screen.getByText(t['study.extraPractice'])).toBeTruthy();
          else expect(saved?.queue?.cardIds.length).toBeGreaterThan(0);
        });
      };
      await check('all');
      const regions = REGION_FILTERS.filter(({ id }) =>
        decks.some((d) => d.cards.some((c) => cardMatchesRegion(c, id, d.name))),
      );
      if (regions.every(({ id }) => id === 'general' || id === 'all')) {
        expect(screen.queryByTestId('study-region-filter')).toBeNull();
      } else {
        fireEvent.press(screen.getByTestId('study-region-filter'));
        for (const { id } of REGION_FILTERS) {
          expect(
            !!within(screen.getByTestId('region-filters')).queryByRole('button', {
              name: t[REGION_LABEL_KEYS[id]],
            }),
          ).toBe(regions.some((r) => r.id === id));
        }
        fireEvent.press(screen.getByTestId('study-region-filter'));
        for (const { id } of [...regions.slice(1), regions[0]]) {
          await select(t[REGION_LABEL_KEYS[id]]);
          await check(id);
        }
      }
      ui.unmount();
    }
    expect(await getLearningEvents()).toHaveLength(0);
    expect((await getDailyProgress()).newCount).toBe(capped ? 10 : 0);
  },
  30000,
);
