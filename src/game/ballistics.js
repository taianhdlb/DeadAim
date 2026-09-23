const RAD = Math.PI / 180;
export const BALLISTICS = {
  valorant: {
    sidearm: {
      spread: 0.4,
      recovery: 0.24,
      pattern: [
        [0, 0],
        [0, 0.12],
        [0.02, 0.28],
        [-0.05, 0.45],
        [-0.12, 0.6],
        [0.08, 0.72],
        [0.18, 0.78],
      ],
    },
    heavy: {
      spread: 0.25,
      recovery: 0.375,
      pattern: [
        [0, 0],
        [-0.15, 1.2],
        [0.35, 2.3],
        [-0.55, 3.1],
        [0.7, 3.6],
        [-0.8, 3.9],
      ],
    },
    silenced: {
      spread: 0.2,
      recoilSource: 'cs2',
      recoilScale: 0.5,
    },
    assault: {
      spread: 0.25,
      recoilSource: 'cs2',
      recoilScale: 0.5,
    },
  },
  cs2: {
    sidearm: {
      spread: 7.6,
      recovery: 0.22,
      pattern: [
        [0, 0],
        [0, 0.4],
        [0.05, 0.9],
        [-0.03, 1.35],
        [-0.08, 1.7],
        [0.02, 2],
        [0.1, 2.2],
      ],
    },
    heavy: {
      spread: 6.2,
      recovery: 0.81,
      pattern: [
        [0, 0],
        [0.2, 4.5],
        [-1.1, 8.9],
        [2.3, 12.4],
        [-3.5, 15.1],
      ],
    },
    silenced: {
      spread: 5.4,
      recovery: 0.32,
      pattern: [
        [0, 0],
        [-0.05, 1.1],
        [-0.12, 2.15],
        [-0.2, 3.1],
        [-0.15, 3.95],
        [0.02, 4.65],
        [0.25, 5.2],
        [0.52, 5.6],
        [0.78, 5.85],
        [0.92, 6],
        [0.8, 6.05],
        [0.5, 6.1],
        [0.1, 6.12],
        [-0.32, 6.1],
        [-0.75, 6.05],
        [-1.1, 6],
        [-1.25, 5.95],
        [-1.15, 5.9],
        [-0.8, 5.92],
        [-0.3, 5.95],
      ],
    },
    assault: {
      spread: 7.01,
      recovery: 0.42,
      pattern: [
        [0, 0],
        [-0.05, 1.8],
        [-0.1, 3.4],
        [-0.08, 4.85],
        [0.05, 6.1],
        [0.28, 7.15],
        [0.6, 7.95],
        [0.95, 8.5],
        [1.34, 8.85],
        [1.7, 9],
        [1.65, 9.05],
        [1.3, 9],
        [0.7, 8.85],
        [-0.1, 8.65],
        [-0.9, 8.4],
        [-1.7, 8.15],
        [-2.35, 7.95],
        [-2.7, 7.85],
        [-2.85, 7.9],
        [-2.8, 8],
        [-2.3, 8.15],
        [-1.4, 8.3],
        [-0.3, 8.45],
        [0.75, 8.55],
        [1.6, 8.6],
        [2.2, 8.62],
        [2.5, 8.6],
        [2.35, 8.5],
        [1.8, 8.42],
        [1, 8.35],
      ],
    },
  },
};
export const CLASSIC_BURST = [
  [0, 0.15],
  [-0.18, -0.1],
  [0.18, -0.1],
];
export const recoilProfile = (game, id) =>
  BALLISTICS[BALLISTICS[game][id].recoilSource || game][id];
export const recoveryTime = (game, id) => recoilProfile(game, id).recovery;
export const baseSpreadRadians = (game, id) =>
  BALLISTICS[game][id].spread * (game === 'cs2' ? 0.001 : RAD);
export function createRecoilState() {
  return {
    pitch: 0,
    yaw: 0,
    peakPitch: 0,
    peakYaw: 0,
    index: 0,
    recovered: 1,
    direction: 0,
    remaining: 0,
  };
}
export function recoverRecoil(state, dt, game, id, firing = false) {
  if (firing) return;
  if (state.recovered === 1) return;
  state.recovered = Math.min(1, state.recovered + Math.max(0, dt) / recoveryTime(game, id));
  state.pitch = state.peakPitch * (1 - state.recovered);
  state.yaw = state.peakYaw * (1 - state.recovered);
  if (state.recovered >= 1 - 1e-10) {
    state.pitch = state.yaw = state.peakPitch = state.peakYaw = 0;
    state.index = state.direction = state.remaining = 0;
    state.recovered = 1;
  }
}
export function prepareShot(state, game, id, random = Math.random) {
  const profile = recoilProfile(game, id);
  const index = state.index;
  let [x, y] = profile.pattern[Math.min(index, profile.pattern.length - 1)];
  if (
    game === 'valorant' &&
    !BALLISTICS[game][id].recoilSource &&
    index >= profile.pattern.length
  ) {
    x = (random() * 2 - 1) * Math.abs(x);
  }
  const scale = BALLISTICS[game][id].recoilScale ?? 1;
  state.pitch = y * RAD * scale;
  state.yaw = x * RAD * scale;
  state.peakPitch = state.pitch;
  state.peakYaw = state.yaw;
  state.index++;
  state.recovered = 0;
}

export function spreadRadians(state, game, id) {
  const base = baseSpreadRadians(game, id);
  return game === 'cs2' && id === 'heavy' && state.index > 1
    ? base + (0.0482 - base) * (1 - state.recovered)
    : base;
}
export function applyShotKick(state, game, id) {
  const pattern = recoilProfile(game, id).pattern;
  let [x, y] = pattern[Math.min(state.index, pattern.length - 1)];
  if (game === 'valorant' && !BALLISTICS[game][id].recoilSource && state.index > pattern.length) {
    x = state.yaw / RAD;
    y = state.pitch / RAD;
  }
  const scale = BALLISTICS[game][id].recoilScale ?? 1;
  state.pitch = state.peakPitch = y * RAD * scale;
  state.yaw = state.peakYaw = x * RAD * scale;
}
export function sampleSpread(out, state, game, id, random = Math.random) {
  const radius = Math.tan(spreadRadians(state, game, id)) * Math.sqrt(random());
  const angle = random() * Math.PI * 2;
  out.x = Math.cos(angle) * radius;
  out.y = Math.sin(angle) * radius;
  return out;
}
