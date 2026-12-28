import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAudioPlayer, useDataMessages, type BroadcastInfo } from 'react-native-moq';

import { Radio, TARGET_LATENCY_MS } from '@/constants/radio';
import { parseBroadcast } from '@/lib/room';

export function PeerAudio({ broadcast }: { broadcast: BroadcastInfo }) {
  const parsed = parseBroadcast(broadcast.path);
  const [callsign, setCallsign] = useState(parsed.callsign);
  const player = useAudioPlayer(broadcast, (audio) => {
    audio.updateTargetLatency(TARGET_LATENCY_MS);
    audio.setVolume(1);
    audio.play();
  });

  useDataMessages(
    broadcast,
    (message) => {
      try {
        const body = JSON.parse(message.payload) as { callsign?: unknown };
        if (typeof body.callsign === 'string' && body.callsign.length > 0) {
          setCallsign(body.callsign);
        }
      } catch {
        // Presence payloads are JSON. Anything else is ignored.
      }
    },
    { trackName: 'presence' }
  );

  const latency = player.playbackStats?.audioLatencyMs;
  const hearing = player.isPlaying;

  return (
    <View style={styles.row}>
      <View style={[styles.dot, hearing ? styles.dotLive : styles.dotIdle]} />
      <View style={styles.copy}>
        <Text style={styles.name}>{callsign}</Text>
        <Text style={styles.meta}>{hearing ? '受信中' : 'つながっています'}</Text>
      </View>
      {typeof latency === 'number' ? (
        <Text style={styles.meta}>{Math.round(latency)} ms</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: Radio.panel,
    borderWidth: 1,
    borderColor: Radio.line,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dotLive: {
    backgroundColor: Radio.hear,
  },
  dotIdle: {
    backgroundColor: Radio.line,
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: Radio.text,
    fontSize: 18,
    fontWeight: '700',
  },
  meta: {
    color: Radio.muted,
    fontSize: 13,
    fontWeight: '500',
  },
});
