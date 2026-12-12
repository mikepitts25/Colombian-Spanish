import DialoguePractice from '../components/DialoguePractice';
import { availableDialogues } from '../exercises/dialogues';
import React, { useCallback, useMemo, useState } from 'react';
import { marketArt, invitationArt } from '../data/practiceArt';
import { Image, useWindowDimensions, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Pressable from '../components/ThemedPressable';
import { useLanguage } from '../context/LanguageContext';
import { useThemedStyles } from '../context/ThemeContext';
import { availableSituations } from '../exercises/situations';
import { useDeck } from '../hooks/useDeck';
import { speakCard, stop } from '../services/tts';
import { AppTheme } from '../styles/appTheme';
import { shuffle } from '../utils/shuffle';
import { getCardRegister, REGISTER_LABEL_KEYS } from '../utils/register';

type Scene = ReturnType<typeof availableSituations>[number];

export default function SituationsScreen() {
  const { fontScale, width } = useWindowDimensions();
  const { ready, decks } = useDeck();
  const scenes = useMemo(() => (ready ? availableSituations(decks) : []), [ready, decks]);
  const [selected, select] = useState('');
  const dialogues = useMemo(() => (ready ? availableDialogues(decks) : []), [ready, decks]);
  const dialogue = dialogues.find((d) => 'listen-' + d.id === selected);
  const scene = scenes.find((s) => s.id === selected);
  const { language, t } = useLanguage();
  const styles = useThemedStyles(makeStyles);
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.page}>
      {dialogue ? (
        <DialoguePractice pack={dialogue} exit={() => select('')} />
      ) : scene ? (
        <Round scene={scene} exit={() => select('')} />
      ) : (
        <ScrollView key={fontScale} contentContainerStyle={styles.content}>
          {!!marketArt && dialogues.length > 0 && fontScale <= 1.4 && (
            <View style={styles.hero}>
              <Image accessible={false} source={marketArt} style={styles.art} />
            </View>
          )}
          <Text maxFontSizeMultiplier={2.2} style={styles.heading}>
            {t('situations.intro')}
          </Text>
          {dialogues.length > 0 && (
            <View style={styles.group}>
              <Text maxFontSizeMultiplier={2.2} style={styles.title} accessibilityRole="header">
                {t('dialogue.title')}
              </Text>
              <Text maxFontSizeMultiplier={2.2} style={styles.body}>
                {t('dialogue.detail')}
              </Text>
              {dialogues.map((d) => (
                <Pressable
                  accessibilityRole="button"
                  key={d.id}
                  style={styles.tile}
                  onPress={() => select('listen-' + d.id)}
                >
                  {!!marketArt && !!invitationArt && fontScale <= 1.4 && width >= 360 && (
                    <View style={styles.thumb}>
                      <Image
                        accessible={false}
                        source={d.id === 'plan' ? invitationArt : marketArt}
                        style={
                          d.id === 'plan'
                            ? styles.art
                            : [
                                styles.strip,
                                { left: d.id === 'driver' ? 0 : d.id === 'lunch' ? -112 : -56 },
                              ]
                        }
                      />
                    </View>
                  )}
                  <Text maxFontSizeMultiplier={2.2} style={[styles.option, styles.name]}>
                    {d[language]}
                  </Text>
                  {fontScale <= 1.4 && (
                    <Text maxFontSizeMultiplier={2.2} accessible={false} style={styles.arrow}>
                      ›
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          )}
          <Text maxFontSizeMultiplier={2.2} style={styles.body}>
            {t('situations.detail')}
          </Text>
          {!scenes.length && (
            <Text maxFontSizeMultiplier={2.2} style={styles.body}>
              {t(ready ? 'phrases.empty' : 'common.loading')}
            </Text>
          )}
          {[false, true].map((regional) => {
            const group = scenes.filter((s) => !!s.regional === regional);
            return (
              group.length > 0 && (
                <View style={styles.group} key={String(regional)}>
                  <Text maxFontSizeMultiplier={2.2} accessibilityRole="header" style={styles.title}>
                    {t(regional ? 'situations.regional' : 'situations.daily')}
                  </Text>
                  {regional && (
                    <Text maxFontSizeMultiplier={2.2} style={styles.body}>
                      {t('situations.shared')}
                    </Text>
                  )}
                  {group.map((s) => (
                    <Pressable
                      accessibilityRole="button"
                      key={s.id}
                      style={styles.tile}
                      onPress={() => select(s.id)}
                    >
                      <Text maxFontSizeMultiplier={2.2} style={styles.option}>
                        {s[language]}
                      </Text>
                      {fontScale <= 1.4 && (
                        <Text maxFontSizeMultiplier={2.2} accessible={false} style={styles.arrow}>
                          ›
                        </Text>
                      )}
                    </Pressable>
                  ))}
                </View>
              )
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Round({ scene, exit }: { scene: Scene; exit: () => void }) {
  const { language, t } = useLanguage();
  const { toggleFavorite } = useDeck();
  const styles = useThemedStyles(makeStyles);
  const { fontScale } = useWindowDimensions();
  const [queue, setQueue] = useState([0, 1, 2]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [picked, pick] = useState<number>();
  const index = queue[answers.length];
  const turn = scene.turns[index];
  const [order, setOrder] = useState(() => shuffle([0, 1, 2]));
  const missed = queue.filter((n, i) => n !== answers[i]);
  const register = turn && getCardRegister(turn.card);
  useFocusEffect(useCallback(() => () => stop(), []));
  function action(label: string, onPress: () => void, primary = false) {
    return (
      <Pressable
        accessibilityRole="button"
        style={[styles.tile, primary && styles.primary]}
        onPress={onPress}
      >
        <Text maxFontSizeMultiplier={2.2} style={[styles.option, primary && styles.ink]}>
          {label}
        </Text>
      </Pressable>
    );
  }
  return (
    <ScrollView key={answers.length + '-' + fontScale} contentContainerStyle={styles.content}>
      <Text maxFontSizeMultiplier={2.2} style={styles.title}>
        {scene[language]}
      </Text>
      {!turn ? (
        <>
          <Text maxFontSizeMultiplier={2.2} accessibilityRole="header" style={styles.heading}>
            {t('situations.result', { score: queue.length - missed.length, total: queue.length })}
          </Text>
          {queue.map((n, i) => (
            <View key={n} style={styles.panel}>
              <Text maxFontSizeMultiplier={2.2} style={styles.body}>
                {t(answers[i] === n ? 'situations.right' : 'situations.review')}
              </Text>
              <Text maxFontSizeMultiplier={2.2} style={styles.option}>
                {scene.turns[n].card.front}
              </Text>
              <Text maxFontSizeMultiplier={2.2} style={styles.body}>
                {scene.turns[n].card.back}
              </Text>
            </View>
          ))}
          {missed.length > 0 &&
            action(
              t('situations.retry'),
              () => {
                setQueue(missed);
                setAnswers([]);
              },
              true,
            )}
          {action(t('situations.more'), exit, !missed.length)}
        </>
      ) : (
        <>
          <View style={styles.track}>
            {queue.map((n, i) => (
              <View key={n} style={[styles.segment, i <= answers.length && styles.primary]} />
            ))}
          </View>
          <Text maxFontSizeMultiplier={2.2} style={styles.body}>
            {t('situations.step', { step: answers.length + 1, total: queue.length })}
          </Text>
          <Text maxFontSizeMultiplier={2.2} accessibilityRole="header" style={styles.heading}>
            {turn[language]}
          </Text>
          {picked === undefined ? (
            order.map((n) => (
              <Pressable
                accessibilityRole="button"
                key={n}
                style={styles.tile}
                onPress={() => pick(n)}
              >
                <Text maxFontSizeMultiplier={2.2} style={styles.option}>
                  {scene.turns[n].card.front}
                </Text>
              </Pressable>
            ))
          ) : (
            <>
              <View style={styles.panel} accessibilityLiveRegion="polite">
                <Text maxFontSizeMultiplier={2.2} style={styles.title}>
                  {t(picked === index ? 'situations.right' : 'situations.correction')}
                </Text>
                {picked !== index && (
                  <Text maxFontSizeMultiplier={2.2} style={styles.body}>
                    {scene.turns[picked].card.front} · {scene.turns[picked].card.back}
                  </Text>
                )}
                <Text maxFontSizeMultiplier={2.2} style={styles.heading}>
                  {turn.card.front}
                </Text>
                <Text maxFontSizeMultiplier={2.2} style={styles.body}>
                  {turn.card.back}
                </Text>
                {register && (
                  <Text maxFontSizeMultiplier={2.2} style={styles.title}>
                    {t(REGISTER_LABEL_KEYS[register])}
                  </Text>
                )}
                {turn.card.example?.split('|').map((line, i) => (
                  <Text maxFontSizeMultiplier={2.2} key={i} style={styles.body}>
                    {line.trim()}
                  </Text>
                ))}
              </View>
              {action(
                t(answers.length + 1 === queue.length ? 'situations.finish' : 'situations.next'),
                () => {
                  stop();
                  setAnswers([...answers, picked]);
                  setOrder(shuffle([0, 1, 2]));
                  pick(undefined);
                },
                true,
              )}
              {action(
                t('phrases.playLabel', { phrase: turn.card.front }),
                () => void speakCard(turn.card),
              )}
              {action(
                t(turn.card.favorite ? 'phrases.removeLabel' : 'phrases.saveLabel', {
                  phrase: turn.card.front,
                }),
                () => void toggleFavorite(turn.card.id, turn.deckId),
              )}
            </>
          )}
          {action(t('situations.leave'), () => {
            stop();
            exit();
          })}
        </>
      )}
    </ScrollView>
  );
}
const makeStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.bg },
    content: {
      width: '100%',
      maxWidth: 680,
      alignSelf: 'center',
      padding: 20,
      gap: 14,
      paddingBottom: 40,
    },
    hero: { width: '100%', aspectRatio: 3, overflow: 'hidden', borderRadius: 18 },
    art: { width: '100%', height: '100%' },
    thumb: { width: 56, height: 56, overflow: 'hidden', borderRadius: 12 },
    strip: { position: 'absolute', width: 168, height: 56 },
    name: { flex: 1 },
    group: { gap: 10, marginTop: 8 },
    heading: { fontSize: 24, fontWeight: '800', color: colors.textPrimary },
    body: { color: colors.textSecondary, fontSize: 16 },
    title: { fontSize: 17, fontWeight: '800', color: colors.audioText },
    option: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, flexShrink: 1 },
    tile: {
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      padding: 16,
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    arrow: { fontSize: 23, color: colors.textSecondary },
    panel: { padding: 16, borderRadius: 18, backgroundColor: colors.surfaceElevated, gap: 8 },
    track: { flexDirection: 'row', gap: 6 },
    segment: { height: 6, flex: 1, borderRadius: 3, backgroundColor: colors.progressTrack },
    primary: { backgroundColor: colors.brand, borderColor: colors.brand },
    ink: { color: colors.onBrand },
  });
