import { Pueblo, displayFace } from './BarrioHeader';
import React, { ReactNode } from 'react';
import { useThemedStyles } from '../context/ThemeContext';
import type { AppTheme } from '../styles/appTheme';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../context/LanguageContext';
import { useCafeAtmosphere } from '../hooks/useCafeAtmosphere';
import type { TranslationKey } from '../i18n/translations';
import type { HomePresentation } from '../utils/homePresentation';
import CafeScene from './CafeScene';
import Pressable from './ThemedPressable';

export default function CafeHomeContent({
  presentation: model,
  recommendedDeckName,
  adventure,
  children,
  onPrimary,
  onPractice,
  onBrowse,
  onManage,
}: {
  presentation: HomePresentation;
  recommendedDeckName?: string;
  adventure: ReactNode;
  children: ReactNode;
  onPrimary: () => void;
  onPractice?: () => void;
  onBrowse: () => void;
  onManage: (id: string) => void;
}) {
  const { t } = useLanguage();
  const styles = useThemedStyles(makeStyles);
  const { time, animate, reduceMotion } = useCafeAtmosphere();
  const { fontScale } = useWindowDimensions();
  const largeText = fontScale >= 1.4;
  let heading: TranslationKey = 'home.cafe.invitation';
  let action: TranslationKey = 'home.cafe.practice';
  let body: TranslationKey = 'home.cafe.shortVisit';
  switch (model.kind) {
    case 'loading':
      action = 'common.loading';
      break;
    case 'readError':
      heading = 'home.barrio.readErrorTitle';
      body = 'home.barrio.readErrorBody';
      action = 'mission.retry';
      break;
    case 'reviewResume':
      heading = 'home.cafe.seatSaved';
      body = model.remainingCards === 1 ? 'home.barrio.remainingOne' : 'home.barrio.remainingMany';
      action = 'home.cafe.continueReview';
      break;
    case 'appliedResume':
      heading = 'home.cafe.seatSaved';
      body = 'home.cafe.resumeBody';
      action = 'home.cafe.continueReply';
      break;
    case 'appliedOnly':
      action = 'home.cafe.startReply';
      break;
    case 'visit':
      action = model.visit.resume ? 'adventure.resume' : 'adventure.start';
      break;
    case 'completedToday':
      heading = 'home.cafe.complete';
      body = 'home.barrio.completedBody';
      action = 'home.barrio.completedAction';
      break;
    case 'unavailablePlan':
      heading = 'home.barrio.unavailableTitle';
      body = 'home.barrio.unavailableBody';
      action = 'home.barrio.unavailableAction';
      break;
    case 'browse':
      body =
        model.reason === 'empty'
          ? 'home.cafe.firstVisit'
          : model.reason === 'cap'
            ? 'home.barrio.capBody'
            : 'home.barrio.noDueBody';
      action = 'home.chooseTopic';
      break;
    case 'recommendation':
      action = 'home.cafe.reviewCards';
      body = 'home.reviewEstimate';
      break;
  }
  if (model.startError) action = 'mission.retry';
  if (model.pending) action = 'common.loading';
  const disabled = model.pending || model.action === 'none';
  const primaryLabel = t(action);
  const bodyText = t(body, {
    deck: recommendedDeckName ?? '',
    minutes: model.kind === 'recommendation' ? model.suggestion.estimatedMinutes : '',
    count:
      model.kind === 'recommendation'
        ? model.suggestion.cardCount
        : model.kind === 'reviewResume'
          ? model.remainingCards
          : '',
  });
  return (
    <SafeAreaView edges={['top', 'left', 'right']} testID="home-surface" style={styles.safe}>
      <ScrollView
        key={fontScale}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.page}>
          <View style={styles.header}>
            <View style={styles.greetingCopy}>
              <Text maxFontSizeMultiplier={1.6} style={styles.eyebrow}>
                {t(`home.cafe.${time}`)}
              </Text>
              <Text
                maxFontSizeMultiplier={1.6}
                accessibilityRole="header"
                style={[styles.greeting, largeText && { fontSize: 26 }]}
              >
                {t('home.cafe.greeting')}
              </Text>
              {!largeText && <Text style={styles.welcome}>{t('home.cafe.welcome')}</Text>}
            </View>
            <Pueblo />
          </View>
          {fontScale < 2 && (
            <View style={styles.art}>
              <CafeScene time={time} animate={animate} reduceMotion={reduceMotion} />
            </View>
          )}
          <View style={styles.invitation}>
            <Text
              maxFontSizeMultiplier={1.6}
              accessibilityRole="header"
              style={[styles.title, largeText && { fontSize: 25, lineHeight: 33 }]}
            >
              {model.kind === 'visit' ? model.visit.title : t(heading)}
            </Text>
            <Text
              accessibilityRole={model.kind === 'readError' ? 'alert' : undefined}
              style={styles.body}
            >
              {model.action === 'resumeStudy' ? `${model.deckName} · ${bodyText}` : bodyText}
            </Text>
            {model.startError && (
              <Text accessibilityRole="alert" style={styles.body}>
                {t('home.barrio.startErrorBody')}
              </Text>
            )}
            <Pressable
              testID="home-primary"
              accessibilityRole="button"
              accessibilityLabel={
                model.kind === 'visit' && !model.startError && !model.pending
                  ? `${primaryLabel}: ${model.visit.title}`
                  : primaryLabel
              }
              accessibilityState={{ disabled, busy: model.pending }}
              disabled={disabled}
              onPress={onPrimary}
              style={({ pressed }) => [
                styles.primary,
                pressed && styles.primaryPressed,
                disabled && styles.disabled,
              ]}
            >
              <Text style={styles.primaryText}>{primaryLabel}</Text>
              {!disabled && (
                <Text accessible={false} style={styles.primaryText}>
                  →
                </Text>
              )}
            </Pressable>
            {onPractice && (
              <Pressable
                accessibilityRole="button"
                disabled={model.pending}
                onPress={onPractice}
                style={styles.link}
              >
                <Text style={styles.linkText}>{t('study.keepStudying')}</Text>
              </Pressable>
            )}
            {model.kind !== 'browse' && model.kind !== 'loading' && model.kind !== 'readError' && (
              <Pressable
                accessibilityRole="button"
                disabled={model.pending}
                onPress={onBrowse}
                style={({ pressed }) => [
                  styles.link,
                  pressed && styles.pressed,
                  model.pending && styles.disabled,
                ]}
              >
                <Text style={styles.linkText}>{t('home.chooseTopic')}</Text>
              </Pressable>
            )}
            {model.managePlanId && (
              <Pressable
                accessibilityRole="button"
                disabled={model.pending}
                onPress={() => onManage(model.managePlanId!)}
                style={styles.link}
              >
                <Text style={styles.linkText}>{t('plan.manage')}</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.adventure}>{adventure}</View>
          <View style={styles.details}>{children}</View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = ({ colors, id }: AppTheme) =>
  StyleSheet.create({
    art: { marginHorizontal: 16, borderRadius: 16, overflow: 'hidden' },
    safe: { flex: 1, backgroundColor: colors.bg },
    scroll: { paddingBottom: 28 },
    page: { width: '100%', maxWidth: 680, alignSelf: 'center' },
    header: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 10,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
    },
    greetingCopy: { flex: 1 },
    eyebrow: {
      color: colors.terracotta,
      fontSize: 11,
      letterSpacing: 2.6,
      fontWeight: '700',
      marginBottom: 8,
    },
    greeting: {
      color: colors.textPrimary,
      fontWeight: '800',
      fontFamily: id === 'barrio' ? displayFace : undefined,
      fontSize: 32,
    },
    welcome: { color: colors.textSecondary, fontSize: 15, marginTop: 5, lineHeight: 22 },
    invitation: { paddingHorizontal: 16, gap: 8, marginTop: 16 },
    title: {
      color: colors.textPrimary,
      fontWeight: '800',
      fontFamily: id === 'barrio' ? displayFace : undefined,
      fontSize: 24,
      lineHeight: 31,
    },
    body: { color: colors.textSecondary, fontSize: 15, lineHeight: 23 },
    primary: {
      flexDirection: 'row',
      gap: 14,
      backgroundColor: colors.brand,
      borderRadius: 16,
      minHeight: 56,
      paddingHorizontal: 20,
      paddingVertical: 15,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 5,
    },
    primaryText: {
      flexShrink: 1,
      color: colors.onBrand,
      fontSize: 19,
      fontWeight: '700',
      textAlign: 'center',
    },
    primaryPressed: { backgroundColor: colors.brandPressed },
    disabled: { opacity: 0.55 },
    pressed: { opacity: 0.7 },
    link: { minHeight: 48, padding: 8, alignItems: 'center', justifyContent: 'center' },
    linkText: {
      color: colors.brand,
      fontSize: 15,
      fontWeight: '700',
      textAlign: 'center',
    },
    adventure: { marginHorizontal: 16, marginTop: 2 },
    details: { marginTop: 12 },
  });
