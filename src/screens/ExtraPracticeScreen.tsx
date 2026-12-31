import React, { useRef, useState } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import Flashcard from '../components/Flashcard';
import Pressable from '../components/ThemedPressable';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme } from '../context/ThemeContext';
import { useDeck } from '../hooks/useDeck';
import { cardMatchesRegion } from '../utils/regions';
import { indexCards, searchCards } from '../utils/cardSearch';
import { isNewCard } from '../utils/srs';
import { shuffle } from '../utils/shuffle';
import type { FlashCard } from '../types';

export default function ExtraPracticeScreen() {
  const nav = useNavigation();
  const scroll = useRef<ScrollView>(null);
  const { ready, decks } = useDeck();
  const { params } = useRoute<any>();
  const { t, language } = useLanguage();
  const { colors } = useAppTheme();
  const favorites = params?.favorites === true;
  const cards = React.useMemo(() => {
    if (favorites) {
      const saved = indexCards(decks, language, true);
      const subset = params?.query ? searchCards(saved, params.query) : saved;
      return subset.map(({ card }) => card);
    }
    const available = decks.flatMap((deck) =>
      params?.deckId && deck.id !== params.deckId
        ? []
        : deck.cards.filter((card) => cardMatchesRegion(card, params?.region ?? 'all', deck.name)),
    );
    if (params?.cardId && !available.some((card) => card.id === params.cardId)) return [];
    return available;
  }, [decks, favorites, language, params]);
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      {ready && cards.length ? (
        <ScrollView
          ref={scroll}
          contentContainerStyle={{
            padding: 18,
            gap: 16,
            flexGrow: 1,
            width: '100%',
            alignSelf: 'center',
            maxWidth: 720,
          }}
        >
          <PracticeRound
            cards={cards}
            firstCardId={params?.cardId}
            favorites={favorites}
            key={JSON.stringify([favorites, params?.cardId, cards.map((card) => card.id)])}
            onAdvance={() => scroll.current?.scrollTo({ y: 0, animated: false })}
            onEnd={() => nav.goBack()}
          />
        </ScrollView>
      ) : (
        <Text style={{ padding: 20, color: colors.textPrimary }}>
          {t(!ready ? 'common.loading' : favorites ? 'phrasebook.noMatch' : 'study.caughtUp.sub')}
        </Text>
      )}
    </SafeAreaView>
  );
}

// This queue lives only on the practice screen. Swipes and buttons never submit a grade.
export function PracticeRound({
  cards,
  firstCardId,
  favorites = false,
  onAdvance,
  onEnd,
}: {
  cards: FlashCard[];
  firstCardId?: string;
  favorites?: boolean;
  onAdvance: () => void;
  onEnd: () => void;
}) {
  const { t } = useLanguage();
  const { colors } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const [queue, setQueue] = useState(() => {
    const first = cards.find((card) => card.id === firstCardId);
    const rest = first ? cards.filter((card) => card !== first) : cards;
    return [
      ...(first ? [first] : []),
      ...shuffle(rest.filter(isNewCard)),
      ...shuffle(rest.filter((item) => !isNewCard(item))),
    ];
  });
  const [turn, setTurn] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = queue[0];

  function advance(again: boolean) {
    const rest = queue.slice(1);
    if (again) rest.splice(Math.min(3, rest.length), 0, card);
    if (!rest.length && !favorites) {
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
      {favorites && (
        <Text
          key={`round-${fontScale}`}
          accessibilityRole="header"
          style={{ color: colors.textPrimary, fontSize: 21, fontWeight: '800' }}
        >
          {t('phrasebook.title')}
          {card
            ? ' · ' +
              t(queue.length === 1 ? 'study.oneLeft' : 'study.cardsLeft', { count: queue.length })
            : ''}
        </Text>
      )}
      <Text key={`hint-${fontScale}`} style={{ color: colors.textSecondary, fontSize: 16 }}>
        {t(card ? 'study.extraHint' : 'phrasebook.finished')}
      </Text>
      {card ? (
        <Flashcard
          key={turn}
          card={card}
          expandForLargeText
          onReveal={() => setRevealed(true)}
          onGrade={(quality) => advance(quality < 3)}
        />
      ) : (
        <Pressable
          key={`again-${fontScale}`}
          accessibilityRole="button"
          style={{ padding: 16, borderRadius: 16, backgroundColor: colors.brand }}
          onPress={() => {
            setQueue(shuffle(cards));
            onAdvance();
          }}
        >
          <Text
            style={{ color: colors.onBrand, fontWeight: '800', fontSize: 17, textAlign: 'center' }}
          >
            {t('phrasebook.again')}
          </Text>
        </Pressable>
      )}
      {revealed && (
        <View
          key={`actions-${fontScale}`}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}
        >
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
                borderWidth: 1,
                borderColor: again ? colors.border : colors.brand,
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
      <Pressable
        key={`end-${fontScale}`}
        accessibilityRole="button"
        onPress={onEnd}
        style={{ padding: 14 }}
      >
        <Text style={{ color: colors.textPrimary, textAlign: 'center', fontWeight: '700' }}>
          {t('study.endPractice')}
        </Text>
      </Pressable>
    </>
  );
}
