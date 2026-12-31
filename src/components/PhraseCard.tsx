import React, { useSyncExternalStore } from 'react';
import { Alert, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme, useThemedStyles } from '../context/ThemeContext';
import { useDeck } from '../hooks/useDeck';
import { speakCard } from '../services/tts';
import type { AppTheme } from '../styles/appTheme';
import type { FlashCard } from '../types';
import { splitExampleText, spokenSentence } from '../utils/exampleText';
import { getCardRegister, REGISTER_LABEL_KEYS } from '../utils/register';
import Pressable from './ThemedPressable';
import ThemeIcon from './ThemeIcon';
import { displayFace } from './BarrioHeader';

// A row can disappear during a save when the learner filters the list,
// changes text size, or opens the same card on another screen.
const saving = new Set<string>();
const listeners = new Set<() => void>();

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

function setSaving(key: string, value: boolean) {
  if (value) saving.add(key);
  else saving.delete(key);
  listeners.forEach((notify) => notify());
}

export function FavoriteButton({
  card,
  deckId,
  label,
}: {
  card: FlashCard;
  deckId: string;
  label?: string;
}) {
  const { t } = useLanguage();
  const { toggleFavorite } = useDeck();
  const styles = useThemedStyles(makeStyles);
  const key = JSON.stringify([deckId, card.id]);
  const busy = useSyncExternalStore(
    subscribe,
    () => saving.has(key),
    () => false,
  );
  async function toggle() {
    if (saving.has(key)) return;
    setSaving(key, true);
    try {
      await toggleFavorite(card.id, deckId);
    } catch {
      Alert.alert(t('phrasebook.saveError'));
    } finally {
      setSaving(key, false);
    }
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        label ??
        t(card.favorite ? 'phrases.removeLabel' : 'phrases.saveLabel', { phrase: card.front })
      }
      accessibilityState={{ selected: !!card.favorite, busy, disabled: busy }}
      disabled={busy}
      onPress={toggle}
      style={({ pressed }) => [
        styles.action,
        card.favorite && styles.saved,
        pressed && styles.pressed,
      ]}
    >
      <Text accessible={false} allowFontScaling={false} style={styles.star}>
        {card.favorite ? '★' : '☆'}
      </Text>
    </Pressable>
  );
}

export function ExampleLines({ example }: { example?: string }) {
  const lines = splitExampleText(example);
  const styles = useThemedStyles(makeStyles);
  if (!lines) return null;
  return (
    <View style={styles.example}>
      {!!lines.spanish && (
        <Text accessibilityLanguage="es-CO" style={styles.spanish}>
          {lines.spanish}
        </Text>
      )}
      {!!lines.english && (
        <Text accessibilityLanguage="en-US" style={styles.english}>
          {lines.english}
        </Text>
      )}
    </View>
  );
}

export default function PhraseCard({
  card,
  deckId,
  deckName,
  study,
}: {
  card: FlashCard;
  deckId: string;
  deckName?: string;
  study?: { onPress: () => void; practiceOnly: boolean };
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useAppTheme();
  const { t } = useLanguage();
  const { fontScale, width } = useWindowDimensions();
  const stack = fontScale >= 1.4 || width < 360;
  const register = getCardRegister(card);
  const source = [deckName, register && t(REGISTER_LABEL_KEYS[register])]
    .filter(Boolean)
    .join(' · ');
  const copy = (
    <>
      {!!source && <Text style={styles.source}>{source}</Text>}
      <Text accessibilityLanguage="es-CO" style={styles.front}>
        {card.front}
      </Text>
      <Text accessibilityLanguage="en-US" style={styles.back}>
        {card.back}
      </Text>
      <ExampleLines example={card.example} />
      {study && (
        <Text style={styles.link}>
          {t(study.practiceOnly ? 'study.extraPractice' : 'tabs.study')} ›
        </Text>
      )}
    </>
  );
  return (
    <View style={[styles.card, stack && styles.stacked]}>
      {study ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(
            study.practiceOnly ? 'browse.practiceResult' : 'browse.studyResult',
            {
              front: spokenSentence(card.front),
              back: study.practiceOnly ? spokenSentence(card.back) : card.back,
            },
          )}
          accessibilityHint={[source, ...(card.example?.split('|') ?? [])]
            .map(spokenSentence)
            .filter(Boolean)
            .join(' ')}
          style={({ pressed }) => [styles.copy, stack && styles.natural, pressed && styles.pressed]}
          onPress={study.onPress}
        >
          {copy}
        </Pressable>
      ) : (
        <View style={[styles.copy, stack && styles.natural]}>{copy}</View>
      )}
      <View style={[styles.actions, stack && styles.row]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            study
              ? `${t('common.listen')}: ${card.front}`
              : t('phrases.playLabel', { phrase: card.front })
          }
          style={({ pressed }) => [styles.action, styles.listen, pressed && styles.pressed]}
          onPress={() => void speakCard(card)}
        >
          <ThemeIcon name="audio" size={18} color={colors.audioText} />
        </Pressable>
        <FavoriteButton card={card} deckId={deckId} />
      </View>
    </View>
  );
}

const makeStyles = ({ colors, id }: AppTheme) =>
  StyleSheet.create({
    card: {
      width: '100%',
      maxWidth: 720,
      alignSelf: 'center',
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      flexDirection: 'row',
      marginBottom: 12,
    },
    stacked: { flexDirection: 'column' },
    copy: { flex: 1, minWidth: 0, padding: 16, gap: 4, justifyContent: 'center', borderRadius: 18 },
    natural: { flex: 0 },
    source: { color: colors.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 3 },
    front: {
      color: colors.textPrimary,
      fontSize: 21,
      fontWeight: '800',
      fontFamily: id === 'barrio' ? displayFace : undefined,
    },
    back: { color: colors.textPrimary, fontSize: 16, lineHeight: 22 },
    example: {
      borderLeftWidth: 2,
      borderLeftColor: colors.panelEdge,
      paddingLeft: 11,
      gap: 3,
      marginTop: 8,
    },
    spanish: { color: colors.textPrimary, fontStyle: 'italic', fontSize: 15, lineHeight: 21 },
    english: { color: colors.textSecondary, fontSize: 14, lineHeight: 20 },
    link: { fontSize: 15, fontWeight: '700', color: colors.brand, marginTop: 8 },
    actions: { gap: 10, paddingRight: 14, paddingVertical: 14 },
    row: { flexDirection: 'row', paddingLeft: 14, paddingTop: 0 },
    action: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderColor: colors.panelEdge,
      borderWidth: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.surface,
    },
    saved: { backgroundColor: colors.brandWash, borderColor: colors.brand },
    star: { color: colors.brand, fontSize: 24, lineHeight: 26 },
    listen: { backgroundColor: colors.audioSurface, borderColor: colors.audioSurface },
    pressed: { backgroundColor: colors.surfacePressed },
  });
