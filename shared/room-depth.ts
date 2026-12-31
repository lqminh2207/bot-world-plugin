import type { CharacterId, ThemeId } from '../src/types.ts';
import type { BotDeskSlot, ThemeConfig } from './assets-catalog.ts';
import type { ViewportTransform } from './camera.ts';

type Point = readonly [number, number];
type Surface = {
  footprint: Point[];
  height: number;
  left: number;
  right: number;
  back: number;
  front: number;
};

// Fixed orthographic camera. Floor depth is foreshortened by half, elevation
// is measured in vertical design pixels. Unproject the painted table rims once.
export const SEAT_HEIGHT = 36;
export function floorDepth(y: number, height = 0): number {
  return (y + height) * 2;
}

function table(rim: Point[], height = 60): Surface {
  const footprint = rim.map(([x, y]): Point => [x, floorDepth(y, height)]);
  const xs = footprint.map(p => p[0]);
  const depths = footprint.map(p => p[1]);
  return {
    footprint, height,
    left: Math.min(...xs), right: Math.max(...xs),
    back: Math.min(...depths), front: Math.max(...depths),
  };
}

function roundTable(x: number, y: number, radius: number): Surface {
  return table(Array.from({ length: 32 }, (_, i) => {
    const angle = i * Math.PI / 16;
    return [x + radius * Math.cos(angle), y + radius * 0.51 * Math.sin(angle)];
  }), 63);
}

const studio = [
  table([[136, 463], [353, 353], [445, 400], [230, 511]]),
  table([[436, 263], [538, 212], [736, 312], [640, 361]]),
  table([[359, 583], [575, 472], [667, 519], [451, 630]]),
  table([[694, 176], [749, 146], [863, 207], [807, 235]]),
];
const office = [
  table([[459, 231], [504, 206], [708, 317], [663, 341]]),
  table([[324, 469], [556, 340], [647, 394], [416, 517]]),
  table([[836, 405], [902, 367], [1111, 474], [1046, 512]]),
  table([[582, 583], [710, 511], [932, 610], [836, 661], [735, 612], [676, 636]]),
  table([[661, 132], [720, 101], [857, 174], [799, 206]]),
  roundTable(140, 381, 53),
];
const surfaces: Record<ThemeId, Surface[]> = {
  cozy_cafe: [...studio, roundTable(785, 442, 55), roundTable(805, 644, 60), roundTable(681, 705, 57)],
  startup_office: [...studio, table([[583, 707], [799, 593], [892, 644], [675, 753]])],
  corporate_office: office,
  cyber_ops: office,
};

// Clip the horizontal surface against the actor's vertical plane in world
// space before projection. A walking actor can cross an edge mid-stride.
export function foregroundSurfaces(theme: ThemeId, x: number, depth: number): Point[][] {
  const result: Point[][] = [];
  for (const { left, right, back, front, height, footprint } of surfaces[theme]) {
    if (x < left - 55 || x > right + 55 || depth >= front || depth < back - 2 * (height + 18)) continue;
    const polygon: Point[] = [];
    let [px, pd] = footprint[footprint.length - 1];
    for (const [nx, nd] of footprint) {
      if ((pd < depth) !== (nd < depth)) {
        const t = (depth - pd) / (nd - pd);
        polygon.push([px + (nx - px) * t, depth / 2 - height]);
      }
      if (nd >= depth) polygon.push([nx, nd / 2 - height]);
      px = nx;
      pd = nd;
    }
    result.push(polygon);
  }
  return result;
}

// Foreground chair backs and equipment that rise above the horizontal planes.
// Coordinates follow the original artwork in its 1376 x 768 design space.
const officeBacks: Partial<Record<number, Point[]>> = {
  0: [[450, 237], [482, 251], [490, 284], [458, 280]],
  2: [[345, 459], [387, 437], [387, 424], [425, 411], [425, 461], [345, 461]],
  3: [[556, 289], [588, 305], [598, 341], [564, 334]],
  4: [[440, 407], [452, 390], [490, 376], [532, 359], [532, 406]],
  5: [[850, 425], [883, 439], [890, 475], [858, 466]],
  6: [[590, 579], [634, 557], [634, 548], [685, 523], [685, 575]],
  7: [[1020, 427], [1065, 443], [1094, 453], [1123, 446], [1123, 470], [1020, 470]],
  8: [[724, 621], [755, 634], [763, 672], [732, 664]],
  9: [[633, 415], [601, 431], [597, 471], [627, 458]],
  10: [[525, 471], [492, 486], [487, 526], [518, 514]],
  12: [[844, 559], [881, 579], [896, 580], [942, 542], [942, 602], [844, 602]],
  13: [[974, 474], [1004, 488], [1010, 526], [977, 515]],
};
const seatFronts: Record<ThemeId, Partial<Record<number, Point[]>>> = {
  cozy_cafe: {
    9: [[830, 504], [844, 467], [872, 450], [854, 509]],
    10: [[394, 469], [400, 437], [436, 415], [424, 474]],
    11: [[445, 283], [484, 300], [487, 341], [457, 334]],
    12: [[515, 655], [518, 610], [553, 594], [541, 646]],
    13: [[627, 598], [631, 553], [665, 537], [653, 585]],
  },
  startup_office: {
    8: [[327, 476], [294, 492], [289, 532], [320, 519]],
    9: [[883, 660], [849, 677], [845, 719], [875, 705]],
    10: [[434, 420], [401, 437], [396, 477], [427, 464]],
    11: [[445, 281], [481, 297], [486, 338], [453, 325]],
    12: [[549, 594], [516, 611], [511, 652], [542, 639]],
    13: [[659, 538], [626, 555], [621, 595], [652, 582]],
  },
  corporate_office: {
    ...officeBacks,
    1: [[740, 500], [783, 521], [783, 532], [829, 555], [740, 555]],
  },
  cyber_ops: {
    ...officeBacks,
    1: [[934, 374], [1040, 429], [1040, 440], [934, 440]],
    11: [[740, 500], [783, 521], [783, 532], [829, 555], [740, 555]],
  },
};

// Free patches on the painted desktops for equipped props and coffee.
const studioProps: Point[] = [
  [281, 409], [520, 239], [207, 462], [664, 325], [800, 452], [421, 588], [494, 531],
  [818, 663], [706, 710], [776, 458], [380, 432], [465, 269], [502, 604], [607, 543],
];
const officeProps: Point[] = [
  [534, 255], [795, 575], [391, 454], [643, 307], [474, 403], [917, 435], [610, 582],
  [1031, 479], [804, 633], [571, 423], [459, 483], [137, 388], [863, 633], [948, 455],
];

export function propPosition(theme: ThemeId, slot: number): Point {
  if (theme === 'startup_office') {
    if (slot === 4) return [620, 718];
    if (slot === 7) return [739, 659];
    if (slot === 8) return [264, 482];
    if (slot === 9) return [860, 651];
  }
  if (theme === 'cyber_ops') {
    if (slot === 1) return [946, 449];
    if (slot === 11) return [795, 575];
  }
  return (theme === 'corporate_office' || theme === 'cyber_ops' ? officeProps : studioProps)[slot];
}

export function seatAt(theme: ThemeConfig, x: number, y: number): BotDeskSlot | undefined {
  return theme.botDesks.find(seat => seat.x === x && seat.y === y);
}

export function mirrorSprite(character: CharacterId, facing: BotDeskSlot['facing']): boolean {
  const facesRight = character === 'internal_tools' || character === 'personal_assist' || character === 'cve';
  return facesRight !== (facing === 'right');
}

export function clipFurniture(
  ctx: CanvasRenderingContext2D, vt: ViewportTransform, theme: ThemeId,
  x: number, depth: number, seat?: BotDeskSlot
): void {
  const polygons = foregroundSurfaces(theme, x, depth);
  const chair = seat && seatFronts[theme][seat.slot];
  if (chair) polygons.push(chair);
  for (const polygon of polygons) {
    ctx.beginPath();
    ctx.rect(vt.originX - 100 * vt.scale, vt.originY - 100 * vt.scale,
      (vt.designW + 200) * vt.scale, (vt.designH + 200) * vt.scale);
    for (const [i, [px, py]] of polygon.entries()) {
      const sx = vt.originX + px * vt.scale;
      const sy = vt.originY + py * vt.scale;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.clip('evenodd');
  }
}

// Keep free placement away from chairs. Snap only within the seat cushion
// and never displace another bot.
export function snapToSeat(
  theme: ThemeConfig,
  desks: ReadonlyMap<string, { x: number; y: number }>,
  botId: string,
  pos: { x: number; y: number }
): { x: number; y: number } {
  const seat = theme.botDesks.find(s => Math.hypot((s.x - pos.x) / 26, (s.y - pos.y) / 19) <= 1);
  if (!seat) return pos;
  for (const [id, desk] of desks) {
    if (id !== botId && Math.hypot(desk.x - seat.x, desk.y - seat.y) < 40) return pos;
  }
  return { x: seat.x, y: seat.y };
}
