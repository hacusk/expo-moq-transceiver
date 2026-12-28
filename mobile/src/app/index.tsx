import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DEFAULT_RELAY, Radio } from '@/constants/radio';
import { codeError, normalizeCallsign, normalizeCode, normalizeRelay, relayError, suggestCode } from '@/lib/room';

export default function JoinScreen() {
  const [code, setCode] = useState('');
  const [callsign, setCallsign] = useState('');
  const [relay, setRelay] = useState(DEFAULT_RELAY);
  const [error, setError] = useState<string | null>(null);

  const join = () => {
    const nextCodeError = codeError(code);
    const nextRelayError = relayError(relay);
    const message = nextCodeError ?? nextRelayError;
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    router.push({
      pathname: '/channel',
      params: {
        code: normalizeCode(code),
        callsign: normalizeCallsign(callsign),
        relay: normalizeRelay(relay),
      },
    });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.kicker}>MEDIA OVER QUIC</Text>
          <Text style={styles.title}>MoQ無線</Text>
          <Text style={styles.lead}>
            同じコードを入れた人どうしで、同時に話せます。押している間だけ自分の声が流れます。
          </Text>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>コード</Text>
              <Pressable onPress={() => setCode(suggestCode())} hitSlop={8}>
                <Text style={styles.link}>コードを作る</Text>
              </Pressable>
            </View>
            <TextInput
              value={code}
              onChangeText={setCode}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              placeholder="例: 4F7K"
              placeholderTextColor={Radio.muted}
              style={styles.input}
              maxLength={24}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>名前</Text>
            <TextInput
              value={callsign}
              onChangeText={setCallsign}
              autoCorrect={false}
              placeholder="相手に表示されます"
              placeholderTextColor={Radio.muted}
              style={styles.input}
              maxLength={16}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>リレー</Text>
            <TextInput
              value={relay}
              onChangeText={setRelay}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              placeholder={DEFAULT_RELAY}
              placeholderTextColor={Radio.muted}
              style={styles.input}
            />
            <Text style={styles.hint}>
              Cloudflare のリレーは
              https://draft-18.cloudflare.mediaoverquic.com/発行したトークン
              です。話す人には publish と subscribe の両方が付いたトークンを使います。
            </Text>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={join}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
            <Text style={styles.buttonLabel}>このコードで入る</Text>
          </Pressable>

          <Text style={styles.footnote}>
            react-native-moq はネイティブモジュールです。Expo Go では動かないので、npx expo
            run:ios か npx expo run:android で開発ビルドを入れてください。
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Radio.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 28,
    gap: 18,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  kicker: {
    color: Radio.amber,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  title: {
    color: Radio.text,
    fontSize: 40,
    fontWeight: '700',
    lineHeight: 46,
  },
  lead: {
    color: Radio.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  field: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: Radio.text,
    fontSize: 14,
    fontWeight: '700',
  },
  link: {
    color: Radio.amber,
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    backgroundColor: Radio.panel,
    color: Radio.text,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Radio.line,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
  },
  hint: {
    color: Radio.muted,
    fontSize: 13,
    lineHeight: 18,
  },
  error: {
    color: Radio.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  button: {
    backgroundColor: Radio.amber,
    borderRadius: 16,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  buttonPressed: {
    backgroundColor: Radio.amberPressed,
  },
  buttonLabel: {
    color: '#1a1403',
    fontSize: 17,
    fontWeight: '800',
  },
  footnote: {
    color: Radio.muted,
    fontSize: 13,
    lineHeight: 19,
  },
});
