export const Radio = {
  bg: '#10140f',
  panel: '#1b2418',
  panelRaised: '#243022',
  line: '#31402c',
  text: '#e8f2df',
  muted: '#93a58a',
  amber: '#f0a202',
  amberPressed: '#c48402',
  live: '#ff4d3a',
  hear: '#3ddc84',
  danger: '#ffb4a8',
} as const;

export const TARGET_LATENCY_MS = 120;

/** Public anonymous moq relay. Room codes are the only separation between groups. */
export const DEFAULT_RELAY = 'https://cdn.moq.dev/anon';
