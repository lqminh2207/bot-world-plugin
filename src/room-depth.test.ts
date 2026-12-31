import fs from 'node:fs';
import { assert, describe, test } from 'orca/testing';
import { getThemeConfig } from '../shared/assets-catalog.ts';
import {
  SEAT_HEIGHT,
  floorDepth,
  foregroundSurfaces,
  mirrorSprite,
  propPosition,
  seatAt,
  snapToSeat,
} from '../shared/room-depth.ts';
import { THEME_IDS, clampDeskCoordinate } from './types.ts';

describe('Office seating and furniture depth', () => {
  test('each room has 14 distinct seats matching the exported theme, with reachable drop points', () => {
    for (const id of THEME_IDS) {
      const theme = getThemeConfig(id);
      const data = JSON.parse(fs.readFileSync(`assets/themes/${id}/theme.json`, 'utf8'));
      assert.equal(theme.botDesks.length, 14);
      for (const seat of theme.botDesks) {
        const { slot, x, y, facing, workerOffset } = seat;
        assert.equal(seatAt(theme, x, y), seat);
        assert.deepEqual(data.bot_desks[slot], { slot, x, y, facing, worker_offset: workerOffset });
        assert.deepEqual(clampDeskCoordinate({ x, y }), { x, y });
        assert.ok(propPosition(id, slot).every(Number.isFinite));
      }
    }
  });

  test('the cafe desktop hides the owl’s lower body and reveals actors in front', () => {
    const { x, y } = getThemeConfig('cozy_cafe').botDesks[0];
    const depth = floorDepth(y, SEAT_HEIGHT);
    const [rim] = foregroundSurfaces('cozy_cafe', x, depth);
    const [ax, ay] = rim[0];
    const [bx, by] = rim[1];
    const edge = ay + (by - ay) * (x - ax) / (bx - ax);
    assert.ok(edge > y - 28 && edge < y - 8);
    const [crossing] = foregroundSurfaces('cozy_cafe', x, floorDepth(510));
    assert.equal(Math.min(...crossing.map(p => p[1])), 450);
    assert.deepEqual(foregroundSurfaces('cozy_cafe', x, floorDepth(600)), []);
    assert.ok(floorDepth(y + 20) < depth);
    assert.ok(floorDepth(y + 40) > depth);
  });

  test('only a nearby available chair captures a drop', () => {
    const theme = getThemeConfig('cozy_cafe');
    const { x, y } = theme.botDesks[4];
    const desks = new Map([['frog', { x, y }]]);
    const near = { x: x + 8, y: y - 9 };
    assert.deepEqual(snapToSeat(theme, desks, 'frog', near), { x, y });
    assert.equal(snapToSeat(theme, desks, 'owl', near), near);
    const far = { x: x + 40, y };
    assert.equal(snapToSeat(theme, desks, 'frog', far), far);
    assert.equal(seatAt(theme, far.x, far.y), undefined);
    assert.equal(mirrorSprite('ddochi', 'right'), true);
    assert.equal(mirrorSprite('internal_tools', 'right'), false);
    assert.equal(mirrorSprite('security', 'left'), false);
  });
});
