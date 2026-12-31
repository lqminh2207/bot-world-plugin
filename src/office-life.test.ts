import { assert, describe, test } from 'orca/testing';
import { createDemoOfficeSession } from '../shared/demo-office.ts';
import { getThemeConfig } from '../shared/assets-catalog.ts';
import { MotionDirector, ReplayController } from '../shared/motion.ts';
import { officeTheme } from '../shared/office-space.ts';
import type { LifeMode } from '../shared/office-life.ts';
import { THEME_IDS, type ThemeId } from './types.ts';

function office(id: ThemeId = 'cozy_cafe', mode: LifeMode = '3d') {
  const { snapshot } = createDemoOfficeSession().getPayload({
    themeId: id,
    botAppearances: {},
    locale: 'en',
    languageSetting: 'en',
    redactMode: false,
  });
  const original = getThemeConfig(id);
  const theme = mode === '3d' ? officeTheme(original, snapshot.botOrder.length) : original;
  const motion = new MotionDirector();
  motion.setOfficeLife(mode);
  motion.syncLayout(snapshot, theme);
  const pose = (id: string) => {
    const d = motion.layout.botDesks.get(id)!;
    return motion.actorPose('bot:' + id, [d.x, d.y]);
  };
  const advance = (ticks: number) => {
    for (let i = 0; i < ticks; i++) motion.step(0.1, snapshot, theme);
  };
  return { motion, snapshot, pose, theme, advance };
}

const a = 'demo-doc-review',
  b = 'demo-cost-guard';
describe('Office walks', () => {
  for (const mode of ['3d', 'illustrated'] as const) {
    test(mode + ' idle pets walk, meet, exchange lines and sit back down in each room', () => {
      for (const id of THEME_IDS) {
        const { motion, snapshot, pose, advance } = office(id, mode);
        const seats = [pose(a), pose(b)];
        const before = JSON.stringify(snapshot);
        advance(20);
        assert.equal(pose(a).isWalking, false);
        let met = false,
          heard = false,
          returned = false,
          started = false;
        for (let i = 0; i < 230; i++) {
          advance(1);
          const left = pose(a),
            right = pose(b);
          assert.equal(pose('demo-ops-lead').isWalking, false);
          if (left.outing && right.outing) {
            assert.ok(Math.hypot(left.footX - right.footX, left.footY - right.footY) > 38);
            if (left.outing.gesture === 'wave') {
              assert.equal(right.outing.gesture, 'wave');
              assert.notEqual(left.facing, right.facing);
              met = true;
              if (motion.bubbles.length === 2) {
                heard = true;
                for (const bubble of motion.bubbles) {
                  const actor = pose(bubble.anchorActorKey!.slice(4));
                  assert.deepEqual(motion.bubbleAnchorPos(bubble), [actor.footX, actor.footY]);
                  assert.equal(bubble.normalText, bubble.redactedText);
                }
              }
            } else if (!met) started = true;
          } else if (met && !left.outing && !right.outing) {
            returned = true;
            break;
          }
        }
        assert.ok(started && met && heard && returned);
        assert.deepEqual([pose(a), pose(b)], seats);
        assert.equal(JSON.stringify(snapshot), before);
      }
    });
  }
  test('a pair alternates between greetings, coffee and cheering without changing tasks', () => {
    const { pose, advance, motion } = office();
    const gestures = new Set<string>();
    for (let i = 0; i < 450; i++) {
      advance(1);
      const gesture = pose(a).outing?.gesture;
      if (!gesture || pose(b).outing?.gesture !== gesture) continue;
      gestures.add(gesture);
      if (gesture === 'coffee' && motion.bubbles.length === 2) {
        motion.setLocale('ko');
        assert.ok(motion.bubbles[0].normalText.includes('커피'));
        motion.setLocale('en');
        assert.ok(motion.bubbles[0].normalText.includes('Refill'));
      }
    }
    assert.deepEqual([...gestures], ['wave', 'coffee', 'cheer']);
  });
  test('one idle pet takes a solo break while busy, paired and paused bots stay seated', () => {
    const { motion, pose, advance, snapshot } = office();
    snapshot.bots[a].machine = { index: 1, name: 'remote', tag: 'R', reachable: true };
    advance(70);
    assert.equal(pose(b).outing?.gesture, 'coffee');
    assert.equal(pose(a).isWalking, false);
    assert.equal(motion.bubbles.length, 0);
    snapshot.bots[b].paused = true;
    advance(1);
    assert.equal(pose(b).isWalking, false);
    snapshot.bots[b].paused = false;
    snapshot.bots[b].activeWorkerCount = 1;
    advance(100);
    assert.equal(pose(b).isWalking, false);
  });
  test('a task takes priority over a visit and cancels its pending reply', () => {
    const { motion, pose, advance, snapshot } = office();
    for (let i = 0; i < 100 && motion.bubbles.length === 0; i++) advance(1);
    assert.equal(motion.bubbles.length, 1);
    snapshot.bots[b].status = { kind: 'Working', tool: null };
    advance(1);
    assert.equal(pose(b).isWalking, false);
    assert.equal(motion.bubbles.length, 0);
    advance(20);
    assert.equal(
      motion.bubbles.some((line) => line.banterBeat === 'b'),
      false
    );
    advance(25);
    assert.equal(pose(a).isWalking, false);
  });
  test('changing desks, disabling walks, clearing and replay all reset visits', () => {
    const { motion, snapshot, theme, pose, advance } = office();
    advance(40);
    assert.ok(pose(a).outing);
    motion.syncLayout(snapshot, theme, { [a]: { x: 700, y: 440 } });
    assert.equal(pose(a).isWalking, false);
    advance(40);
    assert.ok(pose(a).outing);
    motion.clearTransients();
    assert.equal(pose(a).isWalking, false);
    advance(40);
    motion.setOfficeLife(null);
    assert.equal(pose(b).isWalking, false);
    const replay = new ReplayController();
    replay.motion.setOfficeLife('3d');
    for (let i = 0; i < 150; i++) replay.motion.step(0.1, snapshot, theme);
    assert.equal(replay.motion.hasActiveAnimations(), false);
  });
});
