import { premiumCategories } from '../../src/billing/previews';
import { canStudyCard, FREE_DECK_IDS } from '../../src/billing/catalog';
import { ALL_DECKS } from '../../src/data/decks';
import { getCategoryForDeck } from '../../src/utils/deckCategories';
import { canSuggestCard } from '../../src/utils/wordOfDay';

it('offers five distinct safe examples for every category containing paid material', () => {
  const expected = new Set(
    ALL_DECKS.filter((d) => !FREE_DECK_IDS.has(d.id)).map(getCategoryForDeck),
  );
  expect(new Set(premiumCategories.map((c) => c.key))).toEqual(expected);
  for (const { samples, key } of premiumCategories) {
    expect(samples).toHaveLength(5);
    expect(new Set(samples.map((s) => s.card.front.toLowerCase())).size).toBe(5);
    for (const { card, deck } of samples) {
      expect(getCategoryForDeck(deck)).toBe(key);
      expect(canSuggestCard(card)).toBe(true);
      expect(canStudyCard(card.id, false)).toBe(false);
    }
  }
});
