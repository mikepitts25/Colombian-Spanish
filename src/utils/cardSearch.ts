import type { Deck, FlashCard } from '../types';
import type { UiLanguage } from '../storage/prefs';
import { getDeckDisplayName } from './deckCategories';
import { normalizeSearch } from './normalizeSearch';

type CardEntry = {
  deckId: string;
  deckName: string;
  card: FlashCard;
  terms: string[];
  details: string[];
};

function normalize(text: string) {
  return normalizeSearch(text)
    .replace(/[’‘]/g, "'")
    .replace(/[.,;:…"“”()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Only index collections already available to this learner. Keep both sides of
// an example separate so a query can't match across the translation boundary.
export function indexCards(decks: readonly Deck[], language: UiLanguage, favoritesOnly = false) {
  return decks.flatMap((deck) => {
    const deckName = getDeckDisplayName(deck, language);
    const collection = normalize(deckName);
    const cards = favoritesOnly ? deck.cards.filter((card) => card.favorite) : deck.cards;
    return cards.map(
      (card): CardEntry => ({
        deckId: deck.id,
        deckName,
        card,
        terms: [card.front, ...card.back.split(' / ')].map(normalize),
        details: [
          collection,
          ...(card.tags ?? []).map(normalize),
          ...(card.example?.split('|').map(normalize) ?? []),
        ],
      }),
    );
  });
}

// Preserve catalogue order within each group. A short query like "bus" should
// find autobús before buscar, even if a verb or example comes earlier.
export function searchCards(index: readonly CardEntry[], text: string): CardEntry[] {
  const query = normalize(text);
  if (!query) return [];
  const word = ' ' + query + ' ';
  const groups: CardEntry[][] = [[], [], [], [], [], []];
  for (const item of index) {
    if (item.terms.includes(query)) groups[0].push(item);
    else if (item.terms.some((term) => (' ' + term + ' ').includes(word))) groups[1].push(item);
    else if (item.terms.some((term) => term.startsWith(query))) groups[2].push(item);
    else if (item.terms.some((term) => term.includes(query))) groups[3].push(item);
    else if (item.details.some((term) => (' ' + term + ' ').includes(word))) groups[4].push(item);
    else if (item.details.some((term) => term.includes(query))) groups[5].push(item);
  }
  return groups.flat();
}
