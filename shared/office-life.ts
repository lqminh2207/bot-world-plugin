import type { ThemeId, WorldSnapshot } from '../src/types.ts';
import type { ActorPose, StageLayout } from './motion.ts';
import { botHasActiveWorker } from './filter.ts';
import {
  Orbit,
  deskScale,
  seatPlan,
  roomSeats,
  warmTheme,
  cafeTables,
  originalSize,
} from './office-space.ts';

export type LifeMode = '3d' | 'illustrated';
export type Gesture = 'wave' | 'coffee' | 'cheer';
export type OutingPose = { yaw: number; gesture?: Gesture; lift: number; stride: number; side: number };
type Point = [number, number];
type Rect = [number, number, number, number];
type Route = {
  id: string;
  points: Point[];
  length: number;
  distance: number;
  side: number;
  yaw: number;
  start: Point;
};
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Walk in floor units in both views. Fixed architecture and the actual desk
// footprints (including empty seats) define which aisles can be reached.
function furniture(theme: ThemeId, layout: StageLayout, mode: LifeMode, orbit: Orbit): Rect[] {
  const warm = warmTheme(theme),
    cafe = theme === 'cozy_cafe';
  const { size, factor } = orbit;
  const extra = size - originalSize(theme);
  const rects: Rect[] = warm
    ? [
        [0, 0, 272 * factor + 116, 216],
        [(cafe ? 528 : 765) + extra, 188, 1018 + extra, 282],
        [746 + extra, 0, 1070 + extra, 116],
        [0, 590 * factor - 55, 98, 590 * factor + 50],
        [42, 934 + extra, 148, 1034 + extra],
        [1010 + extra, 653 * factor - 42, 1090 + extra, 653 * factor + 43],
        [1030 + extra, 466 * factor - 112, size, 466 * factor + 84],
      ]
    : [
        [0, 0, 505 + 242 * (factor - 1), 272],
        [0, 735 + extra, 268, size],
        [790 + extra, 251, 1060 + extra, 274],
        [516 + extra, 0, 1032 + extra, 162],
        [1048 + extra, 604 * factor - 174, size, 604 * factor + 169],
        [990 * factor, 972 * factor, size, size],
      ];
  if (theme === 'startup_office') rects.push([519 * factor - 121, 20, 519 * factor + 121, 265]);
  const count = layout.botDesks.size;
  if (cafe && (mode === 'illustrated' || count <= roomSeats(theme).length)) {
    for (const [x, z] of cafeTables)
      rects.push([x * factor - 60, z * factor - 60, x * factor + 60, z * factor + 60]);
  }
  const k = mode === '3d' ? deskScale(count, theme) : 1;
  const plan = mode === '3d' ? seatPlan(theme, count) : roomSeats(theme);
  for (const s of plan) {
    if (mode === '3d') {
      const half = 23 * k;
      rects.push([s.x - half, s.z - half, s.x + half, s.z + half]);
    }
    if (s.round) continue;
    const dx = Math.sin(s.angle),
      dz = Math.cos(s.angle);
    const x = s.x - (s.withReturn ? 28 : 0) + dx * 56 * k,
      z = s.z + dz * 56 * k;
    const w = (Math.abs(dx) > 0.5 ? 30 : 71) * k,
      h = (Math.abs(dx) > 0.5 ? 71 : 30) * k;
    rects.push([x - w, z - h, x + w, z + h]);
    if (s.withReturn) rects.push([s.x - 99, s.z - 30, s.x - 40, s.z + 54]);
  }
  if (mode === '3d')
    for (const d of layout.botDesks.values()) {
      const [x, z] = orbit.toWorld(d.x, d.y);
      if (!plan.some((s) => Math.hypot(x - s.x, z - s.z) < 1))
        rects.push([x - 71 * k, z + 27 * k, x + 71 * k, z + 86 * k]);
    }
  return rects;
}

// Flood from the chair and prune grid turns by checking line of sight.
// A blocked destination is skipped instead of sending a pet through a desk.
function route(home: Point, goal: Point, obstacles: Rect[], size: number, k: number): Point[] | null {
  const cell = 16,
    n = Math.floor(size / cell),
    total = n * n;
  const coord = (i: number): Point => [((i % n) + 0.5) * cell, (Math.floor(i / n) + 0.5) * cell];
  const index = ([x, z]: Point) => Math.floor(z / cell) * n + Math.floor(x / cell);
  const pad = 21 * k;
  const blocked = new Uint8Array(total);
  for (const [x, z, r, b] of obstacles) {
    const left = Math.max(0, Math.ceil((x - pad) / cell - 0.5)),
      right = Math.min(n, Math.ceil((r + pad) / cell - 0.5));
    for (
      let j = Math.max(0, Math.ceil((z - pad) / cell - 0.5));
      j < Math.min(n, (b + pad) / cell - 0.5);
      j++
    )
      blocked.fill(1, j * n + left, j * n + right);
  }
  let start = index(home);
  const end = index(goal);
  if (start < 0 || start >= total || blocked[end] || start === end) return null;
  // A painted seat can be slightly inside the tabletop's clearance margin.
  if (blocked[start]) {
    let nearest = 54 * k;
    for (let i = 0; i < total; i++) {
      if (blocked[i]) continue;
      const distance = dist(home, coord(i));
      if (distance < nearest) {
        nearest = distance;
        start = i;
      }
    }
    if (blocked[start] || start === end) return null;
  }
  const queue = new Int32Array(total),
    prev = new Int32Array(total).fill(-1);
  let tail = 1;
  queue[0] = start;
  prev[start] = start;
  for (let i = 0; i < tail && prev[end] === -1; i++) {
    const v = queue[i];
    for (const w of [v - 1, v + 1, v - n, v + n]) {
      if (w < n || w >= total - n || w % n === 0 || w % n === n - 1 || blocked[w] || prev[w] !== -1)
        continue;
      prev[w] = v;
      queue[tail++] = w;
    }
  }
  if (prev[end] === -1) return null;
  const free = (a: Point, b: Point) => {
    const samples = Math.ceil(dist(a, b) / 5);
    for (let i = 1; i < samples; i++) {
      const v = index([a[0] + ((b[0] - a[0]) * i) / samples, a[1] + ((b[1] - a[1]) * i) / samples]);
      if (v !== start && blocked[v]) return false;
    }
    return true;
  };
  const points = [goal];
  for (let v = end; v !== start; ) {
    let next = prev[v];
    const from = points[points.length - 1];
    while (next !== start && free(from, coord(prev[next]))) next = prev[next];
    points.push(coord(next));
    v = next;
  }
  if (points.length > 1 && free(home, points[points.length - 2])) points.pop();
  if (dist(home, points[points.length - 1]) > 0.01) points.push(home);
  return points.reverse();
}

function sample(path: Route, at: number): Point {
  const points = path.points;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      len = dist(a, b);
    if (at <= len) {
      const t = Math.max(0, at) / len;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    at -= len;
  }
  return points[points.length - 1];
}

const stops: Record<ThemeId, Point[]> = {
  cozy_cafe: [
    [832, 430],
    [547, 590],
    [238, 584],
    [833, 345],
  ],
  startup_office: [
    [680, 466],
    [473, 380],
    [839, 444],
    [225, 575],
  ],
  corporate_office: [
    [585, 485],
    [636, 282],
    [446, 950],
    [645, 583],
  ],
  cyber_ops: [
    [585, 485],
    [636, 282],
    [446, 950],
    [645, 583],
  ],
};
const activities: Gesture[] = ['wave', 'coffee', 'cheer'];
export class OfficeLife {
  private paths: Route[] = [];
  private mode: LifeMode | null = null;
  private readonly orbit = new Orbit();
  private wait = 3;
  private turn = 0;
  private elapsed = 0;
  private duration = 0;
  private act: Gesture = 'wave';
  private returning = false;
  private meeting = 0;
  private scale = 1;
  private readonly poses = new Map<string, ActorPose>();

  get active() {
    return this.paths.length > 0;
  }
  get enabled() {
    return !!this.mode;
  }
  pose(actorKey: string) {
    return this.poses.get(actorKey);
  }
  reset() {
    this.paths = [];
    this.poses.clear();
    this.wait = 3;
  }
  configure(mode: LifeMode | null) {
    if (mode === this.mode) return false;
    this.reset();
    this.mode = mode;
    return true;
  }

  private start(ids: string[], layout: StageLayout, theme: ThemeId) {
    if (!this.mode || !ids.length) return;
    const orbit = this.orbit;
    orbit.theme = theme;
    orbit.illustrated = this.mode === 'illustrated';
    orbit.count = orbit.illustrated ? 1 : layout.botDesks.size;
    this.scale = deskScale(orbit.count, theme);
    const k = this.scale;
    const world = (x: number, y: number): Point =>
      this.mode === '3d' ? orbit.toWorld(x, y) : orbit.toWorld(...orbit.floor(x, y + 34));
    const blocks = furniture(theme, layout, this.mode, orbit);
    const homes = new Map<string, Point>();
    for (const [id, d] of layout.botDesks) homes.set(id, world(d.x, d.y));
    const dense = orbit.count > roomSeats(theme).length;
    const choices: Point[] = dense
      ? [
          [orbit.size - 95, orbit.size * 0.69],
          [orbit.size * 0.48, orbit.size - 65],
          [155, orbit.size * 0.44],
          [160, orbit.size * 0.27],
        ]
      : stops[theme].map(([x, z]) => [x * orbit.factor, z * orbit.factor]);
    const pair = ids.length > 1 && this.turn % 4 !== 3;
    const guests = Array.from({ length: pair ? 2 : 1 }, (_, i) => ids[(this.turn + i) % ids.length]);
    for (let j = 0; j < choices.length; j++) {
      const [x, z] = choices[(this.turn + j) % choices.length];
      const paths: Route[] = [];
      const pos = (id: string) => {
        const [a, b] = homes.get(id)!;
        return a - b;
      };
      guests.sort((a, b) => pos(a) - pos(b));
      for (const [i, id] of guests.entries()) {
        const d = layout.botDesks.get(id)!;
        const home = homes.get(id)!;
        const side = i === 0 ? 1 : -1;
        const offset = pair ? side * 38 * k : 0;
        const goal: Point = [x - offset, z + offset];
        // Leave the starting chair open, including the back rest.
        const obstacles = blocks.filter(
          ([l, t, r, b]) => !(home[0] >= l && home[0] <= r && home[1] >= t && home[1] <= b)
        );
        for (const [other, [a, b]] of homes) {
          if (other !== id) obstacles.push([a - 22 * k, b - 22 * k, a + 22 * k, b + 22 * k]);
        }
        if (pair)
          obstacles.push([
            x + offset - 29 * k,
            z - offset - 29 * k,
            x + offset + 29 * k,
            z - offset + 29 * k,
          ]);
        const points = route(home, goal, obstacles, orbit.size, k);
        if (!points) break;
        const length = points.slice(1).reduce((sum, p, i) => sum + dist(points[i], p), 0);
        paths.push({ id, points, length, distance: 0, side, yaw: Math.PI / 4, start: [d.x, d.y] });
      }
      if (paths.length !== guests.length) continue;
      // Reject paths that put both pets in the same stretch of aisle.
      // Both walk home along the same timeline in reverse.
      if (paths.length === 2) {
        const [left, right] = paths;
        const steps = Math.ceil(Math.max(left.length, right.length) / 8);
        let crowded = false;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          if (dist(sample(left, left.length * t), sample(right, right.length * t)) < 68 * k) {
            crowded = true;
            break;
          }
        }
        if (crowded) continue;
      }
      this.paths = paths;
      this.duration = Math.max(...paths.map((p) => p.length)) / 155;
      this.elapsed = this.meeting = 0;
      this.returning = false;
      this.act = pair ? activities[this.turn % 3] : 'coffee';
      break;
    }
    this.turn++;
    this.wait = 4 + (this.turn % 5);
  }

  step(
    dt: number,
    snapshot: WorldSnapshot,
    layout: StageLayout,
    theme: ThemeId,
    busy: (id: string) => boolean,
    speak: (a: string, b: string, gesture: Gesture) => void
  ) {
    if (!this.mode) return;
    const eligible = (id: string) => {
      const bot = snapshot.bots[id];
      return (
        bot?.status.kind === 'Idle' &&
        !bot.paused &&
        !bot.machine &&
        !bot.needsYouCount &&
        !botHasActiveWorker(bot, snapshot) &&
        !busy(id)
      );
    };
    if (!this.active) {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.wait = 2;
      this.start([...layout.botDesks.keys()].filter(eligible), layout, theme);
      if (!this.active) return;
    }
    if (
      this.paths.some((p) => {
        const desk = layout.botDesks.get(p.id);
        return !desk || desk.x !== p.start[0] || desk.y !== p.start[1];
      })
    ) {
      this.reset();
      return;
    }
    if (this.paths.some((p) => !eligible(p.id))) {
      this.returning = true;
      this.paths = this.paths.filter((p) => {
        if (eligible(p.id)) return true;
        this.poses.delete('bot:' + p.id);
        return false;
      });
    }
    this.elapsed = Math.max(0, Math.min(this.duration, this.elapsed + (this.returning ? -dt : dt)));
    if (!this.returning && this.elapsed >= this.duration) {
      if (!this.meeting && this.paths.length === 2) speak(this.paths[0].id, this.paths[1].id, this.act);
      this.meeting += dt;
      if (this.meeting >= (this.paths.length === 2 ? 4.6 : 2.8)) this.returning = true;
    }
    for (const path of this.paths) {
      path.distance = path.length * (this.elapsed / this.duration);
      const actorKey = 'bot:' + path.id;
      if (this.returning && path.distance === 0) {
        this.poses.delete(actorKey);
        continue;
      }
      const [x, z] = sample(path, path.distance);
      const greeting = this.meeting > 0 && !this.returning;
      const [a, b] = sample(path, Math.min(path.length, path.distance + 14));
      const [u, v] = sample(path, path.distance - 14);
      const yaw = greeting
        ? Math.PI / 4 + (this.paths.length === 2 ? path.side * 0.93 : 0)
        : Math.atan2(a - u, b - v) + (this.returning ? Math.PI : 0);
      const diff = yaw - path.yaw;
      path.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, dt * 12);
      const lift = Math.max(0, 1 - path.distance / (56 * this.scale));
      const stride = path.distance / (15 * this.scale);
      const hop = greeting
        ? this.act === 'cheer'
          ? Math.max(0, Math.sin(this.meeting * 6)) * 13
          : 0
        : Math.abs(Math.sin(stride)) * 4;
      const world: Point = [(x * 1376) / this.orbit.size, (z * 768) / this.orbit.size];
      const [footX, footY] = this.mode === '3d' ? world : this.orbit.project(...world, 38 * lift);
      this.poses.set(actorKey, {
        footX,
        footY,
        yBobPx: -hop,
        facing: Math.sin(path.yaw - Math.PI / 4) > 0 ? 'Right' : 'Left',
        carryProp: null,
        isWalking: true,
        outing: {
          yaw: path.yaw,
          gesture: greeting ? this.act : undefined,
          lift,
          stride,
          side: path.side,
        },
      });
    }
    if (this.returning && !this.poses.size) this.paths = [];
  }
}
