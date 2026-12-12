/* eslint-env node */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { readAudioEntries } = require('./lib/project-data');
const { verifyDialogues } = require('./check-dialogue-audio');

function verifyLibraryExport(root, dir, platform) {
  if (!['ios', 'android'].includes(platform)) throw Error('Specify ios or android');
  const metadata = JSON.parse(fs.readFileSync(path.join(dir, 'metadata.json'), 'utf8'))
    .fileMetadata[platform];
  if (!metadata || !fs.statSync(path.join(dir, metadata.bundle)).size)
    throw Error('Missing ' + platform + ' bundle');
  verifyDialogues(root);
  const hash = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const cards = readAudioEntries(path.join(root, 'src/data/audioManifest.ts'));
  const dialogue = readAudioEntries(path.join(root, 'src/data/dialogueAudio.ts'), 'dialogueAudio');
  const audio = new Set([...cards, ...dialogue].map((entry) => hash(entry.path)));
  const art = new Set(
    ['practice/market.jpg', 'cafe/evening.jpg', 'cafe/morning.jpg'].map((file) =>
      hash(path.join(root, 'assets', file)),
    ),
  );
  const found = new Set();
  for (const entry of metadata.assets) {
    if (!['mp3', 'jpg', 'jpeg'].includes(entry.ext)) continue;
    const digest = hash(path.join(dir, entry.path));
    if (entry.ext === 'mp3' && !audio.has(digest))
      throw Error('Unexpected packaged recording ' + entry.path);
    found.add(digest);
  }
  for (const expected of [...audio, ...art])
    if (!found.has(expected)) throw Error('Missing packaged media ' + expected);
  return {
    platform,
    pronunciations: cards.length,
    conversationLines: dialogue.length,
    distinctAudio: audio.size,
    illustrations: art.size,
  };
}
if (require.main === module) {
  const [platform, dir] = process.argv.slice(2);
  console.log(verifyLibraryExport(path.resolve(__dirname, '..'), dir, platform));
}
module.exports = { verifyLibraryExport };
