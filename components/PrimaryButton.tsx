import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, sans } from '@/lib/theme';

export function PrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, disabled && styles.disabled, pressed && !disabled && styles.pressed]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: 3,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: colors.inverse,
    fontFamily: sans,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  disabled: { opacity: 0.22 },
  pressed: { opacity: 0.72 },
});
