import PhraseCard from '../components/PhraseCard';
import { indexCards, searchCards } from '../utils/cardSearch';
import Pressable from '../components/ThemedPressable';
import ThemedTextInput from '../components/ThemedTextInput';
import { useAppTheme, useThemedStyles } from '../context/ThemeContext';
import { AppTheme } from '../styles/appTheme';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, FlatList, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { spacing } from '../styles/theme';
import { useDeck } from '../hooks/useDeck';
import { useLanguage } from '../context/LanguageContext';

export default function PhrasebookScreen() {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useAppTheme();
  const { ready, decks } = useDeck();
  const nav = useNavigation<any>();
  const { t, language } = useLanguage();
  const [q, setQ] = useState('');
  const { fontScale } = useWindowDimensions();
  const saved = useMemo(() => indexCards(decks || [], language, true), [decks, language]);
  const query = q.trim();
  const items = useMemo(() => (query ? searchCards(saved, query) : saved), [saved, query]);
  const hasSaved = saved.length > 0;

  if (!ready)
    return (
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.wrap}>
        <Text style={styles.h1}>{t('common.loading')}</Text>
      </SafeAreaView>
    );

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.wrap}>
      <FlatList
        key={fontScale}
        keyboardDismissMode="on-drag"
        style={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <>
            {hasSaved && (
              <>
                <Text style={styles.sub}>{t('phrasebook.sub')}</Text>
                <ThemedTextInput
                  value={q}
                  onChangeText={setQ}
                  placeholder={t('phrasebook.searchPlaceholder')}
                  accessibilityLabel={t('phrasebook.searchPlaceholder')}
                  placeholderTextColor={colors.textSecondary}
                  style={styles.search}
                  autoCapitalize="none"
                  autoCorrect={false}
                  clearButtonMode="while-editing"
                />
                {items.length > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    style={styles.practice}
                    onPress={() => nav.navigate('ExtraPractice', { favorites: true, query })}
                  >
                    <Text style={styles.practiceText}>
                      {t(
                        items.length === 1 ? 'phrasebook.practiceOne' : 'phrasebook.practiceMany',
                        { count: items.length },
                      )}
                    </Text>
                  </Pressable>
                )}
              </>
            )}
          </>
        }
        data={items}
        keyExtractor={(x) => JSON.stringify([x.deckId, x.card.id])}
        contentContainerStyle={{ paddingBottom: spacing(3) }}
        renderItem={({ item }) => (
          <PhraseCard card={item.card} deckId={item.deckId} deckName={item.deckName} />
        )}
        ListEmptyComponent={
          <View style={{ marginTop: spacing(2) }}>
            <Text style={styles.empty}>
              {t(hasSaved ? 'phrasebook.noMatch' : 'phrasebook.empty')}
            </Text>
            {!hasSaved && <Text style={styles.sub}>{t('phrasebook.emptySub')}</Text>}
            <Pressable
              accessibilityRole="button"
              style={styles.emptyAction}
              onPress={
                hasSaved ? () => setQ('') : () => nav.navigate('Phrases', undefined, { pop: true })
              }
            >
              <Text style={styles.actionText}>
                {t(hasSaved ? 'phrasebook.clearSearch' : 'phrasebook.browse')}
              </Text>
            </Pressable>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const makeStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.bg, padding: spacing(2) },
    list: { width: '100%', maxWidth: 720, alignSelf: 'center' },
    h1: { color: colors.textPrimary, fontSize: 22, fontWeight: '900', marginBottom: 4 },
    sub: { color: colors.textSecondary, fontSize: 16, lineHeight: 22, marginBottom: spacing(1.5) },
    search: {
      minHeight: 48,
      fontSize: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: spacing(1.25),
      color: colors.textPrimary,
      marginBottom: spacing(1.5),
    },
    practice: {
      backgroundColor: colors.brand,
      borderRadius: 16,
      minHeight: 50,
      padding: 14,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 18,
    },
    practiceText: { color: colors.onBrand, fontSize: 16, fontWeight: '700', textAlign: 'center' },
    actionText: { color: colors.textPrimary, fontWeight: '900' },
    empty: { color: colors.textPrimary, fontWeight: '900', fontSize: 16 },
    emptyAction: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  });
