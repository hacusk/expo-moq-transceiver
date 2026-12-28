import { DEFAULT_RELAY } from '@/constants/radio';

const CODE_MAX = 24;

export function normalizeCode(input: string) {
  return input.trim().replace(/\s+/g, '').toUpperCase();
}

export function codeError(input: string) {
  const code = normalizeCode(input);
  if (code.length < 2) return 'コードは2文字以上にしてください';
  if (code.length > CODE_MAX) return `コードは${CODE_MAX}文字までです`;
  if (code.includes('/') || code.includes('~')) return 'コードに / と ~ は使えません';
  return null;
}

export function normalizeCallsign(input: string) {
  const cleaned = input.trim().replace(/[~/]/g, '').slice(0, 16);
  return cleaned.length > 0 ? cleaned : '無名';
}

export function normalizeRelay(input: string) {
  const relay = input.trim() || DEFAULT_RELAY;
  return relay.replace(/\/+$/, '');
}

export function relayError(input: string) {
  const relay = normalizeRelay(input);
  try {
    const url = new URL(relay);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return 'リレーURLは http:// か https:// で始めてください';
    }
  } catch {
    return 'リレーURLの形が正しくありません';
  }
  return null;
}

export function createParticipantId() {
  return Math.random().toString(36).slice(2, 10);
}

export function suggestCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let index = 0; index < 4; index += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

/**
 * Prefix every client in this room subscribes to.
 * The extra `p` segment keeps code `AB` from also matching `ABC`.
 * moq-lite refuses a path that starts or ends with `/` or contains `//`.
 */
export function roomPrefix(code: string) {
  return `xcvr/${encodeURIComponent(normalizeCode(code))}/p`;
}

/**
 * One broadcast per participant. The leaf is `{id}~{callsign}` so listeners
 * can label the stream before the presence data track arrives.
 */
export function broadcastPath(code: string, participantId: string, callsign: string) {
  return `${roomPrefix(code)}/${participantId}~${encodeURIComponent(callsign)}`;
}

export function parseBroadcast(path: string) {
  const leaf = path.split('/').filter(Boolean).pop() ?? path;
  const tilde = leaf.indexOf('~');
  if (tilde < 0) return { id: leaf, callsign: leaf };
  const id = leaf.slice(0, tilde);
  const encoded = leaf.slice(tilde + 1);
  try {
    return { id, callsign: decodeURIComponent(encoded) || id };
  } catch {
    return { id, callsign: encoded || id };
  }
}

export function isOwnBroadcast(path: string, participantId: string) {
  return parseBroadcast(path).id === participantId;
}

export function firstParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export function sessionError(state: string) {
  return state.startsWith('error:') ? state.slice('error:'.length) : null;
}
