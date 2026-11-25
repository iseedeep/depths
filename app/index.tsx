import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { PrimaryButton } from '@/components/PrimaryButton';
import { Title } from '@/components/Typography';
import { useAuth } from '@/context/AuthContext';
import { colors } from '@/lib/theme';

export default function LaunchScreen() {
  const { session, loading } = useAuth();

  useEffect(() => {
    if (!loading && session) router.replace('/home');
  }, [loading, session]);

  return (
    <Screen scroll={false}>
      <View style={styles.wrap}>
        <View style={styles.center}>
          <Title style={styles.logo}>Depth</Title>
        </View>
        <View style={styles.bottom}>
          {loading || session ? <ActivityIndicator color={colors.text} /> : <PrimaryButton label="Begin" onPress={() => router.push('/auth')} />}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 24 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { fontSize: 49, lineHeight: 56 },
  bottom: { paddingBottom: 28, minHeight: 72, justifyContent: 'center' },
});
