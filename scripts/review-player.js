/* eslint-env node */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { buildReviewInventory } = require('./export-content-review');
const { loadDataModule } = require('./lib/project-data');
const candidate = require('../docs/editorial/christmas-c0-candidate.json');

const root = path.resolve(__dirname, '..');
const { cards } = buildReviewInventory(root);
const { situations } = loadDataModule(path.join(root, 'src/exercises/situations.ts'));
const allItems = cards.map((c) => ({
  id: c.cardId,
  deckId: c.deckId,
  name: c.deckName,
  teachingFingerprint: c.editorial.fingerprint,
  audio: c.audio,
}));
const scope = process.argv[2] || 'starter';
if (!['starter', 'boyaca', 'dialogue', 'all'].includes(scope))
  throw Error('Use starter, boyaca, dialogue or all');
const inventory =
  scope === 'starter'
    ? candidate.proposedOffer.freeDecks
    : allItems
        .filter((c) => scope === 'all' || (scope === 'boyaca' && c.deckId === 'deck-boyacense'))
        .map((c) => ({ id: c.deckId, name: c.name, cards: [c] }));
const items = inventory.flatMap((deck) =>
  deck.cards.map((entry) => {
    const card = cards.find((c) => c.cardId === entry.id && c.deckId === deck.id);
    if (
      !card ||
      card.editorial.fingerprint !== entry.teachingFingerprint ||
      entry.audio.path !== card.audio.path
    )
      throw Error('Stale candidate ' + entry.id);
    const bytes = fs.readFileSync(path.join(root, entry.audio.path));
    const hash = crypto.createHash('sha256').update(bytes).digest('hex');
    if (scope === 'starter' && hash !== entry.audio.sha256) throw Error('Stale clip ' + entry.id);
    const cues = situations
      .filter((s) => s.cues.some(([id]) => id === entry.id))
      .map((s) => [s.en, s.es, ...s.cues.find(([id]) => id === entry.id).slice(1)].join(' · '));
    return {
      id: entry.id,
      deck: deck.name,
      context: [card.regions.join(', '), card.register, card.reviewStatus]
        .filter(Boolean)
        .join(' · '),
      text: card.spanish,
      meaning: card.english,
      example: card.example,
      cues,
      fingerprint: entry.teachingFingerprint,
      hash,
      audio: bytes.toString('base64'),
    };
  }),
);
if (scope === 'dialogue' || scope === 'all') {
  require('./check-dialogue-audio').verifyDialogues(root);
  const packs = require('../src/exercises/dialoguePacks.json');
  for (const pack of packs) {
    const lines = [
      ...pack.turns,
      {
        line: pack.repair,
        translation: pack.repairEn,
        en: 'Repair after unmatched reply',
        es: 'Aclaración',
        answers: [],
      },
    ];
    lines.forEach((line, i) => {
      const id = pack.id + (i + 1);
      const bytes = fs.readFileSync(path.join(root, 'assets/audio/dialogue', id + '.mp3'));
      items.push({
        id,
        deck: pack.en + ' · ' + pack.es,
        context: i === 3 ? 'Clarification' : 'Turn ' + (i + 1) + ' · ' + line.cardId,
        text: line.line,
        meaning: line.translation,
        example: line.en + ' · ' + line.es,
        cues: line.answers,
        fingerprint: crypto
          .createHash('sha256')
          .update(JSON.stringify([pack.en, pack.es, line]))
          .digest('hex'),
        hash: crypto.createHash('sha256').update(bytes).digest('hex'),
        audio: bytes.toString('base64'),
      });
    });
  }
}
const priority = ['0010', '0024', '0025', '1148'];
items.sort((a, b) => (priority.indexOf(b.id) >= 0 ? 1 : 0) - (priority.indexOf(a.id) >= 0 ? 1 : 0));
const template = fs.readFileSync(path.join(__dirname, 'review-player.html'), 'utf8');
const out = path.resolve(root, 'docs/editorial/' + scope + '-listening-review.html');
fs.writeFileSync(
  out,
  template
    .replaceAll('Starter review', scope + ' review')
    .replace('starter-review.json', scope + '-review.json')
    .replace('/* INVENTORY */', () => JSON.stringify(items).replace(/</g, '\\u003c')),
);
console.log('Verified and embedded ' + items.length + ' ' + scope + ' clips in ' + out);
