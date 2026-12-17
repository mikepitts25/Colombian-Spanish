import { useDeck } from '../hooks/useDeck';
import BarrioHeader from '../components/BarrioHeader';
import Pressable from '../components/ThemedPressable';
import { useAppTheme, useThemedStyles } from '../context/ThemeContext';
import { AppTheme } from '../styles/appTheme';
import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  StyleSheet,
  Text,
  View,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { getDailyProgress, loadDecks } from '../storage/storage';
import { getLearningEvents, validateLearningEvents } from '../storage/learningEvents';
import { MAX_BACKUP_CHARACTERS, validateBackupDecks } from '../storage/backupValidation';
import { restoreBackup } from '../storage/backupRestore';
import {
  captureBackupSnapshot,
  parseBackupText,
  BackupInputError,
  BackupSnapshot,
} from '../storage/backupSnapshot';
import { pickBackupFile, shareBackupFile, BackupFileError } from '../services/backupFiles';
import { getPrefs, type Prefs, type UiLanguage } from '../storage/prefs';
import * as Clipboard from 'expo-clipboard';
import * as Application from 'expo-application';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useLanguage } from '../context/LanguageContext';
import { isFreeOnlyRelease } from '../billing/catalog';

function useRowIcons() {
  const { fontScale } = useWindowDimensions();
  return useAppTheme().iconStyle === 'emoji' && fontScale < 1.4;
}

function SettingsRow({
  emoji,
  title,
  subtitle,
  onPress,
  expanded,
  disabled = false,
  role = 'button',
}: {
  emoji: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  expanded?: boolean;
  disabled?: boolean;
  role?: 'button' | 'link';
}) {
  const styles = useThemedStyles(makeStyles);
  const showIcon = useRowIcons();
  return (
    <Pressable
      style={({ pressed }) => [
        styles.settingsRow,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      accessibilityState={{ disabled, expanded }}
    >
      {showIcon && (
        <Text style={styles.rowEmoji} allowFontScaling={false} accessible={false}>
          {emoji}
        </Text>
      )}
      <View style={styles.rowInfo}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      <Text style={styles.chevron} allowFontScaling={false} accessible={false}>
        {role === 'link' ? '↗' : expanded === undefined ? '›' : expanded ? '−' : '+'}
      </Text>
    </Pressable>
  );
}

function Divider() {
  const styles = useThemedStyles(makeStyles);
  const showIcon = useRowIcons();
  return <View style={[styles.divider, showIcon && styles.indented]} />;
}

export default function SettingsScreen() {
  const { hasFullLibrary } = useDeck();
  const styles = useThemedStyles(makeStyles);
  const { fontScale } = useWindowDimensions();
  const appTheme = useAppTheme();
  const { colors } = appTheme;
  const nav = useNavigation<any>();
  const { t, language, setLanguage } = useLanguage();
  const buildLabel = t(
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
      ? 'settings.version.host'
      : 'settings.version.native',
    {
      version: Application.nativeApplicationVersion?.trim() || t('settings.version.unknown'),
      build: Application.nativeBuildVersion?.trim() || t('settings.version.unknown'),
    },
  );
  const [clipboardOpen, setClipboardOpen] = useState(false);
  const [summary, setSummary] = useState<{
    target: number;
    cap: number;
    level: Prefs['learningLevel'];
    minutes: number;
  }>();
  const fileAction = useRef(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [filePreview, setFilePreview] = useState<BackupSnapshot | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const languageAction = useRef(false);
  const [languageBusy, setLanguageBusy] = useState(false);

  async function changeLanguage(next: UiLanguage) {
    if (next === language || languageAction.current || fileAction.current) return;
    languageAction.current = true;
    setLanguageBusy(true);
    setFileError(null);
    try {
      await setLanguage(next);
    } catch {
      Alert.alert(t('settings.language.errorTitle'), t('settings.language.errorMessage'));
    } finally {
      languageAction.current = false;
      setLanguageBusy(false);
    }
  }

  const [summaryError, setSummaryError] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([getDailyProgress(), getPrefs()])
        .then(([daily, prefs]) => {
          if (!active) return;
          setSummary({
            target: daily.target ?? 10,
            cap: prefs.newCardsPerDay,
            level: prefs.learningLevel,
            minutes: prefs.studyMinutes,
          });
          setSummaryError(false);
        })
        .catch(() => {
          if (active) setSummaryError(true);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  async function openLink(url: string) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t('settings.linkError'), url.replace(/^mailto:/, ''));
    }
  }

  async function exportBackup() {
    try {
      const [decks, learningEvents] = await Promise.all([loadDecks(), getLearningEvents()]);
      const payload = {
        kind: 'colombian-spanish-backup',
        version: 2,
        exportedAt: new Date().toISOString(),
        decks,
        learningEvents,
      };
      await Clipboard.setStringAsync(JSON.stringify(payload));
      Alert.alert(t('settings.alert.backupCopied.title'), t('settings.alert.backupCopied.message'));
    } catch {
      Alert.alert(t('settings.alert.backupError.title'), t('settings.alert.backupError.message'));
    }
  }

  async function importBackup() {
    let raw: string;
    try {
      raw = await Clipboard.getStringAsync();
    } catch {
      return Alert.alert(
        t('settings.alert.backupError.title'),
        t('settings.alert.backupError.message'),
      );
    }
    if (raw.length > MAX_BACKUP_CHARACTERS) {
      return Alert.alert(
        t('settings.alert.backupTooLarge.title'),
        t('settings.alert.backupTooLarge.message'),
      );
    }
    if (!raw?.trim()) {
      return Alert.alert(
        t('settings.alert.emptyClipboard.title'),
        t('settings.alert.emptyClipboard.message'),
      );
    }
    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return Alert.alert(
        t('settings.alert.invalidJson.title'),
        t('settings.alert.invalidJson.message'),
      );
    }
    if (!parsed || parsed.kind !== 'colombian-spanish-backup') {
      return Alert.alert(
        t('settings.alert.notBackup.title'),
        t('settings.alert.notBackup.message'),
      );
    }
    if (parsed.version === 3) {
      try {
        setFilePreview(parseBackupText(raw));
      } catch {
        setFileError(t('settings.alert.invalidBackup.message'));
      }
      return;
    }
    if (!Array.isArray(parsed.decks) || ![undefined, 1, 2].includes(parsed.version)) {
      return Alert.alert(
        t('settings.alert.invalidBackup.title'),
        t('settings.alert.invalidBackup.message'),
      );
    }
    try {
      validateBackupDecks(parsed.decks);
      if (parsed.version === 2) validateLearningEvents(parsed.learningEvents);
    } catch {
      return Alert.alert(
        t('settings.alert.invalidBackup.title'),
        t('settings.alert.invalidBackup.message'),
      );
    }
    Alert.alert(
      t('settings.alert.importConfirm.title'),
      t('settings.alert.importConfirm.message'),
      [
        { text: t('settings.alert.cancel'), style: 'cancel' },
        {
          text: t('settings.alert.import'),
          style: 'destructive',
          onPress: () =>
            runFileAction(async () => {
              try {
                await restoreBackup(
                  parsed.decks,
                  parsed.version === 2 ? parsed.learningEvents : undefined,
                );
                Alert.alert(
                  t('settings.alert.imported.title'),
                  t('settings.alert.imported.message'),
                );
              } catch {
                Alert.alert(
                  t('settings.alert.backupError.title'),
                  t('settings.alert.restoreError.message'),
                );
              }
            }),
        },
      ],
    );
  }

  async function runFileAction(action: () => Promise<void>) {
    if (fileAction.current || languageAction.current) return;
    fileAction.current = true;
    setFileBusy(true);
    setFileError(null);
    try {
      await action();
    } catch (error) {
      if (
        (error instanceof BackupFileError || error instanceof BackupInputError) &&
        error.code === 'tooLarge'
      ) {
        setFileError(
          `${t('settings.alert.fileTooLarge.title')}\n${t('settings.alert.fileTooLarge.message')}`,
        );
      } else if (error instanceof BackupFileError && error.code === 'unavailable') {
        setFileError(
          `${t('settings.alert.sharingUnavailable.title')}\n${t('settings.alert.sharingUnavailable.message')}`,
        );
      } else if (error instanceof BackupInputError) {
        setFileError(
          `${t('settings.alert.invalidBackup.title')}\n${t('settings.alert.invalidBackup.message')}`,
        );
      } else {
        setFileError(
          `${t('settings.alert.backupError.title')}\n${t('settings.alert.backupError.message')}`,
        );
      }
    } finally {
      fileAction.current = false;
      setFileBusy(false);
    }
  }

  async function applyFileBackup(
    backup: BackupSnapshot,
    mode: 'replace' | 'merge-new' | 'replace-state',
  ) {
    try {
      if (mode === 'replace-state')
        await restoreBackup(backup.decks, backup.learningEvents, mode, backup.applicationState);
      else await restoreBackup(backup.decks, backup.learningEvents, mode);
      setFilePreview(null);
      Alert.alert(
        t('settings.alert.imported.title'),
        t(mode === 'replace-state' ? 'settings.file.restart' : 'settings.alert.imported.message'),
      );
    } catch {
      setFileError(t('settings.alert.restoreError.message'));
    }
  }

  function confirmReplacement(backup: BackupSnapshot, mode: 'replace' | 'replace-state') {
    const full = mode === 'replace-state';
    const action = t(full ? 'settings.file.restoreState' : 'settings.file.replace');
    Alert.alert(action, t(full ? 'settings.file.confirmState' : 'settings.file.confirmDecks'), [
      { text: t('settings.alert.cancel'), style: 'cancel' },
      {
        text: action,
        style: 'destructive',
        onPress: () => runFileAction(() => applyFileBackup(backup, mode)),
      },
    ]);
  }

  async function importFile() {
    const raw = await pickBackupFile();
    if (raw !== null) setFilePreview(parseBackupText(raw));
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.wrap}>
      {fileError && (
        <View style={styles.errorPanel}>
          <ScrollView>
            <Text accessibilityRole="alert" style={styles.fileError}>
              {fileError}
            </Text>
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            onPress={() => setFileError(null)}
            style={styles.previewButton}
          >
            <Text style={styles.rowTitle}>{t('common.close')}</Text>
          </Pressable>
        </View>
      )}
      {filePreview && (
        <ScrollView
          key={`preview-${fontScale}`}
          style={styles.previewPanel}
          contentContainerStyle={{ gap: 12 }}
        >
          <Text accessibilityRole="header" style={styles.rowTitle}>
            {t('settings.file.previewTitle')}
          </Text>
          <Text style={styles.rowSubtitle}>
            {t('settings.file.preview', {
              date: filePreview.exportedAt ?? t('settings.file.unknownDate'),
              decks: filePreview.decks.length,
              cards: filePreview.decks.reduce((sum, deck) => sum + deck.cards.length, 0),
              events: filePreview.learningEvents?.length ?? 0,
            })}
          </Text>
          <Text style={styles.rowSubtitle}>
            {t(
              filePreview.version === 3
                ? 'settings.file.stateIncluded'
                : 'settings.file.stateOmitted',
            )}
          </Text>
          <Pressable
            accessibilityRole="button"
            style={styles.previewButton}
            disabled={fileBusy}
            onPress={() => runFileAction(() => applyFileBackup(filePreview, 'merge-new'))}
          >
            <Text style={{ color: colors.brand }}>{t('settings.file.merge')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.previewButton}
            disabled={fileBusy}
            onPress={() => confirmReplacement(filePreview, 'replace')}
          >
            <Text style={{ color: colors.restoreDanger }}>{t('settings.file.replace')}</Text>
          </Pressable>
          {filePreview.version === 3 && (
            <Pressable
              accessibilityRole="button"
              style={styles.previewButton}
              disabled={fileBusy}
              onPress={() => confirmReplacement(filePreview, 'replace-state')}
            >
              <Text style={{ color: colors.restoreDanger }}>{t('settings.file.restoreState')}</Text>
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            style={styles.previewButton}
            disabled={fileBusy}
            onPress={() => {
              setFilePreview(null);
              setFileError(null);
            }}
          >
            <Text style={{ color: colors.textPrimary }}>{t('settings.alert.cancel')}</Text>
          </Pressable>
        </ScrollView>
      )}
      {!filePreview && (
        <ScrollView
          key={`settings-${fontScale}`}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator
        >
          <BarrioHeader>{t('settings.title')}</BarrioHeader>
          <Text accessibilityRole="header" style={styles.groupLabel}>
            {t('settings.language.title')}
          </Text>
          <View style={[styles.languageBar, fontScale >= 1.4 && styles.stacked]}>
            {(['es', 'en'] as const).map((code) => {
              const selected = language === code;
              const label = code === 'es' ? 'Español' : 'English';
              return (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityLanguage={code}
                  accessibilityState={{ selected, disabled: languageBusy || fileBusy }}
                  disabled={languageBusy || fileBusy}
                  onPress={() => void changeLanguage(code)}
                  style={({ pressed }) => [
                    styles.languageChoice,
                    fontScale < 1.4 && styles.equalWidth,
                    pressed && styles.pressed,
                    selected && styles.selected,
                  ]}
                >
                  <Text style={[styles.languageLabel, selected && styles.selectedLabel]}>
                    {selected ? '✓  ' : ''}
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text accessibilityRole="header" style={styles.groupLabel}>
            {t('settings.section.learning')}
          </Text>
          <View style={styles.groupCard}>
            <SettingsRow
              emoji="🧭"
              title={t('settings.profile')}
              subtitle={
                !summaryError && summary
                  ? t('settings.profileSummary', {
                      level: t(`profile.level.${summary.level}`),
                      minutes: summary.minutes,
                    })
                  : undefined
              }
              onPress={() => nav.navigate('LearningPreferences')}
            />
            <Divider />
            <SettingsRow
              emoji="🎯"
              title={t('settings.limits.title')}
              subtitle={
                summaryError
                  ? t('settings.learningSummaryUnavailable')
                  : summary &&
                    t('settings.limits.summary', {
                      target: summary.target,
                      cap: summary.cap,
                    })
              }
              onPress={() => nav.navigate('DailyGoal')}
            />
            <Divider />
            <SettingsRow
              emoji="🔔"
              title={t('settings.reminders.title')}
              subtitle={t('settings.reminders.subtitle')}
              onPress={() => nav.navigate('Notifications')}
            />
          </View>

          <Text accessibilityRole="header" style={styles.groupLabel}>
            {t('settings.section.app')}
          </Text>
          <View style={styles.groupCard}>
            <SettingsRow
              emoji="🎨"
              title={t('theme.title')}
              subtitle={t('theme.summary', {
                theme: t(`theme.${appTheme.id}`),
                appearance: t(`theme.${appTheme.appearance}`),
              })}
              onPress={() => nav.navigate('ThemeSettings')}
            />
            <Divider />
            <SettingsRow
              emoji="🔊"
              title={t('audio.title')}
              subtitle={t('audio.settingsNote')}
              onPress={() => nav.navigate('AudioPreferences')}
            />
          </View>

          <Text accessibilityRole="header" style={styles.groupLabel}>
            {t('settings.section.library')}
          </Text>
          <View style={styles.groupCard}>
            <SettingsRow
              emoji="📚"
              title={t('settings.manageDecks.title')}
              subtitle={t('settings.manageDecks.subtitle')}
              onPress={() => nav.navigate('ManageDecks')}
            />
            <Divider />
            <SettingsRow
              emoji="📖"
              title={t(
                isFreeOnlyRelease
                  ? 'library.freeOnlyLink'
                  : hasFullLibrary
                    ? 'library.mine'
                    : 'library.link',
              )}
              subtitle={t(
                isFreeOnlyRelease
                  ? 'library.freeOnlyLinkSubtitle'
                  : hasFullLibrary
                    ? 'library.unlocked'
                    : 'library.linkSubtitle',
              )}
              onPress={() => nav.navigate('Library')}
            />
          </View>

          <Text accessibilityRole="header" style={styles.groupLabel}>
            {t('settings.section.backups')}
          </Text>
          <View style={styles.groupCard}>
            <SettingsRow
              emoji="📄"
              title={t('settings.file.export')}
              subtitle={t('settings.file.exportSub')}
              disabled={fileBusy || languageBusy}
              onPress={() =>
                runFileAction(async () => {
                  const snapshot = await captureBackupSnapshot();
                  await shareBackupFile(JSON.stringify(snapshot), t('settings.file.export'));
                })
              }
            />
            <Divider />
            <SettingsRow
              emoji="📂"
              title={t('settings.file.import')}
              subtitle={t('settings.file.importSub')}
              disabled={fileBusy || languageBusy}
              onPress={() => runFileAction(importFile)}
            />
            <Divider />
            <SettingsRow
              emoji="📋"
              title={t('settings.clipboard')}
              expanded={clipboardOpen}
              onPress={() => setClipboardOpen((open) => !open)}
              disabled={fileBusy}
            />
            {clipboardOpen && (
              <>
                <Divider />
                <SettingsRow
                  emoji="💾"
                  title={t('settings.export.title')}
                  subtitle={t('settings.export.subtitle')}
                  disabled={fileBusy || languageBusy}
                  onPress={() => runFileAction(exportBackup)}
                />
                <Divider />
                <SettingsRow
                  emoji="📥"
                  title={t('settings.import.title')}
                  disabled={fileBusy || languageBusy}
                  onPress={() => runFileAction(importBackup)}
                />
              </>
            )}
          </View>

          <Text accessibilityRole="header" style={styles.groupLabel}>
            {t('settings.section.about')}
          </Text>
          <View style={styles.groupCard}>
            <SettingsRow
              emoji="✉️"
              title={t('settings.support')}
              role="link"
              onPress={() => void openLink('mailto:mike@colibricodellc.com')}
            />
            <Divider />
            <SettingsRow
              emoji="🔒"
              title={t('settings.privacy')}
              role="link"
              onPress={() =>
                void openLink('https://colibricodellc.com/privacy-policy/#colombian-spanish')
              }
            />
          </View>
          <View accessible style={styles.version}>
            <Text style={styles.rowSubtitle}>{t('settings.version.title')}</Text>
            <Text style={styles.rowSubtitle}>{buildLabel}</Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const makeStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    previewPanel: {
      flex: 1,
      margin: 16,
      padding: 16,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.brand,
    },
    previewButton: { minHeight: 48, justifyContent: 'center', padding: 8 },
    errorPanel: {
      maxHeight: '45%',
      paddingHorizontal: 16,
      paddingTop: 12,
      backgroundColor: colors.surface,
    },
    fileError: { color: colors.textPrimary, fontSize: 16 },
    wrap: { flex: 1, backgroundColor: colors.bg },
    scroll: {
      width: '100%',
      maxWidth: 680,
      alignSelf: 'center',
      paddingHorizontal: 18,
      paddingTop: 10,
      paddingBottom: 36,
    },
    languageBar: {
      flexDirection: 'row',
      borderRadius: 18,
      backgroundColor: colors.surface,
      padding: 4,
      gap: 4,
      marginBottom: 22,
      borderWidth: 1,
      borderColor: colors.panelEdge,
    },
    equalWidth: { flexBasis: 0 },
    stacked: { flexDirection: 'column' },
    languageChoice: {
      flexGrow: 1,
      flexBasis: 'auto',
      minHeight: 48,
      padding: 10,
      borderRadius: 14,
      justifyContent: 'center',
      alignItems: 'center',
    },
    languageLabel: {
      color: colors.textPrimary,
      fontSize: 16,
      fontWeight: '700',
      textAlign: 'center',
    },
    selected: { backgroundColor: colors.brand },
    selectedLabel: { color: colors.onBrand },
    pressed: { backgroundColor: colors.surfacePressed },
    disabled: { opacity: 0.65 },
    version: { alignItems: 'center', gap: 2 },

    groupLabel: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 1,
      marginBottom: 8,
      marginLeft: 4,
    },
    groupCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.panelEdge,
      borderRadius: 18,
      marginBottom: 20,
      overflow: 'hidden',
    },

    settingsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 48,
      paddingVertical: 13,
      paddingHorizontal: 16,
    },
    rowEmoji: { fontSize: 20, width: 28, textAlign: 'center' },
    rowInfo: { flex: 1, gap: 4 },
    rowTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '600' },
    rowSubtitle: { color: colors.textSecondary, fontSize: 14 },
    chevron: { color: colors.textSecondary, fontSize: 21, fontWeight: '500' },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginLeft: 16,
    },
    indented: { marginLeft: 56 },
  });
