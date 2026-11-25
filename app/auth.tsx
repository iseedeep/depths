import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/context/AuthContext';
import { colors, sans, serif } from '@/lib/theme';

type Mode = 'signin' | 'create';

function cleanHandle(value: string) {
  return value.trim().toLowerCase().replace(/^@/, '');
}

export default function AuthScreen() {
  const { signIn, signUp, configured } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    if (!configured || !email.trim() || password.length < 8) return false;
    if (mode === 'create') {
      const h = cleanHandle(handle);
      return Boolean(displayName.trim()) && /^[a-z0-9_.]{3,30}$/.test(h);
    }
    return true;
  }, [configured, email, password, mode, displayName, handle]);

  async function submit() {
    if (!canSubmit || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
        router.replace('/home');
      } else {
        const result = await signUp({ displayName, handle: cleanHandle(handle), email, password });
        if (result === 'signed-in') {
          router.replace('/home');
        } else {
          setNotice('Check your email to confirm your account. Then return here and sign in.');
          setMode('signin');
          setPassword('');
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Something went wrong.';
      Alert.alert(mode === 'signin' ? 'Could not sign in' : 'Could not create account', message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen contentStyle={styles.screen}>
        <View style={styles.topbar}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.roundButton}><Text style={styles.back}>‹</Text></Pressable>
          <Text style={styles.wordmark}>Depth</Text>
          <View style={styles.roundButtonGhost} />
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{mode === 'signin' ? 'WELCOME BACK' : 'ENTER DEPTH'}</Text>
          <Text style={styles.title}>{mode === 'signin' ? 'Return to your Map.' : 'Leave a name behind.'}</Text>
          <Text style={styles.copy}>{mode === 'signin' ? 'Your private Map stays attached to your account.' : 'One account for reading, carrying, thinking, and publishing.'}</Text>
        </View>

        <View style={styles.switcher}>
          <Pressable onPress={() => { setMode('signin'); setNotice(null); }} style={[styles.switchTab, mode === 'signin' && styles.switchActive]}>
            <Text style={[styles.switchText, mode === 'signin' && styles.switchTextActive]}>Sign in</Text>
          </Pressable>
          <Pressable onPress={() => { setMode('create'); setNotice(null); }} style={[styles.switchTab, mode === 'create' && styles.switchActive]}>
            <Text style={[styles.switchText, mode === 'create' && styles.switchTextActive]}>Create account</Text>
          </Pressable>
        </View>

        <View style={styles.formCard}>
          {mode === 'create' ? (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>NAME</Text>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="What should people call you?"
                  placeholderTextColor={colors.tertiary}
                  autoCapitalize="words"
                  style={styles.input}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>HANDLE</Text>
                <View style={styles.handleRow}>
                  <Text style={styles.at}>@</Text>
                  <TextInput
                    value={handle}
                    onChangeText={(value) => setHandle(value.replace(/\s/g, ''))}
                    placeholder="yourname"
                    placeholderTextColor={colors.tertiary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[styles.input, styles.handleInput]}
                  />
                </View>
                {handle.length > 0 && !/^[a-z0-9_.]{3,30}$/.test(cleanHandle(handle)) ? <Text style={styles.hint}>3–30 characters · lowercase letters, numbers, _ or .</Text> : null}
              </View>
            </>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>EMAIL</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.tertiary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>PASSWORD</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              placeholderTextColor={colors.tertiary}
              secureTextEntry
              textContentType={mode === 'signin' ? 'password' : 'newPassword'}
              style={styles.input}
              onSubmitEditing={submit}
            />
          </View>
        </View>

        {notice ? <View style={styles.notice}><Text style={styles.noticeText}>{notice}</Text></View> : null}
        {!configured ? <View style={styles.notice}><Text style={styles.noticeText}>Supabase is not configured in this build.</Text></View> : null}

        <Pressable disabled={!canSubmit || busy} onPress={submit} style={[styles.primary, (!canSubmit || busy) && styles.primaryDisabled]}>
          {busy ? <ActivityIndicator color={colors.inverse} /> : <Text style={styles.primaryText}>{mode === 'signin' ? 'Enter Depth' : 'Create account'}</Text>}
        </Pressable>

        <Text style={styles.footnote}>Your Map and carried material are private to your account. Public Paths and responses remain public.</Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  screen: { paddingHorizontal: 18, paddingTop: 4 },
  topbar: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  roundButton: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  roundButtonGhost: { width: 38, height: 38 },
  back: { fontFamily: sans, fontSize: 28, lineHeight: 30, color: colors.text, marginTop: -2 },
  wordmark: { fontFamily: serif, fontSize: 20, color: colors.text },
  hero: { marginTop: 50, paddingHorizontal: 4 },
  eyebrow: { fontFamily: sans, fontSize: 8.5, letterSpacing: 1.25, color: colors.tertiary },
  title: { fontFamily: serif, fontSize: 36, lineHeight: 42, color: colors.text, marginTop: 9, maxWidth: 310 },
  copy: { fontFamily: sans, fontSize: 11.5, lineHeight: 18, color: colors.muted, marginTop: 10, maxWidth: 310 },
  switcher: { alignSelf: 'flex-start', marginTop: 28, flexDirection: 'row', borderRadius: 18, backgroundColor: colors.soft, padding: 3 },
  switchTab: { minHeight: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 17 },
  switchActive: { backgroundColor: colors.background, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  switchText: { fontFamily: sans, fontSize: 10, color: colors.muted },
  switchTextActive: { color: colors.text, fontWeight: '600' },
  formCard: { marginTop: 14, borderRadius: 24, backgroundColor: colors.soft, padding: 16, gap: 17 },
  field: { gap: 7 },
  label: { fontFamily: sans, fontSize: 8, letterSpacing: 1.05, color: colors.tertiary },
  input: { minHeight: 42, borderRadius: 14, backgroundColor: colors.background, paddingHorizontal: 13, fontFamily: sans, fontSize: 13, color: colors.text },
  handleRow: { minHeight: 42, borderRadius: 14, backgroundColor: colors.background, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center' },
  at: { fontFamily: sans, fontSize: 13, color: colors.muted, marginRight: 2 },
  handleInput: { flex: 1, paddingHorizontal: 0, backgroundColor: 'transparent' },
  hint: { fontFamily: sans, fontSize: 9, color: colors.muted, lineHeight: 13 },
  notice: { marginTop: 12, borderRadius: 17, backgroundColor: colors.soft, paddingHorizontal: 14, paddingVertical: 12 },
  noticeText: { fontFamily: sans, fontSize: 10.5, lineHeight: 16, color: colors.muted },
  primary: { minHeight: 50, borderRadius: 25, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  primaryDisabled: { opacity: 0.35 },
  primaryText: { fontFamily: sans, fontSize: 11.5, color: colors.inverse, fontWeight: '700' },
  footnote: { fontFamily: sans, fontSize: 9.5, lineHeight: 15, color: colors.tertiary, textAlign: 'center', marginTop: 13, paddingHorizontal: 20, paddingBottom: 22 },
});
