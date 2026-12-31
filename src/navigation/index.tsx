import SituationsScreen from '../screens/SituationsScreen';
import AdventuresScreen from '../screens/AdventuresScreen';
import AdventureScreen from '../screens/AdventureScreen';
import Pressable from '../components/ThemedPressable';
import { useAppTheme, useThemedStyles } from '../context/ThemeContext';
import { AppTheme } from '../styles/appTheme';
import ThemeIcon, { ThemeIconName } from '../components/ThemeIcon';
import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { Text, View, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AudioPreferencesScreen from '../screens/AudioPreferencesScreen';
import ThemeSettingsScreen from '../screens/ThemeSettingsScreen';

import PremiumPreviewScreen from '../screens/PremiumPreviewScreen';
import LibraryScreen from '../screens/LibraryScreen';
import ListeningScreen from '../screens/ListeningScreen';
import VoicePracticeScreen from '../screens/VoicePracticeScreen';
import MissionScreen from '../screens/MissionScreen';
import HomeScreen from '../screens/HomeScreen';
import DailyPlanScreen from '../screens/DailyPlanScreen';
import ExtraPracticeScreen from '../screens/ExtraPracticeScreen';
import StudyScreen from '../screens/StudyScreen';
import ProgressScreen from '../screens/ProgressScreen';
import SettingsScreen from '../screens/SettingsScreen';
import LearningPreferencesScreen from '../screens/LearningPreferencesScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ReminderWordScreen from '../screens/ReminderWordScreen';
import DailyGoalScreen from '../screens/DailyGoalScreen';
import ManageDecksScreen from '../screens/ManageDecksScreen';
import ReviewScreen from '../screens/ReviewScreen';
import FlaggedScreen from '../screens/FlaggedScreen';
import QuizScreen from '../screens/QuizScreen';
import PhrasebookScreen from '../screens/PhrasebookScreen';
import PhrasesScreen, { PhraseTopicScreen } from '../screens/PhrasesScreen';
import AddCardScreen from '../screens/AddCardScreen';
import ExploreScreen from '../screens/ExploreScreen';
import DifficultWordsScreen from '../screens/DifficultWordsScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import { useReducedMotion } from '../hooks/useReducedMotion';

import { TranslationKey } from '../i18n/translations';
import { useLanguage } from '../context/LanguageContext';
import { readOnboardingLaunch } from '../storage/onboarding';
import { SHOW_REVIEW_TOOLS } from '../config';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const smoothStackTransition: NativeStackNavigationOptions = {
  animation: 'fade',
  animationDuration: 220,
};

const TABS: { name: string; labelKey: TranslationKey; icon: ThemeIconName }[] = [
  { name: 'Home', labelKey: 'tabs.home', icon: 'home' },
  { name: 'Study', labelKey: 'tabs.study', icon: 'study' },
  { name: 'Progress', labelKey: 'tabs.progress', icon: 'progress' },
  { name: 'Settings', labelKey: 'tabs.settings', icon: 'settings' },
];

function CustomTabBar({ state, descriptors, navigation }: any) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { fontScale, width } = useWindowDimensions();
  const expandedText = fontScale >= 1.4 || (width < 400 && fontScale >= 1.15);
  const { t } = useLanguage();

  return (
    <View style={[styles.tabBarOuter, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View key={fontScale} style={[styles.tabPill, expandedText && styles.tabPillExpanded]}>
        {state.routes.map((route: { key: string; name: string }, index: number) => {
          const focused = state.index === index;
          const tab = TABS[index];
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={t(tab.labelKey)}
              accessibilityState={{ selected: focused }}
              style={[
                styles.tabItem,
                expandedText && styles.tabItemExpanded,
                focused && styles.tabItemActive,
              ]}
              onPress={() => navigation.navigate(route.name)}
              android_ripple={null}
            >
              <ThemeIcon
                name={tab.icon}
                size={18}
                color={focused ? colors.onBrand : colors.textSecondary}
              />
              <Text
                maxFontSizeMultiplier={2}
                style={[styles.tabLabel, focused && styles.tabLabelActive]}
              >
                {t(tab.labelKey)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Tabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Study" component={StudyScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const styles = useThemedStyles(makeStyles);
  const appTheme = useAppTheme();
  const stackHeaderOpts: NativeStackNavigationOptions = {
    headerStyle: { backgroundColor: appTheme.colors.surface },
    headerTintColor: appTheme.colors.brand,
    headerTitleStyle: { fontWeight: '700' as const, color: appTheme.colors.textPrimary },
    headerBackButtonDisplayMode: 'minimal',
  };
  const { t } = useLanguage();
  const reducedMotion = useReducedMotion();
  const [startup, setStartup] = useState<
    Awaited<ReturnType<typeof readOnboardingLaunch>> | 'error'
  >();
  const [startupAttempt, setStartupAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    readOnboardingLaunch().then(
      (value) => {
        if (active) setStartup(value);
      },
      () => {
        if (active) setStartup('error');
      },
    );
    return () => {
      active = false;
    };
  }, [startupAttempt]);

  // Hold rendering one frame until we know whether to show onboarding —
  // avoids flashing Home before redirecting first-run users.
  if (!startup) {
    return <View style={[styles.bootWrap, { backgroundColor: appTheme.colors.bg }]} />;
  }
  if (startup === 'error') {
    return (
      <View style={[styles.bootWrap, { justifyContent: 'center', padding: 24, gap: 16 }]}>
        <Text accessibilityRole="alert" style={styles.tabLabel}>
          {t('onboarding.practiceError')}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={[styles.tabItem, styles.tabItemActive, { flex: 0 }]}
          onPress={() => {
            setStartup(undefined);
            setStartupAttempt((count) => count + 1);
          }}
        >
          <Text style={[styles.tabLabel, styles.tabLabelActive]}>{t('study.resume.retry')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={reducedMotion ? { animation: 'none' } : smoothStackTransition}
      initialRouteName={startup.onboarded && !startup.handoff ? 'Root' : 'Onboarding'}
    >
      <Stack.Screen
        name="Onboarding"
        component={OnboardingScreen}
        options={{ headerShown: false }}
        initialParams={startup.handoff ? { handoff: startup.handoff } : undefined}
      />
      <Stack.Screen
        name="ThemeSettings"
        component={ThemeSettingsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="PremiumPreview"
        component={PremiumPreviewScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="Library" component={LibraryScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Root" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="Adventures"
        component={AdventuresScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Adventure"
        component={AdventureScreen}
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen
        name="ReminderWord"
        component={ReminderWordScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen name="DailyPlan" component={DailyPlanScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ ...stackHeaderOpts, headerShown: false }}
      />
      <Stack.Screen
        name="AudioPreferences"
        component={AudioPreferencesScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="LearningPreferences"
        component={LearningPreferencesScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="DailyGoal"
        component={DailyGoalScreen}
        options={{ ...stackHeaderOpts, headerShown: false }}
      />
      <Stack.Screen
        name="ManageDecks"
        component={ManageDecksScreen}
        options={{ ...stackHeaderOpts, title: t('nav.manageDecks') }}
      />
      {SHOW_REVIEW_TOOLS && (
        <>
          <Stack.Screen
            name="VoicePracticePreview"
            component={VoicePracticeScreen}
            options={{ headerShown: false, gestureEnabled: false }}
          />
          <Stack.Screen
            name="ListeningPreview"
            component={ListeningScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="MissionPreview"
            component={MissionScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Review"
            component={ReviewScreen}
            options={{ ...stackHeaderOpts, title: t('nav.review') }}
          />
          <Stack.Screen
            name="Flagged"
            component={FlaggedScreen}
            options={{ ...stackHeaderOpts, title: t('nav.flagged') }}
          />
        </>
      )}
      <Stack.Screen
        name="ExtraPractice"
        component={ExtraPracticeScreen}
        options={{ ...stackHeaderOpts, title: t('study.extraPractice') }}
      />
      <Stack.Screen
        name="Quiz"
        component={QuizScreen}
        options={{ ...stackHeaderOpts, title: t('nav.quiz') }}
      />
      <Stack.Screen
        name="Phrasebook"
        component={PhrasebookScreen}
        options={{ ...stackHeaderOpts, title: t('nav.phrasebook') }}
      />
      <Stack.Screen
        name="Phrases"
        component={PhrasesScreen}
        options={{ ...stackHeaderOpts, title: t('nav.phrases') }}
      />
      <Stack.Screen
        name="Situations"
        component={SituationsScreen}
        options={{ ...stackHeaderOpts, title: t('situations.title') }}
      />
      <Stack.Screen
        name="PhraseTopic"
        component={PhraseTopicScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AddCard"
        component={AddCardScreen}
        options={{ ...stackHeaderOpts, title: t('nav.addCard') }}
      />
      <Stack.Screen
        name="Explore"
        component={ExploreScreen}
        options={{ ...stackHeaderOpts, title: t('nav.explore') }}
      />
      <Stack.Screen
        name="DifficultWords"
        component={DifficultWordsScreen}
        options={{ ...stackHeaderOpts, title: t('nav.difficultWords') }}
      />
    </Stack.Navigator>
  );
}

const makeStyles = ({ colors, id }: AppTheme) =>
  StyleSheet.create({
    bootWrap: { flex: 1, backgroundColor: colors.bg },
    tabBarOuter: {
      backgroundColor: id === 'classic' ? colors.surface : colors.bg,
      paddingHorizontal: 20,
      paddingTop: 10,
      borderTopWidth: 0,
    },
    tabPill: {
      flexDirection: 'row',
      backgroundColor: colors.surface,
      borderRadius: 36,
      borderWidth: 1,
      borderColor: id === 'classic' ? colors.tabBorder : colors.panelEdge,
      padding: 4,
      minHeight: 64,
    },
    tabItem: {
      flex: 1,
      minHeight: 48,
      paddingVertical: 8,
      paddingHorizontal: 2,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      borderRadius: 26,
    },
    tabPillExpanded: { flexWrap: 'wrap' },
    tabItemExpanded: { flexBasis: '45%' },
    tabItemActive: {
      backgroundColor: colors.brand,
    },
    tabLabel: {
      textAlign: 'center',
      flexShrink: 1,
      fontSize: 12,
      fontWeight: '600',
      color: colors.textSecondary,
      letterSpacing: 0.5,
    },
    tabLabelActive: {
      color: colors.onBrand,
      fontWeight: '800',
      textDecorationLine: 'underline',
    },
  });
