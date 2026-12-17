import LibraryScreen from './LibraryScreen';
import { useDeck } from '../hooks/useDeck';
import ThemeIcon from '../components/ThemeIcon';
import { displayFace } from '../components/BarrioHeader';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import React from 'react';
import { ScrollView, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { premiumCategories } from '../billing/previews';
import { useLanguage } from '../context/LanguageContext';
import { useThemedStyles } from '../context/ThemeContext';
import { AppTheme } from '../styles/appTheme';
import Pressable from '../components/ThemedPressable';
import { speakCard } from '../services/tts';
import { getDeckDisplayName, CategoryKey } from '../utils/deckCategories';

export default function PremiumPreviewScreen() {
  const route =
    useRoute<RouteProp<{ PremiumPreview: { category: CategoryKey } }, 'PremiumPreview'>>();
  const navigation = useNavigation<any>();
  const { t, language } = useLanguage();
  const styles = useThemedStyles(makeStyles);
  const { hasFullLibrary } = useDeck();
  if (hasFullLibrary) return <LibraryScreen />;
  const category = premiumCategories.find((c) => c.key === route.params.category);
  return (
    <SafeAreaView style={styles.wrap}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={styles.link}
        >
          <Text style={styles.action}>‹ {t('browse.categories')}</Text>
        </Pressable>
        {category && (
          <>
            <Text accessibilityRole="header" style={styles.title}>
              {category.emoji} {t(category.labelKey)}
            </Text>
            <Text style={styles.note}>
              {t('browse.premium')} · {t('browse.samples', { count: category.samples.length })}
            </Text>
            {category.samples.map(({ card, deck }) => (
              <View key={card.id} style={styles.row}>
                <View style={styles.copy}>
                  <Text style={styles.note}>{getDeckDisplayName(deck, language)}</Text>
                  <Text style={styles.word}>{card.front}</Text>
                  <Text style={styles.meaning}>{card.back}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.listen') + ': ' + card.front}
                  onPress={() => void speakCard(card)}
                  style={styles.audio}
                >
                  <ThemeIcon name="audio" size={22} />
                </Pressable>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              style={styles.link}
              onPress={() => navigation.replace('Library')}
            >
              <Text style={styles.action}>{t('library.link')} ›</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const makeStyles = ({ colors, id }: AppTheme) =>
  StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.bg },
    content: {
      width: '100%',
      maxWidth: 760,
      alignSelf: 'center',
      paddingHorizontal: 18,
      paddingBottom: 24,
      gap: 10,
    },
    title: {
      fontFamily: id === 'barrio' ? displayFace : undefined,
      fontSize: 26,
      fontWeight: '800',
      color: colors.textPrimary,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      padding: 14,
    },
    copy: { flex: 1, gap: 4 },
    word: {
      fontFamily: id === 'barrio' ? displayFace : undefined,
      fontSize: 21,
      fontWeight: '800',
      color: colors.textPrimary,
    },
    meaning: { fontSize: 16, color: colors.textPrimary },
    note: { fontSize: 14, color: colors.textSecondary },
    link: { minHeight: 48, justifyContent: 'center' },
    action: { fontSize: 17, fontWeight: '700', color: colors.brand },
    audio: {
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 24,
      backgroundColor: colors.audioSurface,
    },
  });
