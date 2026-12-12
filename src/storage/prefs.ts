import { ThemeId, AppearanceMode, normalizeThemeSelection } from '../utils/themePreference';
import AsyncStorage, { StorageAccess, withStorageTransaction } from './durableStorage';
import {
  LearningLevel,
  StudyMinutes,
  LEARNING_LEVELS,
  STUDY_MINUTES,
  isTripDate,
} from '../utils/learningProfile';

const KEY = 'SRS_PREFS_V1';

export type UiLanguage = 'es' | 'en';

export type LearningReason = 'travel' | 'move' | 'love' | 'work' | 'culture' | 'general';
export type HomeRegion = 'all' | 'paisa' | 'rolo' | 'costeno' | 'valluno' | 'llanero' | 'boyacense';

export type Prefs = {
  themeId: ThemeId;
  appearanceMode: AppearanceMode;
  autoSpeak: boolean;
  speechRate: number; // Requested clip/TTS playback rate; perceived tempo varies by backend
  uiLanguage: UiLanguage;
  newCardsPerDay: number; // daily cap on never-studied cards entering the queue
  onboardingDone: boolean;
  learningReason: LearningReason | null;
  homeRegion: HomeRegion | null;
  learningLevel: LearningLevel;
  studyMinutes: StudyMinutes;
  tripDate: string | null;
};

const DEFAULTS: Prefs = {
  themeId: 'classic',
  appearanceMode: 'system',
  autoSpeak: false,
  speechRate: 0.98,
  uiLanguage: 'es',
  newCardsPerDay: 10,
  onboardingDone: false,
  learningReason: null,
  homeRegion: null,
  learningLevel: 'beginner',
  studyMinutes: 5,
  tripDate: null,
};

export const LEARNING_REASONS: LearningReason[] = [
  'travel',
  'move',
  'love',
  'work',
  'culture',
  'general',
];
export const HOME_REGIONS: HomeRegion[] = [
  'all',
  'paisa',
  'rolo',
  'costeno',
  'valluno',
  'llanero',
  'boyacense',
];

function normalizeUiLanguage(value: unknown): UiLanguage {
  return value === 'en' || value === 'es' ? value : DEFAULTS.uiLanguage;
}

export async function getPrefs(access: StorageAccess = AsyncStorage): Promise<Prefs> {
  const raw = await access.getItem(KEY);
  if (!raw) return DEFAULTS;
  try {
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      ...normalizeThemeSelection(parsed),
      learningLevel: LEARNING_LEVELS.includes(parsed.learningLevel as LearningLevel)
        ? parsed.learningLevel!
        : DEFAULTS.learningLevel,
      studyMinutes: STUDY_MINUTES.includes(parsed.studyMinutes as StudyMinutes)
        ? parsed.studyMinutes!
        : DEFAULTS.studyMinutes,
      tripDate: isTripDate(parsed.tripDate) ? parsed.tripDate : null,
      autoSpeak: typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : DEFAULTS.autoSpeak,
      speechRate:
        typeof parsed.speechRate === 'number' &&
        parsed.speechRate >= 0.5 &&
        parsed.speechRate <= 1.5
          ? parsed.speechRate
          : DEFAULTS.speechRate,
      uiLanguage: normalizeUiLanguage(parsed.uiLanguage),
      newCardsPerDay:
        typeof parsed.newCardsPerDay === 'number' &&
        parsed.newCardsPerDay >= 1 &&
        parsed.newCardsPerDay <= 100
          ? Math.floor(parsed.newCardsPerDay)
          : DEFAULTS.newCardsPerDay,
      onboardingDone:
        typeof parsed.onboardingDone === 'boolean'
          ? parsed.onboardingDone
          : DEFAULTS.onboardingDone,
      learningReason: LEARNING_REASONS.includes(parsed.learningReason as LearningReason)
        ? (parsed.learningReason as LearningReason)
        : DEFAULTS.learningReason,
      homeRegion: HOME_REGIONS.includes(parsed.homeRegion as HomeRegion)
        ? (parsed.homeRegion as HomeRegion)
        : DEFAULTS.homeRegion,
    };
  } catch {
    return DEFAULTS;
  }
}

export async function setPrefs(
  patch: Partial<Prefs>,
  access: StorageAccess = AsyncStorage,
): Promise<Prefs> {
  const snapshot = { ...patch };
  if (access === AsyncStorage) return withStorageTransaction((tx) => setPrefs(snapshot, tx));
  const current = await getPrefs(access);
  const next: Prefs = { ...current, ...snapshot };
  await access.setItem(KEY, JSON.stringify(next));
  return next;
}
