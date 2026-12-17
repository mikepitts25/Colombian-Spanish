import { puebloColors } from '../styles/cafeTheme';
import React from 'react';
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';

export const displayFace = Platform.select({
  ios: 'Georgia-Bold',
  android: 'serif',
  default: 'Georgia',
});

// A coffee-region hillside with painted facades, tiled roofs and tall palms.
export function Pueblo() {
  const { id, appearance } = useAppTheme();
  const { fontScale, width } = useWindowDimensions();
  if (id === 'classic' || fontScale > 1.2 || width < 365) return null;
  const paint = puebloColors[appearance];
  return (
    <View
      style={styles.landscape}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.sun, { backgroundColor: paint.sun }]} />
      <View style={[styles.hill, { left: 24, bottom: -45, backgroundColor: paint.far }]} />
      <View style={[styles.hill, { left: -7, bottom: -53, backgroundColor: paint.near }]} />
      <View style={[styles.hill, { left: 67, bottom: -51, backgroundColor: paint.near }]} />
      {[
        { x: 78, y: 4, h: 38 },
        { x: 91, y: 10, h: 26 },
      ].map(({ x, y, h }) => (
        <View key={x} style={{ position: 'absolute', top: y, left: x }}>
          <View
            style={{
              width: 2,
              height: h,
              backgroundColor: paint.leaves,
              transform: [{ rotate: '6deg' }],
            }}
          />
          {[-65, -28, 20, 58, 100].map((angle) => (
            <View
              key={angle}
              style={[
                styles.leaf,
                { backgroundColor: paint.leaves, transform: [{ rotate: angle + 'deg' }] },
              ]}
            />
          ))}
        </View>
      ))}
      {[paint.gold, paint.blue, paint.coral].map((wall, i) => (
        <View
          key={wall}
          style={[
            styles.house,
            { left: 12 + i * 20, height: [14, 21, 17][i], backgroundColor: wall },
          ]}
        >
          <View style={[styles.roof, { backgroundColor: paint.tile }]} />
          <View style={[styles.door, { backgroundColor: paint.leaves }]} />
          <View style={[styles.window, { backgroundColor: paint.window }]} />
        </View>
      ))}
    </View>
  );
}

export default function BarrioHeader({ children }: { children: React.ReactNode }) {
  const { colors, id } = useAppTheme();
  return (
    <View style={styles.row}>
      <Text
        accessibilityRole="header"
        style={[
          styles.heading,
          { color: colors.textPrimary },
          id === 'barrio' && { fontFamily: displayFace },
        ]}
      >
        {children}
      </Text>
      <Pueblo />
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16 },
  heading: { flex: 1, fontSize: 27, fontWeight: '800' },
  landscape: {
    width: 104,
    height: 47,
    overflow: 'hidden',
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  sun: { position: 'absolute', left: 9, top: 4, width: 22, height: 22, borderRadius: 11 },
  hill: { position: 'absolute', borderRadius: 45, width: 84, height: 74 },
  leaf: {
    position: 'absolute',
    left: -2,
    top: -1,
    width: 5,
    height: 13,
    borderTopLeftRadius: 5,
    borderBottomRightRadius: 5,
    transformOrigin: 'top center',
  },
  house: { position: 'absolute', bottom: 0, width: 20 },
  roof: { position: 'absolute', top: -2, left: -2, right: -2, height: 4, borderRadius: 2 },
  door: {
    position: 'absolute',
    bottom: 0,
    left: 3,
    width: 5,
    height: 9,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  window: { position: 'absolute', right: 3, bottom: 5, width: 5, height: 5 },
});
