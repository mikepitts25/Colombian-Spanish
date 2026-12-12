import { ALL_DECKS } from '../../src/data/decks';
import { availableDialogues, checkReply } from '../../src/exercises/dialogues';
import { accessibleDecks } from '../../src/billing/catalog';
import { dialogueAudio } from '../../src/data/dialogueAudio';
import { cardMatchesRegion } from '../../src/utils/regions';
import { pronunciationAudio } from '../../src/data/audioManifest';
it('ships each conversation line and repair with a recording, validates every authored reply', () => {
  const packs = availableDialogues(ALL_DECKS);
  expect(packs.map((p) => p.id)).toEqual(['driver', 'lunch', 'plan', 'tunja']);
  expect(availableDialogues(accessibleDecks(ALL_DECKS, false))).toHaveLength(3);
  expect(Object.keys(dialogueAudio)).toHaveLength(16);
  for (const pack of packs) {
    expect(dialogueAudio[pack.id + 4]).toBeDefined();
    pack.turns.forEach((turn, i) => {
      expect(dialogueAudio[pack.id + (i + 1)]).toBeDefined();
      turn.answers.forEach((answer) => expect(checkReply(pack, i, answer).status).toBe('correct'));
      expect(checkReply(pack, i, '!!!').status).toBe('empty');
      expect(checkReply(pack, i, 'otra cosa').status).toBe('incorrect');
    });
  }
});
it('resolves twenty explicitly regional Boyacá cards with recordings and no implicit Bogotá membership', () => {
  const cards = ALL_DECKS.find((deck) => deck.id === 'deck-boyacense')!.cards;
  expect(cards).toHaveLength(20);
  for (const card of cards) {
    expect(cardMatchesRegion(card, 'boyacense')).toBe(true);
    expect(cardMatchesRegion(card, 'rolo')).toBe(false);
    expect(pronunciationAudio[card.id]).toBeDefined();
  }
  expect(cardMatchesRegion({ ...cards[0], regions: undefined, tags: ['Tunja'] }, 'boyacense')).toBe(
    true,
  );
});
