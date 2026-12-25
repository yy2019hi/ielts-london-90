/**
 * Crisp 2D stylized chibi sprite & VFX renderer for HTML5 Canvas.
 * Matches our high-res anime portraits 1:1 (Boy/Girl Hero, Arthur, Claire,
 * Barnaby, Ink Gremlin, Fog Whisper Wraith, Syntax Warden Boss) with smooth
 * walk cycles, fluttering scarves, levitation, attack slashes, and particles.
 */

import type { WeaponId } from '../data/weapons';

export type SpriteKind =
  | 'hero_boy'
  | 'hero_girl'
  | 'arthur'
  | 'claire'
  | 'barnaby'
  | 'gremlin'
  | 'wraith'
  | 'warden'
  // Embervale (《魔界社畜 KPI 求生记》)
  | 'shenyan'
  | 'lyra'
  | 'puff'
  | 'malakor'
  | 'vane'
  // Cloudpeak 404 (《404 寝室的辉煌惨案》)
  | 'linmo'
  | 'suwan'
  | 'aristotle'
  | 'general_shell';

export interface DrawSpriteOptions {
  x: number;
  y: number; // ground-foot anchor y
  scale?: number;
  facing?: 1 | -1; // 1 = right, -1 = left
  walkPhase?: number; // radians; 0 when idle
  isMoving?: boolean;
  timeSec: number;
  hitFlash?: boolean;
  shieldCount?: number;
  weaponId?: WeaponId;
}

export function drawChibiSprite(
  ctx: CanvasRenderingContext2D,
  kind: SpriteKind,
  opts: DrawSpriteOptions
): void {
  const {
    x,
    y,
    scale = 1,
    facing = 1,
    walkPhase = 0,
    isMoving = false,
    timeSec,
    hitFlash = false,
    shieldCount = 0,
    weaponId = 'sapphire_card',
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    0,
    kind === 'warden' || kind === 'malakor' || kind === 'vane' ? 22 : 16,
    6,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Horizontal facing flip
  ctx.scale(facing, 1);

  if (hitFlash) {
    ctx.filter = 'brightness(2.4) saturate(0.2)';
  }

  const idleBob = Math.sin(timeSec * 3.4) * 2.2;
  const walkBob = isMoving ? Math.abs(Math.sin(walkPhase)) * -4.5 : 0;
  const legSwing = isMoving ? Math.sin(walkPhase) * 6 : 0;
  const armSwing = isMoving ? Math.sin(walkPhase + Math.PI) * 5 : Math.sin(timeSec * 2.5) * 1.2;

  if (kind === 'gremlin') {
    drawGremlin(ctx, timeSec, isMoving ? walkPhase : timeSec * 4.5);
  } else if (kind === 'wraith') {
    drawWraith(ctx, timeSec);
  } else if (kind === 'warden') {
    drawWarden(ctx, timeSec, shieldCount);
  } else if (kind === 'puff') {
    drawPuffDragon(ctx, timeSec);
  } else if (kind === 'malakor') {
    drawMalakor(ctx, timeSec, shieldCount);
  } else if (kind === 'vane') {
    drawVane(ctx, timeSec, shieldCount);
  } else if (kind === 'aristotle') {
    drawAristotleCat(ctx, timeSec, isMoving ? walkPhase : timeSec * 3.5, shieldCount);
  } else if (kind === 'general_shell') {
    drawGeneralShell(ctx, timeSec, isMoving ? walkPhase : 0);
  } else {
    drawHumanoid(ctx, kind, idleBob + walkBob, legSwing, armSwing, timeSec, isMoving, weaponId);
  }

  ctx.restore();
}

type HumanoidKind =
  | 'hero_boy'
  | 'hero_girl'
  | 'arthur'
  | 'claire'
  | 'barnaby'
  | 'shenyan'
  | 'lyra'
  | 'linmo'
  | 'suwan';

function drawHumanoid(
  ctx: CanvasRenderingContext2D,
  kind: HumanoidKind,
  bobY: number,
  legSwing: number,
  armSwing: number,
  timeSec: number,
  isMoving: boolean,
  weaponId: WeaponId = 'sapphire_card'
): void {
  const palettes: Record<
    HumanoidKind,
    {
      coat: string;
      coatTrim: string;
      shirt: string;
      scarf: string;
      scarfStripe: string;
      hair: string;
      skin: string;
      eyes: string;
      pants: string;
    }
  > = {
    hero_boy: {
      coat: '#1E2952',
      coatTrim: '#F59E0B',
      shirt: '#F8FAFC',
      scarf: '#F59E0B',
      scarfStripe: '#92400E',
      hair: '#1F1B24',
      skin: '#FDE2C8',
      eyes: '#92400E',
      pants: '#0F172A',
    },
    hero_girl: {
      coat: '#1E2952',
      coatTrim: '#FBBF24',
      shirt: '#FFFFFF',
      scarf: '#9F1239',
      scarfStripe: '#FB7185',
      hair: '#3E2723',
      skin: '#FFE4CE',
      eyes: '#78350F',
      pants: '#1E293B',
    },
    arthur: {
      coat: '#283655',
      coatTrim: '#94A3B8',
      shirt: '#E2E8F0',
      scarf: '#881337',
      scarfStripe: '#BE123C',
      hair: '#5D4037',
      skin: '#FCE0C6',
      eyes: '#5D4037',
      pants: '#1E293B',
    },
    claire: {
      coat: '#4D5D3B', // olive apron
      coatTrim: '#D97706',
      shirt: '#F5EFE6',
      scarf: '#F5EFE6',
      scarfStripe: '#E5DDD0',
      hair: '#6D4C41',
      skin: '#FDE2C8',
      eyes: '#78350F',
      pants: '#334155',
    },
    barnaby: {
      coat: '#6B1D2F', // burgundy waistcoat
      coatTrim: '#F59E0B',
      shirt: '#F8FAFC',
      scarf: '#1E1B4B',
      scarfStripe: '#F59E0B',
      hair: '#4A4458',
      skin: '#F6D5B8',
      eyes: '#334155',
      pants: '#1F2937',
    },
    shenyan: {
      coat: '#4A3728', // warm espresso vest
      coatTrim: '#D97706',
      shirt: '#FEF3C7',
      scarf: '#B45309',
      scarfStripe: '#F59E0B',
      hair: '#292524',
      skin: '#FDE2C8',
      eyes: '#451A03',
      pants: '#292524',
    },
    lyra: {
      coat: '#1E5631', // forest elf auditor cloak
      coatTrim: '#F59E0B',
      shirt: '#FFFBEB',
      scarf: '#D97706',
      scarfStripe: '#FDE68A',
      hair: '#F3D27A',
      skin: '#FFF0E0',
      eyes: '#15803D',
      pants: '#14532D',
    },
    linmo: {
      coat: '#EA580C', // campus autumn varsity hoodie
      coatTrim: '#FEF3C7',
      shirt: '#FFF7ED',
      scarf: '#F97316',
      scarfStripe: '#FFEDD5',
      hair: '#3E2723',
      skin: '#FDE2C8',
      eyes: '#7C2D12',
      pants: '#1E293B',
    },
    suwan: {
      coat: '#1E3A5F', // crisp campus VP blazer
      coatTrim: '#FBBF24',
      shirt: '#FFFFFF',
      scarf: '#9F1239',
      scarfStripe: '#FDA4AF',
      hair: '#18181B',
      skin: '#FFE8D6',
      eyes: '#1E3A8A',
      pants: '#0F172A',
    },
  };

  const p = palettes[kind];

  ctx.save();
  ctx.translate(0, bobY);

  // Fluttering back scarf tail (for hero_boy / arthur)
  if (kind === 'hero_boy' || kind === 'arthur') {
    const wave = Math.sin(timeSec * (isMoving ? 11 : 4)) * (isMoving ? 5 : 2.2);
    ctx.fillStyle = p.scarf;
    ctx.beginPath();
    ctx.moveTo(-4, -30);
    ctx.quadraticCurveTo(-18, -28 + wave, -24, -18 + wave);
    ctx.lineTo(-19, -13 + wave);
    ctx.quadraticCurveTo(-12, -22 + wave, -2, -24);
    ctx.closePath();
    ctx.fill();
  }

  // Legs
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = p.pants;
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-4 - legSwing * 0.7, -2);
  ctx.moveTo(4, -14);
  ctx.lineTo(4 + legSwing * 0.7, -2);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(-4 - legSwing * 0.7, -1.5, 4, 2.2, 0, 0, Math.PI * 2);
  ctx.ellipse(4 + legSwing * 0.7, -1.5, 4, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Back arm
  ctx.strokeStyle = kind === 'claire' || kind === 'barnaby' ? p.shirt : p.coat;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-8, -28);
  ctx.lineTo(-12 - armSwing * 0.5, -17);
  ctx.stroke();

  // Torso / Coat
  ctx.fillStyle = p.coat;
  ctx.beginPath();
  ctx.roundRect(-10, -33, 20, 22, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.7)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Inner shirt V
  ctx.fillStyle = p.shirt;
  ctx.beginPath();
  ctx.moveTo(-4, -33);
  ctx.lineTo(4, -33);
  ctx.lineTo(1, -21);
  ctx.lineTo(-1, -21);
  ctx.closePath();
  ctx.fill();

  // Gold buttons / trim
  ctx.fillStyle = p.coatTrim;
  ctx.beginPath();
  ctx.arc(4, -26, 1.3, 0, Math.PI * 2);
  ctx.arc(4, -21, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Scarf / Ribbon
  ctx.fillStyle = p.scarf;
  ctx.beginPath();
  ctx.roundRect(-9, -34, 18, 5, 2.5);
  ctx.fill();

  // Front arm + held signature prop
  ctx.strokeStyle = kind === 'claire' || kind === 'barnaby' ? p.shirt : p.coat;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(8, -28);
  ctx.lineTo(12 + armSwing * 0.6, -18);
  ctx.stroke();

  // Signature handheld props / equipped weapons!
  if (kind === 'hero_boy' || kind === 'hero_girl') {
    const hx = 12 + armSwing * 0.5;
    const hy = -20;
    if (weaponId === 'sapphire_card') {
      ctx.fillStyle = '#38BDF8';
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 9;
      ctx.fillRect(hx, hy - 5, 6, 9);
      ctx.shadowBlur = 0;
    } else if (weaponId === 'soho_penblade') {
      // Golden fountain-pen rapier blade
      ctx.save();
      ctx.translate(hx + 2, hy);
      ctx.rotate(-0.45);
      ctx.strokeStyle = '#FBBF24';
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -24);
      ctx.stroke();
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(3, -22);
      ctx.lineTo(-3, -22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.restore();
    } else if (weaponId === 'lantern_staff') {
      // Teal gaslamp staff
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hx + 3, 2);
      ctx.lineTo(hx + 5, -36);
      ctx.stroke();
      ctx.fillStyle = '#2DD4BF';
      ctx.shadowColor = '#14B8A6';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(hx + 5, -38, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (weaponId === 'oxford_halberd') {
      // Royal purple-gold arcane halberd staff
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(hx + 3, 2);
      ctx.lineTo(hx + 7, -40);
      ctx.stroke();
      ctx.fillStyle = '#C084FC';
      ctx.shadowColor = '#A855F7';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(hx + 7, -50);
      ctx.lineTo(hx + 12, -38);
      ctx.lineTo(hx + 7, -34);
      ctx.lineTo(hx + 2, -38);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (weaponId === 'cambridge_twins') {
      // Twin golden chrono blades + orbiting star spark
      ctx.save();
      ctx.strokeStyle = '#FDE047';
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx, hy + 2);
      ctx.lineTo(hx + 16, hy - 22);
      ctx.moveTo(-12 - armSwing * 0.5, -18);
      ctx.lineTo(-24 - armSwing * 0.5, -34);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  } else if (kind === 'claire') {
    // Steaming latte cup
    ctx.fillStyle = '#FFFBEB';
    ctx.fillRect(10, -23, 6, 6);
  } else if (kind === 'barnaby') {
    // Glowing golden potion vial
    ctx.fillStyle = '#FBBF24';
    ctx.shadowColor = '#F59E0B';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(14, -20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (kind === 'shenyan') {
    // Charcoal ledger scroll & white chalk stick
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(11, -26, 7, 10);
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1;
    ctx.strokeRect(11, -26, 7, 10);
  } else if (kind === 'lyra') {
    // Glowing golden audit quill
    ctx.strokeStyle = '#FBBF24';
    ctx.shadowColor = '#F59E0B';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(11, -15);
    ctx.lineTo(22, -33);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (kind === 'linmo') {
    // Dorm 404 coffee cup
    ctx.fillStyle = '#FFFBEB';
    ctx.fillRect(11, -23, 6, 7);
    ctx.fillStyle = '#F97316';
    ctx.fillRect(11, -21, 6, 2);
  } else if (kind === 'suwan') {
    // Student Council clipboard
    ctx.fillStyle = '#334155';
    ctx.fillRect(11, -26, 7, 10);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(12, -24, 5, 6);
  }

  // Head
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(0, -44, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,27,75,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Back hair for girl / claire ponytail / lyra & suwan long hair
  if (kind === 'hero_girl' || kind === 'lyra' || kind === 'suwan') {
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.roundRect(-13, -46, 26, kind === 'lyra' ? 22 : 18, 6);
    ctx.fill();
    // Pointed elf ears for Lyra!
    if (kind === 'lyra') {
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.moveTo(-11, -44);
      ctx.lineTo(-19, -48);
      ctx.lineTo(-11, -40);
      ctx.moveTo(11, -44);
      ctx.lineTo(19, -48);
      ctx.lineTo(11, -40);
      ctx.fill();
    }
    // Re-draw face on top
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(0, -44, 11.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'claire') {
    ctx.fillStyle = p.hair;
    ctx.beginPath();
    ctx.ellipse(-10, -51, 7, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Anime Hair Top + Spiky Bangs
  ctx.fillStyle = p.hair;
  ctx.beginPath();
  ctx.arc(0, -47, 12.6, Math.PI, Math.PI * 2);
  ctx.lineTo(13, -42);
  ctx.lineTo(7, -46);
  ctx.lineTo(3, -41);
  ctx.lineTo(-2, -46);
  ctx.lineTo(-7, -41);
  ctx.lineTo(-13, -43);
  ctx.closePath();
  ctx.fill();

  // Girl beret hat
  if (kind === 'hero_girl') {
    ctx.fillStyle = '#1E2952';
    ctx.beginPath();
    ctx.ellipse(-1, -55, 14, 6.5, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Expressive anime eyes (looking slightly forward)
  ctx.fillStyle = p.eyes;
  ctx.beginPath();
  ctx.ellipse(-2.5, -43, 1.8, 2.3, 0, 0, Math.PI * 2);
  ctx.ellipse(5.5, -43, 1.8, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye shine
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-2, -44, 0.7, 0, Math.PI * 2);
  ctx.arc(6, -44, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // Arthur / Su Wan glasses or Barnaby monocle
  if (kind === 'arthur' || kind === 'suwan') {
    ctx.strokeStyle = kind === 'suwan' ? '#E2E8F0' : '#FBBF24';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-2.5, -43, 3.2, 0, Math.PI * 2);
    ctx.arc(5.5, -43, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'barnaby') {
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(5.5, -43, 3.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cheerful smile
  ctx.strokeStyle = '#9A3412';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(1.8, -38.5, 2.5, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

function drawGremlin(ctx: CanvasRenderingContext2D, timeSec: number, bouncePhase: number): void {
  const hop = Math.abs(Math.sin(bouncePhase)) * -9;
  ctx.save();
  ctx.translate(0, hop);

  // Swirling ink wisps
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -22, 18 + Math.sin(timeSec * 5) * 2, timeSec * 2, timeSec * 2 + 1.8);
  ctx.stroke();

  // Imp body
  ctx.fillStyle = '#18181B';
  ctx.beginPath();
  ctx.ellipse(0, -16, 13, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pointy ears
  ctx.beginPath();
  ctx.moveTo(-10, -24);
  ctx.lineTo(-22, -32);
  ctx.lineTo(-8, -19);
  ctx.moveTo(10, -24);
  ctx.lineTo(22, -32);
  ctx.lineTo(8, -19);
  ctx.fill();

  // Glowing amber eyes
  ctx.fillStyle = '#FBBF24';
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.ellipse(-4.5, -19, 3.2, 2.4, -0.2, 0, Math.PI * 2);
  ctx.ellipse(4.5, -19, 3.2, 2.4, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Mischievous toothy grin
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -13, 6, 0.1, Math.PI - 0.1);
  ctx.stroke();

  // Crooked tiny Victorian bowler hat
  ctx.save();
  ctx.translate(-3, -29);
  ctx.rotate(-0.22);
  ctx.fillStyle = '#3F3F46';
  ctx.beginPath();
  ctx.ellipse(0, 2, 11, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 1, 7, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function drawWraith(ctx: CanvasRenderingContext2D, timeSec: number): void {
  const hover = -10 + Math.sin(timeSec * 3.2) * 5.5;
  ctx.save();
  ctx.translate(0, hover);

  // Ethereal cyan soundwave rings
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, -24, 22 + Math.sin(timeSec * 4) * 3, 8, 0.25, 0, Math.PI * 2);
  ctx.stroke();

  // Tattered spectral cloak
  ctx.fillStyle = '#134E4A';
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.quadraticCurveTo(16, -34, 15, -6);
  ctx.lineTo(7, -12);
  ctx.lineTo(0, -4);
  ctx.lineTo(-8, -11);
  ctx.lineTo(-15, -6);
  ctx.quadraticCurveTo(-16, -34, 0, -52);
  ctx.closePath();
  ctx.fill();

  // Deep shadow hood
  ctx.fillStyle = '#042F2E';
  ctx.beginPath();
  ctx.arc(0, -39, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Glowing cyan eyes
  ctx.fillStyle = '#2DD4BF';
  ctx.shadowColor = '#14B8A6';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(-3, -39, 2.4, 1.5, 0.2, 0, Math.PI * 2);
  ctx.ellipse(3.5, -39, 2.4, 1.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Floating brass gas lantern
  const lanY = -22 + Math.cos(timeSec * 4) * 2;
  ctx.fillStyle = '#FBBF24';
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.roundRect(14, lanY, 8, 11, 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(14, lanY, 8, 11);

  ctx.restore();
}

function drawWarden(ctx: CanvasRenderingContext2D, timeSec: number, shieldCount: number): void {
  const hover = -10 + Math.sin(timeSec * 2.6) * 5;
  ctx.save();
  ctx.translate(0, hover);

  // Orbiting purple syntax shield crystals if active
  if (shieldCount > 0) {
    for (let i = 0; i < shieldCount; i++) {
      const ang = timeSec * 1.9 + (i * Math.PI * 2) / shieldCount;
      const sx = Math.cos(ang) * 32;
      const sy = -30 + Math.sin(ang) * 14;
      ctx.fillStyle = '#C084FC';
      ctx.shadowColor = '#A855F7';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 6);
      ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx, sy + 6);
      ctx.lineTo(sx - 4, sy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  // Grand Victorian dark-indigo & gold scholar cloak
  ctx.fillStyle = '#1E1B4B';
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.lineTo(20, -10);
  ctx.lineTo(0, -4);
  ctx.lineTo(-20, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // High collar
  ctx.fillStyle = '#312E81';
  ctx.beginPath();
  ctx.moveTo(-14, -40);
  ctx.lineTo(-18, -54);
  ctx.lineTo(0, -44);
  ctx.lineTo(18, -54);
  ctx.lineTo(14, -40);
  ctx.closePath();
  ctx.fill();

  // Head & Silver Owl Half-Mask
  ctx.fillStyle = '#F1F5F9';
  ctx.beginPath();
  ctx.arc(0, -49, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(-12, -55);
  ctx.lineTo(-4, -50);
  ctx.lineTo(0, -46);
  ctx.lineTo(4, -50);
  ctx.lineTo(12, -55);
  ctx.lineTo(10, -47);
  ctx.lineTo(-10, -47);
  ctx.closePath();
  ctx.fill();

  // Glowing violet eyes
  ctx.fillStyle = '#E879F9';
  ctx.shadowColor = '#D946EF';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(-4.2, -50, 2.2, 0, Math.PI * 2);
  ctx.arc(4.2, -50, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Glowing Purple-Gold Fountain Pen Staff
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(19, -5);
  ctx.lineTo(22, -62);
  ctx.stroke();
  ctx.fillStyle = '#C084FC';
  ctx.shadowColor = '#A855F7';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(22, -74);
  ctx.lineTo(27, -60);
  ctx.lineTo(22, -56);
  ctx.lineTo(17, -60);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();
}

function drawOrbitingShields(ctx: CanvasRenderingContext2D, timeSec: number, shieldCount: number, color = '#F59E0B'): void {
  if (shieldCount <= 0) return;
  for (let i = 0; i < shieldCount; i++) {
    const ang = timeSec * 1.9 + (i * Math.PI * 2) / shieldCount;
    const sx = Math.cos(ang) * 32;
    const sy = -30 + Math.sin(ang) * 14;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 6);
    ctx.lineTo(sx + 4.5, sy);
    ctx.lineTo(sx, sy + 6);
    ctx.lineTo(sx - 4.5, sy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

/** Baby bronze dragon Puff (噗噗) from Embervale! */
function drawPuffDragon(ctx: CanvasRenderingContext2D, timeSec: number): void {
  const hover = -14 + Math.sin(timeSec * 4.5) * 6;
  const wingFlap = Math.sin(timeSec * 14) * 0.55;
  ctx.save();
  ctx.translate(0, hover);

  // Flapping bronze bat wings
  ctx.save();
  ctx.translate(-6, -24);
  ctx.rotate(-0.4 + wingFlap);
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-18, -14);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Chubby bronze tail
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.quadraticCurveTo(-20, -10 + Math.sin(timeSec * 8) * 3, -24, -18);
  ctx.stroke();

  // Plump dragon body + cream belly
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(0, -16, 12, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(3, -15, 7, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute round dragon head + snout + tiny horns
  ctx.fillStyle = '#EA580C';
  ctx.beginPath();
  ctx.arc(5, -28, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(-2, -43);
  ctx.lineTo(3, -37);
  ctx.moveTo(7, -36);
  ctx.lineTo(10, -43);
  ctx.lineTo(11, -35);
  ctx.fill();

  // Big sparkly eye
  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.arc(9, -29, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.arc(9.8, -29, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Occasional adorable fire-burp spark!
  if (Math.sin(timeSec * 3) > 0.35) {
    ctx.fillStyle = '#FDE047';
    ctx.shadowColor = '#F97316';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(20 + Math.sin(timeSec * 16) * 2, -26, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  ctx.restore();
}

/** Tea-loving Demon Lord Malakor (玛拉科尔魔王) */
function drawMalakor(ctx: CanvasRenderingContext2D, timeSec: number, shieldCount: number): void {
  const hover = -4 + Math.sin(timeSec * 2.4) * 3.5;
  ctx.save();
  ctx.translate(0, hover);
  drawOrbitingShields(ctx, timeSec, shieldCount, '#FB923C');

  // Royal burgundy velvet mantle
  ctx.fillStyle = '#6B1D2F';
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.lineTo(22, -6);
  ctx.lineTo(0, -2);
  ctx.lineTo(-22, -6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Warm charcoal face + dignified curved horns
  ctx.fillStyle = '#E7D3C1';
  ctx.beginPath();
  ctx.arc(0, -48, 11.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#3F1D1D';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -56);
  ctx.quadraticCurveTo(-18, -68, -10, -72);
  ctx.moveTo(8, -56);
  ctx.quadraticCurveTo(18, -68, 10, -72);
  ctx.stroke();

  // Amber eyes
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(-4, -48, 2, 0, Math.PI * 2);
  ctx.arc(4, -48, 2, 0, Math.PI * 2);
  ctx.fill();

  // Delicate white porcelain herbal teacup!
  ctx.fillStyle = '#FFFBEB';
  ctx.fillRect(14, -27, 9, 7);
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(14, -27, 9, 7);

  ctx.restore();
}

/** Villain Archmage Vane (维恩大法师) */
function drawVane(ctx: CanvasRenderingContext2D, timeSec: number, shieldCount: number): void {
  const hover = -8 + Math.sin(timeSec * 2.8) * 4.5;
  ctx.save();
  ctx.translate(0, hover);
  drawOrbitingShields(ctx, timeSec, shieldCount, '#F59E0B');

  // Saffron-gold & obsidian robe
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.lineTo(20, -8);
  ctx.lineTo(-20, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Head
  ctx.fillStyle = '#FDE2C8';
  ctx.beginPath();
  ctx.arc(0, -47, 10.5, 0, Math.PI * 2);
  ctx.fill();

  // Tall saffron wizard hat
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.ellipse(0, -56, 17, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-11, -56);
  ctx.lineTo(3, -82);
  ctx.lineTo(11, -56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Smug glowing eyes
  ctx.fillStyle = '#FACC15';
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(-3.5, -47, 2, 0, Math.PI * 2);
  ctx.arc(4, -47, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Golden monopoly sceptre
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(17, -6);
  ctx.lineTo(21, -58);
  ctx.stroke();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(21, -62, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Thesis-chewing Orange Tabby Cat Aristotle (橘猫亚里士多德) */
function drawAristotleCat(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  bouncePhase: number,
  shieldCount: number
): void {
  const hop = Math.abs(Math.sin(bouncePhase)) * -7;
  ctx.save();
  ctx.translate(0, hop);
  drawOrbitingShields(ctx, timeSec, shieldCount, '#FB923C');

  // Swishing striped ginger tail
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.quadraticCurveTo(-22, -26 + Math.sin(timeSec * 6) * 5, -16, -34);
  ctx.stroke();

  // Chubby orange cat body
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(0, -15, 14, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFEDD5';
  ctx.beginPath();
  ctx.ellipse(3, -13, 8, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cat head + pointy triangular ears
  ctx.fillStyle = '#FB923C';
  ctx.beginPath();
  ctx.arc(3, -30, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -37);
  ctx.lineTo(-9, -47);
  ctx.lineTo(0, -40);
  ctx.moveTo(7, -40);
  ctx.lineTo(14, -47);
  ctx.lineTo(13, -36);
  ctx.fill();

  // Forehead tabby stripes
  ctx.strokeStyle = '#C2410C';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -39);
  ctx.lineTo(1, -35);
  ctx.moveTo(4, -40);
  ctx.lineTo(4, -35);
  ctx.moveTo(8, -39);
  ctx.lineTo(7, -35);
  ctx.stroke();

  // Proud green eyes + chewed thesis paper in mouth!
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.arc(0, -30, 2.2, 0, Math.PI * 2);
  ctx.arc(8, -30, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(10, -26, 9, 6);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1;
  ctx.strokeRect(10, -26, 9, 6);

  ctx.restore();
}

/** Grumpy Mascot Tortoise General Shell (龟将军) */
function drawGeneralShell(ctx: CanvasRenderingContext2D, timeSec: number, walkPhase: number): void {
  const step = Math.sin(walkPhase) * 2.5;
  ctx.save();

  // Stubby legs
  ctx.fillStyle = '#65A30D';
  ctx.beginPath();
  ctx.ellipse(-9 + step, -4, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(9 - step, -4, 4.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Domed armoured shell
  ctx.fillStyle = '#4D7C0F';
  ctx.beginPath();
  ctx.arc(0, -7, 16, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Grumpy head peeking right
  ctx.fillStyle = '#84CC16';
  ctx.beginPath();
  ctx.arc(17, -11 + Math.sin(timeSec * 3) * 1, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Angry slanted eyebrow + eye
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(19, -12, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1A2E05';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(15, -15);
  ctx.lineTo(22, -13);
  ctx.stroke();

  ctx.restore();
}
