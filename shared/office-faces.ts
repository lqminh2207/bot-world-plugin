import type { CharacterId } from '../src/types.ts';

// Both blink frames share a single texture. Coordinates on each face run from
// -100 to 100, with the nose at the centre of the forward hemisphere.
const faces = {
  ddochi: 0,
  security: 1,
  iac: 2,
  cloud_ops: 3,
  cost: 4,
  internal_tools: 5,
  personal_assist: 6,
  cve: 7,
  doc_review: 8,
  bot_world: 9,
  worker_helper: 10,
} satisfies Record<CharacterId, number>;

export function faceMaterial(id: CharacterId, blink: boolean): number {
  return 10 + faces[id] + (blink ? 12 : 0);
}

export function createFaces(): HTMLCanvasElement {
  const atlas = document.createElement('canvas');
  const size = 256;
  atlas.width = size * 4;
  atlas.height = size * 6;
  const ctx = atlas.getContext('2d')!;
  for (const id of Object.keys(faces) as CharacterId[]) {
    for (const blink of [false, true]) {
      const tile = faceMaterial(id, blink) - 10;
      ctx.setTransform(
        size / 200,
        0,
        0,
        size / 200,
        ((tile % 4) + 0.5) * size,
        (Math.floor(tile / 4) + 0.5) * size
      );
      drawFace(ctx, id, blink);
    }
  }
  return atlas;
}

function drawFace(ctx: CanvasRenderingContext2D, id: CharacterId, blink: boolean): void {
  const ink = '#3c2237',
    milk = '#fff7e3';
  const oval = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string | CanvasGradient,
    angle = 0
  ) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    ctx.fill();
  };
  const line = (path: string, width = 5, color = ink) => {
    ctx.strokeStyle = color;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(path));
  };
  const owl = id === 'ddochi',
    bird = owl || id === 'personal_assist',
    fox = id === 'cloud_ops',
    kitty = id === 'bot_world',
    robot = id === 'worker_helper',
    hedgehog = id === 'security',
    raccoon = id === 'internal_tools',
    frog = id === 'cost',
    alpaca = id === 'doc_review';
  if (robot) oval(0, 2, 83, 66, '#26405a');
  if (hedgehog) oval(0, 6, 82, 76, '#ffe2b5');
  if (alpaca) oval(0, 5, 81, 76, '#ffd7ba');
  if (frog) oval(0, 44, 76, 36, '#d8f69c');
  if (fox) oval(0, 35, 80, 42, '#fffafa');
  if (kitty) for (const i of [-1, 0, 1]) oval(i * 20, -63, 6, i ? 13 : 19, '#c482ce', i * 0.23);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    if (bird) oval(35, 4, 46, 61, milk, -0.18);
    if (fox) oval(47, 17, 37, 31, '#fffafa', -0.4);
    if (raccoon) {
      oval(40, 1, 45, 39, milk, 0.3);
      oval(40, 7, 45, 34, '#90442f', 0.34);
    }
    if (!robot && !hedgehog) {
      const blush = ctx.createRadialGradient(53, 24, 3, 53, 24, 24);
      blush.addColorStop(0, '#ff768d');
      blush.addColorStop(1, '#ff8b8b00');
      oval(53, 24, 24, 15, blush);
      oval(53, 24, 15, 7, '#ff8997bb');
      for (const x of [49, 57]) line('M' + x + ' 21l-3 6', 2.6, '#ffe2cd');
    }
    if (kitty) {
      line('M65 11l16 -4M65 22l15 4', 4, '#8b4d84');
    }
    if (fox || raccoon || hedgehog) oval(34, -30, 10, 5, milk, -0.22);
    ctx.restore();
  }
  if (hedgehog) {
    line('M-73 -7 Q0 -18 73 -7', 60, '#283465');
    line('M-71 -7 Q0 -18 71 -7', 50, '#79cfff');
    line('M-72 -5 Q0 -16 72 -5', 38, '#33577e');
    line('M-11 1L2 -22M4 2l12 -21', 5, '#88ecff');
  }
  if (raccoon || alpaca || id === 'cve' || id === 'iac')
    oval(0, 22, 32, 24, id === 'iac' ? '#fadaff' : milk);
  for (const side of [-1, 1]) {
    const x = side * (frog ? 43 : 35),
      y = frog ? -19 : -6;
    if (frog || alpaca) {
      const frame = frog ? '#ffbb37' : '#904456';
      oval(x, y, 32, 34, ink);
      oval(x, y, 29, 31, frame);
      oval(x, y, 23, 25, frog ? '#fff4be' : '#ffe7ca');
      line('M-9 -10Q0 -16 9 -10', 6, frame);
      oval(x - 16, y - 21, 7, 3, '#fff6d1', -0.7);
    }
    const bright = robot || hedgehog;
    if (blink) {
      line('M' + (x - 12) + ' ' + y + 'q12 -14 24 0', 6, bright ? '#acfafa' : ink);
    } else {
      const iris = ctx.createLinearGradient(x, y - 10, x, y + 16);
      iris.addColorStop(0, bright ? '#d8ffff' : '#28192e');
      iris.addColorStop(1, bright ? '#55fafd' : kitty ? '#743965' : '#773b3e');
      oval(x, y, 14, 19, bright ? '#64efff' : ink);
      oval(x, y, 12, 17, iris);
      oval(x - 4, y - 8, 5.6, 6, 'white');
      oval(x + 4, y + 8, 2.9, 3, '#fff9ec');
    }
  }
  if (bird) {
    oval(0, 18, 14, 13, '#bd5933');
    oval(0, 16, 12, 9, '#ffb935');
    oval(-3, 12, 5, 2, '#fff1a1');
    if (!owl) line('M-10 19Q0 22 10 19', 3, '#d97027');
  } else if (frog || robot) {
    line('M-15 12 Q0 29 15 12', 5, robot ? '#a2ffff' : ink);
  } else {
    if (kitty || fox || raccoon || alpaca) {
      line('M-16 21 Q-9 33 0 20 Q10 33 16 21', 4.8);
    } else line('M-12 21 Q0 34 12 21', 4.8);
    oval(0, 12, hedgehog ? 12 : 9, 7, kitty ? '#b94673' : ink);
    oval(-2, 9, 3.4, 1.6, '#ffffff99');
    if (id === 'iac') oval(0, 33, 6, 7, 'white');
  }
}
