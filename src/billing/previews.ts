import { ALL_DECKS } from '../data/decks';
import { Deck } from '../types';
import { CATEGORY_DISPLAY, getDecksForCategory } from '../utils/deckCategories';
import { canSuggestCard } from '../utils/wordOfDay';
import { FREE_DECK_IDS, isFreeOnlyRelease } from './catalog';

// Browse-only samples. Never add these to the study queue or saved progress.
export function previewCards(decks: Deck[]) {
  const pools = decks.map((deck) => deck.cards.filter(canSuggestCard));
  const samples = [];
  const seen = new Set<string>();
  for (let i = 0; pools.some((pool) => i < pool.length); i++) {
    for (const [j, pool] of pools.entries()) {
      const card = pool[i];
      if (!card) continue;
      const word = card.front.trim().toLowerCase();
      if (seen.has(word)) continue;
      seen.add(word);
      samples.push({ card, deck: decks[j] });
      if (samples.length === 5) return samples;
    }
  }
  return samples;
}

const paid = ALL_DECKS.filter((deck) => !FREE_DECK_IDS.has(deck.id));
export const premiumCategories = isFreeOnlyRelease
  ? []
  : CATEGORY_DISPLAY.flatMap((category) => {
      const decks = getDecksForCategory(paid, category.key);
      // Lead with familiar regional expressions.
      if (category.key === 'Colombianisms') {
        decks.sort((a, b) => Number(b.id === 'deck-paisa') - Number(a.id === 'deck-paisa'));
      }
      const samples = previewCards(decks);
      return samples.length ? [{ ...category, samples }] : [];
    });
