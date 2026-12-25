import { useEffect, useRef, useState, useCallback } from 'react';
import { Sparkles, Hand, Keyboard } from 'lucide-react';
import { STORY_CHAPTERS } from '../../data/story_quests';
import { SIDE_CASES } from '../../data/shop_and_sides';
import { drawChibiSprite, type SpriteKind } from '../../engine/sprites';
import { mapJoystickDelta, mapPointerToCanvas } from '../../engine/viewport';
import { useGameStore } from '../../store/useGameStore';
import type { SideCase, StoryChapter } from '../../types/rpg';

interface LondonWalkableWorldProps {
  onEnterChapter: (chapter: StoryChapter) => void;
  onEnterShop: () => void;
  onEnterBounties: () => void;
  onEnterMultiverse: () => void;
  onEngageRoamingSide: (side: SideCase) => void;
}

interface WorldEntity {
  id: string;
  label: string;
  subLabel: string;
  x: number;
  y: number;
  sprite?: SpriteKind;
  kind: 'chapter' | 'shop' | 'bounties' | 'monster' | 'chest' | 'multiverse';
  chapterIdx?: number;
  sideIdx?: number;
  color: string;
  patrolMinX?: number;
  patrolMaxX?: number;
  patrolSpeed?: number;
  patrolDir?: 1 | -1;
}

interface DustPuff {
  x: number;
  y: number;
  life: number;
}

const WORLD_W = 1280;
const WORLD_H = 720;

export function LondonWalkableWorld({
  onEnterChapter,
  onEnterShop,
  onEnterBounties,
  onEnterMultiverse,
  onEngageRoamingSide,
}: LondonWalkableWorldProps) {
  const {
    heroGender,
    heroName,
    equippedWeapon,
    completedChapters,
    freeRoamUnlocked,
    claimedMysteryDate,
  } = useGameStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const playerRef = useRef({
    x: 410,
    y: 555,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    isMoving: false,
    targetX: null as number | null,
    targetY: null as number | null,
    pendingEntityId: null as string | null,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const joyVecRef = useRef({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  const clickRippleRef = useRef<{ x: number; y: number; timer: number } | null>(null);
  const dustRef = useRef<DustPuff[]>([]);
  const rainRef = useRef(
    Array.from({ length: 58 }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      len: 10 + Math.random() * 14,
      speed: 260 + Math.random() * 180,
    }))
  );

  const todayKey = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  const entitiesRef = useRef<WorldEntity[]>([
    {
      id: 'npc_claire',
      label: '克莱尔 · 苏活区咖啡馆',
      subLabel: '第一章主线：学术搭配早高峰',
      x: 248,
      y: 530,
      sprite: 'claire',
      kind: 'chapter',
      chapterIdx: 0,
      color: '#F59E0B',
    },
    {
      id: 'npc_barnaby',
      label: '巴纳比 · 贝克街商店',
      subLabel: '购买药水 / 怀表 / 破盾圣墨',
      x: 165,
      y: 335,
      sprite: 'barnaby',
      kind: 'shop',
      color: '#FB7185',
    },
    {
      id: 'npc_arthur',
      label: '亚瑟 · 支线悬赏站',
      subLabel: '接支线案件 / 开街头宝箱',
      x: 565,
      y: 575,
      sprite: 'arthur',
      kind: 'bounties',
      color: '#60A5FA',
    },
    {
      id: 'portal_ch2',
      label: '迷雾词塔 · 大英图书馆',
      subLabel: '第二章主线：同义替换决斗',
      x: 472,
      y: 285,
      sprite: 'warden',
      kind: 'chapter',
      chapterIdx: 1,
      color: '#38BDF8',
    },
    {
      id: 'portal_ch3',
      label: '威斯敏斯特塔顶',
      subLabel: '第三章主线：长难句法阵破盾',
      x: 995,
      y: 210,
      kind: 'chapter',
      chapterIdx: 2,
      color: '#C084FC',
    },
    {
      id: 'portal_ch4',
      label: '维多利亚听证所',
      subLabel: '第四章主线：英澳悬案破案',
      x: 820,
      y: 440,
      kind: 'chapter',
      chapterIdx: 3,
      color: '#34D399',
    },
    {
      id: 'mob_roam_gremlin',
      label: '巡逻·中式直译小鬼',
      subLabel: '撞上开战！赢伦敦币与药水',
      x: 340,
      y: 450,
      sprite: 'gremlin',
      kind: 'monster',
      sideIdx: 0,
      color: '#FB923C',
      patrolMinX: 255,
      patrolMaxX: 435,
      patrolSpeed: 54,
      patrolDir: 1,
    },
    {
      id: 'mob_roam_wraith',
      label: '巡逻·连读迷雾灵',
      subLabel: '英澳听辨遭遇战！',
      x: 680,
      y: 370,
      sprite: 'wraith',
      kind: 'monster',
      sideIdx: 3,
      color: '#2DD4BF',
      patrolMinX: 605,
      patrolMaxX: 760,
      patrolSpeed: 46,
      patrolDir: -1,
    },
    {
      id: 'street_chest',
      label: '伦敦街头神秘宝箱',
      subLabel: '每日 Band 8.0 彩蛋赏金',
      x: 315,
      y: 375,
      kind: 'chest',
      color: '#FBBF24',
    },
    {
      id: 'multiverse_rift',
      label: '🌌 时空怀表穿越门',
      subLabel: '穿越至余烬魔界 / 云峰 404 寝室！',
      x: 680,
      y: 235,
      kind: 'multiverse',
      color: '#E879F9',
    },
  ]);

  const [nearbyEntity, setNearbyEntity] = useState<WorldEntity | null>(null);
  const [lockedToast, setLockedToast] = useState<string | null>(null);

  const isChapterUnlocked = useCallback(
    (idx: number) => {
      if (freeRoamUnlocked || idx === 0) return true;
      const prev = STORY_CHAPTERS[idx - 1];
      return Boolean(prev && completedChapters.includes(prev.id));
    },
    [freeRoamUnlocked, completedChapters]
  );

  const triggerEntity = useCallback(
    (ent: WorldEntity) => {
      if (ent.kind === 'shop') {
        onEnterShop();
        return;
      }
      if (ent.kind === 'multiverse') {
        onEnterMultiverse();
        return;
      }
      if (ent.kind === 'bounties' || ent.kind === 'chest') {
        onEnterBounties();
        return;
      }
      if (ent.kind === 'monster' && ent.sideIdx !== undefined) {
        const side = SIDE_CASES[ent.sideIdx];
        if (side) onEngageRoamingSide(side);
        return;
      }
      if (ent.kind === 'chapter' && ent.chapterIdx !== undefined) {
        if (!isChapterUnlocked(ent.chapterIdx)) {
          setLockedToast(
            `需先通关第 ${ent.chapterIdx} 章解锁该区域（或点击顶部「提前解锁全章」立即探索！）`
          );
          setTimeout(() => setLockedToast(null), 3200);
          return;
        }
        onEnterChapter(STORY_CHAPTERS[ent.chapterIdx]);
      }
    },
    [onEnterShop, onEnterMultiverse, onEnterBounties, onEngageRoamingSide, onEnterChapter, isChapterUnlocked]
  );

  // Preload London dusk map image
  useEffect(() => {
    const img = new Image();
    img.src = './art/map_london.jpg';
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, []);

  // Keyboard WASD / Arrow movement + E/Enter interaction
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysRef.current[k] = true;
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        playerRef.current.pendingEntityId = null;
      } else if (k === 'e' || k === 'enter') {
        if (nearbyEntity) {
          e.preventDefault();
          triggerEntity(nearbyEntity);
        }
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
  }, [nearbyEntity, triggerEntity]);

  // Main 60FPS Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let dustTimer = 0;
    let lastNearId: string | null = null;

    const heroKind: SpriteKind = heroGender === 'girl' ? 'hero_girl' : 'hero_boy';

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;

      const p = playerRef.current;
      const entities = entitiesRef.current;

      // 1. Compute movement vector (Keyboard > Joystick > Click-to-Walk)
      let vx = 0;
      let vy = 0;
      const keys = keysRef.current;
      if (keys['w'] || keys['arrowup']) vy -= 1;
      if (keys['s'] || keys['arrowdown']) vy += 1;
      if (keys['a'] || keys['arrowleft']) vx -= 1;
      if (keys['d'] || keys['arrowright']) vx += 1;

      if (vx === 0 && vy === 0 && (Math.abs(joyVecRef.current.x) > 0.1 || Math.abs(joyVecRef.current.y) > 0.1)) {
        vx = joyVecRef.current.x;
        vy = joyVecRef.current.y;
        p.targetX = null;
        p.targetY = null;
        p.pendingEntityId = null;
      }

      if (vx === 0 && vy === 0 && p.targetX !== null && p.targetY !== null) {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          vx = dx / dist;
          vy = dy / dist;
        } else {
          p.targetX = null;
          p.targetY = null;
          if (p.pendingEntityId) {
            const targetEnt = entities.find((e) => e.id === p.pendingEntityId);
            p.pendingEntityId = null;
            if (targetEnt) triggerEntity(targetEnt);
          }
        }
      }

      const mag = Math.hypot(vx, vy);
      const speed = 210;
      if (mag > 0.01) {
        const nx = vx / Math.max(1, mag);
        const ny = vy / Math.max(1, mag);
        p.x = Math.max(60, Math.min(WORLD_W - 60, p.x + nx * speed * dt));
        p.y = Math.max(160, Math.min(WORLD_H - 42, p.y + ny * speed * dt));
        if (Math.abs(nx) > 0.08) p.facing = nx >= 0 ? 1 : -1;
        p.isMoving = true;
        p.walkPhase += dt * 13;

        dustTimer += dt;
        if (dustTimer > 0.14) {
          dustTimer = 0;
          dustRef.current.push({ x: p.x, y: p.y, life: 0.45 });
        }
      } else {
        p.isMoving = false;
      }

      // 2. Patrol roaming monsters
      for (const ent of entities) {
        if (ent.kind === 'monster' && ent.patrolMinX !== undefined && ent.patrolMaxX !== undefined) {
          const distToHero = Math.hypot(ent.x - p.x, ent.y - p.y);
          const chaseBoost = distToHero < 145 ? 1.45 : 1;
          ent.x += (ent.patrolDir ?? 1) * (ent.patrolSpeed ?? 45) * chaseBoost * dt;
          if (ent.x >= ent.patrolMaxX) ent.patrolDir = -1;
          if (ent.x <= ent.patrolMinX) ent.patrolDir = 1;
        }
      }

      // 3. Detect nearest interactable entity
      let closest: WorldEntity | null = null;
      let closestDist = 86;
      for (const ent of entities) {
        const d = Math.hypot(ent.x - p.x, ent.y - p.y);
        if (d < closestDist) {
          closestDist = d;
          closest = ent;
        }
      }
      const nextNearId = closest?.id ?? null;
      if (nextNearId !== lastNearId) {
        lastNearId = nextNearId;
        setNearbyEntity(closest);
      }

      // 4. Render World!
      ctx.clearRect(0, 0, WORLD_W, WORLD_H);

      if (bgImgRef.current) {
        ctx.drawImage(bgImgRef.current, 0, 0, WORLD_W, WORLD_H);
      }

      // Subtle atmospheric dark vignette so sprites pop vividly
      const vig = ctx.createRadialGradient(
        WORLD_W * 0.5,
        WORLD_H * 0.5,
        240,
        WORLD_W * 0.5,
        WORLD_H * 0.5,
        780
      );
      vig.addColorStop(0, 'rgba(15, 23, 42, 0.04)');
      vig.addColorStop(1, 'rgba(2, 6, 23, 0.45)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // Click-to-walk target ripple ring
      if (clickRippleRef.current) {
        clickRippleRef.current.timer -= dt;
        if (clickRippleRef.current.timer <= 0) {
          clickRippleRef.current = null;
        } else {
          const prog = 1 - clickRippleRef.current.timer / 0.55;
          ctx.save();
          ctx.strokeStyle = `rgba(251, 191, 36, ${1 - prog})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(
            clickRippleRef.current.x,
            clickRippleRef.current.y,
            10 + prog * 26,
            5 + prog * 12,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }
      }

      // Footstep dust puffs
      for (let i = dustRef.current.length - 1; i >= 0; i--) {
        const d = dustRef.current[i];
        d.life -= dt;
        if (d.life <= 0) {
          dustRef.current.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(253, 230, 138, ${d.life * 0.6})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y - 2, (0.5 - d.life) * 12 + 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing magic circles under Portals, Multiverse Rift & Chest
      for (const ent of entities) {
        if (ent.kind === 'multiverse') {
          ctx.save();
          ctx.translate(ent.x, ent.y - 16);
          const pulse = 22 + Math.sin(timeSec * 4) * 3.5;
          const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, pulse);
          grad.addColorStop(0, 'rgba(253, 224, 71, 0.95)');
          grad.addColorStop(0.5, 'rgba(192, 132, 252, 0.7)');
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, pulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, pulse * 0.72, timeSec * 2.4, timeSec * 2.4 + Math.PI * 1.4);
          ctx.stroke();
          ctx.restore();
        }
        if (ent.kind === 'chapter' && !ent.sprite) {
          const unlocked = ent.chapterIdx !== undefined ? isChapterUnlocked(ent.chapterIdx) : true;
          ctx.save();
          ctx.strokeStyle = unlocked ? ent.color : '#64748B';
          ctx.shadowColor = unlocked ? ent.color : 'transparent';
          ctx.shadowBlur = unlocked ? 18 : 0;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(ent.x, ent.y, 26 + Math.sin(timeSec * 3) * 3, 11, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (ent.kind === 'chest') {
          const opened = claimedMysteryDate === todayKey;
          ctx.save();
          ctx.translate(ent.x, ent.y);
          ctx.fillStyle = 'rgba(2, 6, 23, 0.5)';
          ctx.beginPath();
          ctx.ellipse(0, 2, 16, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = opened ? '#475569' : '#B45309';
          ctx.strokeStyle = opened ? '#94A3B8' : '#FDE68A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-13, -16, 26, 17, 4);
          ctx.fill();
          ctx.stroke();

          if (!opened) {
            ctx.fillStyle = '#FBBF24';
            ctx.shadowColor = '#FBBF24';
            ctx.shadowBlur = 12;
            ctx.fillRect(-3, -11, 6, 6);
            ctx.shadowBlur = 0;
          }
          ctx.restore();
        }
      }

      // Depth-sort all drawable characters (Entities + Hero) by Y coordinate!
      const drawQueue: { y: number; draw: () => void }[] = [];

      for (const ent of entities) {
        drawQueue.push({
          y: ent.y,
          draw: () => {
            if (ent.sprite) {
              drawChibiSprite(ctx, ent.sprite, {
                x: ent.x,
                y: ent.y,
                scale: ent.sprite === 'warden' ? 1.05 : 1.0,
                facing: ent.patrolDir ?? (ent.x > p.x ? -1 : 1),
                isMoving: ent.kind === 'monster',
                walkPhase: timeSec * 10,
                timeSec,
              });
            }

            // Floating RPG Nameplate & Quest Status Icon
            const isNear = closest?.id === ent.id;
            const isMonsterAggro =
              ent.kind === 'monster' && Math.hypot(ent.x - p.x, ent.y - p.y) < 145;
            const labelY =
              ent.sprite === 'warden'
                ? ent.y - 84
                : ent.sprite
                ? ent.y - 68
                : ent.kind === 'multiverse'
                ? ent.y - 48
                : ent.y - 34;

            ctx.save();
            ctx.font = 'bold 12px "Microsoft YaHei", system-ui, sans-serif';
            const textW = ctx.measureText(ent.label).width;
            const pillW = textW + 18;
            ctx.fillStyle = isNear ? 'rgba(251, 191, 36, 0.96)' : 'rgba(15, 23, 42, 0.84)';
            ctx.strokeStyle = isNear ? '#FFFFFF' : ent.color;
            ctx.lineWidth = isNear ? 2 : 1.2;
            ctx.beginPath();
            ctx.roundRect(ent.x - pillW / 2, labelY - 11, pillW, 21, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isNear ? '#0F172A' : '#F8FAFC';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(ent.label, ent.x, labelY - 0.5);

            // Red ! Aggro mark for patrolling monsters or Golden ! for uncleared chapter
            if (isMonsterAggro) {
              ctx.fillStyle = '#EF4444';
              ctx.font = '900 18px system-ui';
              ctx.fillText('!', ent.x, labelY - 22 + Math.sin(timeSec * 12) * 3);
            } else if (
              ent.kind === 'chapter' &&
              ent.chapterIdx !== undefined &&
              isChapterUnlocked(ent.chapterIdx) &&
              !completedChapters.includes(STORY_CHAPTERS[ent.chapterIdx].id)
            ) {
              ctx.fillStyle = '#FBBF24';
              ctx.font = '900 17px system-ui';
              ctx.fillText('!', ent.x, labelY - 22 + Math.sin(timeSec * 6) * 3);
            }
            ctx.restore();
          },
        });
      }

      // Add Controllable Hero to Y-sorted queue
      drawQueue.push({
        y: p.y,
        draw: () => {
          // Subtle glowing spotlight beneath Hero feet so you never lose yourself!
          ctx.save();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 19, 7, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          drawChibiSprite(ctx, heroKind, {
            x: p.x,
            y: p.y,
            scale: 1.12,
            facing: p.facing,
            walkPhase: p.walkPhase,
            isMoving: p.isMoving,
            timeSec,
            weaponId: equippedWeapon,
          });

          // Hero floating name pill
          ctx.save();
          ctx.font = 'bold 12px "Microsoft YaHei", system-ui, sans-serif';
          const tw = ctx.measureText(heroName).width + 16;
          ctx.fillStyle = 'rgba(16, 185, 129, 0.92)';
          ctx.beginPath();
          ctx.roundRect(p.x - tw / 2, p.y - 80, tw, 19, 9);
          ctx.fill();
          ctx.fillStyle = '#022C22';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(heroName, p.x, p.y - 70.5);
          ctx.restore();
        },
      });

      drawQueue.sort((a, b) => a.y - b.y);
      drawQueue.forEach((item) => item.draw());

      // 5. Gentle London Rain Drizzle Overlay
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      ctx.lineWidth = 1.1;
      for (const drop of rainRef.current) {
        drop.x -= drop.speed * 0.16 * dt;
        drop.y += drop.speed * dt;
        if (drop.y > WORLD_H) {
          drop.y = -15;
          drop.x = Math.random() * (WORLD_W + 120);
        }
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - drop.len * 0.16, drop.y + drop.len);
        ctx.stroke();
      }
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    heroGender,
    heroName,
    equippedWeapon,
    completedChapters,
    isChapterUnlocked,
    claimedMysteryDate,
    todayKey,
    triggerEntity,
  ]);

  // Click / Tap anywhere on canvas to walk (or auto-walk + interact with entity!)
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { x: wx, y: wy } = mapPointerToCanvas(e.clientX, e.clientY, rect, WORLD_W, WORLD_H);

    clickRippleRef.current = { x: wx, y: wy, timer: 0.55 };

    // Check if user tapped an entity directly
    const clickedEnt = entitiesRef.current.find(
      (ent) => Math.hypot(ent.x - wx, ent.y - 26 - wy) < 58 || Math.hypot(ent.x - wx, ent.y - wy) < 52
    );

    if (clickedEnt) {
      const dist = Math.hypot(clickedEnt.x - playerRef.current.x, clickedEnt.y - playerRef.current.y);
      if (dist < 82) {
        triggerEntity(clickedEnt);
        return;
      }
      playerRef.current.targetX = clickedEnt.x;
      playerRef.current.targetY = clickedEnt.y + 18;
      playerRef.current.pendingEntityId = clickedEnt.id;
    } else {
      playerRef.current.targetX = wx;
      playerRef.current.targetY = wy;
      playerRef.current.pendingEntityId = null;
    }
  };

  // Virtual Thumb Joystick Handlers (for smooth mobile driving!)
  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOriginRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    setJoyKnob({ x: 0, y: 0, active: true });
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyOriginRef.current) return;
    const { dx, dy } = mapJoystickDelta(
      e.clientX,
      e.clientY,
      joyOriginRef.current.x,
      joyOriginRef.current.y
    );
    const maxR = 26;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * clamped;
    const ky = Math.sin(ang) * clamped;
    setJoyKnob({ x: kx, y: ky, active: true });
    joyVecRef.current = { x: kx / maxR, y: ky / maxR };
  };

  const handleJoyEnd = () => {
    joyOriginRef.current = null;
    joyVecRef.current = { x: 0, y: 0 };
    setJoyKnob({ x: 0, y: 0, active: false });
  };

  return (
    <div className="relative rounded-3xl overflow-hidden border-2 border-amber-400/40 shadow-2xl bg-slate-950 select-none">
      {/* 60FPS Walkable Interactive London Canvas */}
      <div className="map-stage-box relative w-full aspect-[16/10] sm:aspect-[16/9]">
        <img
          src="./art/map_london.jpg"
          alt="London Map"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <canvas
          ref={canvasRef}
          width={WORLD_W}
          height={WORLD_H}
          onPointerDown={handleCanvasPointerDown}
          className="relative z-[1] w-full h-full block cursor-pointer touch-none"
        />

        {/* Top-Left Live Control Guide */}
        <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-amber-400/40 text-amber-200 text-[11px] font-bold shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">WASD / 方向键 或 点击地面自由探索伦敦</span>
            <span className="sm:hidden">点地面寻路 / 左下角摇杆自由走动</span>
          </div>
        </div>

        {/* Locked Area Toast */}
        {lockedToast && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-slate-950/95 border border-amber-400/60 text-amber-200 text-xs font-bold shadow-2xl whitespace-nowrap">
            {lockedToast}
          </div>
        )}

        {/* Mobile/Touch Virtual Thumbstick (Bottom-Left) */}
        <div
          onPointerDown={handleJoyStart}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyEnd}
          onPointerCancel={handleJoyEnd}
          className="absolute bottom-2.5 left-2.5 sm:bottom-4 sm:left-4 z-20 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-slate-950/55 border-2 border-white/25 backdrop-blur-sm flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
          title="拖动虚拟摇杆控制主角移动"
        >
          <div
            style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full border-2 shadow-lg transition-colors ${
              joyKnob.active
                ? 'bg-amber-400 border-white'
                : 'bg-white/25 border-amber-300/70'
            }`}
          />
        </div>

        {/* Dynamic Proximity Interact Button (Bottom-Right) */}
        {nearbyEntity ? (
          <button
            type="button"
            onClick={() => triggerEntity(nearbyEntity)}
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-2xl shadow-amber-500/30 border-2 border-white flex items-center gap-2.5 transition-transform active:scale-95"
          >
            <Hand className="w-5 h-5 shrink-0" />
            <div className="text-left">
              <div className="text-xs sm:text-sm font-black leading-tight">
                互动：{nearbyEntity.label}
              </div>
              <div className="text-[10px] font-bold opacity-80">
                {nearbyEntity.subLabel} (快捷键 E)
              </div>
            </div>
          </button>
        ) : (
          <div className="hidden sm:flex absolute bottom-4 right-4 z-10 items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/75 border border-white/15 text-[11px] text-slate-300 font-semibold pointer-events-none">
            <Keyboard className="w-3.5 h-3.5 text-amber-400" />
            走到 NPC、传送阵、宝箱或巡逻小怪旁按 E 互动
          </div>
        )}
      </div>
    </div>
  );
}
