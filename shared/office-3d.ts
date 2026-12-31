import { scrubAll } from '../src/redact.ts';
import { getBotRedactedAlias } from './filter.ts';
import {
  botStatusLabel,
  type AtmospherePhase,
  type BotActivityStatus,
  isSafeKey,
} from '../src/types.ts';
import { resolveCharacterIdWithPrefs } from './assets-catalog.ts';
import type { ViewportTransform } from './camera.ts';
import type { NetworkNodeRef } from './collab-network.ts';
import { visibleMachine } from './machine-badge.ts';
import type { Rect } from './motion.ts';
import { OfficeGL } from './office-gl.ts';
import { roomModel, deskModel, petModel } from './office-models.ts';
import { Orbit, deskScale, roomSeats, seatPlan, warmTheme, PET_SCALE } from './office-space.ts';
import type { StageRenderInput } from './stage-renderer.ts';
import { zoneColorPalette, formatZoneDisplayLabel } from './zones.ts';

const statusColor: Record<BotActivityStatus['kind'], number> = {
  Working: 0x49c4ff,
  Idle: 0x60dfae,
  NeedsOwner: 0xffcc47,
  Blocked: 0xff8552,
  Error: 0xff5569,
  WaitingAnswer: 0xc79aff,
  Paused: 0x9faac1,
  Unknown: 0xb6bfdd,
};

type Point = [number, number];
type Drag = { botId: string; currentPos: { x: number; y: number } };
type Hit = { botId: string; rect: Rect };

export class Office3D {
  readonly orbit = new Orbit();
  hoveredBotId: string | null = null;
  private readonly g: OfficeGL;

  static create(onLost: () => void): Office3D | null {
    if (typeof WebGL2RenderingContext === 'undefined') return null;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true });
    if (!gl) return null;
    try {
      const scene = new Office3D(new OfficeGL(canvas, gl));
      canvas.addEventListener('webglcontextlost', onLost, { once: true });
      return scene;
    } catch (error) {
      console.warn('3D office unavailable', error);
      return null;
    }
  }

  private constructor(gl: OfficeGL) {
    this.g = gl;
  }
  dispose(): void {
    this.g.dispose();
  }

  paint(
    ctx: CanvasRenderingContext2D,
    vt: ViewportTransform,
    width: number,
    height: number,
    dpr: number,
    input: StageRenderInput,
    phase: AtmospherePhase,
    spotlight: string | null,
    drag: Drag | null
  ): Hit[] {
    const { motion, snapshot, themeId, selectedBotId, filterMatchedBotIds } = input;
    const { layout, elapsedSecs: time } = motion;
    const g = this.g,
      orbit = this.orbit;
    orbit.theme = themeId;
    const count = layout.botDesks.size;
    orbit.count = count;
    const scale = deskScale(count, themeId);
    const seats = seatPlan(themeId, count);
    const petScale = scale * PET_SCALE;
    const groupAt = (x: number, z: number, unit = 1, angle = 0) =>
      g.group(...orbit.toWorld(x, z), unit, angle);

    const screen = (x: number, z: number, h = 0): Point => {
      const [px, py] = orbit.project(x, z, h);
      return [vt.originX + px * vt.scale, vt.originY + py * vt.scale];
    };
    const gradient = ctx.createRadialGradient(
      width * 0.5,
      height * 0.48,
      0,
      width * 0.5,
      height * 0.48,
      Math.max(width, height) * 0.76
    );
    gradient.addColorStop(0, warmTheme(themeId) ? '#4a3026' : '#344155');
    gradient.addColorStop(1, warmTheme(themeId) ? '#281914' : '#151e30');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    roomModel(g, themeId, phase, orbit, layout.botDesks.size);
    const occupiedSeats = new Set<number>();
    g.group();
    if (input.showZones)
      for (const zone of input.zones ?? []) {
        const color = parseInt(zoneColorPalette(zone.color).swatchHex.slice(1), 16);
        g.add(
          'box',
          (zone.x + zone.w / 2) * orbit.size,
          0.3,
          (zone.y + zone.h / 2) * orbit.size,
          zone.w * orbit.size,
          0.3,
          zone.h * orbit.size,
          color
        );
      }

    const labels: Array<{
      id: string;
      name: string;
      x: number;
      y: number;
      depth: number;
      rect: Rect;
      accent: string;
      selected: boolean;
      urgent: boolean;
      dim: boolean;
    }> = [];
    const positions = new Map<string, Point>();
    let index = 0;
    for (const [id, desk] of layout.botDesks) {
      const bot = snapshot.bots[id];
      if (!bot || !isSafeKey(id)) continue;
      const pose = motion.actorPose('bot:' + id, [desk.x, desk.y]);
      const moving = drag?.botId === id;
      const x = moving ? drag.currentPos.x : desk.x,
        z = moving ? drag.currentPos.y : desk.y;
      const atDesk = moving || !pose.isWalking;
      const px = atDesk ? x : pose.footX,
        pz = atDesk ? z : pose.footY;
      positions.set('bot:' + id, [px, pz]);
      const selected = id === selectedBotId || id === spotlight || id === input.ownerAvatar?.nearbyBotId;
      const dim = Boolean(filterMatchedBotIds && !filterMatchedBotIds.has(id));
      const accent = statusColor[bot.status.kind];
      const character = resolveCharacterIdWithPrefs(input.botAppearances, id, bot.name);
      const [wx, wz] = orbit.toWorld(x, z);
      const slot = seats.findIndex((s) => Math.hypot(s.x - wx, s.z - wz) < 1);
      const seat = seats[slot] ?? { x: wx, z: wz, angle: 0 };
      occupiedSeats.add(slot < 0 ? index : slot);
      g.group(seat.x, seat.z, scale, seat.angle);
      g.dim = dim ? 0.45 : 1;
      deskModel(
        g,
        themeId,
        accent,
        selected,
        input.rpgProfiles?.[id]?.equippedProp ?? 'none',
        seat,
        index,
        true
      );
      const angle = seat.angle + 0.18 * Math.sin(Math.PI / 4 - seat.angle);
      const outing = atDesk ? undefined : pose.outing;
      groupAt(px, pz, petScale, atDesk ? angle : (outing?.yaw ?? (pose.facing === 'Left' ? -1.1 : 1.1)));
      g.dim = dim ? 0.36 : 1;
      g.gray = bot.machine?.reachable === false || bot.status.kind === 'Paused';
      petModel(
        g,
        character,
        atDesk,
        bot.status.kind === 'Working',
        time + index++ * 0.57,
        !atDesk && !outing?.gesture,
        outing
      );
      if (pose.carryProp) g.add('box', 0, 46, 42, 32, 22, 8, 0xffcc77);
      const [sx, sy] = screen(px, pz, atDesk ? 100 * scale : 83 * petScale);
      const size = vt.scale * orbit.fit * petScale;
      const radius = Math.max(count > 18 ? 6 : 10, 49 * size);
      const machine = bot.machine
        ? visibleMachine(bot.machine, input.redactMode, input.locale ?? 'en')
        : null;
      const name =
        (machine ? machine.tag + ' · ' : '') +
        (input.redactMode
          ? getBotRedactedAlias(id, snapshot, input.locale ?? 'en')
          : scrubAll(bot.name));
      labels.push({
        id,
        name,
        x: sx,
        y: sy - radius * 1.15 - 5,
        depth: (Math.sin(orbit.yaw) * px) / 1376 + (Math.cos(orbit.yaw) * pz) / 768,
        rect: [sx - radius, sy - radius, 2 * radius, 2.7 * radius],
        accent: '#' + accent.toString(16).padStart(6, '0'),
        selected,
        urgent: ['NeedsOwner', 'Blocked', 'Error'].includes(bot.status.kind),
        dim,
      });
    }

    for (const [i, seat] of seats.entries()) {
      if (occupiedSeats.has(i) || count > roomSeats(themeId).length) continue;
      g.group(seat.x, seat.z, scale, seat.angle);
      deskModel(g, themeId, 0, false, 'none', seat, i, false);
    }
    const helpers = new Set<string>();
    const helper = (id: string, x: number, z: number, walking: boolean) => {
      helpers.add(id);
      positions.set('worker:' + id, [x, z]);
      groupAt(x, z, petScale * 0.48, 0.6);
      petModel(g, 'worker_helper', false, false, time, walking);
    };
    for (const [id, seat] of layout.workerSeats) {
      const pose = motion.actorPose('worker:' + id, [seat.x, seat.y]);
      helper(id, pose.footX, pose.footY, pose.isWalking);
    }
    for (const { meta, pose } of motion.activeWorkerMotions()) {
      if (!helpers.has(meta.dispatchId)) helper(meta.dispatchId, pose.footX, pose.footY, true);
    }
    const owner = input.ownerAvatar;
    if (owner?.roaming) {
      groupAt(
        Math.max(165, Math.min(1211, owner.x * 1376)),
        owner.y * 768,
        petScale,
        owner.facing === 'Left' ? -0.7 : 0.7
      );
      petModel(g, 'ddochi', false, false, time, owner.isMoving);
      g.add('cone', 0, 139, 0, 10, 11, 10, 0xffce48, 1);
    }
    g.group();
    const flight = (from: Point, to: Point, t: number) => {
      const x = from[0] + (to[0] - from[0]) * t,
        z = from[1] + (to[1] - from[1]) * t;
      groupAt(x, z);
      g.add('box', 0, 85 + Math.sin(t * Math.PI) * 142, 0, 27, 18, 5, 0xffc653, 1);
      g.add('shadow', 0, 3, 0, 35, 1, 18, 0x202035, -0.34);
    };
    for (const c of motion.couriers) flight(c.from, c.to, c.elapsed / c.duration);
    for (const p of motion.flyingProps) flight(p.start, p.end, p.elapsed / p.duration);
    for (const p of motion.particles) {
      groupAt(p.x, p.y);
      g.add('ball', 0, 123, 0, p.size, p.size, p.size, parseInt(p.colorHex.slice(1), 16), 1);
    }
    const light =
      phase === 'night' ? [0.66, 0.72, 0.94] : phase === 'sunset' ? [1.04, 0.96, 0.9] : [1, 1, 1];
    g.paint(ctx, vt, orbit, width, height, dpr, light);

    if (input.showCollabNetwork) {
      const point = (node: NetworkNodeRef) =>
        node.kind === 'automation_hub'
          ? layout.automationBoard
          : positions.get(node.kind === 'bot' ? 'bot:' + node.botId : 'worker:' + node.dispatchId);
      for (const edge of input.collabEdges ?? []) {
        const a = point(edge.from),
          b = point(edge.to);
        if (!a || !b) continue;
        const [x, y] = screen(...a, 100 * scale),
          [u, v] = screen(...b, 100 * scale);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo((x + u) / 2, Math.min(y, v) - 70, u, v);
        ctx.strokeStyle = edge.active ? '#78faff' : '#7bcfff90';
        ctx.lineWidth = edge.active ? 2.5 : 1.5;
        ctx.stroke();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px system-ui';
    if (input.showZones)
      for (const [i, zone] of (input.zones ?? []).entries()) {
        const [x, y] = screen((zone.x + zone.w / 2) * 1376, (zone.y + zone.h) * 768, 4);
        ctx.fillStyle = '#172139';
        ctx.fillText(formatZoneDisplayLabel(zone, i, input.redactMode, input.locale ?? 'en'), x, y);
      }
    labels.sort((a, b) => a.depth - b.depth);
    const hits: Hit[] = labels.map((label) => ({ botId: label.id, rect: label.rect }));
    const occupied: Rect[] = labels.map((label) => label.rect);
    const compact =
      (width < 560 && vt.scale < 0.55) || (count > 18 && vt.scale * orbit.fit * scale < 0.42);
    const raid = input.bossRaid;
    if (raid && !input.bossRaidSuppressed && (raid.activeBoss || raid.isPomodoroActive())) {
      occupied.push([6, 6, 185, 27]);
    }
    const font = Math.min(14, Math.max(10, 12 * vt.scale));
    ctx.font = '600 ' + font + 'px system-ui';
    const priority = (label: (typeof labels)[number]) =>
      label.id === this.hoveredBotId ? 3 : label.selected ? 2 : label.urgent ? 1 : 0;
    const crowded = count > roomSeats(themeId).length && vt.scale * orbit.fit * scale < 0.8;
    for (const label of [...labels].sort((a, b) => priority(b) - priority(a))) {
      const { x, y, accent, selected, urgent, name, id } = label;
      const hovered = id === this.hoveredBotId;
      if ((compact || crowded) && !selected && !urgent && !hovered) continue;
      const status =
        hovered || selected || urgent
          ? botStatusLabel(snapshot.bots[id].status, input.locale ?? 'en')
          : '';
      const text = status && width > 640 ? name + ' · ' + status : name;
      const w = Math.min(184, Math.ceil(ctx.measureText(text).width) + 32),
        h = font + (compact ? 6 : 11);
      // Try the space over the ears, then just below the desk. Keep close
      // labels legible even when looking straight down a row.
      const top = y - h,
        bottom = label.rect[1] + label.rect[3] + 17 * vt.scale * orbit.fit * scale;
      const starts: Point[] = [
        [x - w / 2, top],
        [x - w / 2, bottom],
      ];
      if (compact || urgent || selected || hovered) {
        const sideY = label.rect[1] + label.rect[2] / 2 - h / 2;
        starts.push([label.rect[0] - w - 4, sideY], [label.rect[0] + label.rect[2] + 4, sideY]);
      }
      const available = starts.find(
        ([left, upper]) =>
          left >= 0 &&
          left + w <= width &&
          upper >= 0 &&
          upper + h <= height &&
          !occupied.some(
            ([a, b, c, d]) => left < a + c && left + w > a && upper < b + d && upper + h > b
          )
      );
      if (!available && !hovered && (compact || (!selected && !urgent))) continue;
      if (!available && (x < 0 || x > width || y + h < 0 || y > height)) continue;
      const [left, upper] = available ?? [
        Math.max(1, Math.min(width - w - 1, x - w / 2)),
        Math.max(1, Math.min(height - h - 1, top)),
      ];
      const rect: Rect = [left, upper, w, h];
      ctx.globalAlpha = label.dim ? 0.35 : 1;
      ctx.beginPath();
      ctx.roundRect(...rect, h / 2);
      ctx.fillStyle = '#12192ced';
      ctx.fill();
      ctx.lineWidth = selected ? 2 : 1;
      ctx.strokeStyle = selected ? '#5ff5ff' : urgent ? accent : '#ffffff4a';
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(left + 12, rect[1] + h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(text, left + w / 2 + 6, rect[1] + h / 2, w - 25);
      hits.push({ botId: id, rect });
      occupied.push(rect);
    }
    ctx.globalAlpha = 1;
    return hits;
  }
}
