export const PROFILES = {
  valorant: { name: 'Valorant', yaw: 0.07, fov: 103 },
  cs2: { name: 'Counter-Strike 2', yaw: 0.022, fov: 106.26 },
};
export const WEAPONS = [
  {
    id: 'sidearm',
    type: 'SIDEARM',
    cs2: 'Glock',
    valorant: 'Classic',
    rounds: { cs2: 20, valorant: 12 },
    rpm: 400,
    reload: 1.6,
    kick: 0.035,
    auto: false,
    tone: 170,
    color: '#a5c0c9',
    description: 'Gọn nhẹ · Bấm từng phát',
  },
  {
    id: 'heavy',
    type: 'HEAVY PISTOL',
    cs2: 'Desert Eagle',
    valorant: 'Sheriff',
    rounds: { cs2: 7, valorant: 6 },
    rpm: 240,
    reload: 2.1,
    kick: 0.09,
    auto: false,
    tone: 85,
    color: '#d7b58a',
    description: 'Uy lực · Nhịp bắn chậm',
  },
  {
    id: 'silenced',
    type: 'SUPPRESSED RIFLE',
    cs2: 'M4A1-S',
    valorant: 'Phantom',
    rounds: { cs2: 20, valorant: 30 },
    rpm: 660,
    reload: 2.3,
    kick: 0.028,
    auto: true,
    tone: 250,
    color: '#a3cfa6',
    description: 'Giảm thanh · Giữ chuột để bắn',
  },
  {
    id: 'assault',
    type: 'ASSAULT RIFLE',
    cs2: 'AK47',
    valorant: 'Vandal',
    rounds: { cs2: 30, valorant: 25 },
    rpm: 600,
    reload: 2.5,
    kick: 0.055,
    auto: true,
    tone: 115,
    color: '#d59a83',
    description: 'Súng trường · Giữ chuột để bắn',
  },
];
export const CROSSHAIRS = {
  classic: {
    style: 'classic',
    color: '#c8f568',
    length: 7,
    gap: 4,
    thickness: 2,
    dot: false,
    outline: true,
  },
  compact: {
    style: 'compact',
    color: '#00e5ff',
    length: 4,
    gap: 2,
    thickness: 2,
    dot: false,
    outline: true,
  },
  dot: {
    style: 'dot',
    color: '#ffffff',
    length: 0,
    gap: 0,
    thickness: 3,
    dot: true,
    outline: true,
  },
};
export const defaults = {
  game: 'valorant',
  sensitivity: 0.35,
  dpi: 800,
  duration: 30,
  size: 24,
  sound: true,
  weapon: 'sidearm',
  rawInput: true,
  ballistics: true,
  ammoMode: 'auto',
  calibration: 1,
  fov: 103,
  crosshair: { ...CROSSHAIRS.classic },
};
export const bounded = (value, min, max, fallback) =>
  Number.isFinite(Number(value)) && value !== ''
    ? Math.min(max, Math.max(min, Number(value)))
    : fallback;
export const weaponFor = (id) => WEAPONS.find((w) => w.id === id) || WEAPONS[0];
export function normalizeSettings(value) {
  const s = { ...defaults, ...value };
  const crosshair = { ...CROSSHAIRS.classic, ...s.crosshair };
  return {
    ...s,
    game: s.game === 'cs2' ? 'cs2' : 'valorant',
    weapon: weaponFor(s.weapon).id,
    sensitivity: bounded(s.sensitivity, 0.001, 20, defaults.sensitivity),
    dpi: bounded(s.dpi, 100, 32000, 800),
    calibration: bounded(s.calibration, 0.1, 4, 1),
    fov: bounded(value?.fov ?? PROFILES[s.game === 'cs2' ? 'cs2' : 'valorant'].fov, 70, 120, 103),
    size: bounded(s.size, 12, 40, 24),
    duration: [15, 30, 60, 90].includes(s.duration) ? s.duration : 30,
    rawInput: s.rawInput !== false,
    ballistics: s.ballistics !== false,
    ammoMode: s.ammoMode === 'infinite' ? 'infinite' : 'auto',
    sound: s.sound !== false,
    crosshair: {
      style: ['classic', 'compact', 'dot', 'custom'].includes(crosshair.style)
        ? crosshair.style
        : 'classic',
      color: /^#[\da-f]{6}$/i.test(crosshair.color) ? crosshair.color : '#c8f568',
      length: bounded(crosshair.length, 0, 20, 7),
      gap: bounded(crosshair.gap, 0, 16, 4),
      thickness: bounded(crosshair.thickness, 1, 6, 2),
      dot: crosshair.dot === true,
      outline: crosshair.outline !== false,
    },
  };
}
export const cm360 = (dpi, sensitivity, game) =>
  (360 * 2.54) / (dpi * sensitivity * PROFILES[game].yaw);
export const convertSensitivity = (sensitivity, fromGame, toGame, fromDpi, toDpi) =>
  (sensitivity * PROFILES[fromGame].yaw * fromDpi) / (PROFILES[toGame].yaw * toDpi);
export const radiansPerCount = (s) =>
  (PROFILES[s.game].yaw * s.sensitivity * s.calibration * Math.PI) / 180;
export const verticalFov = (horizontal) =>
  (2 * Math.atan(Math.tan((horizontal * Math.PI) / 360) / (16 / 9)) * 180) / Math.PI;

export function createFireState(weapon, game, ammoMode = 'auto') {
  return {
    ammo: weapon.rounds[game],
    nextShot: 0,
    reloadUntil: null,
    infinite: ammoMode === 'infinite',
  };
}
export function tryShot(state, weapon, time) {
  if (state.reloadUntil !== null || state.ammo <= 0 || time + 1e-8 < state.nextShot) return false;
  if (!state.infinite) state.ammo--;
  state.nextShot = time + 60 / weapon.rpm;
  return true;
}
export function beginReload(state, weapon, game, time) {
  if (state.infinite || state.reloadUntil !== null || state.ammo === weapon.rounds[game])
    return false;
  state.reloadUntil = time + weapon.reload;
  return true;
}
export function completeReload(state, weapon, game, time) {
  if (state.reloadUntil === null || time < state.reloadUntil) return false;
  state.ammo = weapon.rounds[game];
  state.reloadUntil = null;
  return true;
}
