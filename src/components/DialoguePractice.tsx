import React, { useCallback, useState } from 'react';
import {
  useWindowDimensions,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme, useThemedStyles } from '../context/ThemeContext';
import { AppTheme } from '../styles/appTheme';
import { useDeck } from '../hooks/useDeck';
import { appendLearningEvent, createLearningSessionId } from '../storage/learningEvents';
import { createProductionObservation } from '../exercises/production';
import { replyExercise, clarification, checkReply, Dialogue } from '../exercises/dialogues';
import { speakDialogue, stop } from '../services/tts';
import ThemedTextInput from './ThemedTextInput';
import Pressable from './ThemedPressable';

type Outcome = 'first' | 'retry' | 'model';

export default function DialoguePractice({ pack, exit }: { pack: Dialogue; exit: () => void }) {
  const { language, t } = useLanguage();
  const { colors } = useAppTheme();
  const styles = useThemedStyles(makeStyles);
  const [history, setHistory] = useState<{ outcome: Outcome; reply: string }[]>([]);
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState<Outcome>();
  const [repair, setRepair] = useState(false);
  const [transcript, setTranscript] = useState(false);
  const [reply, setReply] = useState('');
  const [empty, setEmpty] = useState(false);
  const [failed, setFailed] = useState(false);
  const { fontScale } = useWindowDimensions();
  const { decks } = useDeck();
  const [sessionId, startSession] = useState(createLearningSessionId);
  const [saveError, setSaveError] = useState(false);
  const [usedTranscript, markTranscript] = useState(false);
  const submitted = React.useRef(false);
  const [startedAt, restartClock] = useState(Date.now);
  const index = history.length;
  const turn = pack.turns[index];
  const followUp = clarification(pack, index);
  useFocusEffect(useCallback(() => () => stop(), []));
  function play(repeat = false, slow = false) {
    setFailed(false);
    const id = repeat ? followUp.id + '4' : pack.id + (index + 1);
    void speakDialogue(id, slow ? 0.76 : undefined).catch(() => {
      markTranscript(true);
      setFailed(true);
      setTranscript(true);
    });
  }
  function check() {
    const result = checkReply(pack, index, draft);
    if (result.status === 'empty') {
      setEmpty(true);
      return;
    }
    Keyboard.dismiss();
    stop();
    // Only the first submitted reply counts. Reveals, empty submissions and retries
    // are not new independent observations. Raw input never enters the event.
    if (!submitted.current) {
      submitted.current = true;
      const deck = decks.find((d) => d.cards.some((card) => card.id === turn.cardId));
      if (deck) {
        const now = Date.now();
        const event = createProductionObservation(replyExercise(pack, index, deck.id), {
          sessionId,
          attempt: 0,
          answer: draft,
          hintsUsed: usedTranscript ? 1 : 0,
          occurredAt: now,
          durationMs: Math.max(0, now - startedAt),
        });
        void appendLearningEvent(event).catch(() => setSaveError(true));
      }
    }
    if (result.status === 'correct') {
      setReply(result.correctAnswer);
      setFeedback(repair ? 'retry' : 'first');
    } else {
      setRepair(true);
    }
  }
  function advance() {
    if (!feedback) return;
    stop();
    submitted.current = false;
    restartClock(Date.now());
    markTranscript(false);
    setHistory([...history, { outcome: feedback, reply }]);
    setEmpty(false);
    setDraft('');
    setTranscript(false);
    setFeedback(undefined);
    setRepair(false);
    setFailed(false);
  }
  return (
    <ScrollView
      key={index + '-' + fontScale}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
    >
      <Text maxFontSizeMultiplier={2.2} accessibilityRole="header" style={styles.title}>
        {pack[language]}
      </Text>
      {saveError && (
        <Text accessibilityRole="alert" style={styles.body}>
          {t('dialogue.saveError')}
        </Text>
      )}
      {!turn ? (
        <>
          <Text maxFontSizeMultiplier={2.2} style={styles.heading}>
            {t('dialogue.summary', {
              count: history.filter((x) => x.outcome === 'first').length,
              total: index,
            })}
          </Text>
          {history.map((result, i) => (
            <View key={i} style={styles.panel}>
              <Text maxFontSizeMultiplier={2.2} style={styles.muted}>
                {t(`dialogue.${result.outcome}`)}
              </Text>
              <Text maxFontSizeMultiplier={2.2} style={styles.body}>
                {pack.turns[i].line}
              </Text>
              <Text maxFontSizeMultiplier={2.2} style={styles.heading}>
                {result.reply}
              </Text>
            </View>
          ))}
          <Action
            label={t('dialogue.again')}
            onPress={() => {
              startSession(createLearningSessionId());
              restartClock(Date.now());
              setHistory([]);
            }}
            primary
          />
          <Action label={t('situations.more')} onPress={exit} />
        </>
      ) : (
        <>
          <Text maxFontSizeMultiplier={2.2} style={styles.muted}>
            {t('situations.step', { step: index + 1, total: pack.turns.length })} ·{' '}
            {t('dialogue.generated')}
          </Text>
          <View style={styles.panel}>
            <Action label={t('dialogue.listen')} onPress={() => play()} primary />
            <View style={styles.row}>
              <Action label={t('dialogue.slow')} onPress={() => play(false, true)} />
              <Action
                label={t(transcript ? 'dialogue.hide' : 'dialogue.read')}
                onPress={() => {
                  markTranscript(true);
                  setTranscript(!transcript);
                }}
              />
            </View>
            {failed && (
              <Text maxFontSizeMultiplier={2.2} accessibilityRole="alert" style={styles.body}>
                {t('dialogue.error')}
              </Text>
            )}
            {(transcript || feedback) && (
              <>
                <Text maxFontSizeMultiplier={2.2} style={styles.heading}>
                  {turn.line}
                </Text>
                <Text maxFontSizeMultiplier={2.2} style={styles.muted}>
                  {turn.translation}
                </Text>
              </>
            )}
          </View>
          <Text maxFontSizeMultiplier={2.2} style={styles.heading}>
            {turn[language]}
          </Text>
          {!feedback ? (
            <>
              {repair && (
                <View style={styles.panel}>
                  <Text maxFontSizeMultiplier={2.2} accessibilityRole="alert" style={styles.body}>
                    {t('dialogue.repair')}
                  </Text>
                  <Text maxFontSizeMultiplier={2.2} style={styles.body}>
                    {followUp.repair}
                  </Text>
                  {language === 'en' && (
                    <Text maxFontSizeMultiplier={2.2} style={styles.muted}>
                      {followUp.repairEn}
                    </Text>
                  )}
                  <Action label={t('dialogue.replay')} onPress={() => play(true)} />
                </View>
              )}
              <ThemedTextInput
                accessibilityLabel={t('dialogue.input')}
                placeholder={t('dialogue.input')}
                placeholderTextColor={colors.textSecondary}
                style={styles.input}
                maxLength={256}
                value={draft}
                onChangeText={(text) => {
                  setDraft(text);
                  setEmpty(false);
                }}
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={check}
              />
              {empty && (
                <Text maxFontSizeMultiplier={2.2} accessibilityRole="alert" style={styles.body}>
                  {t('dialogue.empty')}
                </Text>
              )}
              <Action label={t('dialogue.check')} onPress={check} primary />
              <Action
                label={t('dialogue.show')}
                onPress={() => {
                  Keyboard.dismiss();
                  stop();
                  setFeedback('model');
                  setReply(turn.answers[0]);
                }}
              />
            </>
          ) : (
            <>
              <View accessibilityLiveRegion="polite" style={styles.panel}>
                <Text maxFontSizeMultiplier={2.2} style={styles.muted}>
                  {t(`dialogue.${feedback}`)}
                </Text>
                <Text maxFontSizeMultiplier={2.2} style={styles.heading}>
                  {reply}
                </Text>
              </View>
              <Action
                label={t(index + 1 === pack.turns.length ? 'situations.finish' : 'situations.next')}
                onPress={advance}
                primary
              />
            </>
          )}
          <Action label={t('situations.leave')} onPress={exit} />
        </>
      )}
    </ScrollView>
  );
}
const makeStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    content: {
      width: '100%',
      maxWidth: 660,
      alignSelf: 'center',
      padding: 18,
      gap: 12,
      paddingBottom: 40,
    },
    title: { fontSize: 24, color: colors.textPrimary, fontWeight: '800' },
    heading: { fontSize: 19, color: colors.textPrimary, fontWeight: '700' },
    panel: { padding: 16, gap: 10, backgroundColor: colors.surfaceElevated, borderRadius: 18 },
    body: { color: colors.textPrimary, fontSize: 16 },
    muted: { color: colors.textSecondary, fontSize: 15 },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    input: {
      minHeight: 54,
      borderWidth: 1,
      borderRadius: 12,
      padding: 14,
      color: colors.textPrimary,
      fontSize: 17,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    button: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: 48,
      padding: 12,
      borderRadius: 14,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    label: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
    primary: { backgroundColor: colors.brand, borderColor: colors.brand },
    ink: { color: colors.onBrand },
  });

function Action({
  label,
  onPress,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, primary && styles.primary]}
    >
      <Text maxFontSizeMultiplier={2.2} style={[styles.label, primary && styles.ink]}>
        {label}
      </Text>
    </Pressable>
  );
}
