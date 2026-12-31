import { translate } from '../i18n/translations';
import type { UiLanguage } from '../storage/prefs';
import type { FlashCard } from '../types';
import { formatIntervalShort, previewInterval } from './srs';

/** Use the scheduler's own preview. The spoken label avoids ambiguous m/d/mo abbreviations. */
export function reviewTiming(card: FlashCard, quality: 1 | 2 | 4 | 5, language: UiLanguage) {
  const days = previewInterval(card, quality);
  const short =
    language === 'es' && days >= 30
      ? days >= 365
        ? '1 año'
        : Math.round(days) + 'd'
      : formatIntervalShort(days);
  const spoken =
    days === 0
      ? translate(language, 'study.reviewMinutes')
      : days < 1
        ? translate(language, 'study.reviewHours', { count: Math.max(1, Math.round(days * 24)) })
        : Math.round(days) === 1
          ? translate(language, 'study.reviewDay')
          : translate(language, 'study.reviewDays', { count: Math.round(days) });
  return { short, spoken };
}
