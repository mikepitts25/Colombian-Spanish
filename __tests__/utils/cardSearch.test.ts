import { ALL_DECKS } from '../../src/data/decks';
import { accessibleDecks } from '../../src/billing/catalog';
import type { Deck } from '../../src/types';
import { indexCards, searchCards } from '../../src/utils/cardSearch';

const full = indexCards(ALL_DECKS, 'en');
const starter = indexCards(accessibleDecks(ALL_DECKS, false), 'en');

test.each([
  ['bus', 'autobús'],
  ['cafe', 'café'],
  ['por favor', 'Por favor'],
  ['one', 'uno'],
  ['donde esta el baño', '¿Dónde está el baño?'],
])('brings the exact meaning of "%s" to the top in both libraries', (query, expected) => {
  for (const index of [full, starter])
    expect(searchCards(index, query)[0].card.front).toBe(expected);
});

test('keeps every match, including late exact matches, without offering locked cards', () => {
  const results = searchCards(full, 'de');
  expect(results.length).toBeGreaterThan(80);
  expect(new Set(results.map((item) => item.card.id)).size).toBe(results.length);
  expect(searchCards(full, 'parce')[0].card.front).toBe('parce');
  expect(searchCards(starter, 'parce').some(({ card }) => card.front === 'parce')).toBe(false);
  expect(searchCards(starter, 'parce').some(({ card }) => card.front === '¿qué más?')).toBe(true);
});

test('searches each language, collection and tag independently, with stable ties', () => {
  const base = ALL_DECKS[0].cards[0];
  const cards = ['cafetera', 'pagar el café', '¿Café?', 'café', '¿Qué más?', 'año'].map(
    (front, i) => ({
      ...base,
      id: String(i),
      front,
      back: 'other',
      example: 'A ver. | Let’s see.',
      tags: ['greeting'],
      favorite: i > 2,
    }),
  );
  const decks: Deck[] = [{ id: 'my-deck', name: 'De viaje', cards }];
  const index = indexCards(decks, 'es');
  expect(searchCards(index, '  cafe! ').map((x) => x.card.id)).toEqual(['2', '3', '1', '0']);
  expect(searchCards(index, 'ano')).toHaveLength(0);
  expect(searchCards(index, 'año')).toHaveLength(1);
  expect(searchCards(index, '¡!')).toHaveLength(0);
  expect(searchCards(index, 'greeting')).toHaveLength(6);
  expect(searchCards(index, 'viaje')).toHaveLength(6);
  expect(searchCards(index, "let's see")).toHaveLength(6);
  expect(searchCards(index, 'año other')).toHaveLength(0);
  expect(searchCards(indexCards(decks, 'es', true), 'cafe').map((x) => x.card.id)).toEqual(['3']);
});
