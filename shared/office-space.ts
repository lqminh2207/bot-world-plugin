import type { BotDeskSlot, ThemeConfig } from './assets-catalog.ts';
import type { ThemeId } from '../src/types.ts';

// The artwork uses a 2:1 isometric projection. The scene has a square floor,
// while motion, zones and persisted positions use a 1376 x 768 document.
export const DEFAULT_YAW = Math.PI / 4;
export const DEFAULT_PITCH = Math.PI / 6;
export const SEAT_Y = 38;
export const PET_SCALE = 0.78;
export const DESK_Y = 67;
export const warmTheme = (id: ThemeId) => id === 'cozy_cafe' || id === 'startup_office';
export const originalSize = (id: ThemeId) => (warmTheme(id) ? 1100 : 1070);
export const floorFactor = (id: ThemeId, count: number) =>
  count > roomSeats(id).length ? Math.sqrt(3) : 1.45;
export const roomSize = (id: ThemeId, count = 1) => originalSize(id) * floorFactor(id, count);
export const cafeTables: readonly [number, number][] = [
  [612, 460],
  [869, 705],
  [869, 926],
];
const layouts = new WeakMap<ThemeConfig, Map<number, ThemeConfig>>();
export type Seat = { x: number; z: number; angle: number; round?: boolean; withReturn?: boolean };
const right = Math.PI / 2;
const seat = (x: number, z: number, angle = 0, withReturn = false): Seat => ({
  x,
  z,
  angle,
  withReturn,
});
const cafeSeat = (x: number, z: number, angle = right): Seat => ({ x, z, angle, round: true });

// Positions are the centres of chair cushions. Keep the opposite chairs and
// unused workstations in the room even when the office has only one bot.
const studio = [
  seat(157, 729, right),
  seat(192, 326),
  seat(157, 871, right),
  seat(334, 326),
  seat(470, 729, right),
  seat(470, 871, right),
  seat(329, 729, -right),
  seat(329, 871, -right),
  seat(192, 498, Math.PI),
  seat(334, 498, Math.PI),
  seat(642, 729, -right),
  seat(642, 871, -right),
];
const cafe = [
  ...studio.slice(0, 4),
  cafeSeat(517, 460),
  studio[5],
  studio[4],
  cafeSeat(774, 705),
  cafeSeat(774, 926),
  cafeSeat(707, 460, -right),
  ...studio.slice(6),
  cafeSeat(964, 705, -right),
  cafeSeat(964, 926, -right),
];
const startup = [
  ...studio.slice(0, 4),
  seat(779, 855, right),
  studio[5],
  studio[4],
  seat(779, 713, right),
  ...studio.slice(6),
  seat(951, 855, -right),
  seat(951, 713, -right),
];
const business = [
  seat(227, 375),
  seat(887, 659),
  seat(390, 825, right),
  seat(369, 375),
  seat(390, 683, right),
  seat(767, 358),
  seat(745, 659),
  seat(909, 358),
  seat(887, 831, Math.PI),
  seat(562, 683, -right),
  seat(562, 825, -right),
  seat(773, 831, Math.PI, true),
  seat(909, 530, Math.PI),
  seat(767, 530, Math.PI),
];
export function roomSeats(theme: ThemeId): readonly Seat[] {
  return theme === 'cozy_cafe' ? cafe : theme === 'startup_office' ? startup : business;
}

// Move each cluster as a unit, keeping paired tabletops and chairs together.
// The illustrated rooms continue using the original coordinates.
function spreadSeat(s: Seat, theme: ThemeId): Seat {
  const centers = warmTheme(theme)
    ? s.round
      ? cafeTables
      : [
          [243, 800],
          [263, 412],
          [556, 800],
          [865, 784],
        ]
    : [
        [298, 375],
        [476, 754],
        [838, 444],
        [816, 745],
      ];
  const distance = ([x, z]: number[]) => Math.hypot(s.x - x, s.z - z);
  const [x, z] = centers.reduce((best, c) => (distance(c) < distance(best) ? c : best));
  const extra = floorFactor(theme, 1) - 1;
  return { ...s, x: s.x + extra * x, z: s.z + extra * z };
}

// Four desks form a pod. Reserve perimeter space for meeting rooms, the
// coffee counter and the entrance, and leave corridors between pods.
function podGrid(count: number, theme: ThemeId) {
  const size = roomSize(theme, count);
  const pods = Math.ceil(count / 4);
  const cols = Math.ceil(Math.sqrt(pods)),
    rows = Math.ceil(pods / cols);
  const left = warmTheme(theme) ? 130 : 290,
    top = 340;
  const width = (size - left - 122) / cols,
    depth = (size - top - 125) / rows;
  const scale = Math.min(1, width / 360, depth / 365);
  return { cols, rows, left, top, width, depth, scale, pods };
}

export function podCenter(count: number, theme: ThemeId, pod: number) {
  const { cols, rows, left, top, width, depth, scale, pods } = podGrid(count, theme);
  const row = Math.floor(pod / cols),
    col = pod % cols;
  const rowCols = row === rows - 1 ? pods - row * cols : cols;
  const x = left + (col + 0.5 + (cols - rowCols) / 2) * width;
  const z = top + (row + 0.5) * depth;
  const across = Math.min(Math.min(width, depth) * 0.2, 88 * scale);
  const along = Math.min(Math.min(width, depth) * 0.211, 109 * scale);
  return { x, z, across, along, scale, sideways: (row + col) % 2 === 1 };
}

export function deskScale(count: number, theme: ThemeId): number {
  return count <= roomSeats(theme).length ? 1 : podGrid(count, theme).scale;
}
const plans = new Map<string, readonly Seat[]>();
export function seatPlan(theme: ThemeId, count: number): readonly Seat[] {
  const standard = count <= roomSeats(theme).length;
  const key = theme + ':' + (standard ? 0 : count);
  const cached = plans.get(key);
  if (cached) return cached;
  let seats: Seat[];
  if (standard) seats = roomSeats(theme).map((s) => spreadSeat(s, theme));
  else {
    seats = Array.from({ length: count }, (_, i) => {
      const pod = podCenter(count, theme, Math.floor(i / 4));
      const across = (i % 2 ? 1 : -1) * pod.across;
      const along = (i % 4 < 2 ? -1 : 1) * pod.along - 23 * pod.scale;
      return pod.sideways
        ? seat(pod.x + along, pod.z - across, right)
        : seat(pod.x + across, pod.z + along);
    });
  }
  plans.set(key, seats);
  return seats;
}

export function officeTheme(theme: ThemeConfig, count: number): ThemeConfig {
  const capacity = Math.max(1, Math.min(128, count));
  const cache = layouts.get(theme) ?? new Map<number, ThemeConfig>();
  const existing = cache.get(capacity);
  if (existing) return existing;
  const size = roomSize(theme.id, capacity),
    factor = floorFactor(theme.id, capacity),
    warm = warmTheme(theme.id);
  const project = (x: number, z: number) => ({
    x: Math.round((x * 137600) / size) / 100,
    y: Math.round((z * 76800) / size) / 100,
  });
  const botDesks = seatPlan(theme.id, capacity).map(({ x, z, angle }, slot): BotDeskSlot => {
    const d = deskScale(capacity, theme.id) * (Math.abs(angle) === right ? 70 : 57);
    const pos = project(x, z);
    const helper = project(x - d * Math.sin(angle), z - d * Math.cos(angle));
    return {
      slot,
      ...pos,
      facing: angle < 0 ? 'left' : 'right',
      workerOffset: [helper.x - pos.x, helper.y - pos.y],
    };
  });
  const room: ThemeConfig = {
    ...theme,
    raidAnchor: [1210, 155],
    botDesks,
    bossDesk: { ...theme.bossDesk, ...(warm ? project(272 * factor, 153) : project(242 * factor, 147)) },
    automationBoard: { ...theme.automationBoard, ...project(30, size - (warm ? 390 : 535)) },
    officeDoor: { ...theme.officeDoor, ...project(size - 25, (warm ? 466 : 604) * factor) },
  };
  cache.set(capacity, room);
  layouts.set(theme, cache);
  return room;
}

export class Orbit {
  yaw = DEFAULT_YAW;
  pitch = DEFAULT_PITCH;
  theme: ThemeId = 'cozy_cafe';
  count = 1;
  illustrated = false;

  reset(): void {
    this.yaw = DEFAULT_YAW;
    this.pitch = DEFAULT_PITCH;
  }

  rotate(dx: number, dy: number): void {
    this.yaw = (this.yaw + dx * 0.008) % (2 * Math.PI);
    this.pitch = Math.max(0.18, Math.min(1.32, this.pitch + dy * 0.006));
  }

  get factor() {
    return this.illustrated ? 1 : floorFactor(this.theme, this.count);
  }
  get size() {
    return originalSize(this.theme) * this.factor;
  }
  get elevation() {
    const elevation = warmTheme(this.theme) ? 142 : 67;
    return (
      (this.count > roomSeats(this.theme).length ? 50 : elevation * this.factor) *
      Math.min(1, 0.5 / Math.sin(this.pitch))
    );
  }
  get fit(): number {
    const dense = this.count > roomSeats(this.theme).length;
    return (
      Math.min(Math.SQRT2 * (dense ? 0.664 : 0.73), (dense ? 0.462 : 0.54) / Math.sin(this.pitch)) /
      this.factor
    );
  }
  toWorld(x: number, z: number): [number, number] {
    return [(x * this.size) / 1376, (z * this.size) / 768];
  }
  project(x: number, z: number, height = 0): [number, number] {
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    const [dx, dz] = this.toWorld(x - 688, z - 384);
    return [
      688 + this.fit * (c * dx - s * dz),
      384 +
        this.fit *
          ((s * dx + c * dz) * Math.sin(this.pitch) + (this.elevation - height) * Math.cos(this.pitch)),
    ];
  }

  floor(x: number, y: number): [number, number] {
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    const u = (x - 688) / this.fit;
    const d = ((y - 384) / this.fit - this.elevation * Math.cos(this.pitch)) / Math.sin(this.pitch);
    return [688 + ((c * u + s * d) * 1376) / this.size, 384 + ((-s * u + c * d) * 768) / this.size];
  }
}
