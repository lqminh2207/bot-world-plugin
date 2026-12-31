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
export const roomSize = (id: ThemeId) => (warmTheme(id) ? 1100 : 1070);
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

export function deskScale(count: number, theme: ThemeId): number {
  if (count <= roomSeats(theme).length) return 1;
  const cols = Math.ceil(Math.sqrt(count * 1.14));
  return Math.min(1, 708 / (cols * 151), 656 / (Math.ceil(count / cols) * 150));
}
const largePlans = new Map<string, readonly Seat[]>();
export function seatPlan(theme: ThemeId, count: number): readonly Seat[] {
  if (count <= roomSeats(theme).length) return roomSeats(theme);
  const key = theme + ':' + count;
  const cached = largePlans.get(key);
  if (cached) return cached;
  const cols = Math.ceil(Math.sqrt(count * 1.14)),
    rows = Math.ceil(count / cols);
  const seats = Array.from({ length: count }, (_, i) =>
    seat(
      (warmTheme(theme) ? 144 : 280) + (((i % cols) + 0.5) * 708) / cols,
      310 + ((Math.floor(i / cols) + 0.5) * 656) / rows
    )
  );
  largePlans.set(key, seats);
  return seats;
}

export function officeTheme(theme: ThemeConfig, count: number): ThemeConfig {
  const capacity = Math.max(1, Math.min(128, count));
  const cache = layouts.get(theme) ?? new Map<number, ThemeConfig>();
  const existing = cache.get(capacity);
  if (existing) return existing;
  const size = roomSize(theme.id),
    warm = warmTheme(theme.id);
  const project = (x: number, z: number) => ({
    x: Math.round((x * 13760) / size) / 10,
    y: Math.round((z * 7680) / size) / 10,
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
    bossDesk: { ...theme.bossDesk, ...(warm ? project(272, 153) : project(242, 147)) },
    automationBoard: { ...theme.automationBoard, ...project(30, warm ? 710 : 535) },
    officeDoor: { ...theme.officeDoor, ...project(size - 25, warm ? 466 : 604) },
  };
  cache.set(capacity, room);
  layouts.set(theme, cache);
  return room;
}

export class Orbit {
  yaw = DEFAULT_YAW;
  pitch = DEFAULT_PITCH;
  theme: ThemeId = 'cozy_cafe';

  reset(): void {
    this.yaw = DEFAULT_YAW;
    this.pitch = DEFAULT_PITCH;
  }

  rotate(dx: number, dy: number): void {
    this.yaw = (this.yaw + dx * 0.008) % (2 * Math.PI);
    this.pitch = Math.max(0.18, Math.min(1.32, this.pitch + dy * 0.006));
  }

  get size() {
    return roomSize(this.theme);
  }
  get elevation() {
    return (warmTheme(this.theme) ? 142 : 67) * Math.min(1, 0.5 / Math.sin(this.pitch));
  }
  get fit(): number {
    return Math.min(Math.SQRT2 * 0.73, 0.54 / Math.sin(this.pitch));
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
