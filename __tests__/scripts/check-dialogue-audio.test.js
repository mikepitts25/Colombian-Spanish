/* eslint-env node */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { verifyDialogues } = require('../../scripts/check-dialogue-audio');
const source = path.resolve(__dirname, '../..');
test('binds dialogue text, actual audio bytes and the runtime mapping to each other', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dialogue-check-'));
  try {
    for (const name of [
      'src/exercises/dialoguePacks.json',
      'src/data/dialogueAudio.ts',
      'assets/audio/dialogue',
      'docs/editorial/dialogue-recordings.json',
    ]) {
      const dest = path.join(root, name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.cpSync(path.join(source, name), dest, { recursive: true });
    }
    expect(verifyDialogues(root)).toBe(16);
    const packs = path.join(root, 'src/exercises/dialoguePacks.json');
    const original = fs.readFileSync(packs, 'utf8');
    const changed = JSON.parse(original);
    changed[0].repair = 'Una frase diferente.';
    fs.writeFileSync(packs, JSON.stringify(changed));
    expect(() => verifyDialogues(root)).toThrow(/transcript or audio changed/);
    fs.writeFileSync(packs, original);
    fs.appendFileSync(path.join(root, 'assets/audio/dialogue/tunja3.mp3'), 'modified');
    expect(() => verifyDialogues(root)).toThrow(/transcript or audio changed/);
    const map = path.join(root, 'src/data/dialogueAudio.ts');
    fs.writeFileSync(map, fs.readFileSync(map, 'utf8').replace('driver1.mp3', 'driver2.mp3'));
    expect(() => verifyDialogues(root)).toThrow(/Invalid conversation mapping/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
