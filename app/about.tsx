import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { colors, sans, serif } from '@/lib/theme';

export default function AboutScreen() {
  return (
    <Screen>
      <Pressable onPress={() => router.back()}><Text style={styles.back}>← Back</Text></Pressable>
      <Text style={styles.title}>How Depth works</Text>
      <Text style={styles.lead}>Encounter other minds. Keep only what becomes meaningful in yours.</Text>

      <View style={styles.section}>
        <Text style={styles.number}>01</Text>
        <Text style={styles.heading}>Paths are free in form.</Text>
        <Text style={styles.body}>A Path can be a poem, experience, passage, essay, fragment, or research. Table holds informal human work. Study holds work that wants to be read with sources and argument.</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.number}>02</Text>
        <Text style={styles.heading}>Listening is enough.</Text>
        <Text style={styles.body}>You do not have to answer anything. Read, leave, comment at the table, or carry something only when it stays with you.</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.number}>03</Text>
        <Text style={styles.heading}>The Map has a center.</Text>
        <Text style={styles.body}>It begins with I. Around it, keep only a few major points such as Freedom, Home, Desire, or words that mean something only to you.</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.number}>04</Text>
        <Text style={styles.heading}>The depth lives inside a point.</Text>
        <Text style={styles.body}>A point can hold your own thoughts, whole Paths, passages, comments, and sources. The graph stays small; each point opens into its own page.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { fontFamily: sans, fontSize: 11, color: colors.muted, marginBottom: 27 },
  title: { fontFamily: serif, fontSize: 35, color: colors.text },
  lead: { fontFamily: serif, fontSize: 19, lineHeight: 29, color: colors.muted, marginTop: 16, maxWidth: 350 },
  section: { marginTop: 34, borderTopWidth: 1, borderTopColor: colors.text, paddingTop: 15 },
  number: { fontFamily: sans, fontSize: 9, letterSpacing: 1.2, color: colors.muted },
  heading: { fontFamily: serif, fontSize: 22, lineHeight: 28, color: colors.text, marginTop: 9 },
  body: { fontFamily: sans, fontSize: 13, lineHeight: 21, color: colors.muted, marginTop: 9 },
});
