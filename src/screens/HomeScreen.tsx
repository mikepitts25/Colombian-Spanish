import { availableSituations } from '../exercises/situations';
import ReminderOffer from '../components/ReminderOffer';
import { readAdventures } from '../storage/adventures';
import type { AdventureState } from '../adventures/state';
import { ADVENTURES, resolveAdventure } from '../adventures/content';
import AdventureEntry from '../components/AdventureEntry';
import ThemeIcon from '../components/ThemeIcon';
import CafeHomeContent from '../components/CafeHomeContent';
import { deriveHomePresentation, HomePresentation } from '../utils/homePresentation';
import Pressable from '../components/ThemedPressable';
import { useAppTheme, useThemedStyles } from '../context/ThemeContext';
import { AppTheme } from '../styles/appTheme';
import { readActivityTimings } from '../storage/missions';
import { calibratedActivitySeconds, ActivityTimingSample } from '../missions/activeTiming';
import { SHOW_REVIEW_TOOLS } from '../config';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius } from '../styles/theme';
import { useDeck } from '../hooks/useDeck';
import { useNavigation } from '@react-navigation/native';
import { getDailyProgress, getStreakState, getLastStudyDay } from '../storage/storage';
import { Deck } from '../types';
import { useFocusedAsync } from '../hooks/useFocusedAsync';
import { useLanguage } from '../context/LanguageContext';
import { speakCard } from '../services/tts';
import { getCategoryForDeck, getDeckDisplayName } from '../utils/deckCategories';
import { pickWordOfDay } from '../utils/wordOfDay';
import { isNewCard } from '../utils/srs';
import { getPrefs, Prefs, UiLanguage } from '../storage/prefs';
import { recommendDailyReview } from '../utils/dailyReview';
import { getLearningEvents } from '../storage/learningEvents';
import { calibratedReviewSeconds } from '../utils/reviewPace';
import { readDailyPlan } from '../storage/dailyPlans';
import { DailyPlan } from '../storage/dailyPlanSchema';
import { openRecommendedPlan } from '../storage/recommendedPlan';
import { availableDailyResponse } from '../missions/dailyResponse';
import { localDayKey } from '../utils/calendarDay';

const CATEGORY_COLORS: Record<string, string> = {
  Colombianisms: '#FFDA00',
  Essentials: '#60a5fa',
  'People & Relationships': '#f472b6',
  'Places & Travel': '#34d399',
  'Home & Daily Life': '#a78bfa',
  'Food & Drink': '#fb923c',
  Communication: '#38bdf8',
  Health: '#f87171',
  Nature: '#4ade80',
  'Work & School': '#94a3b8',
  'Numbers & Time': '#c084fc',
  'Fun & Culture': '#fbbf24',
  Tech: '#22d3ee',
  Other: '#64748b',
};

const CATEGORY_EMOJIS: Record<string, string> = {
  Colombianisms: '🇨🇴',
  Essentials: '⚡',
  'People & Relationships': '👥',
  'Places & Travel': '🗺️',
  'Home & Daily Life': '🏠',
  'Food & Drink': '🍳',
  Communication: '💬',
  Health: '❤️‍🩹',
  Nature: '🌿',
  'Work & School': '💼',
  'Numbers & Time': '🕐',
  'Fun & Culture': '🎉',
  Tech: '💻',
  Other: '📦',
};

function chooseNextVisit(state: AdventureState | undefined, decks: Deck[], language: UiLanguage) {
  if (!state) return undefined;
  const complete = new Set(
    state.milestones.filter((row) => row.mode === 'accepted').map((row) => row.missionId),
  );
  const candidates = ADVENTURES.flatMap(({ pack }) => {
    if (complete.has(pack.id) || !pack.prerequisites.every((id) => complete.has(id))) return [];
    const def = resolveAdventure(pack.id, decks, 'accepted');
    if (!def) return [];
    const resume = state.runs.some(
      (row) =>
        row.mode === 'accepted' &&
        row.mission.missionId === pack.id &&
        row.fingerprint === def.fingerprint &&
        !row.mission.completed,
    );
    return [{ id: pack.id, title: pack.title[language], resume }];
  });
  return candidates.find((visit) => visit.resume) ?? candidates[0];
}

type DeckWithDue = Deck & {
  dueCount: number;
  newCount: number;
  cat: string;
};

async function loadHomeProgress() {
  const [daily, streak, prefs, events, plan, timings, lastStudyDay, adventures] = await Promise.all(
    [
      getDailyProgress(),
      getStreakState(),
      getPrefs(),
      getLearningEvents(),
      readDailyPlan(),
      readActivityTimings(),
      getLastStudyDay(),
      readAdventures()
        .then((state) => ({ state, error: false }))
        .catch(() => ({ state: undefined, error: true })),
    ],
  );
  const now = Date.now();
  const today = localDayKey(new Date(now));
  const happenedToday = (timestamp: number) =>
    timestamp <= now &&
    now - timestamp <= 26 * 60 * 60 * 1000 &&
    localDayKey(new Date(timestamp)) === today;
  return {
    count: daily.count,
    target: daily.target,
    streak: streak.streak,
    freezes: streak.freezes,
    newLimit: prefs.newCardsPerDay,
    newIntroduced: daily.newCount ?? 0,
    profile: prefs as Partial<Prefs>,
    loaded: true,
    now,
    reminderSuccess:
      events.some((event) => event.outcome === 'correct' && happenedToday(event.occurredAt)) ||
      (adventures.state?.outcomes.some(
        (outcome) => outcome.mode === 'accepted' && happenedToday(outcome.earnedAt),
      ) ??
        false),
    measuredSeconds: calibratedReviewSeconds(events, now),
    plan,
    timings,
    lastStudyDay,
    adventures,
  };
}

export default function HomeScreen() {
  const styles = useThemedStyles(makeStyles);
  const appTheme = useAppTheme();
  const { colors } = useAppTheme();
  const { fontScale, width } = useWindowDimensions();
  const largeText = fontScale >= 1.4 || width < 360;
  const { ready, decks, activeDeckId, setActiveDeckId, reload, hasFullLibrary } = useDeck();
  const nav = useNavigation<any>();
  const starting = useRef(false);
  const topicRequestSequence = useRef(0);
  // Retry repeats the failed entry action; the controller still refreshes its inputs.
  const lastStartIntent = useRef<
    | { kind: 'plan' }
    | { kind: 'study'; deckId: string; bounded: boolean }
    | { kind: 'visit'; id: string }
    | undefined
  >(undefined);
  const [pendingPresentation, setPendingPresentation] = useState<HomePresentation | undefined>(
    undefined,
  );
  const [studyStarting, setStudyStarting] = useState(false);
  const [studyStartError, setStudyStartError] = useState(false);
  const { t, language } = useLanguage();
  const [initialNow] = useState(() => Date.now());
  const [readAttempt, setReadAttempt] = useState(0);
  const loadProgress = useCallback(() => {
    void readAttempt;
    return loadHomeProgress();
  }, [readAttempt]);
  const { value: activity, error } = useFocusedAsync(loadProgress, {
    count: 0,
    target: 10,
    streak: 0,
    freezes: 0,
    newLimit: 0,
    newIntroduced: 0,
    profile: {} as Partial<Prefs>,
    loaded: false,
    now: initialNow,
    reminderSuccess: false,
    measuredSeconds: undefined as number | undefined,
    plan: undefined as DailyPlan | undefined,
    timings: [] as ActivityTimingSample[],
    lastStudyDay: undefined as string | undefined,
    adventures: { state: undefined as AdventureState | undefined, error: false },
  });
  const { count: dailyCount, target: dailyTarget, streak, freezes } = activity;
  const hasSituations = useMemo(() => availableSituations(decks || []).length > 0, [decks]);
  const workload = useMemo<DeckWithDue[]>(
    () =>
      (decks || []).map((deck) => ({
        ...deck,
        dueCount: (deck.cards || []).filter(
          (card) => !isNewCard(card) && (card.due ?? 0) <= activity.now,
        ).length,
        newCount: (deck.cards || []).filter(isNewCard).length,
        cat: getCategoryForDeck(deck),
      })),
    [decks, activity.now],
  );
  const totalDue = workload.reduce((sum, deck) => sum + deck.dueCount, 0);
  const totalNew = workload.reduce((sum, deck) => sum + deck.newCount, 0);
  const newAvailableToday = Math.min(
    totalNew,
    Math.max(0, activity.newLimit - activity.newIntroduced),
  );
  const quickDecks = useMemo(
    () =>
      workload
        .filter((deck) => deck.dueCount > 0)
        .sort((a, b) => b.dueCount - a.dueCount)
        .slice(0, 4),
    [workload],
  );
  const response = availableDailyResponse(decks || [], SHOW_REVIEW_TOOLS);
  const responseSeconds = response
    ? calibratedActivitySeconds(activity.timings, response, activity.now)
    : undefined;
  const unfinishedPlan =
    activity.plan && activity.plan.phase !== 'complete' ? activity.plan : undefined;
  const completedToday =
    activity.plan?.phase === 'complete' &&
    activity.plan.day === localDayKey(new Date(activity.now));
  const recommendation =
    activity.loaded && !error
      ? recommendDailyReview(
          decks || [],
          activity.profile,
          newAvailableToday,
          activity.now,
          activeDeckId,
          activity.measuredSeconds,
          response ? (responseSeconds ?? 60) : 0,
          activity.lastStudyDay,
        )
      : undefined;
  const recommendedDeck = workload.find((deck) => deck.id === recommendation?.deckId);

  const nextVisit = useMemo(() => {
    if (!ready || error || !activity.loaded) return undefined;
    return chooseNextVisit(activity.adventures.state, decks, language);
  }, [activity.adventures.state, activity.loaded, decks, error, language, ready]);

  const wordOfDay = useMemo(
    () =>
      pickWordOfDay(decks || [], new Date(activity.now), (deck) =>
        getDeckDisplayName(deck, language),
      ),
    [decks, activity.now, language],
  );

  const dailyGoalProgress = dailyTarget > 0 ? Math.min(dailyCount / dailyTarget, 1) : 0;
  const dailyGoalLabel =
    dailyTarget > 0 ? `${Math.min(dailyCount, dailyTarget)}/${dailyTarget}` : `${dailyCount}`;
  const dueCardLabel = t('home.dueLabel', {
    count: totalDue.toLocaleString(),
    plural: totalDue === 1 ? '' : 's',
  });
  const dueCardSub = t(totalDue === 1 ? 'home.dueSubOne' : 'home.dueSubMany');

  const browseTopics = () => {
    topicRequestSequence.current += 1;
    nav.navigate('Study', { topicBrowserRequest: topicRequestSequence.current });
  };

  const startStudy = async (deckId?: string, bounded = false) => {
    if (!deckId) {
      browseTopics();
      return;
    }
    if (starting.current) return;
    lastStartIntent.current = { kind: 'study', deckId, bounded };
    starting.current = true;
    setStudyStarting(true);
    setStudyStartError(false);
    try {
      // Match the queue provider to the current day's stored budget/preferences.
      await reload({ requireFreshBudget: true });
      let freshRecommendation = recommendation;
      if (bounded) {
        // Home may have crossed midnight or another activity may have saved since rendering.
        const fresh = await loadHomeProgress();
        if (
          fresh.plan &&
          (fresh.plan.phase !== 'complete' || fresh.plan.day === localDayKey(new Date(fresh.now)))
        ) {
          nav.navigate(
            fresh.plan.phase === 'review' ? 'Study' : 'DailyPlan',
            fresh.plan.phase === 'review'
              ? { dailyPlanId: fresh.plan.id }
              : { planId: fresh.plan.id },
          );
          return;
        }
        freshRecommendation = recommendDailyReview(
          decks || [],
          fresh.profile,
          Math.min(totalNew, Math.max(0, fresh.newLimit - fresh.newIntroduced)),
          fresh.now,
          activeDeckId,
          fresh.measuredSeconds,
          response ? (calibratedActivitySeconds(fresh.timings, response, fresh.now) ?? 60) : 0,
          fresh.lastStudyDay,
        );
        if (!freshRecommendation) {
          browseTopics();
          return;
        }
        deckId = freshRecommendation.deckId;
      }
      setActiveDeckId(deckId);
      nav.navigate('Study', {
        autoStartDeckId: deckId,
        ...(bounded && freshRecommendation
          ? {
              sessionCardLimit: freshRecommendation.cardLimit,
              sessionNewLimit: freshRecommendation.newLimit,
              ...(freshRecommendation.preferredRegion !== 'all'
                ? { sessionPreferredRegion: freshRecommendation.preferredRegion }
                : {}),
            }
          : {}),
      });
    } catch {
      setStudyStartError(true);
    } finally {
      starting.current = false;
      setStudyStarting(false);
    }
  };
  const startPlan = async () => {
    if (starting.current) return;
    lastStartIntent.current = { kind: 'plan' };
    starting.current = true;
    setStudyStarting(true);
    setStudyStartError(false);
    try {
      await reload({ requireFreshBudget: true });
      const plan = await openRecommendedPlan(SHOW_REVIEW_TOOLS, hasFullLibrary, activeDeckId);
      if (!plan) {
        browseTopics();
        return;
      }
      if (plan.phase === 'review') {
        await reload({ requireFreshBudget: true });
        nav.navigate('Study', { dailyPlanId: plan.id });
      } else nav.navigate('DailyPlan', { planId: plan.id });
    } catch {
      setStudyStartError(true);
    } finally {
      starting.current = false;
      setStudyStarting(false);
    }
  };

  const startVisit = async (id: string) => {
    lastStartIntent.current = { kind: 'visit', id };
    starting.current = true;
    setStudyStarting(true);
    setStudyStartError(false);
    try {
      const fresh = await loadHomeProgress();
      if (nav.isFocused?.() === false) return;
      const plan = fresh.plan;
      if (plan?.phase === 'review') {
        await reload({ requireFreshBudget: true });
        if (nav.isFocused?.() !== false) nav.navigate('Study', { dailyPlanId: plan.id });
      } else if (plan?.phase === 'applied') {
        nav.navigate('DailyPlan', { planId: plan.id });
      } else if (fresh.adventures.error) {
        setStudyStartError(true);
      } else if (chooseNextVisit(fresh.adventures.state, decks, language)?.id === id) {
        nav.navigate('Adventure', { id, mode: 'accepted' });
      } else {
        setReadAttempt((n) => n + 1);
      }
    } catch {
      setStudyStartError(true);
    } finally {
      starting.current = false;
      setStudyStarting(false);
    }
  };

  const cafeModel = deriveHomePresentation({
    ready,
    loaded: activity.loaded,
    readError: error,
    now: activity.now,
    plan: activity.plan,
    response,
    nextVisit,
    recommendation,
    recommendedDeck,
    totalCards: (decks || []).reduce((sum, deck) => sum + deck.cards.length, 0),
    totalNew,
    newAvailableToday,
    starting: studyStarting,
    startError: studyStartError,
  });

  if (!ready) {
    return (
      <SafeAreaView style={styles.wrap}>
        <View style={styles.loadingWrap}>
          <Text style={styles.loadingFlag}>🇨🇴</Text>
          <Text style={styles.loadingText}>{t('common.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const presentation =
    studyStarting &&
    pendingPresentation &&
    cafeModel.kind !== 'readError' &&
    cafeModel.kind !== 'loading'
      ? { ...pendingPresentation, pending: true, startError: false }
      : cafeModel;
  const primary = () => {
    if (starting.current || presentation.pending || presentation.action === 'none') return;
    if (presentation.action === 'retryRead') {
      setReadAttempt((value) => value + 1);
      return;
    }
    if (presentation.action === 'browse') {
      browseTopics();
      return;
    }
    // Display-only snapshot. The original operation still refreshes its own inputs atomically.
    setPendingPresentation({ ...presentation, startError: false });
    const retryIntent = studyStartError ? lastStartIntent.current : undefined;
    const operation =
      presentation.action === 'openVisit'
        ? startVisit(presentation.visit.id)
        : retryIntent?.kind === 'study'
          ? startStudy(retryIntent.deckId, retryIntent.bounded)
          : retryIntent?.kind === 'plan' || activity.plan || response
            ? startPlan()
            : startStudy(recommendedDeck?.id, true);
    void operation.finally(() => {
      setPendingPresentation(undefined);
    });
  };

  return (
    <CafeHomeContent
      presentation={presentation}
      recommendedDeckName={recommendedDeck && getDeckDisplayName(recommendedDeck, language)}
      onPrimary={primary}
      onPractice={
        activity.loaded &&
        !error &&
        workload.some((deck) => deck.cards.length) &&
        (completedToday || (totalDue === 0 && newAvailableToday === 0))
          ? () => nav.navigate('ExtraPractice')
          : undefined
      }
      onBrowse={() => {
        if (!starting.current) browseTopics();
      }}
      onManage={(planId) => {
        if (!starting.current) nav.navigate('DailyPlan', { planId });
      }}
      adventure={
        !error &&
        !['loading', 'visit'].includes(presentation.kind) && (
          <AdventureEntry
            compact
            progress={error ? undefined : activity.adventures}
            lastDay={activity.lastStudyDay}
            onRetry={() => setReadAttempt((n) => n + 1)}
          />
        )
      }
    >
      {activity.loaded && !error && (
        <>
          {(activity.reminderSuccess || completedToday) && <ReminderOffer />}
          {hasSituations && (
            <Pressable
              accessibilityRole="button"
              style={styles.situationLink}
              onPress={() => nav.navigate('Situations')}
            >
              <Text style={styles.sectionTitle}>{t('situations.title')}</Text>
              <Text style={styles.todaySub}>{t('situations.intro')} ›</Text>
            </Pressable>
          )}
          <View style={styles.todayCard}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              {t('home.cafe.details')}
            </Text>
            <View style={[styles.todayHeader, largeText && styles.stackedHeader]}>
              <View style={styles.todaySummary}>
                <Text style={styles.eyebrow}>{t('home.today')}</Text>
                {largeText ? (
                  <View accessible accessibilityLabel={dueCardLabel}>
                    <Text style={styles.todayTitle} accessible={false}>
                      {totalDue.toLocaleString()}
                    </Text>
                    <Text style={styles.todayDueUnit} accessible={false}>
                      {t('home.dueUnit', { plural: totalDue === 1 ? '' : 's' })}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.todayTitle}>{dueCardLabel}</Text>
                )}
                <Text style={styles.todaySub}>{dueCardSub}</Text>
                <Text style={styles.todaySub}>
                  {t('home.newInLibrary', { count: totalNew.toLocaleString() })}
                </Text>
                {activity.loaded && !error && (
                  <Text style={styles.todaySub}>
                    {t('home.newAvailableToday', { count: newAvailableToday })}
                  </Text>
                )}
              </View>
              <View style={styles.streakPill}>
                <Text style={styles.streakText}>
                  🔥 {streak}
                  {freezes > 0 ? `  🧊${freezes}` : ''}
                </Text>
              </View>
            </View>

            <View style={styles.goalPanel}>
              <View style={[styles.goalHeader, largeText && styles.stackedHeader]}>
                <Text style={styles.goalLabel}>{t('home.dailyGoal')}</Text>
                <Text style={styles.goalValue}>{dailyGoalLabel}</Text>
              </View>
              <View style={styles.goalTrack}>
                <View style={[styles.goalFill, { width: `${dailyGoalProgress * 100}%` }]} />
              </View>
            </View>

            {recommendation?.catchUp && !unfinishedPlan && !completedToday && (
              <Text style={styles.todaySub}>{t('plan.catchUp')}</Text>
            )}
            {responseSeconds !== undefined && (
              <Text style={styles.todaySub}>{t('plan.measuredReply')}</Text>
            )}
            {recommendation && activity.measuredSeconds !== undefined && (
              <Text style={styles.todaySub}>{t('home.measuredEstimate')}</Text>
            )}
            {(unfinishedPlan || response || completedToday) && (
              <Text style={styles.todaySub}>
                {t(
                  completedToday
                    ? 'plan.done'
                    : unfinishedPlan?.phase === 'applied'
                      ? 'plan.nextReply'
                      : response
                        ? 'plan.summary'
                        : 'plan.reviewSummary',
                  { minutes: unfinishedPlan?.minutes ?? activity.profile.studyMinutes ?? 5 },
                )}
              </Text>
            )}
          </View>
          {wordOfDay ? (
            <View style={styles.wordCard}>
              <View style={styles.wordHeader}>
                <Text style={styles.wordEyebrow}>{t('home.wordOfDay')}</Text>
                <Pressable
                  style={[
                    styles.wordAudioButton,
                    appTheme.id === 'barrio' && { backgroundColor: colors.audioSurface },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('common.listen')}: ${wordOfDay.card.front}`}
                  onPress={() => void speakCard(wordOfDay.card)}
                >
                  {appTheme.id === 'classic' ? (
                    <Text style={styles.wordAudioIcon}>🔊</Text>
                  ) : (
                    <ThemeIcon name="audio" size={15} color={colors.audioText} />
                  )}
                </Pressable>
              </View>
              <Text style={styles.wordFront}>{wordOfDay.card.front}</Text>
              <Text style={styles.wordBack}>
                {wordOfDay.card.back}
                {wordOfDay.deckName ? ` • ${wordOfDay.deckName}` : ''}
              </Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('home.tools')}</Text>
            {SHOW_REVIEW_TOOLS && (
              <Pressable
                accessibilityRole="button"
                style={[styles.quickAction, { minHeight: 48 }]}
                onPress={() => nav.navigate('MissionPreview')}
              >
                <Text style={styles.quickActionLabel}>{t('mission.draft')}</Text>
              </Pressable>
            )}
            {SHOW_REVIEW_TOOLS && (
              <Pressable
                accessibilityRole="button"
                style={styles.quickAction}
                onPress={() => nav.navigate('VoicePracticePreview')}
              >
                <Text style={styles.quickActionLabel}>{t('voice.preview')}</Text>
              </Pressable>
            )}
            {SHOW_REVIEW_TOOLS && (
              <Pressable
                accessibilityRole="button"
                style={[styles.quickAction, { minHeight: 48 }]}
                onPress={() => nav.navigate('ListeningPreview')}
              >
                <Text style={styles.quickActionLabel}>{t('listening.preview')}</Text>
              </Pressable>
            )}
            <View style={styles.quickActions}>
              <Pressable
                accessibilityRole="button"
                style={[styles.quickAction, largeText && styles.quickActionStacked]}
                onPress={() => nav.navigate('Quiz')}
              >
                <Text style={styles.quickActionIcon}>🎯</Text>
                <Text style={styles.quickActionLabel}>{t('home.tool.quiz')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[styles.quickAction, largeText && styles.quickActionStacked]}
                onPress={() => nav.navigate('DifficultWords')}
              >
                <Text style={styles.quickActionIcon}>↻</Text>
                <Text style={styles.quickActionLabel}>{t('home.tool.difficult')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[styles.quickAction, largeText && styles.quickActionStacked]}
                onPress={() => nav.navigate('Phrases')}
              >
                <Text style={styles.quickActionIcon}>🗣️</Text>
                <Text style={styles.quickActionLabel}>{t('home.tool.phrases')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[styles.quickAction, largeText && styles.quickActionStacked]}
                onPress={() => nav.navigate('AddCard')}
              >
                <Text style={styles.quickActionIcon}>＋</Text>
                <Text style={styles.quickActionLabel}>{t('home.tool.addCard')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[styles.quickAction, largeText && styles.quickActionStacked]}
                onPress={() => nav.navigate('Phrasebook')}
              >
                <Text style={styles.quickActionLabel}>{t('home.barrio.favorites')}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={[styles.quickAction, largeText && styles.quickActionStacked]}
                onPress={() => nav.navigate('Explore')}
              >
                <Text style={styles.quickActionLabel}>{t('home.barrio.explore')}</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.section}>
            <View style={[styles.sectionHeader, largeText && styles.stackedHeader]}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>{t('home.dueDecks')}</Text>
                <Text style={styles.sectionSub}>
                  {quickDecks.length > 0 ? t('home.dueDecksSub') : t('home.noDueDecksSub')}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                style={[styles.browseAction, largeText && styles.browseActionLarge]}
                onPress={browseTopics}
                disabled={studyStarting}
              >
                <Text style={styles.browseLink}>{t('home.browseAllDecks')}</Text>
              </Pressable>
            </View>

            {quickDecks.length > 0 ? (
              <View style={styles.dueDeckList}>
                {quickDecks.map((deck) => {
                  const color = CATEGORY_COLORS[deck.cat] ?? colors.mutedInk;
                  const emoji = CATEGORY_EMOJIS[deck.cat] ?? '📦';
                  const isActive = deck.id === activeDeckId;
                  return (
                    <Pressable
                      key={deck.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${getDeckDisplayName(deck, language)}, ${deck.dueCount}`}
                      disabled={studyStarting}
                      style={[
                        styles.deckRow,
                        largeText && styles.stackedHeader,
                        isActive && {
                          borderColor: appTheme.id === 'classic' ? color + '99' : colors.border,
                        },
                      ]}
                      onPress={() => startStudy(deck.id)}
                    >
                      <View
                        style={[
                          styles.deckIconWrap,
                          {
                            backgroundColor:
                              appTheme.id === 'classic' ? color + '20' : colors.surfaceElevated,
                          },
                        ]}
                      >
                        <Text style={styles.deckEmoji}>{emoji}</Text>
                      </View>
                      <View style={styles.deckInfo}>
                        <Text style={styles.deckName}>{getDeckDisplayName(deck, language)}</Text>
                        <Text style={styles.deckMeta}>
                          {t('addCard.cardCount', {
                            count: deck.cards.length,
                            plural: deck.cards.length === 1 ? '' : 's',
                          })}
                        </Text>
                      </View>
                      <View style={styles.duePill}>
                        <Text style={styles.duePillText}>
                          {t('home.dueLabel', {
                            count: deck.dueCount,
                            plural: deck.dueCount === 1 ? '' : 's',
                          })}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={styles.emptyDueState}>
                <Text style={styles.emptyTitle}>{t('home.allCaughtUp')}</Text>
                <Text style={styles.emptyText}>
                  {t(totalNew > 0 ? 'home.newSeparate' : 'home.emptyDueText')}
                </Text>
              </View>
            )}
          </View>
        </>
      )}
    </CafeHomeContent>
  );
}

const makeStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    wrap: { flex: 1, backgroundColor: colors.bg },
    loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
    loadingFlag: { fontSize: 48 },
    loadingText: { color: colors.textSecondary, fontSize: 16 },

    flagStripe: { flexDirection: 'row', height: 3 },
    flagBand: { height: 3 },

    scroll: { paddingBottom: 120 },

    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 10,
    },
    greetingWrap: { flex: 1, gap: 3 },
    greeting: { color: colors.textPrimary, fontSize: 21, fontWeight: '800', lineHeight: 25 },
    greetingSub: { color: colors.textSecondary, fontSize: 13 },
    avatarBtn: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.flagHighlight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { fontSize: 18 },

    todayCard: {
      marginHorizontal: 16,
      marginBottom: 14,
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      padding: 14,
      gap: 12,
    },
    todayHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
    },
    eyebrow: {
      color: colors.brand,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    todaySummary: { flex: 1, minWidth: 0 },
    stackedHeader: { flexDirection: 'column', alignItems: 'stretch', gap: 8 },
    todayDueUnit: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
    todayTitle: {
      color: colors.textPrimary,
      fontSize: 30,
      fontWeight: '800',
      lineHeight: 34,
      fontVariant: ['tabular-nums'],
    },
    todaySub: { color: colors.textSecondary, fontSize: 13, marginTop: 1 },
    streakPill: {
      flexShrink: 0,
      backgroundColor: colors.surfaceElevated,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    streakText: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '800',
    },
    goalPanel: {
      backgroundColor: colors.subtlePanel,
      borderRadius: 12,
      padding: 12,
      gap: 8,
    },
    goalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    goalLabel: { color: colors.textSecondary, fontSize: 13, fontWeight: '700' },
    goalValue: {
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    goalTrack: {
      height: 8,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceElevated,
      overflow: 'hidden',
    },
    goalFill: {
      height: 8,
      borderRadius: radius.full,
      backgroundColor: colors.brand,
    },
    primaryButton: {
      minHeight: 48,
      borderRadius: 13,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    primaryButtonText: {
      color: colors.textInverse,
      fontSize: 16,
      fontWeight: '900',
    },

    wordCard: {
      marginHorizontal: 16,
      marginBottom: 14,
      backgroundColor: colors.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.softHighlightEdge,
      padding: 14,
      gap: 6,
    },
    wordHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    wordEyebrow: {
      flexShrink: 1,
      color: colors.brand,
      fontSize: 12,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    wordAudioButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.accentBlue,
      alignItems: 'center',
      justifyContent: 'center',
    },
    wordAudioIcon: { fontSize: 15 },
    wordFront: { color: colors.textPrimary, fontSize: 22, fontWeight: '900' },
    wordBack: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },

    situationLink: {
      marginHorizontal: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
    },
    quickActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    quickAction: {
      padding: 12,
      flexBasis: '48%',
      flexGrow: 1,
      minHeight: 54,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      borderRadius: 11,
    },
    quickActionIcon: {
      color: colors.brand,
      fontSize: 18,
      fontWeight: '800',
    },
    quickActionLabel: {
      flexShrink: 1,
      textAlign: 'center',
      color: colors.textPrimary,
      fontSize: 13,
      fontWeight: '800',
    },

    quickActionStacked: { flexBasis: '100%' },

    section: { paddingHorizontal: 16, marginBottom: 18, gap: 10 },
    sectionHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 12,
    },
    sectionHeading: { minWidth: 0, flexShrink: 1 },
    browseAction: { minWidth: 0, flexShrink: 1 },
    browseActionLarge: { minHeight: 48, justifyContent: 'center' },
    sectionTitle: { color: colors.textPrimary, fontSize: 17, fontWeight: '800' },
    sectionSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
    browseLink: { color: colors.brand, fontSize: 12, fontWeight: '800' },
    dueDeckList: { gap: 8 },

    deckRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      borderRadius: 12,
      padding: 10,
    },
    deckIconWrap: {
      width: 38,
      height: 38,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
    },
    deckEmoji: { fontSize: 18 },
    deckInfo: { flex: 1, gap: 2 },
    deckName: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
    deckMeta: { color: colors.textSecondary, fontSize: 12 },
    duePill: {
      backgroundColor: colors.troubleWash,
      borderRadius: radius.full,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    duePillText: { color: colors.restoreDanger, fontSize: 11, fontWeight: '700' },
    emptyDueState: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      borderRadius: 14,
      padding: 16,
      gap: 4,
    },
    emptyTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '800' },
    emptyText: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  });
