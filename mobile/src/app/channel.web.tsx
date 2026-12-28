import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Radio } from '@/constants/radio';
import { firstParam, normalizeCode } from '@/lib/room';

export default function ChannelWebScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const code = normalizeCode(firstParam(params.code));

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.kicker}>CHANNEL {code}</Text>
        <Text style={styles.title}>開発ビルドで話せます</Text>
        <Text style={styles.body}>
          このチャンネルは react-native-moq で音声を送ります。iOS か Android
          の開発ビルドで開いてください。Expo Go とブラウザにはそのネイティブ機能がありません。
        </Text>
        <Pressable onPress={() => router.back()} style={styles.button}>
          <Text style={styles.buttonLabel}>戻る</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Radio.bg,
  },
  content: {
    flex: 1,
    padding: 24,
    gap: 16,
    justifyContent: 'center',
    maxWidth: 520,
    alignSelf: 'center',
  },
  kicker: {
    color: Radio.amber,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    color: Radio.text,
    fontSize: 32,
    fontWeight: '800',
  },
  body: {
    color: Radio.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  button: {
    alignSelf: 'flex-start',
    backgroundColor: Radio.amber,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  buttonLabel: {
    color: '#1a1403',
    fontWeight: '800',
  },
});
