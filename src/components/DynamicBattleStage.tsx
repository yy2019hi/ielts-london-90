import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { drawChibiSprite, type SpriteKind } from '../engine/sprites';
import { getWeaponById } from '../data/weapons';
import { useGameStore } from '../store/useGameStore';

interface DynamicBattleStageProps {
  sceneImage: string;
  heroKind: 'hero_boy' | 'hero_girl';
  enemyKind: SpriteKind;
  heroName: string;
  enemyName: string;
  heroHp: number;
  heroMaxHp: number;
  enemyHp: number;
  enemyMaxHp: number;
  shieldCount?: number;
  attackTick: number; // increment when hero attacks enemy
  enemyAttackTick: number; // increment when enemy hits hero
  healTick: number; // increment when hero heals
  ultBurstText?: string | null; // optional Persona-style cut-in banner!
  heroPortraitUrl: string;
  floatingText?: { id: number; text: string; isBossHit: boolean } | null;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export function DynamicBattleStage({
  sceneImage,
  heroKind,
  enemyKind,
  heroName,
  enemyName,
  heroHp,
  heroMaxHp,
  enemyHp,
  enemyMaxHp,
  shieldCount = 0,
  attackTick,
  enemyAttackTick,
  healTick,
  ultBurstText,
  heroPortraitUrl,
  floatingText,
}: DynamicBattleStageProps) {
  const equippedWeaponId = useGameStore((s) => s.equippedWeapon);
  const weapon = getWeaponById(equippedWeaponId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animStateRef = useRef({
    heroDash: 0,
    enemyDash: 0,
    enemyHitFlash: 0,
    heroHitFlash: 0,
    beamTimer: 0,
    beamDir: 1 as 1 | -1,
    beamColor: '#38BDF8',
    particles: [] as SparkParticle[],
  });

  // Trigger Hero Attack Choreography
  useEffect(() => {
    if (attackTick === 0) return;
    const st = animStateRef.current;
    st.heroDash = 1.0;
    st.enemyHitFlash = 0.45;
    st.beamTimer = 0.42;
    st.beamDir = 1;
    st.beamColor = weapon.beamColor;

    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      st.particles.push({
        x: 565,
        y: 150,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        color: i % 2 === 0 ? weapon.beamColor : '#FDE68A',
        size: 2.5 + Math.random() * 3.5,
      });
    }
  }, [attackTick, weapon.beamColor]);

  // Trigger Enemy Counterattack Choreography
  useEffect(() => {
    if (enemyAttackTick === 0) return;
    const st = animStateRef.current;
    st.enemyDash = 1.0;
    st.heroHitFlash = 0.45;
    st.beamTimer = 0.4;
    st.beamDir = -1;
    st.beamColor = '#EF4444';

    for (let i = 0; i < 18; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 160;
      st.particles.push({
        x: 195,
        y: 155,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        life: 0.5 + Math.random() * 0.2,
        maxLife: 0.7,
        color: i % 2 === 0 ? '#EF4444' : '#A855F7',
        size: 2.5 + Math.random() * 3,
      });
    }
  }, [enemyAttackTick]);

  // Trigger Healing Sparkles
  useEffect(() => {
    if (healTick === 0) return;
    const st = animStateRef.current;
    for (let i = 0; i < 20; i++) {
      st.particles.push({
        x: 165 + Math.random() * 60,
        y: 195,
        vx: (Math.random() - 0.5) * 35,
        vy: -70 - Math.random() * 90,
        life: 0.7 + Math.random() * 0.35,
        maxLife: 1.05,
        color: i % 2 === 0 ? '#34D399' : '#FDE68A',
        size: 3 + Math.random() * 2.5,
      });
    }
  }, [healTick]);

  // 60FPS Arena Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;
      const st = animStateRef.current;

      st.heroDash = Math.max(0, st.heroDash - dt * 2.9);
      st.enemyDash = Math.max(0, st.enemyDash - dt * 2.9);
      st.enemyHitFlash = Math.max(0, st.enemyHitFlash - dt);
      st.heroHitFlash = Math.max(0, st.heroHitFlash - dt);
      st.beamTimer = Math.max(0, st.beamTimer - dt);

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      // Subtle glowing arcane floor ellipse under combatants
      const floorGrad = ctx.createRadialGradient(W * 0.5, H * 0.85, 20, W * 0.5, H * 0.85, 340);
      floorGrad.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
      floorGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 0, W, H);

      // Compute dynamic dash + knockback positions
      const heroDashOffset = Math.sin(st.heroDash * Math.PI) * 145;
      const heroKnockback = st.heroHitFlash > 0 ? -Math.sin(st.heroHitFlash * 25) * 12 : 0;
      const enemyDashOffset = Math.sin(st.enemyDash * Math.PI) * -145;
      const enemyKnockback = st.enemyHitFlash > 0 ? Math.sin(st.enemyHitFlash * 25) * 14 : 0;

      const heroX = 190 + heroDashOffset + heroKnockback;
      const heroY = 198;
      const enemyX = 570 + enemyDashOffset + enemyKnockback;
      const enemyY = 198;

      // Energy Beam / Slash Arc VFX
      if (st.beamTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, st.beamTimer * 3);
        ctx.strokeStyle = st.beamColor;
        ctx.shadowColor = st.beamColor;
        ctx.shadowBlur = 22;
        ctx.lineWidth = 8 * (st.beamTimer / 0.42);
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (st.beamDir === 1) {
          ctx.moveTo(heroX + 26, heroY - 38);
          ctx.lineTo(enemyX - 10, enemyY - 40);
        } else {
          ctx.moveTo(enemyX - 26, enemyY - 38);
          ctx.lineTo(heroX + 10, heroY - 40);
        }
        ctx.stroke();

        // Cross slash flash on target
        const tx = st.beamDir === 1 ? enemyX : heroX;
        const ty = enemyY - 42;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tx - 24, ty - 24);
        ctx.lineTo(tx + 24, ty + 24);
        ctx.moveTo(tx + 24, ty - 24);
        ctx.lineTo(tx - 24, ty + 24);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Animated Hero Sprite (Left, facing Right)
      if (heroHp > 0) {
        drawChibiSprite(ctx, heroKind, {
          x: heroX,
          y: heroY,
          scale: 1.65,
          facing: 1,
          isMoving: st.heroDash > 0.05,
          walkPhase: timeSec * 18,
          timeSec,
          hitFlash: st.heroHitFlash > 0.15,
          weaponId: equippedWeaponId,
        });
      }

      // Draw Animated Enemy / Boss Sprite (Right, facing Left)
      if (enemyHp > 0) {
        drawChibiSprite(ctx, enemyKind, {
          x: enemyX,
          y: enemyY,
          scale: enemyKind === 'warden' ? 1.8 : 1.75,
          facing: -1,
          isMoving: st.enemyDash > 0.05,
          walkPhase: timeSec * 16,
          timeSec,
          hitFlash: st.enemyHitFlash > 0.15,
          shieldCount,
        });
      }

      // Update & Draw Spark Particles
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const pt = st.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          st.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [heroKind, enemyKind, heroHp, enemyHp, shieldCount, equippedWeaponId]);

  return (
    <div className="relative w-full h-[215px] sm:h-[245px] rounded-2xl overflow-hidden border border-amber-400/30 bg-slate-950 select-none">
      {/* Illustrated Scene Background */}
      <img
        src={sceneImage}
        alt="Battle Arena"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/60" />

      {/* Top Compact HP Bars Overlay */}
      <div className="relative z-10 p-3 flex items-start justify-between gap-3">
        {/* Hero HP */}
        <div className="w-[44%] max-w-[230px] rounded-xl bg-slate-950/80 backdrop-blur-md border border-emerald-400/40 px-2.5 py-2">
          <div className="flex items-center justify-between text-[11px] font-black">
            <span className="text-emerald-300 truncate">{heroName}</span>
            <span className="text-white">
              {heroHp}/{heroMaxHp}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                heroHp > heroMaxHp * 0.4
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                  : 'bg-red-500'
              }`}
              style={{ width: `${Math.max(0, (heroHp / heroMaxHp) * 100)}%` }}
            />
          </div>
        </div>

        {/* Enemy HP */}
        <div className="w-[44%] max-w-[230px] rounded-xl bg-slate-950/80 backdrop-blur-md border border-purple-400/45 px-2.5 py-2">
          <div className="flex items-center justify-between text-[11px] font-black">
            <span className="text-purple-200 truncate">{enemyName}</span>
            <span className="text-white">
              {enemyHp}/{enemyMaxHp}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-400 rounded-full transition-all duration-300"
              style={{ width: `${Math.max(0, (enemyHp / enemyMaxHp) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live 60FPS Sprite Battle Canvas */}
      <canvas
        ref={canvasRef}
        width={760}
        height={230}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Floating Damage / Crit Pop */}
      <AnimatePresence>
        {floatingText && (
          <motion.div
            key={floatingText.id}
            initial={{ opacity: 0, y: 12, scale: 0.7 }}
            animate={{ opacity: 1, y: -12, scale: 1.15 }}
            exit={{ opacity: 0, y: -32 }}
            className={`absolute top-1/2 -translate-y-1/2 z-20 px-3.5 py-1 rounded-full text-xs sm:text-sm font-black shadow-2xl pointer-events-none ${
              floatingText.isBossHit
                ? 'right-[16%] sm:right-[22%] bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950'
                : 'left-[16%] sm:left-[22%] bg-red-600 text-white'
            }`}
          >
            {floatingText.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persona-style Anime Hero Portrait Cut-in on Crit / Ult! */}
      <AnimatePresence>
        {ultBurstText && (
          <motion.div
            initial={{ opacity: 0, x: -120 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 120 }}
            transition={{ duration: 0.22 }}
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-30 h-20 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500/80 border-y-2 border-white flex items-center justify-center gap-4 px-4 shadow-2xl pointer-events-none"
          >
            <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-slate-950 shrink-0 shadow-lg">
              <img src={heroPortraitUrl} alt={heroName} className="w-full h-full object-cover object-top" />
            </div>
            <div className="text-slate-950 font-black text-lg sm:text-2xl tracking-tight italic">
              {ultBurstText}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
