import { dialogueAudio } from '../data/dialogueAudio';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { pronunciationAudio, pronunciationAudioText } from '../data/audioManifest';
import { FlashCard } from '../types';
import { getPrefs } from '../storage/prefs';
import { pronunciationText } from '../utils/pronunciationText';

type PronunciationCard = Pick<FlashCard, 'id' | 'front'>;
export type PlaybackResult = { source: 'generated' | 'device' | 'cancelled'; loop: boolean };
const DEFAULT_LANGUAGE = 'es-CO';
const DEFAULT_PITCH = 1.05;
const DEFAULT_RATE = 0.98;
let currentPlayer: AudioPlayer | null = null;
let activeRequestId = 0;
function releasePlayer(player: AudioPlayer | null) {
  if (!player) return;
  try {
    player.pause();
  } catch {
    /* Cleanup must not block fallback. */
  }
  try {
    player.remove();
  } catch {
    /* A later playback may still continue. */
  }
  if (currentPlayer === player) currentPlayer = null;
}
function interruptPlayback() {
  activeRequestId++;
  Speech.stop();
  releasePlayer(currentPlayer);
}
function validRate(rate: unknown): rate is number {
  return typeof rate === 'number' && Number.isFinite(rate) && rate >= 0.5 && rate <= 1.5;
}
async function playbackRate(override?: number) {
  if (override !== undefined) {
    if (!validRate(override)) throw new Error('Invalid playback rate');
    return override;
  }
  try {
    const prefs = await getPrefs();
    return validRate(prefs.speechRate) ? prefs.speechRate : DEFAULT_RATE;
  } catch {
    return DEFAULT_RATE;
  }
}
function fallback(
  text: string,
  rate: number,
  lang = DEFAULT_LANGUAGE,
  onPlaybackEnd?: (error?: Error) => void,
): PlaybackResult {
  Speech.speak(text, {
    language: lang,
    pitch: DEFAULT_PITCH,
    rate,
    ...(onPlaybackEnd && {
      onDone: () => onPlaybackEnd(),
      onError: onPlaybackEnd,
    }),
  });
  return { source: 'device', loop: false };
}
const cancelled = (): PlaybackResult => ({ source: 'cancelled', loop: false });
export async function speakDialogue(id: string, rate?: number) {
  const source = dialogueAudio[id];
  if (!source) throw new Error('Missing dialogue clip');
  return playPronunciation({ id, front: '' }, { rate, requireBundled: true }, source);
}
export function speakCard(
  card: PronunciationCard,
  options?: Parameters<typeof playPronunciation>[1],
) {
  return playPronunciation(card, options);
}
async function playPronunciation(
  card: PronunciationCard,
  options: {
    rate?: number;
    loop?: boolean;
    requireBundled?: boolean;
    onPlaybackEnd?: (error?: Error) => void;
  } = {},
  recording?: number,
): Promise<PlaybackResult> {
  const { id, front } = card;
  const { rate: override, loop = false, requireBundled = false, onPlaybackEnd } = options;
  if (
    typeof requireBundled !== 'boolean' ||
    typeof loop !== 'boolean' ||
    (override !== undefined && !validRate(override))
  )
    throw new Error('Invalid playback options');
  interruptPlayback();
  const requestId = activeRequestId;
  const rate = await playbackRate(override);
  if (requestId !== activeRequestId) return cancelled();
  let finished = false;
  const finish =
    onPlaybackEnd &&
    ((error?: Error) => {
      if (finished || requestId !== activeRequestId) return;
      finished = true;
      onPlaybackEnd(error);
    });
  const spokenText = pronunciationText(front);
  // Legacy recordings contain literal slash notation. Use them only after they
  // have been regenerated with a matching expanded transcript.
  const source =
    recording ??
    (spokenText === front || pronunciationAudioText[id] === spokenText
      ? pronunciationAudio[id]
      : undefined);
  if (source) {
    try {
      const player = createAudioPlayer(source);
      currentPlayer = player;
      player.shouldCorrectPitch = true;
      player.setPlaybackRate(rate, 'high');
      player.loop = loop;
      await player.seekTo(0);
      if (requestId !== activeRequestId || currentPlayer !== player) return cancelled();
      if (finish && !loop) {
        player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish && currentPlayer === player) {
            releasePlayer(player);
            finish();
          }
        });
      }
      player.play();
      return { source: 'generated', loop };
    } catch {
      if (requestId !== activeRequestId) return cancelled();
      releasePlayer(currentPlayer);
      if (requireBundled) throw new Error('Required bundled audio is unavailable');
      return fallback(spokenText, rate, DEFAULT_LANGUAGE, finish);
    }
  }
  if (requireBundled) throw new Error('Required bundled audio is unavailable');
  return fallback(spokenText, rate, DEFAULT_LANGUAGE, finish);
}
export async function speak(text: string, lang = DEFAULT_LANGUAGE): Promise<PlaybackResult> {
  interruptPlayback();
  const requestId = activeRequestId;
  const rate = await playbackRate();
  if (requestId !== activeRequestId) return cancelled();
  return fallback(lang.startsWith('es') ? pronunciationText(text) : text, rate, lang);
}
export function stop() {
  interruptPlayback();
}
