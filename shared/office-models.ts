import type { OutingPose } from './office-life.ts';
import { faceMaterial } from './office-faces.ts';
import type { AtmospherePhase, CharacterId, DeskPropId, ThemeId } from '../src/types.ts';
import type { OfficeGL } from './office-gl.ts';
import {
  DESK_Y,
  SEAT_Y,
  PET_SCALE,
  cafeTables,
  podCenter,
  warmTheme,
  roomSeats,
  type Orbit,
  type Seat,
} from './office-space.ts';
import { warmRoom } from './office-warm.ts';
import { coolRoom } from './office-cool.ts';
import { cup, plant, rooms } from './office-props.ts';

const ink = 0x302b37,
  cream = 0xffefd5,
  gold = 0xffbb46;
export function roomModel(
  g: OfficeGL,
  theme: ThemeId,
  phase: AtmospherePhase,
  orbit: Orbit,
  count: number
): void {
  const warm = warmTheme(theme),
    size = orbit.size,
    half = size * 0.5;
  const p = rooms[theme];
  g.group(half, half);
  g.add('box', 0, -14, 0, size, 22, size, warm ? 0x744332 : p.trim);
  if (warm) {
    const planks = Math.ceil(size / 29),
      w = size / planks;
    for (let i = 0; i < planks; i++) {
      const shift = (i * 97) % 360;
      for (let j = 0; j <= Math.ceil(size / 360); j++) {
        const start = Math.max(0, 360 * j - shift),
          end = Math.min(size, 360 * (j + 1) - shift);
        if (end <= start) break;
        g.add(
          'box',
          -half + (i + 0.5) * w,
          -2,
          (start + end) * 0.5 - half,
          w - 0.85,
          4,
          end - start - 0.8,
          p.floor - ((i * 11 + j * 3) % 5) * 0x030504,
          2
        );
      }
    }
    warmRoom(g, theme, phase, orbit);
    if (theme === 'cozy_cafe' && count <= roomSeats(theme).length) {
      for (const [x, z] of cafeTables) {
        g.group(x * orbit.factor, z * orbit.factor);
        for (let i = 0; i < 4; i++) g.add('box', 0, 5, 0, 86, 7, 7, ink, 0, 0, (i * Math.PI) / 4);
        g.add('tube', 0, 32, 0, 7, 31, 7, ink);
        g.add('tube', 0, 18, 0, 12, 9, 12, ink);
        g.add('tube', 0, 62, 0, 62, 5, 62, 0x76402c);
        g.add('tube', 0, 66, 0, 60, 2, 60, 0xd8995c, 2);
        plant(g, 0, -31, 68, 17);
        cup(g, 1, 68, 30);
        g.add('box', 24, 70, 20, 19, 4, 25, 0x92513c, 0, 0, 0.18);
        g.add('box', 24, 72, 20, 17, 1, 23, cream, 0, 0, 0.18);
      }
    }
  } else {
    const tiles = Math.ceil(size / 90),
      tile = size / tiles;
    for (let i = 0; i < tiles; i++)
      for (let j = 0; j < tiles; j++)
        g.add(
          'box',
          -half + (i + 0.5) * tile,
          -2,
          -half + (j + 0.5) * tile,
          tile - 1,
          4,
          tile - 1,
          p.floor - ((i + j) % 2) * 0x030405
        );
    coolRoom(g, theme, phase, orbit);
  }
  // In the large room each desk island has its own inlaid floor border.
  if (count > roomSeats(theme).length) {
    const neon = theme === 'cyber_ops';
    const trim = neon ? 0x55d9ed : warm ? 0xbe864e : 0x64738c;
    for (let i = 0; i < Math.ceil(count / 4); i++) {
      const pod = podCenter(count, theme, i);
      g.group(pod.x, pod.z, 1, pod.sideways ? Math.PI / 2 : 0);
      const w = pod.across + 75 * pod.scale,
        d = pod.along + 70 * pod.scale;
      for (const side of [-1, 1]) {
        g.add('box', side * w, 0.44, 0, 2, 0.25, d * 2, trim, neon ? 1 : 0);
        g.add('box', 0, 0.44, side * d, 2 * w, 0.25, 2, trim, neon ? 1 : 0);
        for (const end of [-1, 1])
          g.add('box', side * w, 0.7, end * d, 7, 0.3, 7, trim, neon ? 1 : 0, 0, Math.PI * 0.25);
      }
    }
  }
}

function chair(g: OfficeGL, cafe: boolean, neon: boolean, selected: boolean): void {
  const leather = neon ? 0x314464 : 0x414051,
    wood = 0x915637;
  g.add('shadow', 0, 2.5, 0, 55, 1, 48, selected ? 0x49faff : ink, -0.65);
  if (cafe) {
    for (const side of [-1, 1])
      for (const z of [-17, 17]) g.add('tube', side * 20, 18, z, 2.6, 18, 2.6, wood, 0, side * 0.09);
    g.add('tube', 0, 34, 0, 30, 4, 27, wood);
    for (let i = -3; i <= 3; i++)
      g.add('tube', i * 8, 60, -26 + i * i * 0.7, Math.abs(i) === 3 ? 2.8 : 1.6, 26, 2, wood);
    g.add('soft', 0, 85, -24, 61, 13, 9, wood);
    g.add('box', 0, 86, -19, 48, 2, 1, 0xbb8155);
  } else {
    g.add('tube', 0, 21, 0, 5, 16, 5, ink);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4;
      g.add('box', Math.sin(a) * 15, 8, Math.cos(a) * 15, 6, 5, 32, ink, 0, 0, a);
      g.add('ball', Math.sin(a) * 29, 4, Math.cos(a) * 29, 5, 5, 5, ink);
    }
    g.add('soft', 0, 33, 0, 61, 11, 53, leather);
    g.add('soft', 0, 64, -28, 57, 62, 13, ink);
    g.add('soft', 0, 66, -23, 50, 56, 13, leather);
    if (neon) {
      g.add('soft', 0, 97, -28, 34, 22, 12, leather);
      g.add('box', 0, 96, -35, 23, 3, 2, 0x67faff, 1);
    }
    for (const side of [-1, 1]) {
      g.add('box', side * 29, 42, 0, 4, 21, 5, ink);
      g.add('soft', side * 29, 52, 0, 8, 6, 32, leather);
    }
  }
  if (selected) g.add('tube', 0, 2.3, 0, 36, 0.75, 36, 0x79eeed, 1);
}

function lamp(g: OfficeGL, x: number, c: number): void {
  g.add('tube', x, 70, 68, 10, 2, 10, c);
  g.add('box', x - 4, 86, 68, 3, 33, 3, ink, 0, 0.25);
  g.add('box', x + 1, 110, 68, 3, 26, 3, ink, 0, -0.87);
  g.add('ball', x - 8, 101, 68, 4, 4, 4, c);
  g.add('cone', x + 12, 114, 68, 12, 10, 12, c, 0, 0.32);
  g.add('ball', x + 15, 106, 68, 7, 4, 7, 0xffde8e, 1);
  g.add('shadow', x + 17, 69, 62, 38, 1, 27, 0xffedbe, -0.62);
}

export function deskModel(
  g: OfficeGL,
  theme: ThemeId,
  accent: number,
  selected: boolean,
  prop: DeskPropId,
  seat: Seat,
  index: number,
  occupied: boolean
): void {
  const warm = warmTheme(theme),
    neon = theme === 'cyber_ops',
    cafe = theme === 'cozy_cafe';
  const p = rooms[theme],
    y = DESK_Y;
  chair(g, cafe, neon, selected);
  if (seat.withReturn) {
    // The front workstation wraps around the chair. The short wing faces
    // the centre aisle, leaving the keyboard directly in front of the pet.
    const dim = g.dim;
    g.group(seat.x - 28, seat.z, 1, seat.angle);
    g.dim = dim;
    g.add('box', 41, y - 6, -14, 59, 7, 81, p.trim);
    g.add('box', 41, y - 2, -14, 59, 5, 81, p.top, 2);
    for (const x of [16, 66]) g.add('box', x, 31, -49, 6, 62, 6, ink);
    g.add('box', 41, 4, -49, 55, 6, 6, ink);
    g.add('box', 69, 89, 12, 3, 44, 142, neon ? 0x486387 : 0x92a6b6);
    g.add('box', 69, 112, 12, 5, 3, 143, p.trim);
    for (let i = 0; i < 3; i++)
      g.add('box', 66, 95, 15 + i * 15, 1, 13, 12, [0xffde95, cream, 0x93d8c2][i]);
    for (let i = 0; i < 4; i++)
      g.add('box', 33 + i * 7, 81, 54, 6, 23 + i * 2, 24, [cream, 0x7996aa, gold, ink][i]);
  }
  if (!seat.round) {
    g.add('shadow', 0, 2.6, 54, 100, 1, 66, ink, -0.26);
    for (const side of [-1, 1]) {
      for (const z of [31, 81]) g.add('box', side * 64, 31, z, 6, 62, 6, ink);
      g.add('box', side * 64, 4, 56, 6, 6, 55, ink);
    }
    g.add('box', 0, y - 6, 56, 141, 7, 59, neon ? p.trim : 0x76513f);
    g.add('box', 0, y - 2, 56, 141, 5, 59, p.top, 2);
    if (!warm) {
      g.add('box', 50, 31, 56, 34, 59, 48, p.trim);
      for (let j = 0; j < 3; j++) {
        g.add('box', 50, 11 + j * 19, 31, 32, 17, 3, p.wood);
        g.add('box', 50, 16 + j * 19, 29, 13, 2, 2, ink);
      }
      if (seat.angle === 0 || seat.angle === Math.PI / 2) {
        g.add('glass', 0, 88, 86, 141, 42, 3, neon ? 0x83ddf9 : 0xc1edff, -0.24);
        g.add('box', 0, 110, 86, 142, 3, 4, p.trim);
        for (const side of [-1, 1]) g.add('box', side * 70, 88, 86, 2, 43, 3, p.trim);
        if (neon) g.add('box', 0, 108, 84, 139, 1, 1, 0x68ebff, 1);
      }
    }
  }
  if (seat.withReturn) {
    if (!occupied) return;
    const dim = g.dim;
    g.group(seat.x, seat.z, 1, seat.angle);
    g.dim = dim;
  }
  if (!occupied && seat.round) return;
  if (warm) {
    // Laptop and a small silver hinge. Screen faces the keyboard and seat.
    g.add('box', 0, 69, 54, 57, 3, 34, 0xbdb1a8);
    g.add('box', 0, 71, 56, 48, 1, 16, prop === 'mech_keyboard' ? 0x5284a6 : ink);
    for (let j = 0; j < 3; j++) g.add('box', 0, 72, 51 + j * 5, 44, 1, 2, 0x898691);
    g.add('box', 0, 88, 71, 57, 37, 4, 0x49404c);
    g.add('box', 0, 88, 74, 55, 35, 2, 0xb9aba1);
    g.add('ball', 0, 88, 76, 4, 4, 1, cream);
    g.add('box', 0, 88, 68, 51, 31, 1, 0x283a50);
    for (let j = 0; j < 5; j++)
      g.add('box', -6 + (j % 2) * 3, 98 - j * 5, 67, 24 + j * 3, 1.4, 1, j % 2 ? 0x81cccc : 0x9baebc, 1);
  } else {
    g.add('box', 0, y + 2, 42, 46, 3, 15, ink);
    for (let j = 0; j < 3; j++)
      g.add('box', 0, y + 4, 37 + j * 5, 43, 1, 1.5, prop === 'mech_keyboard' ? 0x71ffee : 0x8994a3);
    g.add('ball', 32, 70, 42, 5, 3, 8, ink);
  }
  const monitor = (x: number) => {
    g.add('box', x, 70, 69, 24, 4, 18, ink);
    g.add('box', x, 84, 69, 5, 28, 4, ink);
    g.add('soft', x, 94, 70, 52, 36, 6, ink);
    g.add('box', x, 94, 66, 48, 31, 2, neon ? 0x135e76 : 0x24314a);
    g.add('box', x, 94, 74, 43, 26, 2, p.trim);
    if (neon)
      for (let j = 0; j < 6; j++)
        g.add('box', x - 5 + (j % 2) * 3, 105 - j * 4, 64, 22 + j * 3, 1.3, 1, 0x80e5fe, 1);
  };
  if (!warm) {
    monitor(seat.withReturn ? (prop === 'dual_monitor' ? 26 : 0) : 24);
    if (!seat.withReturn) monitor(-30);
    else if (prop === 'dual_monitor') monitor(-22);
  } else if (prop === 'dual_monitor') monitor(seat.round ? -29 : -43);
  if (occupied) g.add('box', 0, 73, 38, 25, 2, 3, accent, 1);
  if (prop === 'dual_monitor') return;
  if (seat.withReturn) {
    if (prop === 'none' || prop === 'mech_keyboard') return;
    // Place the accessory on the return, clear of the file holders.
    const dim = g.dim;
    g.group(seat.x - 68, seat.z + 67, 1, seat.angle);
    g.dim = dim;
  }
  if (seat.round && (prop === 'none' || prop === 'mech_keyboard')) return;
  const propX = seat.withReturn ? 0 : seat.round ? -34 : -54;
  if (prop === 'gold_trophy') {
    g.add('box', propX, 71, 61, 18, 7, 15, ink);
    g.add('tube', propX, 83, 61, 3, 9, 3, gold);
    g.add('ball', propX, 93, 61, 11, 10, 10, gold);
  } else if (prop === 'rubber_duck' || prop === 'cat_plush') {
    const cat = prop === 'cat_plush',
      color = cat ? 0xfba3bc : gold;
    g.add('ball', propX, 75, 61, 12, 8, 10, color);
    g.add('ball', propX, 84, 65, 9, 8, 8, color);
    for (const i of [-1, 1]) {
      if (cat) g.add('cone', propX + 6 * i, 92, 65, 4, 5, 3, color);
      g.add('ball', propX + 4 * i, 85, 72, 1.6, 1.6, 1.4, ink);
    }
    g.add('ball', propX, 82, 73, cat ? 2 : 5, 2, 3, 0xf57336);
  } else if (warm && index % 3 === 0 && prop === 'none')
    lamp(g, -56, [0x8865ce, 0xcc5786, 0x659979][(index % 5) % 3]);
  else if (prop === 'mini_plant' || index % 3 === 1) plant(g, propX, 53, 68, 17);
  else {
    g.add('tube', -52, 76, 45, 8, 8, 8, 0x856878);
    for (let i = -1; i <= 1; i++)
      g.add('box', -52 + i * 4, 91, 45, 2, 21, 2, i === 0 ? gold : ink, 0, -i * 0.14);
  }
  if (seat.round || seat.withReturn) return;
  if (index % 2) cup(g, 52, 68, 49);
  else {
    g.add('box', 48, 70, 45, 25, 5, 21, 0x62925e, 0, 0, 0.12);
    g.add('box', 48, 71, 45, 26, 2, 20, cream, 0, 0, 0.12);
  }
}

const fur: Record<CharacterId, number> = {
  ddochi: 0x87e4c4,
  security: 0x655e9d,
  iac: 0xd09deb,
  cloud_ops: 0x93d1ff,
  cost: 0x51d490,
  internal_tools: 0xffa34f,
  personal_assist: 0x55c3bd,
  cve: 0xde6179,
  doc_review: 0xffefc7,
  bot_world: 0xeab2ed,
  worker_helper: 0xdceafa,
};

export function petModel(
  g: OfficeGL,
  id: CharacterId,
  seated: boolean,
  work: boolean,
  time: number,
  walk: boolean,
  outing?: OutingPose
): void {
  const c = fur[id],
    owl = id === 'ddochi',
    frog = id === 'cost',
    fox = id === 'cloud_ops',
    cat = id === 'bot_world',
    raccoon = id === 'internal_tools',
    llama = id === 'doc_review',
    bear = id === 'cve',
    hedgehog = id === 'security',
    robot = id === 'worker_helper',
    beaver = id === 'iac',
    penguin = id === 'personal_assist';
  const gesture = outing?.gesture;
  const jump = gesture === 'cheer' ? Math.max(0, Math.sin(time * 6)) * 15 : 0;
  const base = seated ? SEAT_Y / PET_SCALE : 7 + (outing?.lift ?? 0) * (SEAT_Y / PET_SCALE - 7) + jump;
  const stride = outing?.stride ?? time * 8;
  const bob = walk ? Math.abs(Math.sin(stride)) * 6 : Math.sin(time * 2.6) * 1.3;
  const head = base + 76 + bob;
  const scarf = llama || bear ? 0xaf3352 : cat ? 0xb64886 : raccoon ? 0x935033 : 0x24627c;
  g.add('shadow', 0, seated ? base + 2 : 1, 0, 38, 1, 33, ink, -0.55);
  if (raccoon || fox || cat || beaver) {
    for (let i = 0; i < 7; i++) {
      const radius = cat ? 6 : 10 + 5 * Math.sin(i * 0.52);
      g.add(
        'ball',
        -19 - i * 5 + Math.sin(time * 2 + i * 0.5) * 3,
        base + 12 + i * i * 0.93,
        -20 - i * 3,
        radius,
        radius + 2,
        radius,
        raccoon && i % 2 ? 0x954529 : fox && i > 4 ? cream : c
      );
    }
  }
  g.add('head', 0, base + 26 + bob, 0, 30, 30, 25, llama ? scarf : c);
  g.add('ball', 0, base + 24 + bob, 12, 23, 23, 16, penguin ? 0xff9975 : cream);
  g.add('ball', 0, base + 43 + bob, 0, 31, 8, 29, scarf);
  for (const side of [-1, 1]) {
    const swing = walk ? Math.sin(stride) * side : 0;
    g.add(
      'ball',
      side * 15,
      base + 5 + Math.max(0, swing * 8),
      seated ? 16 : swing * 10,
      12,
      9,
      14,
      owl || penguin ? gold : c
    );
    const tap = work ? Math.max(0, Math.sin(time * 10 + side * 1.6)) * 4 : 0;
    g.add('ball', side * 25, base + 26 + bob, 11, 11, 14, 16, c);
    if (seated) {
      g.add('ball', side * 23, base + 41 + tap, 29, 10, 9, 16, c);
      g.add('ball', side * 19, base + 46 + tap, 46, 10, 8, 10, owl || penguin ? c : cream);
    } else if (gesture === 'coffee') {
      const sip = 5 * Math.sin(time * 3);
      g.add('ball', side * 14, base + 32 + sip, 34, 10, 10, 12, c);
      g.add('ball', side * 10, base + 33 + sip, 43, 8, 8, 8, cream);
      if (side === 1) {
        g.add('tube', 0, base + 34 + sip, 44, 10, 10, 10, 0xffba57);
        g.add('tube', 0, base + 44 + sip, 44, 10.5, 1, 10.5, cream);
        g.add('tube', 0, base + 45 + sip, 44, 8, 1, 8, 0x774833);
        for (let i = 0; i < 3; i++) {
          const t = (time * 0.8 + i / 3) % 1;
          g.add('ball', Math.sin(t * 9) * 3, base + 50 + sip + t * 17, 46, 1.8 - t, 3 - 2 * t, 1, cream);
        }
      }
    } else if (gesture === 'cheer' || (gesture === 'wave' && side === -outing!.side)) {
      const wave = Math.sin(time * 9);
      g.add('ball', side * 34, base + 34, 19, 11, 16, 11, c, 0, -side * 0.58);
      g.add('ball', side * (42 + wave * 5), base + 46 + 3 * wave, 22, 11, 12, 11, cream);
      g.add('ball', side * (42 + wave * 5), base + 46 + 3 * wave, 32, 5, 5, 2, 0xff9898);
    } else g.add('ball', side * 28, base + 19, 15 - swing * 9, 10, 11, 10, c);
    if (!robot) g.add('ball', side * 8, base + 41 + bob, 29, 9, 7, 5, scarf, 0, side * 0.33);
    if (fox || cat || raccoon || llama || owl) {
      // Layer a rounded ear tip over the broad base to soften the silhouette.
      const tilt = -side * (owl ? 0.8 : llama ? 0.16 : 0.38);
      const tip = llama ? 47 : owl ? 28 : 39;
      const earX = side * (llama ? 24 : 32);
      g.add('ball', earX, head + tip - 13, -4, llama ? 9 : 15, 18, 12, c, 0, tilt);
      g.add('ball', earX + side * 5, head + tip, -4, llama ? 6 : 7, 10, 7, c, 0, tilt);
      if (!owl)
        g.add(
          'ball',
          earX + side * 2,
          head + tip - 6,
          4,
          llama ? 5 : 8,
          13,
          4,
          fox ? 0xe2f9ff : 0xff9f9e,
          0,
          tilt
        );
    } else if (bear || frog || beaver) {
      g.add('ball', side * 30, head + 24, 0, 14, 14, 12, c);
      if (!frog) g.add('ball', side * 30, head + 26, 7, 9, 9, 6, 0x9e4b62);
    }
    if (hedgehog)
      for (let i = 0; i < 5; i++)
        g.add(
          'head',
          side * (37 - i * 7),
          head - 8 + i * 10,
          -13,
          12,
          20,
          17,
          i % 2 ? 0x4b457e : c,
          0,
          side * (1.6 + i * 0.25)
        );
  }
  g.add('head', 0, head, 1, 46, 38, 37, c, faceMaterial(id, time % 4.7 < 0.13));
  if (robot) {
    g.add('tube', 0, head + 42, 0, 2, 7, 2, 0x33705a);
    for (const i of [-1, 1]) g.add('ball', i * 9, head + 51, 0, 12, 6, 6, 0x86d857, 0, i * 0.53);
  }
  if (owl || beaver || bear || cat) {
    const hat = owl ? 0x224a62 : cat ? 0xb3498e : bear ? 0xb83354 : 0xffb51e;
    const lean = cat ? -0.3 : owl ? -0.13 : 0.07,
      x = cat ? 10 : owl ? 5 : 0;
    g.add('head', x, head + 37, 0, cat ? 22 : 27, beaver ? 15 : 11, 23, hat, 0, lean);
    g.add('ball', x, head + 34, cat ? 3 : 15, 27, 3, 22, owl ? ink : hat, 0, lean);
    if (owl || beaver) g.add('tube', x, head + 38, 2, 26, 2, 22, owl ? gold : 0xffdf49, 0, lean);
    if (cat) g.add('ball', 15, head + 49, 1, 3, 6, 3, hat, 0, -0.4);
    else if (beaver) g.add('ball', 0, head + 42, 0, 4, 12, 24, 0xffd63a);
    else g.add('ball', x, head + 40, 23, 5, 5, 3, gold);
  }
  if (llama || fox) {
    for (let i = -2; i <= 2; i++) g.add('ball', i * 11, head + 35 - i * i * 2, 13, 10, 9, 10, cream);
    if (fox) {
      g.add('ball', 0, head + 38, -2, 42, 5, 6, 0x4074a0);
      for (const side of [-1, 1])
        for (let i = 0; i < 6; i++)
          g.add(
            'ball',
            side * 43,
            head + 4 + Math.sin(i * 1.05) * 10,
            Math.cos(i * 1.05) * 9,
            9,
            9,
            9,
            0xeaffff
          );
    }
  }
  if (raccoon) {
    g.add('ball', 0, head + 33, 0, 39, 5, 22, 0x84462d);
    for (const side of [-1, 1]) {
      g.add('ball', side * 15, head + 34, 20, 14, 13, 8, 0x955133);
      g.add('ball', side * 15, head + 35, 24, 12, 11, 6, gold);
      g.add('ball', side * 15, head + 35, 27, 9, 9, 5, 0x54b1a2);
      g.add('ball', side * 15 - 3, head + 39, 31, 3, 3, 2, cream);
    }
  }
}
