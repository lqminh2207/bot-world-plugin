import type { OfficeGL } from './office-gl.ts';
const ink = 0x252338,
  cream = 0xffefd5;
export const rooms = {
  cozy_cafe: {
    floor: 0xf4b979,
    wall: 0xb96149,
    wood: 0x88432f,
    top: 0xffc480,
    trim: 0x683932,
  },
  startup_office: {
    floor: 0xffcf89,
    wall: 0xe6ae89,
    wood: 0xac6441,
    top: 0xffdcaa,
    trim: 0x643d3a,
  },
  corporate_office: {
    floor: 0x9199aa,
    wall: 0xe0ebef,
    wood: 0x46617d,
    top: 0xdfc8b4,
    trim: 0x36485e,
  },
  cyber_ops: {
    floor: 0x384969,
    wall: 0x242943,
    wood: 0x29304e,
    top: 0x57728a,
    trim: 0x161a38,
  },
};

export function plant(g: OfficeGL, x: number, z: number, y: number, size: number, pot = 0xe99062): void {
  const k = size;
  g.add('shadow', x + 3, y + 0.6, z, k * 0.75, 1, k * 0.57, ink, -0.49);
  g.add('head', x, y + k * 0.33, z, k * 0.36, k * 0.34, k * 0.36, pot);
  g.add('tube', x, y + k * 0.57, z, k * 0.39, k * 0.07, k * 0.39, cream);
  g.add('tube', x, y + k * 0.64, z, k * 0.34, k * 0.02, k * 0.34, 0x5c3931);
  if (k > 60) {
    // Broad, drooping leaves and separate stems for the tall window plants.
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4 + x;
      const dx = Math.cos(angle),
        dz = -Math.sin(angle);
      const span = k * (0.21 + 0.06 * (i % 4)),
        rise = k * (0.62 + 0.15 * (i % 5));
      const h = y + 0.62 * k;
      const length = Math.hypot(span, rise);
      g.add(
        'tube',
        x + dx * span * 0.5,
        h + rise * 0.5,
        z + dz * span * 0.5,
        k * 0.019,
        length * 0.5,
        k * 0.019,
        0x476432,
        0,
        -Math.atan2(span, rise),
        angle
      );
      const tip = i % 2 ? 0.55 : 0.34;
      for (const side of [-1, 1]) {
        const r = span + k * 0.14;
        g.add(
          'ball',
          x + dx * r - side * dz * k * 0.082,
          h + rise - k * 0.08,
          z + dz * r + side * dx * k * 0.082,
          k * 0.3,
          k * 0.072,
          k * 0.13,
          [0x3b793f, 0x69993f, 0x387345, 0x759f4a][i % 4],
          0,
          -tip,
          angle + side * 0.12
        );
      }
      g.add(
        'ball',
        x + dx * span,
        h + rise,
        z + dz * span,
        k * 0.155,
        k * 0.074,
        k * 0.14,
        0x548b42,
        0,
        0,
        angle
      );
    }
    return;
  }
  for (let i = 0; i < (k < 25 ? 7 : 14); i++) {
    const a = i * 2.4 + x,
      t = (i % 7) / 7,
      angle = 1.2 - t * 1.32;
    const r = k * Math.sin(angle) * 0.43,
      h = k * (0.79 + t * 0.79);
    const dx = Math.cos(a) * r,
      dz = -Math.sin(a) * r;
    g.add(
      'ball',
      x + dx,
      y + h,
      z + dz,
      k * 0.48,
      k * 0.18,
      k * 0.24,
      [0x227468, 0x609e50, 0x35995f, 0x9abf59, 0x60b65a][i % 5],
      0,
      1.57 - angle,
      a
    );
    if (k > 28)
      g.add(
        'tube',
        x + dx * 0.43,
        y + (h + k * 0.59) * 0.5,
        z + dz * 0.43,
        k * 0.022,
        k * 0.51,
        k * 0.022,
        0x408557,
        0,
        -angle * 0.48,
        a
      );
  }
}

export function cup(g: OfficeGL, x: number, y: number, z: number, color = cream): void {
  g.add('shadow', x, y + 0.45, z, 17, 1, 14, ink, -0.5);
  g.add('tube', x, y + 1, z, 12, 1, 12, cream);
  g.add('head', x, y + 9, z, 8, 8, 8, color);
  g.add('tube', x, y + 15, z, 8, 1.5, 8, color);
  g.add('tube', x, y + 16.6, z, 6.6, 0.3, 6.6, 0x713f2c);
  g.add('ball', x + 8, y + 10, z, 4, 4, 2, color);
  g.add('ball', x - 1, y + 17, z, 3, 0.2, 2, 0xeab879);
}

export function vine(g: OfficeGL, x: number, y: number, z: number): void {
  for (let i = 0; i < 3; i++) {
    const count = 4 + ((i * 5 + Math.abs(x)) % 6);
    const dx = x + (i - 1) * 14;
    g.add('tube', dx, y - count * 6, z, 1, count * 6, 1, 0x3e6344);
    for (let k = 0; k < count; k++) {
      const side = k % 2 ? 1 : -1;
      g.add(
        'ball',
        dx + side * 5,
        y - 12 * k,
        z + 2,
        6,
        11,
        5,
        [0x3f935c, 0x97bc58, 0x66aa63][(k + i) % 3],
        0,
        0.74 * side
      );
    }
  }
}
