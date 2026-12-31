import React from 'react';
import { Image, Text } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import type { CategoryKey } from '../utils/deckCategories';
const icons = {
  home: { emoji: '🏠', image: require('../../assets/theme-icons/home.png') },
  study: { emoji: '📖', image: require('../../assets/theme-icons/study.png') },
  progress: { emoji: '📊', image: require('../../assets/theme-icons/progress.png') },
  settings: { emoji: '⚙️', image: require('../../assets/theme-icons/settings.png') },
  audio: { emoji: '🔊', image: require('../../assets/theme-icons/audio.png') },
  add: { emoji: '➕', image: require('../../assets/theme-icons/add.png') },
  back: { emoji: '←', image: require('../../assets/theme-icons/back.png') },
  search: { emoji: '🔍', image: require('../../assets/theme-icons/search.png') },
  quiz: { emoji: '🎯', image: require('../../assets/theme-icons/quiz.png') },
  retry: { emoji: '↻', image: require('../../assets/theme-icons/retry.png') },
  phrases: { emoji: '🗣️', image: require('../../assets/theme-icons/phrases.png') },
  saved: { emoji: '★', image: require('../../assets/theme-icons/saved.png') },
  decks: { emoji: '▤', image: require('../../assets/theme-icons/decks.png') },
  people: { emoji: '👥', image: require('../../assets/theme-icons/people.png') },
  bus: { emoji: '🚌', image: require('../../assets/theme-icons/bus.png') },
  coffee: { emoji: '☕', image: require('../../assets/theme-icons/coffee.png') },
  health: { emoji: '🩺', image: require('../../assets/theme-icons/health.png') },
  leaf: { emoji: '🌿', image: require('../../assets/theme-icons/leaf.png') },
  work: { emoji: '💼', image: require('../../assets/theme-icons/work.png') },
  clock: { emoji: '🕒', image: require('../../assets/theme-icons/clock.png') },
  music: { emoji: '🎵', image: require('../../assets/theme-icons/music.png') },
  phone: { emoji: '📱', image: require('../../assets/theme-icons/phone.png') },
};
export type ThemeIconName = keyof typeof icons;

const topicIcons: Record<CategoryKey, ThemeIconName | null> = {
  Colombianisms: null,
  Essentials: 'saved',
  'People & Relationships': 'people',
  'Places & Travel': 'bus',
  'Home & Daily Life': 'home',
  'Food & Drink': 'coffee',
  Communication: 'phrases',
  Health: 'health',
  Nature: 'leaf',
  'Work & School': 'work',
  'Numbers & Time': 'clock',
  'Fun & Culture': 'music',
  Tech: 'phone',
  Other: 'decks',
};

/** Keep the Colombian flag in color and the original emoji in Classic. */
export function TopicIcon({
  category,
  color,
  size = 24,
}: {
  category: { key: CategoryKey; emoji: string };
  color?: string;
  size?: number;
}) {
  const { iconStyle } = useAppTheme();
  const name = topicIcons[category.key];
  if (name && iconStyle !== 'emoji') return <ThemeIcon name={name} size={size} color={color} />;
  return (
    <Text accessible={false} allowFontScaling={false} style={{ fontSize: size }}>
      {category.emoji}
    </Text>
  );
}

/** Decorative: the containing control supplies the accessible label. */
export default function ThemeIcon({
  name,
  size = 20,
  color,
}: {
  name: ThemeIconName;
  size?: number;
  color?: string;
}) {
  const theme = useAppTheme();
  const icon = icons[name];
  if (theme.iconStyle === 'emoji')
    return (
      <Text allowFontScaling={false} accessible={false} style={{ fontSize: size }}>
        {icon.emoji}
      </Text>
    );
  return (
    <Image
      source={icon.image}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ width: size, height: size, tintColor: color ?? theme.colors.textPrimary }}
    />
  );
}
