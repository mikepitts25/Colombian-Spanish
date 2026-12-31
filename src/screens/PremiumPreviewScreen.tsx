import LibraryScreen from './LibraryScreen';
import { useDeck } from '../hooks/useDeck';
import ThemeIcon, { TopicIcon } from '../components/ThemeIcon';
import { displayFace } from '../components/BarrioHeader';
import { ExampleLines } from '../components/PhraseCard';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import React from 'react';
import { ScrollView, Text, View, StyleSheet, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { premiumCategories } from '../billing/previews';
import { useLanguage } from '../context/LanguageContext';
import { useAppTheme, useThemedStyles } from '../context/ThemeContext';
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
  const { colors } = useAppTheme();
  const { fontScale, width } = useWindowDimensions();
  const [examples, setExamples] = React.useState<boolean>();
  const showExamples = examples ?? width >= 700;
  const { hasFullLibrary } = useDeck();
  if (hasFullLibrary) return <LibraryScreen />;
  const category = premiumCategories.find((c) => c.key === route.params.category);
  return (
    <SafeAreaView style={styles.wrap}>
      <ScrollView key={fontScale} contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.goBack()}
          style={styles.link}
        >
          <Text style={styles.action}>‹ {t('browse.categories')}</Text>
        </Pressable>
        {category && (
          <>
            <View style={styles.topicTitle}>
              <TopicIcon category={category} size={26} color={colors.brand} />
              <Text accessibilityRole="header" style={styles.title}>
                {t(category.labelKey)}
              </Text>
            </View>
            <View style={styles.previewOptions}>
              <Text style={styles.note}>
                {t('browse.premium')} · {t('browse.samples', { count: category.samples.length })}
              </Text>
              {category.samples.some(({ card }) => card.example) && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showExamples }}
                  style={styles.link}
                  onPress={() => setExamples(!showExamples)}
                >
                  <Text style={styles.action}>
                    {t(showExamples ? 'browse.hideExamples' : 'browse.showExamples')}
                  </Text>
                </Pressable>
              )}
            </View>
            {category.samples.map(({ card, deck }) => (
              <View key={card.id} style={[styles.row, fontScale >= 1.4 && styles.stacked]}>
                <View style={[styles.copy, fontScale >= 1.4 && styles.natural]}>
                  <Text style={styles.note}>{getDeckDisplayName(deck, language)}</Text>
                  <Text accessibilityLanguage="es-CO" style={styles.word}>
                    {card.front}
                  </Text>
                  <Text accessibilityLanguage="en-US" style={styles.meaning}>
                    {card.back}
                  </Text>
                  {showExamples && <ExampleLines example={card.example} />}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.listen') + ': ' + card.front}
                  onPress={() => void speakCard(card)}
                  style={styles.audio}
                >
                  <ThemeIcon name="audio" size={22} color={colors.audioText} />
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
    topicTitle: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    previewOptions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      columnGap: 12,
    },
    title: {
      flexShrink: 1,
      fontFamily: id === 'barrio' ? displayFace : undefined,
      fontSize: 26,
      fontWeight: '800',
      color: colors.textPrimary,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      padding: 14,
    },
    copy: { flex: 1, gap: 4 },
    natural: { flex: 0 },
    stacked: { flexDirection: 'column', alignItems: 'flex-start' },
    word: {
      fontFamily: id === 'barrio' ? displayFace : undefined,
      fontSize: 21,
      fontWeight: '800',
      color: colors.textPrimary,
    },
    meaning: { fontSize: 16, color: colors.textPrimary },
    note: { fontSize: 14, color: colors.textSecondary },
    link: { minHeight: 48, maxWidth: '100%', justifyContent: 'center' },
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
