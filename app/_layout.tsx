import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PropsWithChildren, useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { DepthProvider } from '@/context/DepthContext';
import { colors } from '@/lib/theme';

function AuthGate({ children }: PropsWithChildren) {
  const { session, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const publicRoute = pathname === '/' || pathname === '/auth';
    if (!session && !publicRoute) router.replace('/auth');
    if (session && pathname === '/auth') router.replace('/home');
  }, [loading, pathname, router, session]);

  if (loading) {
    return <View style={styles.loading}><ActivityIndicator color={colors.text} /></View>;
  }
  return <>{children}</>;
}

function AppStack() {
  return (
    <AuthGate>
      <DepthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="auth" options={{ animation: 'fade' }} />
          <Stack.Screen name="carry" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="place-item" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="map-point/[id]" options={{ animation: 'fade' }} />
          <Stack.Screen name="map-shelf/[pointId]" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="unplaced" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="map-room/[pointId]/[kind]" options={{ animation: 'fade' }} />
        </Stack>
      </DepthProvider>
    </AuthGate>
  );
}

export default function RootLayout() {
  // SafeAreaProvider is required for useSafeAreaInsets (Carry, Place item) to
  // report real insets; without it they silently receive initial values.
  return <SafeAreaProvider><AuthProvider><AppStack /></AuthProvider></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
});
