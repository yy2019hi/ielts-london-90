import { useEffect, useRef, useState, useCallback } from 'react';
import { Sparkles, Hand, Swords, BookOpen, Award, Keyboard, Database } from 'lucide-react';
import {
  IELTS_BOOK_DEFS,
  useFullIeltsLexicon,
  type IeltsBookId,
} from '../../data/lexiconLoader';
import { getWeaponById } from '../../data/weapons';
import { drawChibiSprite, type SpriteKind } from '../../engine/sprites';
import { mapJoystickDelta, mapPointerToCanvas } from '../../engine/viewport';
import { useGameStore } from '../../store/useGameStore';
import { VocabHuntBattle, type VocabDrillMode } from './battles/VocabHuntBattle';

interface WildMonsterSpawn {
  id: string;
  label: string;
  biomeTitle: string;
  topics: string[] | 'CUSTOM';
  sceneImage: string;
  sprite: SpriteKind;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
  color: string;
}

const WORLD_W = 1280;
const WORLD_H = 720;

function detectBiome(x: number, y: number): { name: string; desc: string; color: string } {
  if (Math.hypot(x - 640, y - 385) < 120) {
    return {
      name: '灯塔十字广场（安全区）',
      desc: '向四个方向跨桥进入不同雅思话题词库生态区刷怪背词！',
      color: 'text-amber-300',
    };
  }
  if (x < 640 && y < 385) {
    return {
      name: '🌿 翡翠迷雾林 · 环保生态词区',
      desc: '专攻 Environment 环保/气候/资源 Band 7.5+ 高频词',
      color: 'text-emerald-300',
    };
  }
  if (x >= 640 && y < 385) {
    return {
      name: '⚙️ 地下蒸汽工坊 · 科技 AI 词区',
      desc: '专攻 Technology & AI 自动化/创新高频词',
      color: 'text-cyan-300',
    };
  }
  if (x < 640 && y >= 385) {
    return {
      name: '🏛️ 金融城雾都金库 · 经济城市词区',
      desc: '专攻 Economics & Urbanisation 经济/政策/城市化高频词',
      color: 'text-amber-300',
    };
  }
  return {
    name: '🧪 牛津炼金花园 · 科研医疗教育词区',
    desc: '专攻 Research / Health / Education 科研实证与教育高频词',
    color: 'text-purple-300',
  };
}

interface WildernessWordMapProps {
  onOpenLexicon?: () => void;
}

export function WildernessWordMap({ onOpenLexicon }: WildernessWordMapProps = {}) {
  const { words: fullLexicon } = useFullIeltsLexicon();
  const { heroGender, heroName, equippedWeapon, records, customWords, wildMonstersSlain } =
    useGameStore();

  const weapon = getWeaponById(equippedWeapon);
  const [drillMode, setDrillMode] = useState<VocabDrillMode>('progressive');
  const [selectedBook, setSelectedBook] = useState<IeltsBookId>('all');
  const [activeEncounter, setActiveEncounter] = useState<WildMonsterSpawn | null>(null);
  const [victoryToast, setVictoryToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);

  const playerRef = useRef({
    x: 640,
    y: 385,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    isMoving: false,
    targetX: null as number | null,
    targetY: null as number | null,
    pendingMobId: null as string | null,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const joyVecRef = useRef({ x: 0, y: 0 });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const rippleRef = useRef<{ x: number; y: number; timer: number } | null>(null);

  const mobsRef = useRef<WildMonsterSpawn[]>([
    // Top-Left: Environment Forest
    {
      id: 'wild_env_1',
      label: '碳雾小鬼 (环保词)',
      biomeTitle: '🌿 翡翠迷雾林 · 环保生态',
      topics: ['Environment'],
      sceneImage: './art/map_wilderness.jpg',
      sprite: 'gremlin',
      x: 270,
      y: 235,
      minX: 165,
      maxX: 410,
      speed: 55,
      dir: 1,
      color: '#34D399',
    },
    {
      id: 'wild_env_2',
      label: '酸雨迷雾灵 (环保词)',
      biomeTitle: '🌿 翡翠迷雾林 · 环保生态',
      topics: ['Environment'],
      sceneImage: './art/map_wilderness.jpg',
      sprite: 'wraith',
      x: 420,
      y: 295,
      minX: 300,
      maxX: 490,
      speed: 44,
      dir: -1,
      color: '#10B981',
    },
    // Top-Right: Tech Steam Foundry
    {
      id: 'wild_tech_1',
      label: '齿轮墨灵 (科技词)',
      biomeTitle: '⚙️ 地下蒸汽工坊 · 科技 AI',
      topics: ['Technology'],
      sceneImage: './art/scene_spire.jpg',
      sprite: 'gremlin',
      x: 940,
      y: 255,
      minX: 835,
      maxX: 1090,
      speed: 60,
      dir: 1,
      color: '#38BDF8',
    },
    {
      id: 'wild_tech_2',
      label: '算法幽灵 (科技词)',
      biomeTitle: '⚙️ 地下蒸汽工坊 · 科技 AI',
      topics: ['Technology'],
      sceneImage: './art/scene_spire.jpg',
      sprite: 'wraith',
      x: 1060,
      y: 330,
      minX: 890,
      maxX: 1140,
      speed: 48,
      dir: -1,
      color: '#22D3EE',
    },
    // Bottom-Left: Economics & City Vault
    {
      id: 'wild_econ_1',
      label: '通胀贪婪鬼 (经济词)',
      biomeTitle: '🏛️ 金融城金库 · 经济城市',
      topics: ['Economics', 'Urbanisation'],
      sceneImage: './art/scene_cafe.jpg',
      sprite: 'gremlin',
      x: 280,
      y: 575,
      minX: 165,
      maxX: 420,
      speed: 52,
      dir: 1,
      color: '#FBBF24',
    },
    {
      id: 'wild_econ_2',
      label: '拥堵雾灵 (城市词)',
      biomeTitle: '🏛️ 金融城金库 · 经济城市',
      topics: ['Urbanisation', 'Economics'],
      sceneImage: './art/scene_cafe.jpg',
      sprite: 'wraith',
      x: 415,
      y: 515,
      minX: 290,
      maxX: 495,
      speed: 42,
      dir: -1,
      color: '#F59E0B',
    },
    // Bottom-Right: Oxford Alchemy Garden (Research / Health / Education)
    {
      id: 'wild_res_1',
      label: '伪证墨鬼 (科研词)',
      biomeTitle: '🧪 牛津炼金花园 · 科研医疗',
      topics: ['Research', 'Health', 'Education'],
      sceneImage: './art/scene_hearing.jpg',
      sprite: 'gremlin',
      x: 920,
      y: 590,
      minX: 820,
      maxX: 1070,
      speed: 56,
      dir: 1,
      color: '#C084FC',
    },
    {
      id: 'wild_res_2',
      label: '学术迷雾灵 (医疗教育)',
      biomeTitle: '🧪 牛津炼金花园 · 科研医疗',
      topics: ['Health', 'Education', 'Research'],
      sceneImage: './art/scene_hearing.jpg',
      sprite: 'wraith',
      x: 1085,
      y: 520,
      minX: 930,
      maxX: 1165,
      speed: 46,
      dir: -1,
      color: '#A855F7',
    },
  ]);

  const [nearbyMob, setNearbyMob] = useState<WildMonsterSpawn | null>(null);
  const [currentBiome, setCurrentBiome] = useState(() => detectBiome(640, 385));

  const masteredVocabCount = Object.values(records).filter(
    (r) => r.domain === 'vocab' && !r.isCursed && r.reps >= 1
  ).length;

  useEffect(() => {
    const img = new Image();
    img.src = './art/map_wilderness.jpg';
    img.onload = () => {
      bgImgRef.current = img;
    };
  }, []);

  const engageMob = useCallback((mob: WildMonsterSpawn) => {
    setActiveEncounter(mob);
  }, []);

  // Keyboard movement + E engage
  useEffect(() => {
    if (activeEncounter) return;
    const onDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysRef.current[k] = true;
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        playerRef.current.pendingMobId = null;
      } else if ((k === 'e' || k === 'enter') && nearbyMob) {
        e.preventDefault();
        engageMob(nearbyMob);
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
  }, [activeEncounter, nearbyMob, engageMob]);

  // 60FPS Wilderness Hunting Loop
  useEffect(() => {
    if (activeEncounter) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastNearId: string | null = null;
    let lastBiomeName = '';
    const heroKind: SpriteKind = heroGender === 'girl' ? 'hero_girl' : 'hero_boy';

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;
      const p = playerRef.current;
      const mobs = mobsRef.current;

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
        p.pendingMobId = null;
      }

      if (vx === 0 && vy === 0 && p.targetX !== null && p.targetY !== null) {
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 12) {
          vx = dx / dist;
          vy = dy / dist;
        } else {
          p.targetX = null;
          p.targetY = null;
          if (p.pendingMobId) {
            const targetMob = mobs.find((m) => m.id === p.pendingMobId);
            p.pendingMobId = null;
            if (targetMob) engageMob(targetMob);
          }
        }
      }

      const mag = Math.hypot(vx, vy);
      if (mag > 0.01) {
        const nx = vx / Math.max(1, mag);
        const ny = vy / Math.max(1, mag);
        p.x = Math.max(65, Math.min(WORLD_W - 65, p.x + nx * 225 * dt));
        p.y = Math.max(115, Math.min(WORLD_H - 45, p.y + ny * 225 * dt));
        if (Math.abs(nx) > 0.08) p.facing = nx >= 0 ? 1 : -1;
        p.isMoving = true;
        p.walkPhase += dt * 14;
      } else {
        p.isMoving = false;
      }

      // Biome indicator check
      const b = detectBiome(p.x, p.y);
      if (b.name !== lastBiomeName) {
        lastBiomeName = b.name;
        setCurrentBiome(b);
      }

      // Patrol wild monsters + aggro detection
      let closest: WildMonsterSpawn | null = null;
      let closestDist = 88;
      for (const m of mobs) {
        const dHero = Math.hypot(m.x - p.x, m.y - p.y);
        const aggroBoost = dHero < 140 ? 1.5 : 1;
        m.x += m.dir * m.speed * aggroBoost * dt;
        if (m.x >= m.maxX) m.dir = -1;
        if (m.x <= m.minX) m.dir = 1;
        if (dHero < closestDist) {
          closestDist = dHero;
          closest = m;
        }
      }
      if ((closest?.id ?? null) !== lastNearId) {
        lastNearId = closest?.id ?? null;
        setNearbyMob(closest);
      }

      // Draw Wilderness Map
      ctx.clearRect(0, 0, WORLD_W, WORLD_H);
      if (bgImgRef.current) {
        ctx.drawImage(bgImgRef.current, 0, 0, WORLD_W, WORLD_H);
      }

      // Subtle glowing fireflies across the wilderness
      for (let i = 0; i < 20; i++) {
        const fx = ((i * 173 + timeSec * 14) % WORLD_W);
        const fy = 120 + ((i * 97 + Math.sin(timeSec * 1.5 + i) * 30) % (WORLD_H - 180));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(110, 231, 183, 0.55)' : 'rgba(253, 224, 71, 0.5)';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
        ctx.fill();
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
          ctx.ellipse(rippleRef.current.x, rippleRef.current.y, 10 + prog * 24, 5 + prog * 11, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Y-sorted sprites
      const queue: { y: number; draw: () => void }[] = [];

      for (const m of mobs) {
        queue.push({
          y: m.y,
          draw: () => {
            drawChibiSprite(ctx, m.sprite, {
              x: m.x,
              y: m.y,
              scale: 1.05,
              facing: m.dir,
              isMoving: true,
              walkPhase: timeSec * 11,
              timeSec,
            });
            const isNear = closest?.id === m.id;
            const aggro = Math.hypot(m.x - p.x, m.y - p.y) < 140;
            ctx.save();
            ctx.font = 'bold 12px "Microsoft YaHei", system-ui, sans-serif';
            const pw = ctx.measureText(m.label).width + 16;
            const ly = m.y - 66;
            ctx.fillStyle = isNear ? 'rgba(251, 191, 36, 0.96)' : 'rgba(15, 23, 42, 0.85)';
            ctx.strokeStyle = isNear ? '#FFFFFF' : m.color;
            ctx.lineWidth = isNear ? 2 : 1.3;
            ctx.beginPath();
            ctx.roundRect(m.x - pw / 2, ly - 10, pw, 20, 10);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isNear ? '#0F172A' : '#F8FAFC';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(m.label, m.x, ly);
            if (aggro) {
              ctx.fillStyle = '#EF4444';
              ctx.font = '900 18px system-ui';
              ctx.fillText('!', m.x, ly - 20 + Math.sin(timeSec * 12) * 3);
            }
            ctx.restore();
          },
        });
      }

      queue.push({
        y: p.y,
        draw: () => {
          ctx.save();
          ctx.strokeStyle = weapon.beamColor;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 19, 7, 0, 0, Math.PI * 2);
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

      queue.sort((a, b2) => a.y - b2.y);
      queue.forEach((item) => item.draw());

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeEncounter, heroGender, heroName, equippedWeapon, weapon.beamColor, engageMob]);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { x: wx, y: wy } = mapPointerToCanvas(e.clientX, e.clientY, rect, WORLD_W, WORLD_H);
    rippleRef.current = { x: wx, y: wy, timer: 0.5 };

    const hitMob = mobsRef.current.find(
      (m) => Math.hypot(m.x - wx, m.y - 24 - wy) < 58 || Math.hypot(m.x - wx, m.y - wy) < 52
    );
    if (hitMob) {
      if (Math.hypot(hitMob.x - playerRef.current.x, hitMob.y - playerRef.current.y) < 88) {
        engageMob(hitMob);
      } else {
        playerRef.current.targetX = hitMob.x;
        playerRef.current.targetY = hitMob.y + 18;
        playerRef.current.pendingMobId = hitMob.id;
      }
    } else {
      playerRef.current.targetX = wx;
      playerRef.current.targetY = wy;
      playerRef.current.pendingMobId = null;
    }
  };

  if (activeEncounter) {
    return (
      <VocabHuntBattle
        biomeTitle={activeEncounter.biomeTitle}
        sceneImage={activeEncounter.sceneImage}
        monsterKind={activeEncounter.sprite}
        monsterNameZh={activeEncounter.label}
        topicFilter={activeEncounter.topics}
        bookFilter={activeEncounter.topics === 'CUSTOM' ? 'all' : selectedBook}
        drillMode={drillMode}
        onVictory={(sum) => {
          setActiveEncounter(null);
          setVictoryToast(
            `⚔️ 斩杀「${activeEncounter.label}」！获得 +${sum.coinsEarned} 金币，巩固了 ${sum.masteredWords.length} 个雅思核心词！`
          );
          setTimeout(() => setVictoryToast(null), 4500);
        }}
        onExit={() => setActiveEncounter(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Vocab Hunting HUD */}
      <div className="rounded-2xl bg-slate-900/95 border border-amber-400/30 p-4 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold">
              <BookOpen className="w-3.5 h-3.5" /> 野外背单词专场地图
            </span>
            <span className="text-xs font-bold text-amber-300">
              当前武装：{weapon.nameZh} (攻 {weapon.baseDamage})
            </span>
          </div>
          <h1 className="text-lg sm:text-xl font-black mt-1">
            雾都四生态刷词荒野 · 已征服 {masteredVocabCount} / {fullLexicon.length.toLocaleString()} 权威雅思词
          </h1>
          <p className="text-xs text-slate-400">
            已接入 {fullLexicon.length.toLocaleString()} 词开源权威雅思词库！跨桥进入不同话题生态区，或切换下方分册词书刷怪（已斩怪 {wildMonstersSlain} 只）
          </p>
        </div>

        {/* Vocab Drill Mode Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { k: 'progressive', label: '智能四阶(推荐)' },
              { k: 'meaning', label: '专练认义' },
              { k: 'spelling', label: '专练拼写' },
              { k: 'synonym', label: '专练同义' },
              { k: 'context', label: '专练语境' },
            ] as { k: VocabDrillMode; label: string }[]
          ).map((m) => (
            <button
              key={m.k}
              type="button"
              onClick={() => setDrillMode(m.k)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                drillMode === m.k
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* IELTS Lexicon Book Selector Strip */}
      <div className="rounded-2xl bg-slate-950/95 border border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2 text-white">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold text-amber-300 mr-1">出怪词书：</span>
          {IELTS_BOOK_DEFS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setSelectedBook(b.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                selectedBook === b.id
                  ? 'bg-emerald-400 text-slate-950 font-black'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-700'
              }`}
            >
              {b.id === 'all' ? '全量总库' : b.nameZh.replace(/（.*）/, '')}
            </button>
          ))}
        </div>
        {onOpenLexicon && (
          <button
            type="button"
            onClick={onOpenLexicon}
            className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-xs font-black inline-flex items-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5" /> 打开权威雅思词库中心
          </button>
        )}
      </div>

      {victoryToast && (
        <div className="px-4 py-3 rounded-2xl bg-emerald-950/90 border border-emerald-400/60 text-emerald-200 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg">
          <Award className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{victoryToast}</span>
        </div>
      )}

      {/* Custom Personal Words Hunt Banner if user imported any */}
      {customWords.length > 0 && (
        <div className="rounded-2xl bg-indigo-950/80 border border-indigo-400/45 p-3.5 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="text-xs sm:text-sm">
            <strong className="text-amber-300">个人真题词魂副本已就绪：</strong>
            你导入了 <strong>{customWords.length}</strong> 个私有真题词，随时可生成专属小怪开刷！
          </div>
          <button
            type="button"
            onClick={() =>
              setActiveEncounter({
                id: 'wild_custom',
                label: '个人真题词魂精英怪',
                biomeTitle: '✨ 个人真题私有词库副本',
                topics: 'CUSTOM',
                sceneImage: './art/scene_spire.jpg',
                sprite: 'warden',
                x: 640,
                y: 385,
                minX: 600,
                maxX: 680,
                speed: 0,
                dir: 1,
                color: '#FBBF24',
              })
            }
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs inline-flex items-center gap-1.5"
          >
            <Swords className="w-3.5 h-3.5" /> 立刻刷我的导入真题词
          </button>
        </div>
      )}

      {/* 60FPS Walkable 4-Biome Wilderness Canvas */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-emerald-400/35 shadow-2xl bg-slate-950 select-none">
        <div className="map-stage-box relative w-full aspect-[16/10] sm:aspect-[16/9]">
          <img
            src="./art/map_wilderness.jpg"
            alt="Wilderness Map"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <canvas
            ref={canvasRef}
            width={WORLD_W}
            height={WORLD_H}
            onPointerDown={handleCanvasPointer}
            className="relative z-[1] w-full h-full block cursor-pointer touch-none"
          />

          {/* Live Biome Banner Top-Left */}
          <div className="absolute top-3 left-3 z-10 pointer-events-none max-w-xs rounded-2xl bg-slate-950/82 backdrop-blur-md border border-white/15 px-3.5 py-2 shadow-lg">
            <div className={`text-xs sm:text-sm font-black ${currentBiome.color}`}>
              {currentBiome.name}
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">{currentBiome.desc}</div>
          </div>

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
                joyKnob.active ? 'bg-emerald-400 border-white' : 'bg-white/25 border-emerald-300/70'
              }`}
            />
          </div>

          {/* Engage Monster Button */}
          {nearbyMob ? (
            <button
              type="button"
              onClick={() => engageMob(nearbyMob)}
              className="absolute bottom-3 right-3 z-20 px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-slate-950 shadow-2xl border-2 border-white flex items-center gap-2 transition-transform active:scale-95"
            >
              <Hand className="w-5 h-5 shrink-0" />
              <div className="text-left">
                <div className="text-xs sm:text-sm font-black">开战：{nearbyMob.label}</div>
                <div className="text-[10px] font-bold opacity-85">按 E / 点击进入四阶背词斩杀</div>
              </div>
            </button>
          ) : (
            <div className="hidden sm:flex absolute bottom-4 right-4 z-10 items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/75 border border-white/15 text-[11px] text-slate-300 font-semibold pointer-events-none">
              <Keyboard className="w-3.5 h-3.5 text-emerald-400" />
              WASD / 点击小怪自动走过去开战刷词
            </div>
          )}
        </div>
      </div>

      {/* Quick Biome Teleport Buttons (for instant access if desired) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { idx: 0, title: '🌿 翡翠迷雾林', sub: '环保生态词', cls: 'border-emerald-500/40 bg-emerald-950/50' },
          { idx: 2, title: '⚙️ 蒸汽工坊', sub: '科技 AI 词', cls: 'border-cyan-500/40 bg-cyan-950/50' },
          { idx: 4, title: '🏛️ 金融城金库', sub: '经济城市词', cls: 'border-amber-500/40 bg-amber-950/50' },
          { idx: 6, title: '🧪 牛津炼金园', sub: '科研医疗教育词', cls: 'border-purple-500/40 bg-purple-950/50' },
        ].map((zone) => (
          <button
            key={zone.title}
            type="button"
            onClick={() => engageMob(mobsRef.current[zone.idx])}
            className={`p-3 rounded-2xl border text-left text-white hover:brightness-125 transition-all ${zone.cls}`}
          >
            <div className="text-xs sm:text-sm font-black flex items-center justify-between">
              <span>{zone.title}</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">{zone.sub} · 一键速遇怪</div>
          </button>
        ))}
      </div>
    </div>
  );
}
