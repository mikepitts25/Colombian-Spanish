/* eslint-env node */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { readAudioEntries } = require('./lib/project-data');

function dialogueHashes(root) {
  const packs = JSON.parse(
    fs.readFileSync(path.join(root, 'src/exercises/dialoguePacks.json'), 'utf8'),
  );
  const mappings = readAudioEntries(path.join(root, 'src/data/dialogueAudio.ts'), 'dialogueAudio');
  const hashes = {};
  for (const pack of packs) {
    if (pack.turns.length !== 3) throw Error('Expected three conversation turns for ' + pack.id);
    [...pack.turns.map((turn) => turn.line), pack.repair].forEach((line, i) => {
      const id = pack.id + (i + 1);
      const file = path.join(root, 'assets/audio/dialogue', id + '.mp3');
      if (!line?.trim() || hashes[id] || mappings.find((entry) => entry.id === id)?.path !== file)
        throw Error('Invalid conversation mapping ' + id);
      hashes[id] = crypto
        .createHash('sha256')
        .update(line)
        .update('\0')
        .update(fs.readFileSync(file))
        .digest('hex');
    });
  }
  if (!mappings.length || mappings.length !== Object.keys(hashes).length)
    throw Error('Unexpected conversation clip count');
  return hashes;
}

function verifyDialogues(root) {
  const hashes = dialogueHashes(root);
  const expected = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/editorial/dialogue-recordings.json'), 'utf8'),
  );
  if (!require('node:util').isDeepStrictEqual(hashes, expected))
    throw Error(
      'Conversation transcript or audio changed. Recheck recordings against each changed line before refreshing the hashes.',
    );
  return Object.keys(hashes).length;
}

if (require.main === module) {
  const count = verifyDialogues(path.resolve(__dirname, '..'));
  console.log(
    'Verified ' + count + ' conversation recordings against their transcripts and byte hashes.',
  );
}
module.exports = { dialogueHashes, verifyDialogues };
