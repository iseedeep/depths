import React, { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, sans } from '@/lib/theme';

export function RowCard({
  title,
  subtitle,
  onPress,
  right,
}: PropsWithChildren<{ title: string; subtitle?: string; onPress?: () => void; right?: string }>) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.dot} />
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <Text style={styles.right}>{right ?? '›'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 64,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: colors.background,
  },
  pressed: { opacity: 0.62 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: colors.text, marginRight: 13 },
  copy: { flex: 1 },
  title: { fontFamily: sans, fontSize: 14, color: colors.text, fontWeight: '500' },
  subtitle: { fontFamily: sans, fontSize: 12, color: colors.muted, marginTop: 3, lineHeight: 17 },
  right: { fontFamily: sans, color: colors.muted, fontSize: 20, marginLeft: 8 },
});
