import React, { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, Text, TextStyle } from 'react-native';
import { colors, sans, serif } from '@/lib/theme';

export function Title({ children, style }: PropsWithChildren<{ style?: StyleProp<TextStyle> }>) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

export function Heading({ children, style }: PropsWithChildren<{ style?: StyleProp<TextStyle> }>) {
  return <Text style={[styles.heading, style]}>{children}</Text>;
}

export function Body({ children, style }: PropsWithChildren<{ style?: StyleProp<TextStyle> }>) {
  return <Text style={[styles.body, style]}>{children}</Text>;
}

export function Muted({ children, style }: PropsWithChildren<{ style?: StyleProp<TextStyle> }>) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: { fontFamily: serif, fontSize: 34, lineHeight: 40, color: colors.text, fontWeight: '400' },
  heading: { fontFamily: serif, fontSize: 23, lineHeight: 29, color: colors.text, fontWeight: '400' },
  body: { fontFamily: sans, fontSize: 15, lineHeight: 22, color: colors.text },
  muted: { fontFamily: sans, fontSize: 13, lineHeight: 19, color: colors.muted },
});
