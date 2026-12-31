import type { AtmospherePhase, ThemeId } from '../src/types.ts';
import type { OfficeGL } from './office-gl.ts';
import type { Orbit } from './office-space.ts';
import { plant, cup, vine, rooms } from './office-props.ts';

const oak = 0xad7048,
  walnut = 0x633c31,
  honey = 0xeab878,
  paper = 0xffedcf,
  iron = 0x3b3240;
const quarter = Math.PI / 2;

// Wall coordinates increase from left to right on both visible faces.
function arch(g: OfficeGL, x: number, phase: AtmospherePhase, lush: boolean): void {
  const night = phase === 'night';
  const sky = night ? 0x435180 : phase === 'sunset' ? 0xffb85c : 0xffe4a5;
  for (const [r, z, c, m] of [
    [79, 3, walnut, 0],
    [75, 6, honey, 0],
    [68, 10, sky, night ? 1 : 4],
  ]) {
    g.add('box', x, 119, z, 2 * r, 178, 3, c, m);
    g.add('tube', x, 208, z, r, 1.5, r, c, m, quarter, quarter);
  }
  for (let i = -2; i <= 2; i++) {
    const h = 34 + (Math.abs(i * 79 + x) % 47);
    g.add('box', x + i * 26, 32 + h / 2, 13, 26, h, 2, night ? 0x232748 : 0xffe5b2, 1);
    if (night) for (let j = 9; j < h; j += 16) g.add('box', x + i * 26, j + 32, 15, 10, 5, 1, honey, 1);
  }
  for (const i of [-1, 0, 1]) {
    const h = i ? 231 : 245;
    g.add('box', x + i * 34, 30 + h / 2, 18, 4, h, 6, oak);
  }
  for (const y of [90, 147, 206]) g.add('box', x, y, 18, 138, 4, 6, oak);
  g.add('box', x, 29, 10, 161, 8, 31, oak);
  g.add('box', x, 33, 10, 163, 3, 33, honey);
  g.add('shadow', x, 1.3, 88, 130, 1, 176, 0xffca66, night ? -0.07 : -0.39);
  if (lush) for (const side of [-1, 1]) vine(g, x + side * 52, 250, 23);
}

function festoon(g: OfficeGL, start: number, spans: number): void {
  // Subdivide the sagging cable to keep the sockets attached at any angle.
  for (let j = 0; j < spans; j++) {
    for (let i = -4; i < 4; i++) {
      const x = start + j * 180 + (i + 4) * 22.5;
      const y = 281 + 2 * i * i,
        dy = 4 * i + 2;
      g.add(
        'box',
        x + 11.25,
        y + dy / 2,
        14,
        Math.hypot(22.5, dy) + 0.7,
        1.7,
        1.7,
        walnut,
        0,
        Math.atan2(dy, 22.5)
      );
      g.add('tube', x, y - 3, 14, 2, 3.5, 2, walnut);
      g.add('ball', x, y - 9, 14, 4.1, 5, 4.1, 0xffeb94, 1);
      g.add('shadow', x, y - 9, 18, 23, 1, 23, 0xffc054, -1.65);
    }
  }
}
function basket(g: OfficeGL, x: number): void {
  g.add('box', x, 316, 20, 5, 5, 45, iron);
  for (const i of [-1, 1]) g.add('box', x + i * 8, 274, 40, 1.5, 91, 1.5, walnut, 0, i * 0.18);
  g.add('head', x, 226, 40, 21, 17, 21, oak);
  vine(g, x, 234, 53);
  plant(g, x, 40, 221, 24, oak);
}

function board(g: OfficeGL, x: number, cafe: boolean, small: boolean): void {
  const w = small ? 160 : 284,
    h = small ? 117 : 169;
  g.add('box', x, 126, 9, w + 10, h + 10, 14, walnut);
  g.add('box', x, 126, 17, w + 6, h + 6, 5, cafe ? honey : paper);
  g.add('box', x, 126, 20, w - 3, h - 4, 4, small ? 0xcf9766 : cafe ? 0x3b5045 : 0xfffbeb);
  if (!small) {
    g.add('box', x, 124 - h / 2, 24, w + 6, 6, 17, oak);
    for (let i = 0; i < 4; i++)
      g.add('box', x + 65 + 14 * i, 130 - h / 2, 28, 12, 4, 4, [iron, paper, 0xe88292, 0x64aeaf][i]);
  }
  if (cafe && !small) {
    g.add('ball', x, 214, 15, 36, 13, 6, oak);
    g.add('ball', x, 215, 20, 8, 8, 3, honey);
    return;
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < (small ? 4 : 6); i++) {
      const dx = small ? i * 36 - 54 : i * 43 - 112,
        dy = small ? j * 32 + 91 : j * 47 + 77;
      if (!small && (i + j) % 3 === 0) {
        g.add('box', x + dx, dy, 23, 36, 2, 1, iron, 0, 0.4 - j * 0.25);
        g.add('ball', x + dx + 17, dy + 6 - j * 4, 24, 3, 3, 2, iron);
        continue;
      }
      const a = (i - (j % 3)) * 0.04 - 0.09;
      g.add('box', x + dx, dy, 24, 24, 25, 2, walnut, 0, a);
      g.add(
        'box',
        x + dx,
        dy,
        26,
        22,
        23,
        2,
        [0x9fd5d2, 0xf4a6ac, 0xfcee89, 0xb1da93, paper][(i * 3 + j) % 5],
        0,
        a
      );
      g.add('ball', x + dx, dy + 10, 28, 2.5, 2.5, 2, walnut);
    }
  }
}

function manager(g: OfficeGL, cafe: boolean, factor: number): void {
  g.group(272 * factor, 153);
  g.add('shadow', 2, 1, 0, 162, 1, 83, walnut, -0.53);
  for (const s of [-1, 1]) {
    g.add('box', s * 78, 35, 0, 7, 66, 68, iron);
    if (cafe) {
      g.add('box', s * 43, 34, 32, 79, 54, 9, walnut);
      g.add('box', s * 43, 34, 36, 72, 46, 6, oak);
    }
  }
  if (cafe) {
    g.add('soft', 0, 33, 0, 181, 64, 70, oak);
    g.add('soft', 0, 5, 0, 184, 10, 75, walnut);
  }
  g.add('soft', 0, 66, 0, 193, 8, 82, walnut);
  g.add('soft', 0, 70, 0, 192, 6, 81, 0xc28958, 2);
  g.add('tube', 0, 20, -68, 5, 20, 5, iron);
  g.add('soft', 0, 41, -67, 56, 14, 55, iron);
  g.add('soft', 0, 78, -92, 57, 82, 15, iron);
  g.add('soft', 0, 88, -85, 53, 57, 11, 0x594843);
  for (const s of [-1, 1]) g.add('soft', s * 27, 55, -69, 8, 11, 47, iron);
  g.add('box', 0, 75, 0, 55, 4, 38, iron);
  g.add('box', 0, 77, -3, 51, 1, 27, 0x919095);
  g.add('box', 0, 93, 22, 4, 35, 55, iron, 0, 0.24, quarter);
  g.add('box', 0, 92, 25, 3, 33, 53, 0xcfc5bb, 0, 0.24, quarter);
  g.add('ball', 0, 94, 27, 1, 4, 4, paper, 0, 0.24, quarter);
  for (let i = 0; i < (cafe ? 4 : 2); i++) {
    g.add(
      'box',
      63,
      76 + i * 6,
      0,
      31,
      6,
      40,
      [0x8c5545, 0x657755, walnut, 0x966645][i],
      0,
      0,
      i * 0.08
    );
    g.add('box', 63, 76 + i * 6, 0, 32, 3, 39, paper, 0, 0, i * 0.08);
  }
  if (cafe) {
    g.add('tube', -66, 76, 8, 12, 3, 12, honey);
    g.add('box', -72, 98, 8, 3, 44, 3, walnut, 0, 0.3);
    g.add('box', -62, 132, 8, 3, 40, 3, walnut, 0, -0.92);
    g.add('cone', -44, 137, 8, 14, 10, 14, honey, 0, 0.48);
    g.add('ball', -40, 130, 8, 7, 6, 7, 0xffdc8c, 1);
  } else {
    cup(g, -53, 73, 0);
    g.add('tube', -76, 82, 8, 8, 10, 8, iron);
    for (let i = -1; i <= 1; i++) g.add('box', -76 + i * 4, 97, 8, 2, 25, 2, honey, 0, -i * 0.17);
  }
}

function counter(g: OfficeGL, center: number, width: number): void {
  const n = Math.round(width / 76),
    d = width / n;
  g.add('box', center, 40, 0, width, 80, 69, oak);
  g.add('box', center, 5, 0, width + 2, 9, 71, walnut);
  for (let j = 0; j < n; j++) {
    const x = center - width / 2 + (j + 0.5) * d;
    g.add('box', x, 42, 35, d - 5, 65, 4, walnut);
    g.add('box', x, 42, 38, d - 10, 60, 4, 0xb67d55);
    g.add('box', x + d * 0.29, 59, 41, 4, 9, 3, honey);
  }
  g.add('box', center, 80, 0, width + 6, 7, 78, walnut);
  g.add('box', center, 84, 0, width + 7, 5, 80, 0xe3aa73, 2);
}
function patisserie(g: OfficeGL): void {
  for (const side of [-1, 1]) {
    const x = side * 83;
    g.add('glass', x, 116, -5, 3, 61, 66, 0xbcebf4, -0.22);
    g.add('box', x, 116, -33, 6, 61, 6, walnut);
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.5) * quarter) / 6;
      g.add(
        'box',
        x,
        87 + 61 * Math.cos(a),
        -29 + 61 * Math.sin(a),
        6,
        17,
        6,
        oak,
        0,
        quarter + a,
        quarter
      );
    }
  }
  g.add('glass', 0, 120, 27, 164, 64, 2, 0xdffdff, -0.13);
  g.add('glass', 0, 146, -13, 166, 2, 38, 0xb2e6ff, -0.2);
  g.add('box', 0, 147, -32, 170, 5, 11, oak);
  for (const i of [-1, 1]) plant(g, 49 + 20 * i, -32, 150, 19);
  for (let j = 0; j < 2; j++) {
    const y = 89 + j * 27;
    g.add('box', 0, y, 0, 166, 3, 57, 0xf9ddb3);
    g.add('box', 0, y, 28, 166, 3, 3, 0xffefbc, 1);
    for (let i = 0; i < 5; i++) {
      const x = i * 31 - 62;
      g.add('tube', x, y + 3, 10, 14, 1, 13, paper);
      if (j === 1) {
        g.add('tube', x, y + 9, 10, 11, 6, 10, i % 2 ? 0xe48d64 : 0xaf663c);
        g.add('ball', x, y + 15, 10, 11, 3, 10, paper);
        g.add('ball', x, y + 19, 10, 4, 4, 4, i % 2 ? 0xc4424f : 0x7d4163);
      } else
        for (const s of [-1, 0, 1])
          g.add(
            'ball',
            x + s * 7,
            y + 9,
            9 + s * s * 3,
            6,
            7 - Math.abs(s) * 2,
            9,
            s ? 0xe79236 : 0xffc75d,
            0,
            s * 0.5
          );
    }
  }
  g.add('soft', -129, 94, 4, 46, 14, 30, iron);
  g.add('box', -129, 108, 4, 8, 20, 6, iron);
  g.add('soft', -129, 119, 4, 42, 26, 6, 0x544744);
}
function bar(g: OfficeGL, cafe: boolean, extra: number): void {
  g.group(908 + extra, 63);
  counter(g, 0, 303);
  g.add('soft', -107, 116, 0, 55, 58, 47, 0xfbe0ce);
  g.add('box', -107, 106, 24, 50, 33, 8, iron);
  g.add('box', -107, 89, 33, 49, 5, 19, iron);
  cup(g, -107, 92, 32);
  g.add('tube', -58, 104, 0, 9, 18, 9, iron);
  g.add('head', -58, 127, 0, 13, 13, 13, walnut);
  g.add('tube', -58, 141, 0, 14, 2, 14, iron);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 7 - i; j++)
      g.add('tube', i * 22 - 11, 90 + j * 5, 4, 9 - (j % 2), 3, 9 - (j % 2), j % 2 ? oak : paper);
  }
  g.add('box', 99, 87, 0, 71, 3, 47, 0xc8bbb0);
  g.add('box', 99, 89, 0, 60, 2, 39, 0x746b69);
  g.add('tube', 99, 102, -24, 3, 15, 3, iron);
  g.add('box', 99, 117, -15, 5, 5, 22, iron);
  g.group(890 + extra, 235);
  counter(g, 0, 243);
  g.add('soft', 0, 113, 0, 80, 51, 43, iron);
  g.add('box', 0, 119, 23, 72, 12, 4, 0xbd9987);
  for (let i = -1; i <= 1; i++) {
    g.add('ball', i * 23, 119, 26, 3, 3, 2, 0xffc874, 1);
    g.add('tube', i * 22, 145, 1, 8, 7, 8, paper);
  }
  for (const x of [-76, -56]) {
    g.add('tube', x, 99, 2, 8, 12, 8, paper);
    for (let j = -1; j <= 1; j++) g.add('tube', x + j * 4, 118, 2, 1, 13, 1, walnut, 0, j * 0.1);
  }
  cup(g, 76, 87, 5);
  if (cafe) {
    g.group(679 + extra, 235);
    counter(g, -29, 235);
    patisserie(g);
  }
}

function tiles(g: OfficeGL, x: number, z: number, cols: number, rows: number): void {
  const d = 64;
  g.group(x, z);
  g.add('box', (cols * d) / 2, 0.35, (rows * d) / 2, cols * d, 0.7, rows * d, 0x827951);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const cx = (i + 0.5) * d,
        cz = (j + 0.5) * d;
      g.add('box', cx, 0.8, cz, d - 2, 0.5, d - 2, 0xccc193);
      g.add('box', cx, 1.1, cz, d - 6, 0.3, d - 6, 0x989b73);
      g.add('box', cx, 1.3, cz, 37, 0.2, 37, 0xb9b794, 0, 0, Math.PI / 4);
      g.add('box', cx, 1.5, cz, 32, 0.2, 32, 0x9d9e7d, 0, 0, Math.PI / 4);
      for (let k = 0; k < 4; k++)
        g.add(
          'box',
          cx + 9 * Math.sin(k * quarter),
          1.7,
          cz + 9 * Math.cos(k * quarter),
          7,
          0.2,
          7,
          0xc6c39f,
          0,
          0,
          Math.PI / 4
        );
    }
}

function nook(g: OfficeGL, factor: number): void {
  const offset = 519 * (factor - 1);
  g.group(519 + offset, 161);
  g.add('box', 0, 0.7, 0, 262, 1, 238, 0xe1ba91);
  g.add('box', 0, 1.4, 0, 253, 0.7, 227, 0xffe8bd);
  for (let j = -6; j <= 6; j++) g.add('box', 0, 2, j * 17, 254, 0.4, 2, 0xe4b88d);
  for (const s of [-1, 1])
    for (let j = -18; j <= 18; j++) g.add('box', s * 135, 1, 6 * j, 10, 1, 3, paper);
  for (const [x, z, a, c] of [
    [449, 75, 0.5, 0x9f705b],
    [478, 211, -0.6, 0xe3b17d],
    [583, 106, 1.6, 0xffcd91],
  ]) {
    g.group(x + offset, z, 1, a);
    g.add('shadow', 0, 2.5, 0, 84, 1, 64, walnut, -0.56);
    g.add('head', 0, 23, 0, 49, 23, 46, c);
    g.add('ball', 0, 38, -22, 38, 34, 27, c);
    g.add('ball', 0, 40, 10, 31, 6, 25, c);
    for (const i of [-1, 1]) g.add('ball', i * 32, 34, 1, 15, 15, 31, c, 0, -i * 0.2);
  }
}

function entrance(g: OfficeGL, cafe: boolean, orbit: Orbit): void {
  g.group(orbit.size, 466 * orbit.factor, 1, quarter);
  const frame = cafe ? oak : iron;
  g.add('box', 0, -6, 116, 187, 12, 232, 0xc2b8ac);
  g.add('box', 0, 1, -40, 187, 2, 80, 0x897873);
  for (const x of [-96, 0, 96]) {
    g.add('box', x, 94, 0, 12, 188, 12, walnut);
    g.add('box', x, 94, 6, 8, 185, 5, frame);
  }
  for (const h of [5, 188]) g.add('box', 0, h, 0, 205, 10, 13, frame);
  for (const i of [-1, 1]) {
    const x = i * 48;
    g.add('glass', x, 95, 0, 87, 178, 3, 0xdaf2ff, -0.23);
    g.add('box', i * 11, 83, 10, 4, 29, 6, honey);
    if (cafe) {
      g.add('box', x, 29, 0, 88, 51, 10, walnut);
      g.add('box', x, 29, 6, 75, 36, 5, oak);
      g.add('box', x, 118, 0, 4, 132, 6, oak);
      for (const h of [92, 139]) g.add('box', x, h, 0, 89, 4, 6, oak);
    }
  }
  g.add('box', -46, 120, 12, 53, 26, 4, walnut);
  g.add('box', -46, 120, 15, 49, 22, 2, paper);
  for (const s of [-1, 1]) g.add('box', -46 + s * 9, 141, 12, 1.6, 27, 2, walnut, 0, s * 0.84);
}
function walls(g: OfficeGL, cafe: boolean, phase: AtmospherePhase, orbit: Orbit): void {
  const { size, factor } = orbit,
    extra = size - 1100;
  const wall = () => {
    g.add('box', size / 2, 163, -10, size, 326, 20, cafe ? rooms.cozy_cafe.wall : 0xba6b4f, 3);
    g.add('box', size / 2, 324, -6, size + 10, 15, 32, walnut);
    g.add('box', size / 2, 10, 0, size, 20, 10, oak);
    for (const x of [7, size - 7]) g.add('box', x, 161, 3, 15, 322, 21, walnut);
  };
  if (Math.sin(orbit.yaw) > 0) {
    g.group(0, size, 1, quarter);
    wall();
    board(g, 390, cafe, false);
    if (cafe) board(g, 639, true, true);
    else {
      arch(g, 636, phase, false);
      arch(g, 1007, phase, false);
    }
    arch(g, 812, phase, cafe);
    for (let x = cafe ? 1020 : 1210; x < size - 85; x += 202) arch(g, x, phase, cafe);
    festoon(g, 193, Math.floor((size - 193) / 180));
    basket(g, 172);
    if (cafe) basket(g, 960);
  }
  if (Math.cos(orbit.yaw) > 0) {
    g.group();
    wall();
    for (let x = 559; x < size - 350; x += 213) arch(g, x, phase, cafe);
    if (cafe) {
      arch(g, 309, phase, true);
      festoon(g, 40, Math.floor((size - 390) / 180));
    } else {
      for (const x of [260 * factor - 79, 260 * factor + 79])
        g.add('box', x, 168, 10, 4, 60, 5, 0xffe2a3, 1);
      for (const y of [138, 198]) g.add('box', 260 * factor, y, 10, 160, 4, 5, 0xffe2a3, 1);
    }
    for (const x of [cafe ? 425 : 185, 695 + extra]) {
      g.add('box', x, 162, 4, 25, 322, 25, walnut);
      g.add('box', x, 162, 17, 19, 322, 5, oak);
      basket(g, x);
    }
    g.group(extra, 0);
    g.add('box', 887, 265, 20, 320, 6, 9, iron);
    for (const x of [771, 860, 947, 1030]) {
      g.add('tube', x, 255, 20, 6, 11, 6, iron);
      g.add('ball', x, 244, 20, 6, 4, 6, honey, 1);
      g.add('shadow', x, 239, 24, 24, 1, 25, 0xffc165, -1.48);
    }
    for (const x of [811, 951]) {
      g.add('box', x, 163, 11, 134, 106, 7, walnut);
      g.add('box', x, 163, 16, 124, 97, 4, 0x44332e);
      for (let i = 0; i < 6; i++) {
        g.add('box', x - 17 + (i % 2) * 5, 193 - 12 * i, 20, 55 + (i % 3) * 10, 2, 1, paper);
        g.add('box', x + 39, 193 - 12 * i, 20, 14, 2, 1, paper);
      }
    }
  }
}

export function warmRoom(g: OfficeGL, theme: ThemeId, phase: AtmospherePhase, orbit: Orbit): void {
  const cafe = theme === 'cozy_cafe';
  const { size, factor } = orbit,
    extra = size - 1100;
  walls(g, cafe, phase, orbit);
  if (cafe) {
    tiles(g, 0, size - 704, 8, 11);
    tiles(g, 460 + extra, 0, 10, 5);
    // Corner glazing behind the owner desk, including a short return.
    for (const [x, z, a] of [
      [79, 155, 0],
      [151, 84, quarter],
    ]) {
      g.group(x, z, 1, a);
      g.add('box', 0, 36, 0, 147, 72, 11, oak);
      g.add('glass', 0, 170, 0, 145, 194, 3, 0xfff0d8, -0.19);
      for (const i of [-1, 0, 1]) g.add('box', 72 * i, 134, 0, 7, 268, 10, walnut);
      for (const y of [8, 74, 266]) g.add('box', 0, y, 0, 150, 9, 15, walnut);
    }
  } else nook(g, factor);
  g.group();
  const pot = cafe ? 0xcc754e : paper;
  for (const [x, z, k] of [
    [100, size - 121, 74],
    [67, 590 * factor, 54],
    [76, 226, 67],
    [701 + extra, 51, 72],
    [size - 49, 653 * factor, 76],
  ]) {
    plant(g, x, z, 2, k, pot);
  }
  if (cafe) plant(g, 420, 58, 0, 49, pot);
  else plant(g, 122, 59, 0, 75, pot);
  manager(g, cafe, factor);
  bar(g, cafe, extra);
  entrance(g, cafe, orbit);
}
