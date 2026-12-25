import { useEffect, useRef, useState, useCallback } from 'react';
import { Hand, Keyboard, Sparkles, Compass } from 'lucide-react';
import { EMBERVALE_CHAPTERS, CLOUDPEAK_CHAPTERS } from '../../data/multiverse_worlds';
import { drawChibiSprite, type SpriteKind } from '../../engine/sprites';
import { mapJoystickDelta, mapPointerToCanvas } from '../../engine/viewport';
import { getWeaponById } from '../../data/weapons';
import { useGameStore } from '../../store/useGameStore';
import type { StoryChapter } from '../../types/rpg';

export interface WorldRoamingMob {
  id: string;
  worldId: 'embervale' | 'cloudpeak';
  label: string;
  sceneImage: string;
  enemyId: 'gremlin' | 'wraith';
  enemyNameZh: string;
  enemyNameEn: string;
  domain: 'vocab' | 'colloc' | 'grammar' | 'listening';
  tauntEn: string;
  tauntZh: string;
}

interface WorldWalkableCanvasProps {
  worldId: 'embervale' | 'cloudpeak';
  onStartChapter: (chapter: StoryChapter) => void;
  onEngageRoamingMob: (mob: WorldRoamingMob) => void;
  onReturnToLondon: () => void;
}

interface MapActor {
  id: string;
  label: string;
  subLabel: string;
  x: number;
  y: number;
  sprite: SpriteKind;
  scale?: number;
  shieldCount?: number;
  kind: 'chapter' | 'npc' | 'mob' | 'portal_london';
  chapterIdx?: number;
  mobConfig?: WorldRoamingMob;
  npcLine?: string;
  color: string;
  patrolMinX?: number;
  patrolMaxX?: number;
  patrolSpeed?: number;
  patrolDir?: 1 | -1;
}

const WORLD_W = 1280;
const WORLD_H = 720;

function buildActors(worldId: 'embervale' | 'cloudpeak'): MapActor[] {
  if (worldId === 'embervale') {
    return [
      {
        id: 'ev_malakor_castle',
        label: '玛拉科尔魔王 · 破产议事厅',
        subLabel: '余烬第一幕：7.5+ 商业同义替换救破产财报',
        x: 340,
        y: 325,
        sprite: 'malakor',
        scale: 1.2,
        kind: 'chapter',
        chapterIdx: 0,
        color: '#FB923C',
      },
      {
        id: 'ev_shenyan',
        label: '沈言 · 夜市炭笔运营官',
        subLabel: '点击对话 / 触发余烬第一幕',
        x: 250,
        y: 560,
        sprite: 'shenyan',
        scale: 1.1,
        kind: 'npc',
        chapterIdx: 0,
        npcLine: '沈言：“欢迎来到余烬魔界！先帮我用 Band 7.5+ 商业词稳住爱喝花茶的魔王，再去珊瑚厅打脸维恩！”',
        color: '#F59E0B',
      },
      {
        id: 'ev_puff',
        label: '小铜龙噗噗（喷火吉祥物）',
        subLabel: '呼噜噜~ 给你加油打火嗝！',
        x: 330,
        y: 545,
        sprite: 'puff',
        scale: 1.15,
        kind: 'npc',
        npcLine: '噗噗打了个暖金色小火嗝！“啾呜~（提示：珊瑚议事厅里藏着维恩的秘密铜管，仔细听英澳录音！）”',
        color: '#FBBF24',
      },
      {
        id: 'ev_lyra_coral',
        label: '精灵审计官莱拉 · 珊瑚议事厅',
        subLabel: '余烬第二幕：余烬专属英澳听证四连案',
        x: 965,
        y: 295,
        sprite: 'lyra',
        scale: 1.15,
        kind: 'chapter',
        chapterIdx: 1,
        color: '#34D399',
      },
      {
        id: 'ev_vane_ipo',
        label: '维恩大法师 · 黄金上市钟台',
        subLabel: '余烬终幕：击碎 5 层垄断霸王长难句法阵',
        x: 1015,
        y: 535,
        sprite: 'vane',
        scale: 1.2,
        shieldCount: 5,
        kind: 'chapter',
        chapterIdx: 2,
        color: '#FACC15',
      },
      {
        id: 'ev_mob_goblin',
        label: '巡逻·哥布林错账小鬼',
        subLabel: '余烬专属搭配遭遇战！',
        x: 560,
        y: 445,
        sprite: 'gremlin',
        kind: 'mob',
        color: '#F97316',
        patrolMinX: 460,
        patrolMaxX: 690,
        patrolSpeed: 52,
        patrolDir: 1,
        mobConfig: {
          id: 'ev_roam_colloc',
          worldId: 'embervale',
          label: '哥布林错账小鬼',
          sceneImage: './art/worlds/ember_boardroom.jpg',
          enemyId: 'gremlin',
          enemyNameZh: '哥布林错账小鬼',
          enemyNameEn: 'Goblin Ledger Gremlin',
          domain: 'colloc',
          tauntEn: 'I scrambled all of Shen Yan’s quarterly collocations into broken Band 5!',
          tauntZh: '嘻嘻！我把沈言的季度审计搭配全捣乱成了土味 5 分表达！',
        },
      },
      {
        id: 'ev_mob_wraith',
        label: '巡逻·维恩谣言迷雾灵',
        subLabel: '余烬专属听证遭遇战！',
        x: 815,
        y: 350,
        sprite: 'wraith',
        kind: 'mob',
        color: '#2DD4BF',
        patrolMinX: 735,
        patrolMaxX: 900,
        patrolSpeed: 44,
        patrolDir: -1,
        mobConfig: {
          id: 'ev_roam_listen',
          worldId: 'embervale',
          label: '维恩谣言迷雾灵',
          sceneImage: './art/worlds/ember_coral.jpg',
          enemyId: 'wraith',
          enemyNameZh: '维恩谣言迷雾灵',
          enemyNameEn: 'Vane Rumour Wraith',
          domain: 'listening',
          tauntEn: 'Try catching the real night-market stall location through my rumour fog!',
          tauntZh: '哼哼，看你在我的谣言黑雾里听不听得出噗噗花茶摊的新地址！',
        },
      },
    ];
  }

  // World III: Cloudpeak University Dorm 404
  return [
    {
      id: 'cp_linmo_dorm',
      label: '林默 · 404 寝室咖啡创业摊',
      subLabel: '云峰第一幕：404 专属 7.5+ 搭配舌战查寝',
      x: 245,
      y: 525,
      sprite: 'linmo',
      scale: 1.15,
      kind: 'chapter',
      chapterIdx: 0,
      color: '#FB923C',
    },
    {
      id: 'cp_general_shell',
      label: '龟将军（暴躁查寝神兽）',
      subLabel: '正在死死盯着 404 的咖啡壶！',
      x: 365,
      y: 555,
      sprite: 'general_shell',
      scale: 1.1,
      kind: 'npc',
      npcLine: '龟将军发出沉闷的嘶声！（马主任爱宠提示：拿不出 Band 7.5 地道搭配，咖啡壶立刻充公！）',
      color: '#84CC16',
      patrolMinX: 315,
      patrolMaxX: 430,
      patrolSpeed: 22,
      patrolDir: 1,
    },
    {
      id: 'cp_suwan_clock',
      label: '苏晚 · 广场大钟摆与广播塔',
      subLabel: '云峰第二幕：校园广播失窃卷四连听证',
      x: 635,
      y: 515,
      sprite: 'suwan',
      scale: 1.15,
      kind: 'chapter',
      chapterIdx: 1,
      color: '#38BDF8',
    },
    {
      id: 'cp_aristotle_gallery',
      label: '橘猫亚里士多德 · 艺术画廊答辩厅',
      subLabel: '云峰终幕：夺回论文提纲，击碎 5 层 8.0 语法盾',
      x: 1030,
      y: 530,
      sprite: 'aristotle',
      scale: 1.25,
      shieldCount: 5,
      kind: 'chapter',
      chapterIdx: 2,
      color: '#F59E0B',
    },
    {
      id: 'cp_mob_toaster',
      label: '巡逻·大鹏暴走吐司机词灵',
      subLabel: '404 专属校园搭配遭遇战！',
      x: 470,
      y: 625,
      sprite: 'gremlin',
      kind: 'mob',
      color: '#F97316',
      patrolMinX: 360,
      patrolMaxX: 575,
      patrolSpeed: 54,
      patrolDir: 1,
      mobConfig: {
        id: 'cp_roam_colloc',
        worldId: 'cloudpeak',
        label: '大鹏暴走吐司机词灵',
        sceneImage: './art/worlds/world_campus_404.jpg',
        enemyId: 'gremlin',
        enemyNameZh: '大鹏暴走吐司机词灵',
        enemyNameEn: 'Runaway Toaster-Alarm Imp',
        domain: 'colloc',
        tauntEn: 'BEEP! Smoking toast alert! Let’s see if you know real Band 7.5 campus collocations!',
        tauntZh: '嘀嘀！吐司机冒烟啦！看你能不能用 7.5+ 学术搭配给我强制断电！',
      },
    },
    {
      id: 'cp_mob_radio',
      label: '巡逻·广播干扰杂音灵',
      subLabel: '云峰专属英澳听辨遭遇战！',
      x: 845,
      y: 600,
      sprite: 'wraith',
      kind: 'mob',
      color: '#22D3EE',
      patrolMinX: 745,
      patrolMaxX: 935,
      patrolSpeed: 48,
      patrolDir: -1,
      mobConfig: {
        id: 'cp_roam_listen',
        worldId: 'cloudpeak',
        label: '广播干扰杂音灵',
        sceneImage: './art/worlds/world_campus_404.jpg',
        enemyId: 'wraith',
        enemyNameZh: '广播干扰杂音灵',
        enemyNameEn: 'Static Broadcast Wraith',
        domain: 'listening',
        tauntEn: 'Bzzt—! Good luck catching Room 208’s rescheduled briefing time through my static!',
        tauntZh: '滋滋——看你在电台杂音里听不听得清 208 教室改到几点！',
      },
    },
  ];
}

export function WorldWalkableCanvas({
  worldId,
  onStartChapter,
  onEngageRoamingMob,
  onReturnToLondon,
}: WorldWalkableCanvasProps) {
  const { heroGender, heroName, equippedWeapon, completedChapters, freeRoamUnlocked } = useGameStore();
  const weapon = getWeaponById(equippedWeapon);

  const chapters = worldId === 'embervale' ? EMBERVALE_CHAPTERS : CLOUDPEAK_CHAPTERS;
  const mapBgPath =
    worldId === 'embervale' ? './art/worlds/map_embervale.jpg' : './art/worlds/world_campus_404.jpg';
  const minY = worldId === 'embervale' ? 170 : 455;
  const maxY = worldId === 'embervale' ? 660 : 675;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const actorsRef = useRef<MapActor[]>(buildActors(worldId));

  const playerRef = useRef({
    x: worldId === 'embervale' ? 595 : 640,
    y: worldId === 'embervale' ? 405 : 605,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    isMoving: false,
    targetX: null as number | null,
    targetY: null as number | null,
    pendingActorId: null as string | null,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const joyVecRef = useRef({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const rippleRef = useRef<{ x: number; y: number; timer: number } | null>(null);

  const [nearbyActor, setNearbyActor] = useState<MapActor | null>(null);
  const [npcToast, setNpcToast] = useState<string | null>(null);

  // Reset world actors & hero spawn cleanly when switching between Embervale <-> Cloudpeak
  useEffect(() => {
    actorsRef.current = buildActors(worldId);
    playerRef.current = {
      x: worldId === 'embervale' ? 595 : 640,
      y: worldId === 'embervale' ? 405 : 605,
      facing: 1,
      walkPhase: 0,
      isMoving: false,
      targetX: null,
      targetY: null,
      pendingActorId: null,
    };
    setNearbyActor(null);
    setNpcToast(null);

    const img = new Image();
    img.src = mapBgPath;
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, [worldId, mapBgPath]);

  const interactActor = useCallback(
    (actor: MapActor) => {
      if (actor.kind === 'chapter' && actor.chapterIdx !== undefined) {
        const idx = actor.chapterIdx;
        const prev = idx > 0 ? chapters[idx - 1] : null;
        const unlocked =
          freeRoamUnlocked || idx === 0 || Boolean(prev && completedChapters.includes(prev.id));
        if (!unlocked) {
          setNpcToast(`🔒 请先通关前一幕，或点击上方「一键解锁全宇宙章节」自由探索！`);
          setTimeout(() => setNpcToast(null), 4000);
          return;
        }
        onStartChapter(chapters[idx]);
      } else if (actor.kind === 'mob' && actor.mobConfig) {
        onEngageRoamingMob(actor.mobConfig);
      } else if (actor.kind === 'npc' && actor.npcLine) {
        setNpcToast(actor.npcLine);
        setTimeout(() => setNpcToast(null), 5200);
      } else if (actor.kind === 'portal_london') {
        onReturnToLondon();
      }
    },
    [chapters, completedChapters, freeRoamUnlocked, onStartChapter, onEngageRoamingMob, onReturnToLondon]
  );

  // Keyboard controls
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysRef.current[k] = true;
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        playerRef.current.pendingActorId = null;
      } else if ((k === 'e' || k === 'enter') && nearbyActor) {
        e.preventDefault();
        interactActor(nearbyActor);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [nearbyActor, interactActor]);

  // 60FPS World Exploration Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastNearId: string | null = null;
    const heroKind: SpriteKind = heroGender === 'girl' ? 'hero_girl' : 'hero_boy';

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;
      const p = playerRef.current;
      const actors = actorsRef.current;

      let vx = 0;
      let vy = 0;
      const keys = keysRef.current;
      if (keys['w'] || keys['arrowup']) vy -= 1;
      if (keys['s'] || keys['arrowdown']) vy += 1;
      if (keys['a'] || keys['arrowleft']) vx -= 1;
      if (keys['d'] || keys['arrowright']) vx += 1;

      if (
        vx === 0 &&
        vy === 0 &&
        (Math.abs(joyVecRef.current.x) > 0.1 || Math.abs(joyVecRef.current.y) > 0.1)
      ) {
        vx = joyVecRef.current.x;
        vy = joyVecRef.current.y;
        p.targetX = null;
        p.targetY = null;
        p.pendingActorId = null;
      }

      if (vx === 0 && vy === 0 && p.targetX !== null && p.targetY !== null) {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          vx = dx / dist;
          vy = dy / dist;
        } else {
          p.targetX = null;
          p.targetY = null;
          if (p.pendingActorId) {
            const target = actors.find((a) => a.id === p.pendingActorId);
            p.pendingActorId = null;
            if (target) interactActor(target);
          }
        }
      }

      const mag = Math.hypot(vx, vy);
      if (mag > 0.01) {
        const nx = vx / Math.max(1, mag);
        const ny = vy / Math.max(1, mag);
        p.x = Math.max(70, Math.min(WORLD_W - 70, p.x + nx * 235 * dt));
        p.y = Math.max(minY, Math.min(maxY, p.y + ny * 235 * dt));
        if (Math.abs(nx) > 0.08) p.facing = nx >= 0 ? 1 : -1;
        p.isMoving = true;
        p.walkPhase += dt * 14;
      } else {
        p.isMoving = false;
      }

      // Patrol patrolling mobs / General Shell + detect closest interactable
      let closest: MapActor | null = null;
      let closestDist = 96;
      for (const a of actors) {
        if (a.patrolMinX !== undefined && a.patrolMaxX !== undefined && a.patrolSpeed) {
          a.x += (a.patrolDir ?? 1) * a.patrolSpeed * dt;
          if (a.x >= a.patrolMaxX) a.patrolDir = -1;
          if (a.x <= a.patrolMinX) a.patrolDir = 1;
        }
        const d = Math.hypot(a.x - p.x, a.y - p.y);
        if (d < closestDist) {
          closestDist = d;
          closest = a;
        }
      }
      if ((closest?.id ?? null) !== lastNearId) {
        lastNearId = closest?.id ?? null;
        setNearbyActor(closest);
      }

      // Render world background
      ctx.clearRect(0, 0, WORLD_W, WORLD_H);
      if (bgImgRef.current) {
        ctx.drawImage(bgImgRef.current, 0, 0, WORLD_W, WORLD_H);
      }

      // Ambient world particles (warm ember sparks for Embervale, falling autumn ginkgo leaves for Cloudpeak!)
      for (let i = 0; i < 22; i++) {
        if (worldId === 'embervale') {
          const ex = (i * 157 + timeSec * 18) % WORLD_W;
          const ey = WORLD_H - ((i * 89 + timeSec * 28) % WORLD_H);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.55)' : 'rgba(249, 115, 22, 0.45)';
          ctx.beginPath();
          ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const lx = (i * 163 + Math.sin(timeSec + i) * 35 + timeSec * 16) % WORLD_W;
          const ly = (i * 93 + timeSec * 32) % WORLD_H;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(timeSec * 1.4 + i);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.72)' : 'rgba(245, 158, 11, 0.65)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5.5, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Click ripple
      if (rippleRef.current) {
        rippleRef.current.timer -= dt;
        if (rippleRef.current.timer <= 0) rippleRef.current = null;
        else {
          const prog = 1 - rippleRef.current.timer / 0.5;
          ctx.strokeStyle = `rgba(251, 191, 36, ${1 - prog})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(
            rippleRef.current.x,
            rippleRef.current.y,
            10 + prog * 24,
            5 + prog * 11,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
      }

      // Y-sorted render queue
      const queue: { y: number; draw: () => void }[] = [];

      for (const a of actors) {
        queue.push({
          y: a.y,
          draw: () => {
            const isNear = closest?.id === a.id;
            const isCleared =
              a.chapterIdx !== undefined && completedChapters.includes(chapters[a.chapterIdx].id);

            // Subtle portal beacon ring under chapter bosses
            if (a.kind === 'chapter') {
              ctx.save();
              ctx.strokeStyle = isCleared ? '#34D399' : a.color;
              ctx.lineWidth = 2.4;
              ctx.globalAlpha = 0.65 + Math.sin(timeSec * 4) * 0.25;
              ctx.beginPath();
              ctx.ellipse(a.x, a.y, 28, 10, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            drawChibiSprite(ctx, a.sprite, {
              x: a.x,
              y: a.y,
              scale: a.scale ?? 1.05,
              facing: a.patrolDir ?? (a.x > p.x ? -1 : 1),
              isMoving: Boolean(a.patrolSpeed),
              walkPhase: timeSec * 10,
              timeSec,
              shieldCount: a.shieldCount ?? 0,
            });

            // Nameplate pill
            ctx.save();
            ctx.font = 'bold 12px "Microsoft YaHei", system-ui, sans-serif';
            const badge = isCleared ? `✓ ${a.label}` : a.label;
            const pw = ctx.measureText(badge).width + 18;
            const ly = a.y - (a.sprite === 'vane' || a.sprite === 'malakor' ? 92 : 70);
            ctx.fillStyle = isNear ? 'rgba(251, 191, 36, 0.96)' : 'rgba(15, 23, 42, 0.86)';
            ctx.strokeStyle = isNear ? '#FFFFFF' : isCleared ? '#34D399' : a.color;
            ctx.lineWidth = isNear ? 2 : 1.4;
            ctx.beginPath();
            ctx.roundRect(a.x - pw / 2, ly - 10, pw, 20, 10);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isNear ? '#0F172A' : '#F8FAFC';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(badge, a.x, ly);
            ctx.restore();
          },
        });
      }

      // Draw controllable Hero
      queue.push({
        y: p.y,
        draw: () => {
          ctx.save();
          ctx.strokeStyle = weapon.beamColor;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 20, 7, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          drawChibiSprite(ctx, heroKind, {
            x: p.x,
            y: p.y,
            scale: 1.15,
            facing: p.facing,
            walkPhase: p.walkPhase,
            isMoving: p.isMoving,
            timeSec,
            weaponId: equippedWeapon,
          });

          ctx.save();
          ctx.font = 'bold 12px "Microsoft YaHei", system-ui, sans-serif';
          const tw = ctx.measureText(heroName).width + 16;
          ctx.fillStyle = 'rgba(16, 185, 129, 0.92)';
          ctx.beginPath();
          ctx.roundRect(p.x - tw / 2, p.y - 82, tw, 19, 9);
          ctx.fill();
          ctx.fillStyle = '#022C22';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(heroName, p.x, p.y - 72.5);
          ctx.restore();
        },
      });

      queue.sort((a, b) => a.y - b.y);
      queue.forEach((item) => item.draw());

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [worldId, heroGender, heroName, equippedWeapon, weapon.beamColor, completedChapters, chapters, minY, maxY, interactActor]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { x: wx, y: wy } = mapPointerToCanvas(e.clientX, e.clientY, rect, WORLD_W, WORLD_H);
    const clampedY = Math.max(minY, Math.min(maxY, wy));
    rippleRef.current = { x: wx, y: clampedY, timer: 0.5 };

    const hit = actorsRef.current.find(
      (a) => Math.hypot(a.x - wx, a.y - 28 - wy) < 62 || Math.hypot(a.x - wx, a.y - wy) < 55
    );
    if (hit) {
      if (Math.hypot(hit.x - playerRef.current.x, hit.y - playerRef.current.y) < 98) {
        interactActor(hit);
      } else {
        playerRef.current.targetX = hit.x;
        playerRef.current.targetY = Math.max(minY, Math.min(maxY, hit.y + 18));
        playerRef.current.pendingActorId = hit.id;
      }
    } else {
      playerRef.current.targetX = wx;
      playerRef.current.targetY = clampedY;
      playerRef.current.pendingActorId = null;
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative rounded-3xl overflow-hidden border-2 border-amber-400/40 shadow-2xl bg-slate-950 select-none">
        <div className="map-stage-box relative w-full aspect-[16/10] sm:aspect-[16/9]">
          <img
            src={mapBgPath}
            alt={worldId}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <canvas
            ref={canvasRef}
            width={WORLD_W}
            height={WORLD_H}
            onPointerDown={handlePointerDown}
            className="relative z-[1] w-full h-full block cursor-pointer touch-none"
          />

          {/* Top-Left World Badge */}
          <div className="absolute top-3 left-3 z-10 pointer-events-none rounded-2xl bg-slate-950/85 backdrop-blur-md border border-amber-400/35 px-3.5 py-2 shadow-lg">
            <div className="text-xs sm:text-sm font-black text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {worldId === 'embervale'
                ? '🔥 余烬魔界 · 2D 独立可走大地图'
                : '🍂 云峰大学 404 · 2D 独立校园大地图'}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              {worldId === 'embervale'
                ? '走向城堡、珊瑚厅、上市钟台或夜市角色互动；本界题库与英澳音频 100% 专属！'
                : '在银杏广场自由走动，找林默、苏晚、龟将军与橘猫亚里士多德触发 404 专属雅思战！'}
            </div>
          </div>

          {/* Top-Right Return to London button */}
          <button
            type="button"
            onClick={onReturnToLondon}
            className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-xl bg-slate-950/85 hover:bg-amber-400 hover:text-slate-950 border border-white/20 text-amber-200 text-xs font-black inline-flex items-center gap-1.5 transition-colors"
          >
            <Compass className="w-3.5 h-3.5" /> 返回伦敦
          </button>

          {/* NPC Speech Toast */}
          {npcToast && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 max-w-lg w-[90%] px-4 py-2.5 rounded-2xl bg-slate-950/92 border-2 border-amber-400/70 text-amber-100 text-xs sm:text-sm font-bold shadow-2xl text-center">
              {npcToast}
            </div>
          )}

          {/* Mobile Virtual Joystick */}
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              const rect = e.currentTarget.getBoundingClientRect();
              joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
              setJoyKnob({ x: 0, y: 0, active: true });
            }}
            onPointerMove={(e) => {
              if (!joyOriginRef.current) return;
              const { dx, dy } = mapJoystickDelta(
                e.clientX,
                e.clientY,
                joyOriginRef.current.x,
                joyOriginRef.current.y
              );
              const maxR = 26;
              const clamped = Math.min(Math.hypot(dx, dy), maxR);
              const ang = Math.atan2(dy, dx);
              const kx = Math.cos(ang) * clamped;
              const ky = Math.sin(ang) * clamped;
              setJoyKnob({ x: kx, y: ky, active: true });
              joyVecRef.current = { x: kx / maxR, y: ky / maxR };
            }}
            onPointerUp={() => {
              joyOriginRef.current = null;
              joyVecRef.current = { x: 0, y: 0 };
              setJoyKnob({ x: 0, y: 0, active: false });
            }}
            className="absolute bottom-2.5 left-2.5 z-20 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-slate-950/55 border-2 border-white/25 backdrop-blur-sm flex items-center justify-center touch-none cursor-grab"
          >
            <div
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full border-2 shadow-lg ${
                joyKnob.active ? 'bg-amber-400 border-white' : 'bg-white/25 border-amber-300/70'
              }`}
            />
          </div>

          {/* Interact CTA when near any character / boss / mob */}
          {nearbyActor ? (
            <button
              type="button"
              onClick={() => interactActor(nearbyActor)}
              className="absolute bottom-3 right-3 z-20 px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-slate-950 shadow-2xl border-2 border-white flex items-center gap-2 transition-transform active:scale-95"
            >
              <Hand className="w-5 h-5 shrink-0" />
              <div className="text-left">
                <div className="text-xs sm:text-sm font-black">{nearbyActor.label}</div>
                <div className="text-[10px] font-bold opacity-85">按 E / 点击：{nearbyActor.subLabel}</div>
              </div>
            </button>
          ) : (
            <div className="hidden sm:flex absolute bottom-4 right-4 z-10 items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/75 border border-white/15 text-[11px] text-slate-300 font-semibold pointer-events-none">
              <Keyboard className="w-3.5 h-3.5 text-amber-400" />
              WASD / 点击地面自由跑图 · 靠近角色按 E 互动
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
