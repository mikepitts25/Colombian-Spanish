import ThemedTextInput from '../components/ThemedTextInput';
import { availableSituations } from '../exercises/situations';
import { getCardRegister, REGISTER_LABEL_KEYS } from '../utils/register';
import { getDeckDisplayName } from '../utils/deckCategories';
import { normalizeSearch } from '../utils/normalizeSearch';
import ThemeIcon from '../components/ThemeIcon';
import Pressable from '../components/ThemedPressable';
import { useAppTheme, useThemedStyles } from '../context/ThemeContext';
import { AppTheme } from '../styles/appTheme';
import React, { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { TranslationKey } from '../i18n/translations';
import { useDeck } from '../hooks/useDeck';
import { useLanguage } from '../context/LanguageContext';
import { speakCard } from '../services/tts';
import { AvailablePhraseTopic, getAvailablePhraseTopics } from '../utils/phraseTopics';
import { radius, spacing } from '../styles/theme';

export default function PhrasesScreen() {
  const styles = useThemedStyles(makeStyles);
  const { ready, decks, toggleFavorite } = useDeck();
  const { colors } = useAppTheme();
  const { t, language } = useLanguage();
  const nav = useNavigation<any>();
  const { fontScale } = useWindowDimensions();

  const topics = useMemo(() => getAvailablePhraseTopics(decks || []), [decks]);

  const [query, setQuery] = React.useState('');
  const search = normalizeSearch(query);
  const rounds = useMemo(() => availableSituations(decks || []), [decks]);
  const matches = useMemo(
    () =>
      !search
        ? []
        : (decks || []).flatMap((deck) => {
            const name = getDeckDisplayName(deck, language);
            return deck.cards
              .filter((card) =>
                normalizeSearch(
                  [card.front, card.back, name, ...(card.tags || [])].join(' '),
                ).includes(search),
              )
              .map((card) => ({ deck, card, name }));
          }),
    [search, decks, language],
  );

  if (!ready) {
    return (
      <SafeAreaView key={fontScale} style={styles.wrap}>
        <Text style={styles.loading}>{t('common.loading')}</Text>
      </SafeAreaView>
    );
  }

  const openFavorites = () => nav.navigate('Phrasebook');

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} key={fontScale} style={styles.wrap}>
      <ThemedTextInput
        accessibilityLabel={t('phrases.find')}
        placeholder={t('phrases.find')}
        placeholderTextColor={colors.textSecondary}
        autoCorrect={false}
        value={query}
        onChangeText={setQuery}
        style={styles.search}
      />
      {search ? (
        <FlatList
          keyboardShouldPersistTaps="handled"
          data={matches}
          keyExtractor={({ deck, card }) => JSON.stringify([deck.id, card.id])}
          ListHeaderComponent={
            <Pressable
              accessibilityRole="button"
              style={styles.backButton}
              onPress={() => setQuery('')}
            >
              <Text style={styles.backText}>{t('phrasebook.clearSearch')}</Text>
            </Pressable>
          }
          ListEmptyComponent={<Text style={styles.empty}>{t('phrases.noMatch')}</Text>}
          renderItem={({ item: { deck, card, name } }) => (
            <View>
              <Text style={styles.source}>{name}</Text>
              <PhraseCard
                expanded={fontScale >= 1.4}
                card={card}
                playLabel={t('phrases.playLabel', { phrase: card.front })}
                saveLabel={t('phrases.saveLabel', { phrase: card.front })}
                removeLabel={t('phrases.removeLabel', { phrase: card.front })}
                onPlay={() => void speakCard(card)}
                onToggleFavorite={() => toggleFavorite(card.id, deck.id)}
              />
            </View>
          )}
        />
      ) : (
        <FlatList
          ListHeaderComponent={
            <>
              <View style={styles.header}>
                <View style={styles.headerCopy}>
                  <Text style={styles.sub}>{t('phrases.sub')}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('phrases.openFavorites')}
                  style={styles.favoritesButton}
                  onPress={openFavorites}
                >
                  <Text allowFontScaling={false} style={styles.favoritesIcon}>
                    ★
                  </Text>
                </Pressable>
              </View>
              {rounds.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('situations.title')}
                  style={styles.practice}
                  onPress={() => nav.navigate('Situations')}
                >
                  <Text style={styles.practiceText}>{t('situations.title')} ›</Text>
                </Pressable>
              )}
            </>
          }
          keyboardShouldPersistTaps="handled"
          data={topics}
          keyExtractor={(topic) => topic.id}
          contentContainerStyle={styles.topicList}
          renderItem={({ item: topic }) => (
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.topicCard, pressed && styles.topicCardPressed]}
              onPress={() => nav.navigate('PhraseTopic', { topicId: topic.id })}
            >
              <View style={styles.topicEmojiWrap}>
                <Text allowFontScaling={false} style={styles.topicEmoji}>
                  {topic.emoji}
                </Text>
              </View>
              <View style={styles.topicCopy}>
                <Text style={styles.topicTitle}>{t(topic.titleKey as TranslationKey)}</Text>
                <Text style={styles.topicSub}>{t(topic.descriptionKey as TranslationKey)}</Text>
                <Text style={styles.topicCount}>
                  {t('phrases.cardCount', { count: topic.cards.length })}
                </Text>
              </View>
              <Text allowFontScaling={false} style={styles.chevron}>
                ›
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <View>
              <Text style={styles.empty}>{t('phrases.empty')}</Text>
              <Pressable
                accessibilityRole="button"
                style={styles.backButton}
                onPress={() => nav.navigate('Root', { screen: 'Study' }, { pop: true })}
              >
                <Text style={styles.backText}>{t('phrases.openStudy')}</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

export function PhraseTopicScreen({ route }: { route: { params?: { topicId?: string } } }) {
  const styles = useThemedStyles(makeStyles);
  const { ready, decks, toggleFavorite } = useDeck();
  const { t } = useLanguage();
  const nav = useNavigation<any>();
  const { fontScale } = useWindowDimensions();
  const expanded = fontScale >= 1.4;
  const topics = useMemo(() => getAvailablePhraseTopics(decks || []), [decks]);
  const selectedTopic = ready
    ? topics.find((topic) => topic.id === route.params?.topicId)
    : undefined;
  const openFavorites = () => nav.navigate('Phrasebook');

  return (
    <SafeAreaView key={fontScale} style={styles.wrap}>
      <View style={styles.topicHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('phrases.back')}
          style={styles.backButton}
          onPress={() => nav.goBack()}
        >
          <Text style={styles.backText}>← {t('phrases.back')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('phrases.openFavorites')}
          style={styles.favoritesButton}
          onPress={openFavorites}
        >
          <Text allowFontScaling={false} style={styles.favoritesIcon}>
            ★
          </Text>
        </Pressable>
      </View>

      {selectedTopic ? (
        <FlatList
          data={selectedTopic.cards}
          keyExtractor={(card) => card.id}
          contentContainerStyle={styles.cardsContent}
          ListHeaderComponent={
            <TopicHeader
              expanded={expanded}
              topic={selectedTopic}
              title={t(selectedTopic.titleKey as TranslationKey)}
              description={t(selectedTopic.descriptionKey as TranslationKey)}
              countLabel={t('phrases.cardCount', { count: selectedTopic.cards.length })}
              studyLabel={t(selectedTopic.studyKey as TranslationKey)}
              onStudy={() =>
                nav.navigate(
                  'Root',
                  {
                    screen: 'Study',
                    params: { autoStartDeckId: selectedTopic.deck.id },
                  },
                  { pop: true },
                )
              }
            />
          }
          renderItem={({ item: card }) => (
            <PhraseCard
              expanded={expanded}
              card={card}
              playLabel={t('phrases.playLabel', { phrase: card.front })}
              saveLabel={t('phrases.saveLabel', { phrase: card.front })}
              removeLabel={t('phrases.removeLabel', { phrase: card.front })}
              onPlay={() => void speakCard(card)}
              onToggleFavorite={() => toggleFavorite(card.id, selectedTopic.deck.id)}
            />
          )}
        />
      ) : (
        <Text style={styles.empty}>{t(ready ? 'phrases.empty' : 'common.loading')}</Text>
      )}
    </SafeAreaView>
  );
}

function TopicHeader({
  expanded,
  topic,
  title,
  description,
  countLabel,
  studyLabel,
  onStudy,
}: {
  expanded: boolean;
  topic: AvailablePhraseTopic;
  title: string;
  description: string;
  countLabel: string;
  studyLabel: string;
  onStudy: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.selectedIntro}>
      <View style={styles.selectedTitleRow}>
        <Text allowFontScaling={false} style={styles.selectedEmoji}>
          {topic.emoji}
        </Text>
        <View style={styles.selectedCopy}>
          <Text style={styles.selectedTitle}>{title}</Text>
          <Text style={styles.selectedSub}>{description}</Text>
        </View>
      </View>
      <View style={[styles.topicActionRow, expanded && styles.stacked]}>
        <Text style={styles.selectedCount}>{countLabel}</Text>
        <Pressable accessibilityRole="button" style={styles.studyButton} onPress={onStudy}>
          <Text style={styles.studyButtonText}>{studyLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function PhraseCard({
  expanded,
  card,
  playLabel,
  saveLabel,
  removeLabel,
  onPlay,
  onToggleFavorite,
}: {
  expanded: boolean;
  card: AvailablePhraseTopic['cards'][number];
  playLabel: string;
  saveLabel: string;
  removeLabel: string;
  onPlay: () => void;
  onToggleFavorite: () => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const theme = useAppTheme();
  const { t } = useLanguage();
  const register = getCardRegister(card);
  return (
    <View style={[styles.phraseCard, expanded && styles.stacked]}>
      <View style={[styles.phraseCopy, expanded && styles.unflexed]}>
        {register && <Text style={styles.source}>{t(REGISTER_LABEL_KEYS[register])}</Text>}
        <Text style={styles.phraseFront}>{card.front}</Text>
        <Text style={styles.phraseBack}>{card.back}</Text>
        {card.example ? <Text style={styles.example}>“{card.example}”</Text> : null}
      </View>
      <View style={[styles.phraseActions, expanded && styles.horizontalActions]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={playLabel}
          style={styles.actionButton}
          onPress={onPlay}
        >
          {theme.id === 'classic' ? (
            <Text allowFontScaling={false} style={styles.actionText}>
              🔊
            </Text>
          ) : (
            <ThemeIcon name="audio" size={18} color={theme.colors.textPrimary} />
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={card.favorite ? removeLabel : saveLabel}
          accessibilityState={{ selected: !!card.favorite }}
          style={[styles.actionButton, card.favorite && styles.favoriteActive]}
          onPress={onToggleFavorite}
        >
          <Text allowFontScaling={false} style={styles.actionText}>
            {card.favorite ? '★' : '☆'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const makeStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.bg, padding: spacing(2) },
    search: {
      minHeight: 48,
      padding: 12,
      borderWidth: 1,
      borderRadius: 14,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      color: colors.textPrimary,
      marginBottom: 12,
    },
    practice: { backgroundColor: colors.brand, borderRadius: 14, padding: 15, minHeight: 50 },
    practiceText: { fontSize: 17, fontWeight: '800', color: colors.onBrand, textAlign: 'center' },
    source: { color: colors.textSecondary, fontWeight: '700', marginBottom: 6 },
    loading: { color: colors.textPrimary, fontSize: 16 },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing(1.5),
      marginBottom: spacing(2),
    },
    headerCopy: { flex: 1 },
    sub: { color: colors.textSecondary, fontSize: 15, lineHeight: 21, marginTop: 4 },
    favoritesButton: {
      alignItems: 'center',
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.borderBrand,
      borderRadius: radius.md,
      borderWidth: 1,
      minHeight: 48,
      justifyContent: 'center',
      minWidth: 48,
    },
    favoritesIcon: { color: colors.brand, fontSize: 22 },
    topicList: { gap: spacing(1), paddingBottom: spacing(3) },
    topicCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radius.lg,
      borderWidth: 1,
      flexDirection: 'row',
      gap: spacing(1.5),
      padding: spacing(1.5),
    },
    topicCardPressed: { backgroundColor: colors.surfacePressed },
    topicEmojiWrap: {
      alignItems: 'center',
      backgroundColor: colors.brandMuted,
      borderRadius: radius.md,
      height: 48,
      justifyContent: 'center',
      width: 48,
    },
    topicEmoji: { fontSize: 23 },
    topicCopy: { flex: 1 },
    topicTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '800' },
    topicSub: { color: colors.textSecondary, fontSize: 13, lineHeight: 18, marginTop: 2 },
    topicCount: { color: colors.textTertiary, fontSize: 12, fontWeight: '700', marginTop: 5 },
    chevron: { color: colors.brand, fontSize: 28, fontWeight: '500' },
    empty: { color: colors.textSecondary, fontSize: 15, marginTop: spacing(2) },
    topicHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: spacing(1.5),
    },
    backButton: {
      paddingVertical: spacing(0.5),
      minHeight: 48,
      flexShrink: 1,
      justifyContent: 'center',
    },
    backText: { color: colors.brand, fontSize: 14, fontWeight: '800' },
    cardsContent: { paddingBottom: spacing(3) },
    selectedIntro: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radius.lg,
      borderWidth: 1,
      marginBottom: spacing(1.5),
      padding: spacing(1.5),
    },
    selectedTitleRow: { alignItems: 'center', flexDirection: 'row', gap: spacing(1.25) },
    selectedEmoji: { fontSize: 30 },
    selectedCopy: { flex: 1 },
    selectedTitle: { color: colors.textPrimary, fontSize: 21, fontWeight: '900' },
    selectedSub: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 3 },
    topicActionRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: spacing(1.5),
    },
    selectedCount: { color: colors.textTertiary, fontSize: 13, fontWeight: '700' },
    studyButton: {
      backgroundColor: colors.brand,
      borderRadius: radius.md,
      minHeight: 48,
      justifyContent: 'center',
      flexShrink: 1,
      paddingHorizontal: spacing(1.25),
      paddingVertical: spacing(1),
    },
    studyButtonText: { color: colors.textInverse, fontSize: 13, fontWeight: '900' },
    phraseCard: {
      backgroundColor: colors.surfaceElevated,
      borderColor: colors.border,
      borderRadius: radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      gap: spacing(1),
      marginBottom: spacing(1),
      padding: spacing(1.25),
    },
    phraseCopy: { flex: 1 },
    phraseFront: { color: colors.textPrimary, fontSize: 16, fontWeight: '800' },
    phraseBack: { color: colors.textSecondary, fontSize: 14, marginTop: 3 },
    example: {
      color: colors.textSecondary,
      fontSize: 12,
      fontStyle: 'italic',
      lineHeight: 18,
      marginTop: 7,
    },
    stacked: { flexDirection: 'column', alignItems: 'stretch', gap: spacing(1) },
    unflexed: { flex: 0 },
    horizontalActions: { flexDirection: 'row', flexWrap: 'wrap' },
    phraseActions: { gap: spacing(0.75) },
    actionButton: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radius.base,
      borderWidth: 1,
      minHeight: 48,
      justifyContent: 'center',
      minWidth: 48,
    },
    favoriteActive: { borderColor: colors.brand },
    actionText: { color: colors.textPrimary, fontSize: 18 },
  });
