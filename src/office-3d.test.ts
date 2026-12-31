import { assert, describe, test } from 'orca/testing';
import { getThemeConfig } from '../shared/assets-catalog.ts';
import { createDemoOfficeSession } from '../shared/demo-office.ts';
import { MotionDirector } from '../shared/motion.ts';
import {
  DESK_Y,
  SEAT_Y,
  Orbit,
  deskScale,
  officeTheme,
  seatPlan,
  originalSize,
  roomSize,
  roomSeats,
} from '../shared/office-space.ts';
import { faceMaterial } from '../shared/office-faces.ts';
import { THEME_IDS, VALID_CHARACTER_IDS } from './types.ts';

describe('3D office', () => {
  test('each pet has a unique face and blink frame within the texture atlas', () => {
    const tiles = new Set<number>();
    for (const id of VALID_CHARACTER_IDS) {
      for (const blinking of [true, false]) {
        const tile = faceMaterial(id, blinking) - 10;
        assert.ok(tile >= 0 && tile < 4 * 6 && !tiles.has(tile));
        tiles.add(tile);
      }
    }
  });

  test('larger floors have room for full-size workstations and a clear aisle between pods', () => {
    for (const id of THEME_IDS) {
      const n = roomSeats(id).length;
      assert.ok((roomSize(id, n) / originalSize(id)) ** 2 >= 2);
      assert.ok(Math.abs((roomSize(id, n + 1) / originalSize(id)) ** 2 - 3) < 1e-6);
      for (const count of [24, 32, 48]) {
        assert.equal(deskScale(count, id), 1);
        const plan = seatPlan(id, count);
        assert.equal(plan.length, count);
        const orbit = new Orbit();
        orbit.theme = id;
        orbit.count = count;
        const desks = officeTheme(getThemeConfig(id), count).botDesks;
        for (const d of desks) {
          const [x, y] = orbit.project(d.x, d.y, 100);
          assert.ok(x > 35 && x < 1341 && y > 42 && y < 726);
          const [a, b] = orbit.floor(...orbit.project(d.x, d.y));
          assert.ok(Math.hypot(a - d.x, b - d.y) < 1e-6);
        }
      }
    }
  });

  test('opening view follows the illustrated desk clusters, entrances and owners', () => {
    for (const id of THEME_IDS) {
      const source = getThemeConfig(id);
      const room = officeTheme(source, 8);
      const orbit = new Orbit();
      orbit.theme = id;
      for (const [point, height] of [
        [room.bossDesk, DESK_Y],
        [room.officeDoor, 60],
      ] as const) {
        const original = point === room.bossDesk ? source.bossDesk : source.officeDoor;
        const [x, y] = orbit.project(point.x, point.y, height);
        assert.ok(Math.hypot(x - original.x, y - original.y) < 90);
      }
      for (const desk of room.botDesks.slice(0, 8)) {
        const [x, y] = orbit.project(desk.x, desk.y, 100);
        assert.ok(x > 60 && x < 1316 && y > 72 && y < 710);
      }
      if (id === 'cozy_cafe' || id === 'startup_office') {
        for (const desk of room.botDesks.slice(0, 8)) {
          const [x, y] = orbit.project(desk.x, desk.y, SEAT_Y);
          const target = source.botDesks[desk.slot];
          assert.ok(Math.hypot(x - target.x, y - target.y) < 52);
        }
      }
    }
  });

  test('floor picking stays reversible over a full orbit, including extreme pitch and reset', () => {
    const orbit = new Orbit();
    const initial = orbit.project(520, 310);
    for (let i = 0; i < 24; i++) {
      orbit.rotate(Math.PI / 12 / 0.008, i % 2 ? -500 : 500);
      for (const [x, z] of [
        [688, 384],
        [174, 120],
        [1190, 655],
      ]) {
        const [u, v] = orbit.project(x, z);
        const [fx, fz] = orbit.floor(u, v);
        assert.ok(Math.abs(fx - x) < 1e-6 && Math.abs(fz - z) < 1e-6);
        assert.ok(orbit.project(x, z, DESK_Y)[1] < orbit.project(x, z, SEAT_Y)[1]);
      }
    }
    orbit.reset();
    assert.deepEqual(orbit.project(520, 310), initial);
  });

  test('workstations fit the floor without overlap and do not mutate the illustrated theme', () => {
    for (const id of THEME_IDS) {
      const source = getThemeConfig(id);
      for (let count = 1; count <= 128; count++) {
        const room = officeTheme(source, count);
        assert.equal(officeTheme(source, count), room);
        assert.notEqual(room, source);
        assert.equal(source.botDesks.length, 14);
        const scale = deskScale(count, id);
        const orbit = new Orbit();
        orbit.theme = id;
        orbit.count = count;
        const plan = seatPlan(id, count);
        assert.ok(plan.length >= count);
        const footprints = room.botDesks.map((desk) => {
          const [x, z] = orbit.toWorld(desk.x, desk.y);
          const seat = plan[desk.slot];
          assert.ok(Math.hypot(x - seat.x, z - seat.z) < 0.1);
          // Real furniture extents, rotated into the room. Round seats share
          // a single pedestal table, so check only their individual chairs.
          const side = Math.abs(Math.sin(seat.angle)) > 0.5;
          const dx = seat.round ? 31 : 70.5;
          const dz = seat.round ? 31 : 62;
          const shift = seat.round ? 0 : 23 * scale;
          return {
            x: x + Math.sin(seat.angle) * shift - (seat.withReturn ? 28 : 0),
            z: z + Math.cos(seat.angle) * shift + (seat.withReturn ? 8 : 0),
            w: (side ? dz : dx) * scale,
            h: (side ? dx : dz) * scale + (seat.withReturn ? 8 : 0),
          };
        });
        for (const [i, f] of footprints.entries()) {
          assert.ok(f.x >= f.w && f.z >= f.h && f.x + f.w <= orbit.size && f.z + f.h <= orbit.size);
          for (let j = 0; j < i; j++) {
            const other = footprints[j];
            const separateGroups =
              count > roomSeats(id).length && Math.floor(i / 4) !== Math.floor(j / 4);
            const clearance = separateGroups ? 72 * scale : 0;
            assert.ok(
              Math.abs(f.x - other.x) >= f.w + other.w + clearance ||
                Math.abs(f.z - other.z) >= f.h + other.h + clearance
            );
          }
        }
      }
    }
  });

  test('switching camera modes refreshes the same snapshot and preserves authored seats', () => {
    const { snapshot } = createDemoOfficeSession().getPayload({
      themeId: 'cozy_cafe',
      botAppearances: {},
      locale: 'en',
      languageSetting: 'en',
      redactMode: false,
    });
    const motion = new MotionDirector();
    const original = getThemeConfig('cozy_cafe');
    const room = officeTheme(original, 8);
    const [first, second] = snapshot.botOrder;
    const override = { [second]: { x: 700, y: 440 } };
    for (const theme of [original, room, original]) {
      motion.syncLayout(snapshot, theme, override);
      assert.equal(motion.layout.botDesks.get(first)?.x, theme.botDesks[0].x);
      assert.equal(motion.layout.botDesks.get(second)?.x, 700);
    }
  });
});
