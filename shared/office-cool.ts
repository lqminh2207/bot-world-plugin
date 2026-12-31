import type { AtmospherePhase, ThemeId } from '../src/types.ts';
import type { OfficeGL } from './office-gl.ts';
import type { Orbit } from './office-space.ts';
import { cup, plant } from './office-props.ts';

const steel = 0x374557,
  cyan = 0x6efbff,
  violet = 0xe29bff,
  ink = 0x1a2439,
  oak = 0xc6956b;
const turn = Math.PI / 2;

function glazing(
  g: OfficeGL,
  width: number,
  base: number,
  height: number,
  neon: boolean,
  frame: number
): void {
  g.add('glass', 0, base + height / 2, 0, width, height, 2, neon ? 0x76ecff : 0x9ad7f9, -0.16);
  for (const x of [-width / 2, width / 2]) g.add('box', x, base + height / 2, 0, 4, height, 5, frame);
  for (const y of [base, base + height]) g.add('box', 0, y, 0, width + 4, 4, 6, frame);
}

function divider(
  g: OfficeGL,
  neon: boolean,
  x: number,
  z: number,
  width: number,
  yaw: number,
  tall = false
): void {
  g.group(x, z, 1, yaw);
  g.add('box', 0, 23, 0, width, 46, 13, neon ? 0x363554 : oak);
  g.add('box', 0, 44, 0, width + 2, 4, 15, neon ? 0x5c547b : 0xe4b886);
  if (neon) {
    g.add('box', 0, 17, 7, width - 12, 2, 2, violet, 1);
    g.add('box', 0, 51, -5, width - 12, 2, 2, cyan, 1);
  }
  glazing(g, width - 6, 47, tall ? 103 : 72, neon, neon ? 0x617394 : 0xb6c8d7);
}

function meetingRoom(g: OfficeGL, neon: boolean, extra: number): void {
  g.group(130, 908 + extra);
  g.add('shadow', 0, 1, 0, 129, 1, 131, ink, -0.48);
  g.add('tube', 0, 4, 0, 34, 3, 34, steel);
  g.add('tube', 0, 31, 0, 6, 30, 6, steel);
  g.add('tube', 0, 62, 0, 57, 4, 57, neon ? 0x546880 : 0xe7cda8);
  for (let i = 0; i < 4; i++) {
    const a = i * turn + 0.12;
    g.group(130 - 84 * Math.sin(a), 908 + extra - 84 * Math.cos(a), 0.86, a);
    g.add('shadow', 0, 1, 0, 44, 1, 38, ink, -0.44);
    for (let k = 0; k < 5; k++) {
      const b = (k * 2 * Math.PI) / 5;
      g.add('box', 12 * Math.sin(b), 8, 12 * Math.cos(b), 4, 4, 26, steel, 0, 0, b);
      g.add('ball', 23 * Math.sin(b), 5, 23 * Math.cos(b), 4, 4, 4, ink);
    }
    g.add('tube', 0, 22, 0, 4, 16, 4, steel);
    g.add('soft', 0, 41, 0, 52, 12, 45, steel);
    g.add('soft', 0, 60, -20, 52, 48, 10, steel);
    g.add('soft', 0, 63, -15, 47, 41, 5, neon ? 0x41597c : 0x4e5f72);
  }
  const trim = neon ? 0x293c55 : steel;
  for (const z of [746, 1063]) {
    g.group(131, z + extra);
    glazing(g, 258, 3, 199, neon, trim);
    g.add('box', 0, 204, 0, 267, 7, 9, trim);
  }
  for (const z of [791, 1018]) {
    g.group(261, z + extra, 1, turn);
    glazing(g, 90, 3, 199, neon, trim);
  }
  g.group(261, 904 + extra, 1, turn);
  g.add('box', 0, 204, 0, 323, 7, 9, trim);
  g.add('box', 0, 201, -257, 323, 7, 9, trim);
  // The central panel slides behind the right pane.
  g.add('glass', 53, 99, -4, 130, 197, 2, 0xaadaff, -0.14);
  g.add('box', -12, 99, -4, 4, 198, 4, steel);
  g.add('box', -3, 93, 1, 4, 38, 5, steel);
}

function entrance(g: OfficeGL, neon: boolean, orbit: Orbit): void {
  g.group(orbit.size - 9, 604 * orbit.factor, 1, turn);
  const frame = neon ? 0x394762 : steel;
  for (const x of [-150, -71, 71, 150]) g.add('box', x, 84, 0, 9, 168, 10, frame);
  for (const y of [4, 169]) g.add('box', 0, y, 0, 310, 9, 11, frame);
  for (const side of [-1, 1]) {
    g.add('glass', 110 * side, 86, 0, 71, 156, 3, 0x9fe7ff, -0.17);
    g.add('glass', 36 * side, 86, 0, 70, 156, 3, neon ? cyan : 0xa3d9f4, -0.18);
    g.add('box', side * 1.5, 85, 0, 2, 160, 4, neon ? cyan : 0xa3b1c5, neon ? 1 : 0);
    for (const y of [66, 108]) g.add('box', side * 12, y, 6, 5, 5, 10, frame);
    g.add('box', side * 12, 87, 10, 4, 46, 5, frame);
    if (neon) {
      g.add('box', side * 65, 85, 3, 2, 160, 2, cyan, 1);
      g.add('box', side * 143, 85, 3, 2, 160, 2, cyan, 1);
    }
  }
  if (neon) g.add('shadow', 0, 1, 0, 157, 1, 110, cyan, -0.36);
}

function display(g: OfficeGL, x: number, y: number, z: number, width: number, neon: boolean): void {
  const h = width * 0.45;
  g.add('box', x, y, z, width + 8, h + 8, 7, ink);
  g.add('box', x, y, z + 4, width, h, 3, neon ? 0x1f536d : 0x313a45);
  if (!neon) {
    g.add('glass', x - 17, y, z + 6, 23, h * 0.99, 1, 0xb1bbcd, -0.12, 0.47);
    return;
  }
  for (const side of [-1, 1]) {
    g.add('box', x + side * (width * 0.5 - 2), y, z + 7, 2, h, 1, cyan, 1);
    g.add('box', x, y + side * (h * 0.5 - 2), z + 7, width, 2, 1, cyan, 1);
    for (let j = 0; j < 12; j++) {
      const b = (0.07 + 0.05 * ((j * 7 + 3) % 6)) * h;
      g.add(
        'box',
        x + side * width * (0.12 + j * 0.029),
        y - h * 0.38 + b * 0.5,
        z + 7,
        width * 0.016,
        b,
        1,
        side === 1 ? violet : cyan,
        1
      );
    }
    for (let j = 0; j < 6; j++) {
      const w = width * (0.18 + 0.04 * ((3 * j + side + 4) % 4));
      g.add(
        'box',
        x + side * width * 0.29,
        y + h * (0.105 + j * 0.052),
        z + 7,
        w,
        1.4,
        1,
        j % 3 ? 0x6edee8 : cyan,
        1
      );
    }
  }
  for (let j = 0; j < 22; j++) {
    const a = (j * Math.PI) / 11;
    g.add(
      'box',
      x + Math.cos(a) * h * 0.18,
      y + Math.sin(a) * h * 0.18,
      z + 7,
      2,
      h * 0.045,
      1,
      j < 17 ? cyan : 0x509ebd,
      1,
      a
    );
  }
  g.add('shadow', x, y, z + 13, width * 0.75, 1, h * 0.92, cyan, -1.23);
}

function windows(g: OfficeGL, phase: AtmospherePhase, neon: boolean, extra: number): void {
  const dark = neon || phase === 'night';
  // Local x runs toward the far corner along the left wall.
  for (const [x, w] of [
    [161, 320],
    [768, 460],
    [1030 + extra / 2, extra],
  ]) {
    g.add(
      'box',
      x,
      137,
      2,
      w,
      262,
      5,
      dark ? 0x485c95 : phase === 'sunset' ? 0xffbf92 : 0xc4e9ff,
      dark ? 1 : 4
    );
    if (dark) {
      g.add('box', x, 53, 6, w, 94, 3, 0x977297, 1);
      for (let j = 0; j < 16; j++) {
        const color = ((151 - 5 * j) << 16) + ((114 - j) << 8) + 151;
        g.add('box', x, 103 + 6 * j, 6, w, 6, 3, color, 1);
      }
      const count = Math.floor(w / 30),
        step = w / count;
      for (let i = 0; i < count; i++) {
        const bx = x - w / 2 + step * (i + 0.5),
          height = 33 + ((i * 47 + x) % 68);
        g.add('box', bx, 6 + height / 2, 9, step, height, 2, i % 2 ? 0x233258 : 0x2f4164, 1);
        for (let j = 0; j < height - 14; j += 14)
          g.add('box', bx - 6 + (j % 3) * 5, 13 + j, 11, 7, 4, 1, (i + j) % 4 ? 0x76bbde : 0xffdeb0, 1);
      }
    }
    for (let i = 0; i <= w / 92; i++) {
      g.add('box', x - w / 2 + i * 92, 138, 15, 8, 263, 13, neon ? ink : 0xc4cddb);
    }
    g.add('shadow', x, 1, 49, w * 0.8, 1, 221, dark ? 0x60ddff : 0xcdefff, -0.32);
  }
}

function interiorWalls(g: OfficeGL, phase: AtmospherePhase, orbit: Orbit, neon: boolean): void {
  const wall = neon ? 0x304764 : 0xe5ebf0;
  const beam = neon ? 0x243752 : 0xd5ab81;
  const { size, factor } = orbit,
    extra = size - 1070;
  function wallPanel() {
    g.add('box', size / 2, 140, -12, size, 280, 24, wall);
    g.add('box', size / 2, 274, -6, size + 6, 16, 42, beam);
    g.add('box', size / 2, 5, 4, size, 10, 14, neon ? ink : 0x9da6b2);
  }
  if (Math.sin(orbit.yaw) > 0) {
    g.group(0, size, 1, turn);
    wallPanel();
    windows(g, phase, neon, extra);
    g.add('box', 560, 139, 28, 69, 282, 60, beam);
    if (neon) display(g, 535, 136, 63, 264, true);
    else {
      g.add('box', 460, 129, 7, 140, 104, 10, 0x8b9aaa);
      g.add('box', 460, 129, 14, 131, 95, 5, 0xfffdf5);
      g.add('box', 460, 79, 19, 139, 4, 12, 0xb6bfcd);
    }
  }
  if (Math.cos(orbit.yaw) > 0) {
    g.group();
    wallPanel();
    g.group(242 * (factor - 1), 0);
    g.add('box', 485, 140, 32, 71, 282, 64, beam);

    for (const x of [124, 356])
      g.add('box', x, 138, 4, 5, 264, 8, neon ? violet : 0xa6afbd, neon ? 1 : 0);
    display(g, 241, 116, 9, 165, neon);
    g.group(extra, 0);
    g.add('box', 804, 140, 58, 62, 282, 116, beam);
    display(g, 675 - extra * 0.42, 140, 9, extra * 0.48, neon);
    if (neon) {
      g.add('box', 804, 204, 58, 66, 9, 120, cyan, 1);
      g.add('box', 803, 97, 118, 5, 194, 4, cyan, 1);
      g.add('shadow', 804, 204, 121, 80, 1, 62, cyan, -1.34);
    }
  }
  if (Math.cos(orbit.yaw) > 0 || Math.sin(orbit.yaw) > 0) {
    g.group();
    g.add('box', 24, 140, 24, 58, 282, 58, beam);
  }
}

// The operator's raised console occupies the same bay as the executive desk.
function ownerBay(g: OfficeGL, neon: boolean, factor: number): void {
  g.group(242 * factor, 147);
  const level = neon ? 21 : 0;
  if (neon) {
    g.add('box', 0, 9, -7, 256, 16, 174, ink);
    g.add('box', 0, 8, -7, 258, 3, 176, cyan, 1);
    g.add('box', 0, 18, -7, 258, 6, 176, 0x3e4d70);
    g.add('shadow', 0, 1, 62, 237, 1, 83, cyan, -0.29);
  }
  const textile = neon ? 0x3f6983 : 0x814e39;
  g.add('shadow', 0, level + 1, 0, 156, 1, 96, ink, -0.58);
  g.add('tube', 0, level + 24, -58, 5, 23, 5, steel);
  g.add('soft', 0, level + 44, -58, 56, 13, 48, textile);
  g.add('soft', 0, level + 78, -81, 57, 84, 15, neon ? ink : 0x603b2d);
  for (const side of [-1, 1]) {
    g.add('soft', side * 12, level + 82, -72, 22, 35, 10, textile);
    g.add('soft', side * 12, level + 109, -72, 22, 17, 11, textile);
    g.add('box', side * 30, level + 58, -58, 5, 14, 5, steel);
    g.add('soft', side * 30, level + 66, -58, 8, 6, 38, steel);
    if (neon) g.add('soft', side * 26, level + 83, -73, 3, 65, 4, cyan, 1);
  }
  const wood = neon ? 0x344762 : 0xb48761;
  for (const side of [-1, 1]) {
    g.add('box', side * 86, level + 32, 0, 10, 64, 74, wood);
    if (neon) g.add('box', side * 86, level + 32, 38, 3, 57, 2, cyan, 1);
  }
  g.add('box', 0, level + 39, 27, 171, 46, 8, neon ? 0x36516b : 0x916844);
  g.add('box', 0, level + 66, 0, 193, 9, 80, wood);
  if (!neon) return;
  g.add('box', 0, level + 71, 0, 188, 2, 75, 0x477693);
  g.add('box', 0, level + 70, 39, 187, 2, 2, cyan, 1);
  for (const j of [-1, 0, 1]) {
    g.group(242 * factor + j * 54, 151 - Math.abs(j) * 9, 1, j * 0.34);
    g.add('box', 0, level + 73, 0, 22, 3, 15, ink);
    g.add('box', 0, level + 84, 0, 5, 24, 4, steel);
    g.add('soft', 0, level + 101, -3, 56, 40, 5, ink);
    g.add('box', 0, level + 101, -6, 53, 37, 2, 0x468da8, 1);
    for (let row = 0; row < 5; row++)
      g.add('box', row * 3 - 6, level + 112 - row * 5, -7.5, 24 + row * 3, 2, 1, cyan, 1);
    g.add('box', 0, level + 120, 0, 52, 1.5, 1, cyan, 1);
    g.add('shadow', 0, level + 111, -10, 50, 1, 43, cyan, -1.2);
  }
}

function servers(g: OfficeGL, neon: boolean, extra: number): void {
  g.group(925 + extra, 63);
  for (const x of [-29, 29]) {
    g.add('box', x, 84, 0, 56, 168, 71, 0x465064);
    g.add('box', x, 84, 36, 49, 157, 4, ink);
    g.add('box', x + 20, 82, 40, 2, 19, 3, 0xacc6d8);
    for (let j = 0; j < 11; j++) {
      const y = 14 + j * 14;
      g.add('box', x - 2, y, 39, 39, 11, 3, neon ? 0x326e88 : 0x485568);
      for (let i = 0; i < 2; i++)
        g.add('box', x - 5, y + i * 4 - 2, 41, 26, 1.5, 1, neon ? 0x62cedb : 0x8190a3, 1);
      g.add('box', x + 13, y, 41, 4, 4, 1, j % 4 ? cyan : 0xffbe63, 1);
    }
    if (neon) {
      g.add('shadow', x, 1, 38, 82, 1, 67, cyan, -0.35);
      g.add('shadow', x, 103, 42, 39, 1, 88, cyan, -1.28);
      for (const y of [18, 144])
        for (let i = 0; i < 3; i++) g.add('box', x + 29, y + i * 5, 19, 2, 2, 14, cyan, 1);
    }
  }
}

function kitchenette(g: OfficeGL, neon: boolean, wallVisible: boolean, extra: number): void {
  const cabinet = neon ? 0x515c7d : 0xb98962;
  const top = neon ? 0x5d769a : 0xe6c7a1;
  g.group(675 + extra, 46);
  g.add('box', 0, 32, 0, 146, 62, 60, neon ? ink : 0x805538);
  for (let j = -1; j <= 1; j++) g.add('box', j * 48, 33, 28, 46, 55, 9, cabinet);
  g.add('box', 0, 65, 0, 154, 8, 68, top);
  if (neon) g.add('box', 0, 61, 34, 149, 3, 2, cyan, 1);
  // Stepped espresso machine, drip tray and nested paper cups.
  g.add('soft', -43, 97, -14, 48, 56, 17, steel);
  g.add('box', -43, 74, 6, 49, 9, 38, ink);
  g.add('box', -43, 79, 8, 44, 2, 32, 0x99a8bb);
  g.add('box', -43, 114, 2, 49, 25, 44, steel);
  g.add('box', -43, 115, 25, 41, 13, 2, neon ? 0x3484a4 : ink);
  for (let i = 0; i < 3; i++) g.add('ball', -56 + i * 9, 115, 27, 2, 2, 2, i === 1 ? cyan : 0xc4def0, 1);
  g.add('tube', -42, 99, 13, 3, 4, 3, ink);
  if (neon) g.add('box', -43, 126, 2, 50, 2, 45, cyan, 1);
  cup(g, -42, 80, 12);
  cup(g, 0, 69, 17);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4 + j; i++) {
      g.add('tube', 5 + 18 * j, 75 + i * 5, -8, 7, 5, 7, 0xf2e0c9);
      g.add('tube', 5 + 18 * j, 79 + i * 5, -8, 8, 1, 8, 0xd0a277);
    }
  g.add('box', 50, 72, 4, 32, 5, 41, ink);
  for (let i = -1; i <= 1; i++) g.add('tube', 51, 81, 4 + i * 12, 5, 7, 5, i === 0 ? 0xb47e59 : steel);
  if (wallVisible) {
    g.add('box', -21, 158, -26, 118, 7, 32, top);
    for (let i = 0; i < 3; i++) plant(g, -62 + i * 21, -24, 162, 14, 0xe0e6e6);
  }
}

function floorLights(g: OfficeGL, factor: number): void {
  for (const [x, z, w, axis, color] of [
    [515, 172, 142, turn, violet],
    [129, 586, 86, turn, cyan],
    [231, 647, 79, 0, violet],
    [595, 979, 72, turn, cyan],
    [595, 903, 54, turn, violet],
    [574, 562, 83, turn, cyan],
    [980, 862, 64, turn, violet],
    [815, 228, 75, 0, cyan],
  ]) {
    g.group(x * factor, z * factor, 1, axis);
    g.add('box', 0, 0.8, 0, w + 5, 1, 9, ink);
    g.add('box', 0, 1.6, 0, w, 1, 4, color, 1);
    g.add('shadow', 0, 2.3, 0, w * 0.87, 1, 27, color, -0.28);
  }
}

function ficus(g: OfficeGL, x: number, z: number): void {
  g.add('shadow', x, 1, z, 64, 1, 52, ink, -0.4);
  g.add('tube', x, 20, z, 23, 19, 23, 0xf3efec);
  g.add('tube', x, 39, z, 24, 3, 24, 0xfff9f2);
  g.add('tube', x, 42, z, 20, 0.5, 20, 0x5a392b);
  g.add('tube', x, 94, z, 3, 52, 3, 0x704636);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      top = i / 22;
    const r = 21 - 8 * top;
    const tilt = 0.22 + 0.34 * top + 0.18 * Math.sin(i * 2);
    g.add(
      'ball',
      x + r * Math.cos(a),
      91 + top * 63,
      z - r * Math.sin(a),
      23,
      5,
      12,
      [0x497434, 0x628c40, 0x85ad56, 0x688e43][i % 4],
      0,
      tilt,
      a
    );
  }
}

export function coolRoom(g: OfficeGL, theme: ThemeId, phase: AtmospherePhase, orbit: Orbit): void {
  const neon = theme === 'cyber_ops';
  const { factor, size } = orbit,
    extra = size - 1070;
  interiorWalls(g, phase, orbit, neon);
  ownerBay(g, neon, factor);
  servers(g, neon, extra);
  kitchenette(g, neon, Math.cos(orbit.yaw) > 0, extra);
  divider(g, neon, 490 + 242 * (factor - 1), 155, 228, turn, true);
  divider(g, neon, 930 + extra, 265, 230, 0);
  divider(g, neon, 450 * factor, size - 15, 152, 0);
  divider(g, neon, 882 * factor, size - 15, 215, 0);
  meetingRoom(g, neon, extra);
  entrance(g, neon, orbit);
  if (neon) floorLights(g, factor);
  else {
    g.group();
    for (const [x, z] of [
      [66, 447],
      [552, 104],
      [1029, 1021],
    ])
      ficus(g, x * factor, z * factor);
  }
}
