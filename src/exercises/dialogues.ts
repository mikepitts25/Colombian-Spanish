import packs from './dialoguePacks.json';
import type { Deck } from '../types';
import type { LearningEvent } from '../storage/learningEventSchema';
import { assessProductionAnswer, ProductionExercise } from './production';

export type Dialogue = (typeof packs)[number];
export function availableDialogues(decks: Deck[]) {
  const ids = new Set(
    decks.flatMap((deck) =>
      deck.cards.filter((c) => !c.flagged && c.reviewStatus !== 'needs_native').map((c) => c.id),
    ),
  );
  return packs.filter((pack) => pack.turns.every((turn) => ids.has(turn.cardId)));
}
export function replyExercise(pack: Dialogue, index: number, deckId: string): ProductionExercise {
  const turn = pack.turns[index];
  return {
    schemaVersion: 1,
    id: 'dialogue:' + pack.id + ':' + index,
    contentVersion: 1,
    cardId: turn.cardId,
    deckId,
    kind: 'typed-recall',
    prompt: turn.line,
    acceptedAnswers: turn.answers,
    explanation: turn.translation,
    hints: [turn.translation],
  };
}
export function checkReply(pack: Dialogue, index: number, answer: string) {
  return assessProductionAnswer(replyExercise(pack, index, 'dialogue'), answer, 0);
}

export function recallTurn(event: LearningEvent, available: Dialogue[]) {
  if (event.exercise?.kind !== 'typed-recall' || event.exercise.contentVersion !== 1) return;
  for (const pack of available) {
    const turn = pack.turns.find(
      (t, i) => t.cardId === event.cardId && event.exercise?.id === 'dialogue:' + pack.id + ':' + i,
    );
    if (turn) return turn;
  }
}

// A question about direction or an order no longer fits after the learner says goodbye.
export function clarification(pack: Dialogue, index: number) {
  if ((pack.id === 'driver' || pack.id === 'lunch') && index === 2)
    return packs.find((p) => p.id === 'tunja') ?? pack;
  return pack;
}
