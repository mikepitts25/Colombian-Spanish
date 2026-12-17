import React, { useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import Flashcard from '../components/Flashcard';
import Pressable from '../components/ThemedPressable';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';
import { useDeck } from '../hooks/useDeck';
import { cardMatchesRegion } from '../utils/regions';
import { isNewCard } from '../utils/srs';
import { shuffle } from '../utils/shuffle';
import type { FlashCard } from '../types';

export default function ExtraPracticeScreen() {
  const nav = useNavigation();
  const scroll = useRef<ScrollView>(null);
  const { ready, decks } = useDeck();
  const { params } = useRoute<any>();
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const cards = decks.flatMap((deck) =>
    params?.deckId && deck.id !== params.deckId
      ? []
      : deck.cards.filter((card) => cardMatchesRegion(card, params?.region ?? 'all', deck.name)),
  );
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      {ready && cards.length ? (
        <ScrollView ref={scroll} contentContainerStyle={{ padding: 18, gap: 16, flexGrow: 1 }}>
          <PracticeRound
            cards={cards}
            key={JSON.stringify(cards.map((card) => card.id))}
            onAdvance={() => scroll.current?.scrollTo({ y: 0, animated: false })}
            onEnd={() => nav.goBack()}
          />
        </ScrollView>
      ) : (
        <Text style={{ padding: 20, color: colors.textPrimary }}>
          {t(ready ? 'study.caughtUp.sub' : 'common.loading')}
        </Text>
      )}
    </SafeAreaView>
  );
}

// This queue lives only on the practice screen. Swipes and buttons never submit a grade.
export function PracticeRound({
  cards,
  onAdvance,
  onEnd,
}: {
  cards: FlashCard[];
  onAdvance: () => void;
  onEnd: () => void;
}) {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const [queue, setQueue] = useState(() => [
    ...shuffle(cards.filter(isNewCard)),
    ...shuffle(cards.filter((item) => !isNewCard(item))),
  ]);
  const [turn, setTurn] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = queue[0];

  function advance(again: boolean) {
    const rest = queue.slice(1);
    if (again) rest.splice(Math.min(3, rest.length), 0, card);
    if (!rest.length) {
      rest.push(...shuffle(cards));
      if (rest.length > 1 && rest[0] === card) rest.push(rest.shift()!);
    }
    setRevealed(false);
    setTurn(turn + 1);
    setQueue(rest);
    onAdvance();
  }

  return (
    <>
      <Text style={{ color: colors.textSecondary, fontSize: 16 }}>{t('study.extraHint')}</Text>
      <Flashcard
        key={turn}
        card={card}
        expandForLargeText
        onReveal={() => setRevealed(true)}
        onGrade={(quality) => advance(quality < 3)}
      />
      {revealed && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {[true, false].map((again) => (
            <Pressable
              key={String(again)}
              accessibilityRole="button"
              onPress={() => advance(again)}
              style={{
                flexGrow: 1,
                minHeight: 48,
                padding: 14,
                borderRadius: 14,
                backgroundColor: again ? colors.surface : colors.brand,
              }}
            >
              <Text
                style={{
                  textAlign: 'center',
                  fontWeight: '800',
                  fontSize: 17,
                  color: again ? colors.textPrimary : colors.onBrand,
                }}
              >
                {t(again ? 'grades.again' : 'study.nextCard')}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Pressable accessibilityRole="button" onPress={onEnd} style={{ padding: 14 }}>
        <Text style={{ color: colors.textPrimary, textAlign: 'center', fontWeight: '700' }}>
          {t('study.endPractice')}
        </Text>
      </Pressable>
    </>
  );
}
