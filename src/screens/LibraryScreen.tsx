import { previewCards } from '../billing/previews';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Pressable from '../components/ThemedPressable';
import { useThemedStyles } from '../context/ThemeContext';
import { ExampleLines } from '../components/PhraseCard';
import { TopicIcon } from '../components/ThemeIcon';
import { useLanguage } from '../context/LanguageContext';
import { usePurchases } from '../context/PurchaseContext';
import { useDeck } from '../hooks/useDeck';
import { ALL_DECKS } from '../data/decks';
import { FREE_DECK_IDS, isFreeOnlyRelease } from '../billing/catalog';
import { AppTheme } from '../styles/appTheme';
import { canSuggestCard } from '../utils/wordOfDay';
import { CATEGORY_DISPLAY, getDecksForCategory, getDeckDisplayName } from '../utils/deckCategories';

export default function LibraryScreen() {
  const styles = useThemedStyles(makeStyles);
  const nav = useNavigation<any>();
  const { t, language } = useLanguage();
  const { fontScale } = useWindowDimensions();
  const billing = usePurchases();
  const { ready, hasFullLibrary, legacyLibrary, decks } = useDeck();
  const [selection, setSelection] = useState<{ id: string | null }>({ id: null });
  const sampleId = selection.id;
  const [expanded, setExpanded] = useState(false);
  const free = ALL_DECKS.filter((deck) => FREE_DECK_IDS.has(deck.id));
  const paid = isFreeOnlyRelease ? [] : ALL_DECKS.filter((deck) => !FREE_DECK_IDS.has(deck.id));
  const sampleFor = (deck: (typeof ALL_DECKS)[number]) => deck.cards.find(canSuggestCard);
  const featured =
    paid.find((deck) => deck.id === sampleId) ??
    paid.find((deck) => deck.id === 'deck-social-phrases') ??
    paid[0];
  const [sampleIndex, setSampleIndex] = useState(0);
  const samples = featured ? previewCards([featured]) : [];
  const featuredCard = samples[sampleIndex]?.card;
  const previewable = isFreeOnlyRelease
    ? free
    : expanded
      ? paid
      : paid.filter((deck) =>
          ['deck-social-phrases', 'deck-paisa', 'deck-colombian-food', 'deck-boyacense'].includes(
            deck.id,
          ),
        );
  const top = React.useRef<ScrollView>(null);
  const blocked = billing.busy || !ready;
  function button(label: string, action: () => void, disabled = false, primary = false) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, busy: billing.busy }}
        disabled={disabled}
        onPress={action}
        style={[styles.button, primary && styles.primary, disabled && styles.disabled]}
      >
        <Text style={primary ? styles.primaryText : styles.buttonText}>{label}</Text>
      </Pressable>
    );
  }
  const storeControls = (
    <>
      {billing.message && (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.body}>
          {t(`library.status.${billing.message}`)}
        </Text>
      )}
      {billing.busy && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {t('library.working')}
        </Text>
      )}
      {button(
        t('library.restore'),
        () => {
          void billing.restore();
        },
        blocked || !billing.available,
      )}
      {button(
        t('library.retry'),
        () => {
          void billing.refresh();
        },
        blocked || billing.refreshing || !billing.available,
      )}
      <Text style={styles.note}>{t('library.restoreNote')}</Text>
    </>
  );
  const freeSummary = (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>
        {t('library.freeTitle')}
      </Text>
      <Text style={styles.body}>
        {t('library.freeCount', {
          decks: free.length,
          cards: free.reduce((n, deck) => n + deck.cards.length, 0),
        })}
      </Text>
      <Text style={styles.body}>{t('library.freeTools')}</Text>
      {expanded &&
        free.map((deck) => (
          <Text key={deck.id} style={styles.body}>
            {getDeckDisplayName(deck, language)}
          </Text>
        ))}
    </View>
  );
  function preview(id: string) {
    setSampleIndex(0);
    setSelection({ id: isFreeOnlyRelease && sampleId === id ? null : id });
  }
  React.useEffect(() => {
    if (!isFreeOnlyRelease && selection.id) top.current?.scrollTo({ y: 0, animated: false });
  }, [selection]);
  // Once access is verified, use the actual study library, including saved edits.
  // Switching scroll views also resets a scrolled paywall on purchase or restore.
  if (hasFullLibrary && !isFreeOnlyRelease) {
    const available = decks.filter((deck) => deck.cards.length > 0);
    return (
      <SafeAreaView style={styles.wrap}>
        <ScrollView key={`owned-${fontScale}`} contentContainerStyle={styles.content}>
          {button(t('library.continue'), () => nav.goBack())}
          <Text accessibilityRole="header" style={styles.title}>
            {t('library.mine')}
          </Text>
          <Text accessibilityLiveRegion="polite" style={styles.body}>
            {t('library.unlocked')}
          </Text>
          {legacyLibrary && !billing.fullLibrary && (
            <Text style={styles.note}>{t('library.legacy')}</Text>
          )}
          {!ready ? (
            <Text style={styles.body}>{t('common.loading')}</Text>
          ) : (
            <>
              <Text style={styles.note}>
                {t('library.ownedCount', {
                  decks: available.length,
                  cards: available.reduce((total, d) => total + d.cards.length, 0),
                })}
              </Text>
              {CATEGORY_DISPLAY.map((category) => {
                const group = getDecksForCategory(available, category.key);
                if (!group.length) return null;
                return (
                  <View style={styles.card} key={category.key}>
                    <View style={styles.topicTitle}>
                      <TopicIcon category={category} size={22} />
                      <Text accessibilityRole="header" style={[styles.heading, { flexShrink: 1 }]}>
                        {t(category.labelKey)}
                      </Text>
                    </View>
                    {group.map((deck) => {
                      const name = getDeckDisplayName(deck, language);
                      const count = t('library.cardCount', { count: deck.cards.length });
                      return (
                        <Pressable
                          key={deck.id}
                          accessibilityRole="button"
                          accessibilityLabel={t('library.openDeck', { name })}
                          accessibilityHint={count}
                          style={styles.collection}
                          onPress={() =>
                            nav.navigate(
                              'Root',
                              { screen: 'Study', params: { autoStartDeckId: deck.id } },
                              { pop: true },
                            )
                          }
                        >
                          <View style={styles.collectionName}>
                            <Text style={styles.buttonText}>{name}</Text>
                            <Text style={styles.note}>{count}</Text>
                          </View>
                          <Text accessible={false} style={styles.heading}>
                            ›
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                );
              })}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }
  const collections = previewable.map((deck) => {
    const name = getDeckDisplayName(deck, language);
    const sample = sampleFor(deck);
    return (
      <View style={styles.card} key={deck.id}>
        <Text accessibilityRole="header" style={styles.heading}>
          {name}
        </Text>
        <Text style={styles.body}>{t('library.cardCount', { count: deck.cards.length })}</Text>
        {!sample && <Text style={styles.note}>{t('library.pendingSample')}</Text>}
        {sample && button(t('library.preview', { name }), () => preview(deck.id))}
        {isFreeOnlyRelease && sampleId === deck.id && sample && (
          <View style={styles.sample}>
            <Text style={styles.heading}>{t('library.sample')}</Text>
            <Text style={styles.body}>{sample.front}</Text>
            <Text style={styles.body}>{sample.back}</Text>
            <ExampleLines example={sample.example} />
          </View>
        )}
      </View>
    );
  });
  return (
    <SafeAreaView style={styles.wrap}>
      <ScrollView ref={top} key={fontScale} contentContainerStyle={styles.content}>
        {button(t('library.continueFree'), () => nav.goBack())}
        {isFreeOnlyRelease ? (
          <>
            <Text accessibilityRole="header" style={styles.title}>
              {t('library.title')}
            </Text>
            <Text style={styles.body}>{t('library.freeOnlyIntro')}</Text>
            {freeSummary}
            {collections}
            <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.heading}>
                {t('library.priorPurchases')}
              </Text>
              {billing.fullLibrary && billing.message !== 'restored' && (
                <Text style={styles.body}>{t('library.priorPurchaseVerified')}</Text>
              )}
              {legacyLibrary && <Text style={styles.body}>{t('library.freeOnlyLegacy')}</Text>}
              {!billing.available && (
                <Text style={styles.body}>{t('library.restoreUnavailable')}</Text>
              )}
              {storeControls}
            </View>
          </>
        ) : (
          <>
            <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.heading}>
                {t('library.fullTitle')}
              </Text>
              <Text style={styles.body}>
                {t('library.paidCount', {
                  decks: paid.length,
                  cards: paid.reduce((n, deck) => n + deck.cards.length, 0),
                })}
              </Text>
              {featuredCard && (
                <View style={styles.sample} accessibilityLiveRegion="polite">
                  <Text style={styles.note}>{t('library.sample')}</Text>
                  <Text style={styles.note}>
                    {getDeckDisplayName(featured, language)} · {sampleIndex + 1}/{samples.length}
                  </Text>
                  <Text style={styles.heading}>{featuredCard.front}</Text>
                  <Text style={styles.body}>{featuredCard.back}</Text>
                  <ExampleLines example={featuredCard.example} />
                  {samples.length > 1 &&
                    button(t('library.nextSample'), () =>
                      setSampleIndex((i) => (i + 1) % samples.length),
                    )}
                </View>
              )}
              <Text style={styles.heading}>{t('library.oneTime')}</Text>
              {billing.ready && billing.product ? (
                button(
                  t('library.buy', { price: billing.product.priceString }),
                  () => {
                    void billing.purchase();
                  },
                  blocked || billing.refreshing,
                  true,
                )
              ) : (
                <Text style={styles.body}>
                  {t(billing.ready ? 'library.unavailable' : 'common.loading')}
                </Text>
              )}

              <Text style={styles.note}>{t('library.scope')}</Text>
              {storeControls}
            </View>
            <Text accessibilityRole="header" style={styles.heading}>
              {t('library.collections')}
            </Text>
            {button(t(expanded ? 'library.collapse' : 'library.browseAll'), () =>
              setExpanded(!expanded),
            )}
            {collections}
            {freeSummary}
          </>
        )}
        <Text style={styles.note}>{t('library.audio')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
const makeStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.bg },
    content: {
      padding: 20,
      gap: 16,
      paddingBottom: 40,
      width: '100%',
      maxWidth: 760,
      alignSelf: 'center',
    },
    title: { fontSize: 30, fontWeight: '800', color: colors.textPrimary },
    heading: { fontSize: 19, fontWeight: '700', color: colors.textPrimary },
    topicTitle: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    body: { fontSize: 16, lineHeight: 25, color: colors.textPrimary },
    note: { fontSize: 14, lineHeight: 22, color: colors.textSecondary },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.panelEdge,
      borderWidth: 1,
      borderRadius: 18,
      padding: 18,
      gap: 12,
    },
    collection: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 52,
      borderTopWidth: 1,
      borderTopColor: colors.panelEdge,
      paddingTop: 10,
    },
    collectionName: { flex: 1, alignItems: 'flex-start' },
    button: {
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
    },
    buttonText: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
    primary: { backgroundColor: colors.brand, borderColor: colors.brand },
    primaryText: { fontSize: 17, fontWeight: '700', color: colors.onBrand, textAlign: 'center' },
    disabled: { opacity: 0.5 },
    sample: { borderTopWidth: 1, borderColor: colors.panelEdge, paddingTop: 12, gap: 8 },
  });
