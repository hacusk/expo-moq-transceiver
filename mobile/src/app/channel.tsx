import { requestRecordingPermissionsAsync } from 'expo-audio';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  useBroadcasts,
  useDataTrack,
  useMicrophone,
  usePublisher,
  useSession,
  type Session,
} from 'react-native-moq';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PeerAudio } from '@/components/peer-audio';
import { DEFAULT_RELAY, Radio, TARGET_LATENCY_MS } from '@/constants/radio';
import {
  broadcastPath,
  createParticipantId,
  firstParam,
  isOwnBroadcast,
  normalizeCallsign,
  normalizeCode,
  roomPrefix,
  sessionError,
} from '@/lib/room';

type TxStatus = {
  phase: string;
  detail: string | null;
};

export default function ChannelScreen() {
  useKeepAwake();
  const params = useLocalSearchParams<{ code?: string; callsign?: string; relay?: string }>();
  const code = normalizeCode(firstParam(params.code));
  const callsign = normalizeCallsign(firstParam(params.callsign));
  const relay = firstParam(params.relay) || DEFAULT_RELAY;
  const [participantId] = useState(createParticipantId);
  const [held, setHeld] = useState(false);
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const [tx, setTx] = useState<TxStatus>({ phase: 'idle', detail: null });

  const session = useSession(relay);
  const peers = useBroadcasts(session, roomPrefix(code)).filter(
    (broadcast) => !isOwnBroadcast(broadcast.path, participantId)
  );
  const connected = session.state === 'connected';
  const connectError = sessionError(session.state);

  useEffect(() => {
    session.connect(TARGET_LATENCY_MS);
  }, [session.connect]);

  useEffect(() => {
    let cancelled = false;
    requestRecordingPermissionsAsync().then(({ granted }) => {
      if (!cancelled) setMicGranted(granted);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') setHeld(false);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!held) setTx({ phase: 'idle', detail: null });
  }, [held]);

  const askForMic = () => {
    requestRecordingPermissionsAsync().then(({ granted }) => setMicGranted(granted));
  };

  const status = connectError
    ? 'リレーに接続できません'
    : connected
      ? held
        ? tx.phase === 'publishing'
          ? '送信中'
          : 'マイクを開いています'
        : peers.length > 0
          ? `${peers.length}人が話しています`
          : '待機しています'
      : 'リレーに接続しています';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>CHANNEL</Text>
          <Text style={styles.code}>{code}</Text>
          <Text style={styles.status}>{status}</Text>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.leave}>
          <Text style={styles.leaveLabel}>出る</Text>
        </Pressable>
      </View>

      {connectError ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{connectError}</Text>
          <Pressable onPress={() => session.connect(TARGET_LATENCY_MS)}>
            <Text style={styles.bannerAction}>再接続</Text>
          </Pressable>
        </View>
      ) : null}

      {micGranted === false ? (
        <Pressable onPress={askForMic} style={styles.banner}>
          <Text style={styles.bannerText}>マイクが許可されていません。タップして許可してください。</Text>
        </Pressable>
      ) : null}

      {held && tx.detail ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{tx.detail}</Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.list}>
        {peers.length === 0 ? (
          <Text style={styles.empty}>同じコードの人がボタンを押すと、ここに出て声が聞こえます。</Text>
        ) : (
          peers.map((broadcast) => <PeerAudio key={broadcast.path} broadcast={broadcast} />)
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.you}>{callsign}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="押している間、話します"
          disabled={!connected || micGranted === false}
          onPressIn={() => setHeld(true)}
          onPressOut={() => setHeld(false)}
          style={({ pressed }) => [
            styles.talk,
            held || pressed ? styles.talkLive : styles.talkIdle,
            (!connected || micGranted === false) && styles.talkDisabled,
          ]}>
          <Text style={[styles.talkLabel, held && styles.talkLabelLive]}>
            {held ? '送信中' : '押して話す'}
          </Text>
        </Pressable>
        <Text style={styles.hint}>離すと送信は止まります。他の人の声は受け取り続けます。</Text>
      </View>

      {held && connected && micGranted !== false ? (
        <TalkPublisher
          session={session}
          path={broadcastPath(code, participantId, callsign)}
          callsign={callsign}
          participantId={participantId}
          onStatus={setTx}
        />
      ) : null}
    </SafeAreaView>
  );
}

function TalkPublisher({
  session,
  path,
  callsign,
  participantId,
  onStatus,
}: {
  session: Session;
  path: string;
  callsign: string;
  participantId: string;
  onStatus: (status: TxStatus) => void;
}) {
  const microphone = useMicrophone({
    audioCodec: 'opus',
    audioSampleRate: 48000,
    enabled: true,
  });
  const presence = useDataTrack({ name: 'presence' });
  const publisher = usePublisher(session);
  const tracksRef = useRef({ microphone, presence, path });
  tracksRef.current = { microphone, presence, path };

  useEffect(() => {
    onStatus({
      phase: publisher.state,
      detail: publisher.lastError ?? microphone.lastError,
    });
  }, [publisher.state, publisher.lastError, microphone.lastError, onStatus]);

  useEffect(() => {
    if (session.state !== 'connected') return;
    const current = tracksRef.current;
    publisher.publish({
      path: current.path,
      tracks: [current.microphone, current.presence],
    });
    return () => publisher.stop();
  }, [session.state, publisher.publish, publisher.stop]);

  useEffect(() => {
    if (publisher.state !== 'publishing') return;
    const payload = JSON.stringify({ id: participantId, callsign });
    presence.send(payload);
    const timer = setInterval(() => presence.send(payload), 1000);
    return () => clearInterval(timer);
  }, [publisher.state, presence, participantId, callsign]);

  return null;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Radio.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 12,
    gap: 16,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  kicker: {
    color: Radio.amber,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  code: {
    color: Radio.text,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: 2,
  },
  status: {
    color: Radio.muted,
    fontSize: 15,
  },
  leave: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Radio.panel,
    borderWidth: 1,
    borderColor: Radio.line,
  },
  leaveLabel: {
    color: Radio.text,
    fontWeight: '700',
  },
  banner: {
    marginHorizontal: 24,
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#3a221c',
    gap: 8,
  },
  bannerText: {
    color: Radio.danger,
    fontSize: 14,
    lineHeight: 20,
  },
  bannerAction: {
    color: Radio.amber,
    fontWeight: '800',
  },
  list: {
    padding: 24,
    gap: 10,
    flexGrow: 1,
  },
  empty: {
    color: Radio.muted,
    fontSize: 16,
    lineHeight: 24,
  },
  footer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 18,
    gap: 12,
  },
  you: {
    color: Radio.muted,
    fontSize: 14,
    fontWeight: '700',
  },
  talk: {
    width: 188,
    height: 188,
    borderRadius: 94,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 8,
  },
  talkIdle: {
    backgroundColor: Radio.amber,
    borderColor: '#6d4d09',
  },
  talkLive: {
    backgroundColor: Radio.live,
    borderColor: '#6e1c14',
  },
  talkDisabled: {
    opacity: 0.4,
  },
  talkLabel: {
    color: '#1a1403',
    fontSize: 20,
    fontWeight: '800',
  },
  talkLabelLive: {
    color: '#fff8f6',
  },
  hint: {
    color: Radio.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
});
