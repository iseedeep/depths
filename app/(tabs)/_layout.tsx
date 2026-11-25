import { Tabs, router } from 'expo-router';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRef } from 'react';
import { colors, sans } from '@/lib/theme';

const TabMark = ({ symbol, focused }: { symbol: string; focused: boolean }) => (
  <View style={[styles.markWrap, focused && styles.markWrapActive]}>
    <Text style={[styles.mark, focused && styles.markActive]}>{symbol}</Text>
  </View>
);

function CreateButton() {
  const scale = useRef(new Animated.Value(1)).current;

  function pressIn() {
    Animated.spring(scale, { toValue: 0.9, useNativeDriver: true, speed: 30, bounciness: 4 }).start();
  }

  function pressOut() {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 26, bounciness: 6 }).start();
  }

  return (
    <View style={styles.createSlot}>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable
          accessibilityLabel="Leave a Path"
          onPressIn={pressIn}
          onPressOut={pressOut}
          onPress={() => router.push('/create-path')}
          style={styles.createButton}
        >
          <Text style={styles.createPlus}>＋</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: sans, fontSize: 8.5, marginTop: -3 },
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopWidth: 0,
          height: 74,
          paddingTop: 6,
          paddingBottom: 9,
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: -6 },
          elevation: 10,
        },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: ({ focused }) => <TabMark symbol="⌂" focused={focused} /> }} />
      <Tabs.Screen name="paths" options={{ title: 'Paths', tabBarIcon: ({ focused }) => <TabMark symbol="▤" focused={focused} /> }} />
      <Tabs.Screen name="compose" options={{ title: '', tabBarButton: () => <CreateButton /> }} />
      <Tabs.Screen name="map" options={{ title: 'Map', tabBarIcon: ({ focused }) => <TabMark symbol="◇" focused={focused} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'You', tabBarIcon: ({ focused }) => <TabMark symbol="○" focused={focused} /> }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  markWrap: { width: 30, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  markWrapActive: { backgroundColor: colors.soft },
  mark: { fontSize: 16, color: colors.muted, lineHeight: 18 },
  markActive: { color: colors.text },
  createSlot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  createButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', marginTop: -8, shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 5 },
  createPlus: { color: colors.inverse, fontFamily: sans, fontSize: 26, lineHeight: 28, fontWeight: '300' },
});
