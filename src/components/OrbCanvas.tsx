import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { formatNumber } from '../game/engine';
import type { PetDef, SkinDef } from '../game/types';

export interface OrbCanvasHandle {
  triggerTap: (
    clientX: number | null,
    clientY: number | null,
    amount: number,
    isCrit: boolean,
    isSuperCrit?: boolean
  ) => void;
  triggerBurst: (label: string, color: string, particleCount?: number) => void;
  triggerEvolution: (newPower: number, tierName?: string) => void;
}

interface OrbCanvasProps {
  skin: SkinDef;
  powerTier: number;
  effectivePower: number;
  nextPower: number;
  progressRatio: number;
  canUpgradePower: boolean;
  totalGeneratorsOwned: number;
  turboActive: boolean;
  barrageActive: boolean;
  infiniteMode?: boolean;
  vipAura?: boolean;
  angelBlessActive?: boolean;
  visualTheme?: 'demon' | 'angel' | 'eclipse';
  activePets?: PetDef[];
  isTitleMode?: boolean;
  onOrbTap: (clientX: number | null, clientY: number | null) => void;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Ripple {
  active: boolean;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  width: number;
}

interface FloatText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
  scale: number;
}

interface AmbientMote {
  x: number; // 0..1 normalized
  y: number;
  speed: number;
  size: number;
  alpha: number;
  drift: number;
}

const PARTICLE_POOL_SIZE = 120;
const RIPPLE_POOL_SIZE = 18;
const FLOAT_POOL_SIZE = 32;
const MOTE_COUNT = 26;

export const OrbCanvas = forwardRef<OrbCanvasHandle, OrbCanvasProps>(function OrbCanvas(
  {
    skin,
    powerTier,
    effectivePower,
    nextPower,
    progressRatio,
    canUpgradePower,
    totalGeneratorsOwned,
    turboActive,
    barrageActive,
    infiniteMode = false,
    vipAura = false,
    angelBlessActive = false,
    visualTheme,
    activePets = [],
    isTitleMode = false,
    onOrbTap,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const propsRef = useRef({
    skin,
    powerTier,
    effectivePower,
    nextPower,
    progressRatio,
    canUpgradePower,
    totalGeneratorsOwned,
    turboActive,
    barrageActive,
    infiniteMode,
    vipAura,
    angelBlessActive,
    visualTheme,
    activePets,
    isTitleMode,
  });
  propsRef.current = {
    skin,
    powerTier,
    effectivePower,
    nextPower,
    progressRatio,
    canUpgradePower,
    totalGeneratorsOwned,
    turboActive,
    barrageActive,
    infiniteMode,
    vipAura,
    angelBlessActive,
    visualTheme,
    activePets,
    isTitleMode,
  };

  const animRef = useRef({
    width: 400,
    height: 400,
    dpr: 1,
    cx: 200,
    cy: 200,
    orbRadius: 96,
    time: 0,
    scaleX: 1,
    scaleY: 1,
    velX: 0,
    velY: 0,
    flash: 0,
    trauma: 0,
    smoothedProgress: 0,
    pointerTiltX: 0,
    pointerTiltY: 0,
    particleCursor: 0,
    rippleCursor: 0,
    floatCursor: 0,
    motes: Array.from({ length: MOTE_COUNT }, (_, i): AmbientMote => ({
      x: (i * 0.37) % 1,
      y: (i * 0.61) % 1,
      speed: 0.014 + (i % 5) * 0.006,
      size: 1.2 + (i % 3) * 0.9,
      alpha: 0.14 + (i % 4) * 0.08,
      drift: (i % 2 === 0 ? 1 : -1) * (0.008 + (i % 3) * 0.004),
    })),
    particles: Array.from({ length: PARTICLE_POOL_SIZE }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      color: '#F5A623',
    })),
    ripples: Array.from({ length: RIPPLE_POOL_SIZE }, (): Ripple => ({
      active: false,
      radius: 0,
      maxRadius: 180,
      life: 0,
      maxLife: 0.5,
      color: '#F5A623',
      width: 2,
    })),
    floats: Array.from({ length: FLOAT_POOL_SIZE }, (): FloatText => ({
      active: false,
      x: 0,
      y: 0,
      vy: -60,
      life: 0,
      maxLife: 0.8,
      text: '',
      color: '#FFFFFF',
      scale: 1,
    })),
  });

  const spawnParticle = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    life: number,
    color: string
  ) => {
    const a = animRef.current;
    const p = a.particles[a.particleCursor];
    a.particleCursor = (a.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.life = 0;
    p.maxLife = life;
    p.color = color;
  };

  const spawnRipple = (
    radius: number,
    maxRadius: number,
    life: number,
    color: string,
    width: number
  ) => {
    const a = animRef.current;
    const r = a.ripples[a.rippleCursor];
    a.rippleCursor = (a.rippleCursor + 1) % RIPPLE_POOL_SIZE;
    r.active = true;
    r.radius = radius;
    r.maxRadius = maxRadius;
    r.life = 0;
    r.maxLife = life;
    r.color = color;
    r.width = width;
  };

  const spawnFloat = (
    x: number,
    y: number,
    text: string,
    color: string,
    scale: number,
    life = 0.78
  ) => {
    const a = animRef.current;
    const f = a.floats[a.floatCursor];
    a.floatCursor = (a.floatCursor + 1) % FLOAT_POOL_SIZE;
    f.active = true;
    f.x = x;
    f.y = y;
    f.vy = scale > 1.25 ? -105 : -74;
    f.life = 0;
    f.maxLife = life;
    f.text = text;
    f.color = color;
    f.scale = scale;
  };

  const screenToLocal = (clientX: number | null, clientY: number | null) => {
    const a = animRef.current;
    const canvas = canvasRef.current;
    if (clientX === null || clientY === null || !canvas) {
      return {
        x: a.cx + (Math.random() - 0.5) * a.orbRadius * 0.7,
        y: a.cy + (Math.random() - 0.5) * a.orbRadius * 0.4,
      };
    }
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  useImperativeHandle(ref, () => ({
    triggerTap(clientX, clientY, amount, isCrit, isSuperCrit = false) {
      const a = animRef.current;
      const p = propsRef.current;
      const local = screenToLocal(clientX, clientY);

      a.scaleX = isSuperCrit ? 1.26 : isCrit ? 1.19 : 1.11;
      a.scaleY = isSuperCrit ? 0.78 : isCrit ? 0.84 : 0.9;
      a.velX = 0;
      a.velY = 0;
      a.flash = isSuperCrit ? 0.95 : isCrit ? 0.72 : 0.22;
      a.trauma = Math.min(1, a.trauma + (isSuperCrit ? 0.65 : isCrit ? 0.38 : 0.1));

      spawnRipple(
        a.orbRadius * 0.94,
        a.orbRadius * (isSuperCrit ? 2.4 : isCrit ? 2.0 : 1.6),
        isSuperCrit ? 0.62 : isCrit ? 0.48 : 0.34,
        isSuperCrit ? '#F472B6' : isCrit ? '#FFE082' : p.turboActive ? '#F5A623' : p.skin.palette.ring,
        isSuperCrit ? 4.5 : isCrit ? 3.2 : 2
      );

      const count = isSuperCrit ? 26 : isCrit ? 16 : 7;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = (isSuperCrit ? 170 : isCrit ? 140 : 85) + Math.random() * 190;
        spawnParticle(
          local.x,
          local.y,
          Math.cos(ang) * speed,
          Math.sin(ang) * speed,
          (isSuperCrit ? 3.5 : isCrit ? 2.8 : 2) + Math.random() * 2.8,
          0.34 + Math.random() * 0.28,
          isSuperCrit
            ? i % 2 === 0
              ? '#FEF08A'
              : '#F472B6'
            : isCrit
              ? '#FFE4A3'
              : p.turboActive
                ? '#F5A623'
                : p.skin.palette.particle
        );
      }

      const jitterX = (Math.random() - 0.5) * 32;
      const text = isSuperCrit
        ? `SUPER +${formatNumber(amount)}!`
        : isCrit
          ? `KRIT +${formatNumber(amount)}!`
          : `+${formatNumber(amount)}`;
      spawnFloat(
        local.x + jitterX,
        local.y - 16,
        text,
        isSuperCrit ? '#F9A8D4' : isCrit ? '#FFE082' : p.turboActive ? '#F5A623' : '#FFFFFF',
        isSuperCrit ? 1.52 : isCrit ? 1.32 : 1.0,
        isSuperCrit ? 1.2 : isCrit ? 1.0 : 0.72
      );
    },

    triggerBurst(label, color, particleCount = 24) {
      const a = animRef.current;
      a.scaleX = 1.25;
      a.scaleY = 0.78;
      a.flash = 0.88;
      a.trauma = Math.min(1, a.trauma + 0.65);

      spawnRipple(a.orbRadius * 0.85, a.orbRadius * 2.6, 0.68, color, 4.5);
      spawnRipple(a.orbRadius * 0.65, a.orbRadius * 1.9, 0.48, '#FFFFFF', 2.4);

      for (let i = 0; i < particleCount; i++) {
        const ang = (Math.PI * 2 * i) / particleCount + Math.random() * 0.2;
        const speed = 130 + Math.random() * 240;
        spawnParticle(
          a.cx,
          a.cy,
          Math.cos(ang) * speed,
          Math.sin(ang) * speed,
          2.6 + Math.random() * 3.5,
          0.42 + Math.random() * 0.34,
          i % 3 === 0 ? '#FFFFFF' : color
        );
      }

      spawnFloat(a.cx, a.cy - a.orbRadius * 0.48, label, color, 1.48, 1.15);
    },

    triggerEvolution(newPower, tierName) {
      const a = animRef.current;
      const p = propsRef.current;
      a.scaleX = 1.3;
      a.scaleY = 1.3;
      a.flash = 1.0;
      a.trauma = 0.78;

      spawnRipple(a.orbRadius * 0.75, a.orbRadius * 3.0, 0.82, '#FFE4A3', 5.5);
      spawnRipple(a.orbRadius * 0.9, a.orbRadius * 2.25, 0.58, p.skin.palette.mid, 3.2);

      for (let i = 0; i < 36; i++) {
        const ang = (Math.PI * 2 * i) / 36;
        const speed = 170 + Math.random() * 230;
        spawnParticle(
          a.cx,
          a.cy,
          Math.cos(ang) * speed,
          Math.sin(ang) * speed,
          3 + Math.random() * 3.6,
          0.5 + Math.random() * 0.4,
          i % 2 === 0 ? '#FFE4A3' : p.skin.palette.particle
        );
      }

      spawnFloat(
        a.cx,
        a.cy - a.orbRadius - 18,
        tierName ? `${tierName} · ×${formatNumber(newPower)}!` : `KUCH ×${formatNumber(newPower)}!`,
        '#FFE4A3',
        1.42,
        1.4
      );
    },
  }));

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(100, Math.floor(rect.width));
      const h = Math.max(100, Math.floor(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const a = animRef.current;
      a.width = w;
      a.height = h;
      a.dpr = dpr;
      a.cx = w / 2;
      a.cy = h / 2;
      const minDim = Math.min(w, h);
      a.orbRadius = Math.max(66, Math.min(138, minDim * 0.27));

      if (buttonRef.current) {
        const btnSize = a.orbRadius * 2.25;
        buttonRef.current.style.width = `${btnSize}px`;
        buttonRef.current.style.height = `${btnSize}px`;
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      animRef.current.pointerTiltX = Math.max(-1, Math.min(1, nx));
      animRef.current.pointerTiltY = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const a = animRef.current;
      const p = propsRef.current;
      const pal = p.skin.palette;
      const tier = p.powerTier;

      a.time += dt;

      // Spring squash & stretch
      const stiffness = 210;
      const damping = 16;
      a.velX += (1 - a.scaleX) * stiffness * dt;
      a.velY += (1 - a.scaleY) * stiffness * dt;
      a.velX *= Math.exp(-damping * dt);
      a.velY *= Math.exp(-damping * dt);
      a.scaleX += a.velX * dt;
      a.scaleY += a.velY * dt;

      a.flash = Math.max(0, a.flash - dt * 3.8);
      a.trauma = Math.max(0, a.trauma - dt * 2.4);
      a.smoothedProgress += (p.progressRatio - a.smoothedProgress) * Math.min(1, dt * 10);

      // Update ambient floating motes
      for (let i = 0; i < MOTE_COUNT; i++) {
        const m = a.motes[i];
        m.y -= m.speed * dt;
        m.x += m.drift * dt;
        if (m.y < -0.04) m.y = 1.04;
        if (m.x < -0.04) m.x = 1.04;
        if (m.x > 1.04) m.x = -0.04;
      }

      // Update particles
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const pt = a.particles[i];
        if (!pt.active) continue;
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          pt.active = false;
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= Math.exp(-3.1 * dt);
        pt.vy *= Math.exp(-3.1 * dt);
        pt.vy += 110 * dt;
      }

      // Update ripples
      for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
        const rp = a.ripples[i];
        if (!rp.active) continue;
        rp.life += dt;
        if (rp.life >= rp.maxLife) {
          rp.active = false;
          continue;
        }
        const t = rp.life / rp.maxLife;
        const eased = 1 - Math.pow(1 - t, 3);
        rp.radius = a.orbRadius * 0.9 + (rp.maxRadius - a.orbRadius * 0.9) * eased;
      }

      // Update floats
      for (let i = 0; i < FLOAT_POOL_SIZE; i++) {
        const ft = a.floats[i];
        if (!ft.active) continue;
        ft.life += dt;
        if (ft.life >= ft.maxLife) {
          ft.active = false;
          continue;
        }
        ft.y += ft.vy * dt;
        ft.vy *= Math.exp(-1.7 * dt);
      }

      ctx.save();
      ctx.scale(a.dpr, a.dpr);
      ctx.clearRect(0, 0, a.width, a.height);

      // Draw soft floating background starlight dust motes
      for (let i = 0; i < MOTE_COUNT; i++) {
        const m = a.motes[i];
        const pulse = 0.6 + 0.4 * Math.sin(a.time * 1.8 + i);
        ctx.fillStyle = tier >= 7 || p.infiniteMode ? '#FFE4A3' : pal.particle;
        ctx.globalAlpha = m.alpha * pulse * (tier >= 5 ? 1.45 : 1);
        ctx.beginPath();
        ctx.arc(m.x * a.width, m.y * a.height, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const shakeMag = a.trauma * a.trauma * 9;
      const cx = a.cx + shakeMag * (Math.random() * 2 - 1);
      const cy = a.cy + shakeMag * (Math.random() * 2 - 1);
      const R = a.orbRadius;

      // Ambient studio spotlight glow growing dramatically with tier (skipped in title mode where App paints full-bleed aura)
      if (!p.isTitleMode) {
        const glowScale = 2.2 + Math.min(tier, 10) * 0.09 + (p.turboActive ? 0.4 : 0);
        const spotR = R * glowScale;
        const spot = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, spotR);
        spot.addColorStop(
          0,
          p.infiniteMode
            ? 'rgba(192, 132, 252, 0.34)'
            : p.turboActive
              ? 'rgba(245, 166, 35, 0.32)'
              : pal.glow
        );
        spot.addColorStop(0.55, pal.bgTint);
        spot.addColorStop(1, 'rgba(14, 16, 20, 0)');
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(cx, cy, spotR, 0, Math.PI * 2);
        ctx.fill();
      }

      // TIER 7+: Radiant pulsing Solar Corona crown rays behind the sphere!
      if (tier >= 7 || p.infiniteMode) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a.time * 0.22);
        const rayCount = Math.min(24, 10 + tier);
        for (let i = 0; i < rayCount; i++) {
          const ang = (Math.PI * 2 * i) / rayCount;
          const len = R * (1.28 + 0.16 * Math.sin(a.time * 3 + i * 1.4));
          ctx.strokeStyle =
            p.infiniteMode && i % 2 === 0
              ? 'rgba(192, 132, 252, 0.36)'
              : i % 2 === 0
                ? 'rgba(255, 224, 130, 0.38)'
                : pal.glow;
          ctx.lineWidth = i % 2 === 0 ? 3 : 1.6;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * R * 1.02, Math.sin(ang) * R * 1.02);
          ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Precision horological outer dial ring & ticks
      const dialR = R * 1.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a.time * 0.08);
      ctx.strokeStyle = tier >= 6 ? 'rgba(245, 166, 35, 0.2)' : 'rgba(244, 245, 247, 0.07)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, dialR, 0, Math.PI * 2);
      ctx.stroke();

      const tickCount = tier >= 4 ? 48 : 36;
      for (let i = 0; i < tickCount; i++) {
        const ang = (Math.PI * 2 * i) / tickCount;
        const isMajor = i % (tickCount / 4) === 0;
        const inner = dialR - (isMajor ? 10 : 4.5);
        ctx.strokeStyle = isMajor
          ? 'rgba(245, 166, 35, 0.45)'
          : 'rgba(244, 245, 247, 0.1)';
        ctx.lineWidth = isMajor ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        ctx.lineTo(Math.cos(ang) * dialR, Math.sin(ang) * dialR);
        ctx.stroke();
      }
      ctx.restore();

      // TIER 8+: Outer counter-rotating Sacred Geometry Octagram halo
      if (tier >= 8 || p.infiniteMode) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-a.time * 0.16);
        const geoR = R * 1.38;
        ctx.strokeStyle = p.infiniteMode
          ? 'rgba(192, 132, 252, 0.34)'
          : 'rgba(255, 224, 130, 0.28)';
        ctx.lineWidth = 1.4;
        for (let sq = 0; sq < 2; sq++) {
          ctx.save();
          ctx.rotate((Math.PI / 4) * sq);
          ctx.strokeRect(-geoR * 0.71, -geoR * 0.71, geoR * 1.42, geoR * 1.42);
          ctx.restore();
        }
        ctx.restore();
      }

      // VIP infinite diamond crown shimmer stars orbiting the sphere
      if (p.vipAura && !p.isTitleMode) {
        ctx.save();
        ctx.translate(cx, cy);
        const vipR = R * 1.48;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 10]);
        ctx.rotate(-a.time * 0.45);
        ctx.beginPath();
        ctx.arc(0, 0, vipR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI) / 3 + a.time * 0.9;
          const dx = Math.cos(ang) * vipR;
          const dy = Math.sin(ang) * vipR;
          ctx.fillStyle = i % 2 === 0 ? '#7DD3FC' : '#FDE047';
          ctx.beginPath();
          ctx.moveTo(dx, dy - 6);
          ctx.lineTo(dx + 4.5, dy);
          ctx.lineTo(dx, dy + 6);
          ctx.lineTo(dx - 4.5, dy);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Progress track ring around sphere
      if (!p.isTitleMode) {
        const progR = R * 1.24;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, progR, 0, Math.PI * 2);
        ctx.stroke();

        const progAngle = Math.max(0.015, Math.min(1, a.smoothedProgress)) * Math.PI * 2;
        ctx.strokeStyle = p.infiniteMode
          ? '#C084FC'
          : p.canUpgradePower
            ? '#10B981'
            : p.turboActive
              ? '#FFE082'
              : pal.ring;
        ctx.lineWidth = p.canUpgradePower || p.infiniteMode ? 5.5 : 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, progR, -Math.PI / 2, -Math.PI / 2 + progAngle);
        ctx.stroke();
        ctx.lineCap = 'butt';
      }

      // Orbital rings & satellites reflecting generators & power tier
      const orbitCount = Math.min(16, p.totalGeneratorsOwned + Math.floor(tier * 1.5));
      if (orbitCount > 0 || p.barrageActive || tier >= 2) {
        const ringCount = tier >= 5 ? 3 : tier >= 3 || orbitCount > 5 ? 2 : 1;
        for (let rIdx = 0; rIdx < ringCount; rIdx++) {
          const tilt = rIdx === 0 ? -0.35 : rIdx === 1 ? 0.65 : 1.38;
          const speed = (rIdx % 2 === 0 ? 1 : -1) * (p.barrageActive ? 2.2 : 0.6 + rIdx * 0.2);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(a.time * 0.14 * (rIdx % 2 === 0 ? 1 : -1));
          ctx.strokeStyle =
            p.barrageActive
              ? 'rgba(16, 185, 129, 0.38)'
              : rIdx === 2
                ? 'rgba(192, 132, 252, 0.3)'
                : 'rgba(245, 166, 35, 0.22)';
          ctx.lineWidth = rIdx === 0 ? 1.4 : 1.1;
          ctx.beginPath();
          ctx.ellipse(0, 0, R * (1.36 + rIdx * 0.06), R * (0.48 - rIdx * 0.05), tilt, 0, Math.PI * 2);
          ctx.stroke();

          const nodes = Math.max(p.barrageActive ? 3 : 0, Math.min(6, Math.ceil(orbitCount / ringCount)));
          for (let i = 0; i < nodes; i++) {
            const ang = a.time * speed + (Math.PI * 2 * i) / Math.max(1, nodes);
            const ox = Math.cos(ang) * R * (1.36 + rIdx * 0.06);
            const oy = Math.sin(ang) * R * (0.48 - rIdx * 0.05);
            const cosT = Math.cos(tilt);
            const sinT = Math.sin(tilt);
            const rx = ox * cosT - oy * sinT;
            const ry = ox * sinT + oy * cosT;

            ctx.fillStyle = p.barrageActive
              ? '#34D399'
              : rIdx === 2
                ? '#E9D5FF'
                : i % 2 === 0
                  ? pal.particle
                  : '#FFFFFF';
            ctx.beginPath();
            ctx.arc(rx, ry, rIdx === 0 ? 3.8 : 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Expanding ripples
      for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
        const rp = a.ripples[i];
        if (!rp.active) continue;
        const alpha = Math.max(0, 1 - rp.life / rp.maxLife);
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = alpha * 0.72;
        ctx.lineWidth = rp.width * alpha;
        ctx.beginPath();
        ctx.arc(cx, cy, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      const idleBreath = 1 + Math.sin(a.time * 2.4) * 0.014;
      const sx = a.scaleX * idleBreath;
      const sy = a.scaleY * idleBreath;

      const resolvedTheme = p.visualTheme ?? p.skin.theme;
      const wingFlap = Math.sin(a.time * 2.8) * 0.075 + (a.scaleX - 1) * 0.4;

      // Sculpted Demon Bat Wings / Angel Feathered Wings behind the sphere
      if (resolvedTheme) {
        const drawDemonWing = (side: -1 | 1) => {
          ctx.save();
          ctx.translate(cx + side * R * 0.56, cy - R * 0.05);
          ctx.scale(side, 1);
          ctx.rotate(-0.12 - wingFlap);

          const wGrad = ctx.createLinearGradient(0, -R * 0.9, R * 1.15, R * 0.5);
          wGrad.addColorStop(0, '#090305');
          wGrad.addColorStop(0.55, '#450A0A');
          wGrad.addColorStop(1, '#DC2626');

          ctx.fillStyle = wGrad;
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -R * 0.18);
          ctx.quadraticCurveTo(R * 0.42, -R * 0.96, R * 1.18, -R * 0.72);
          ctx.quadraticCurveTo(R * 0.85, -R * 0.25, R * 1.05, -R * 0.04);
          ctx.quadraticCurveTo(R * 0.68, R * 0.05, R * 0.8, R * 0.42);
          ctx.quadraticCurveTo(R * 0.44, R * 0.22, R * 0.36, R * 0.56);
          ctx.quadraticCurveTo(R * 0.16, R * 0.26, 0, R * 0.22);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Glowing bone membrane veins & ember tip sheen
          ctx.strokeStyle = 'rgba(255, 110, 110, 0.65)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(0, -R * 0.14);
          ctx.quadraticCurveTo(R * 0.42, -R * 0.52, R * 0.96, -R * 0.06);
          ctx.moveTo(0, -R * 0.02);
          ctx.quadraticCurveTo(R * 0.35, -R * 0.15, R * 0.72, R * 0.35);
          ctx.moveTo(R * 0.14, -R * 0.28);
          ctx.quadraticCurveTo(R * 0.6, -R * 0.72, R * 1.14, -R * 0.68);
          ctx.stroke();
          ctx.restore();
        };

        const drawAngelWing = (side: -1 | 1) => {
          ctx.save();
          ctx.translate(cx + side * R * 0.52, cy - R * 0.08);
          ctx.scale(side, 1);
          ctx.rotate(-0.14 - wingFlap * 0.9);

          const aGrad = ctx.createLinearGradient(0, -R * 0.95, R * 1.18, R * 0.5);
          aGrad.addColorStop(0, '#FFFFFF');
          aGrad.addColorStop(0.6, '#FEF9C3');
          aGrad.addColorStop(1, '#BAE6FD');

          // Draw 3 sweeping feather layers
          for (let f = 0; f < 3; f++) {
            const reach = R * (1.22 - f * 0.18);
            const drop = R * (-0.7 + f * 0.38);
            ctx.fillStyle = f === 0 ? aGrad : f === 1 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(254, 249, 195, 0.84)';
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, -R * 0.2 + f * R * 0.12);
            ctx.quadraticCurveTo(reach * 0.48, drop - R * 0.22, reach, drop);
            ctx.quadraticCurveTo(reach * 0.72, drop + R * 0.32, R * 0.14, R * (0.28 + f * 0.16));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        };

        if (resolvedTheme === 'demon') {
          drawDemonWing(-1);
          drawDemonWing(1);
        } else if (resolvedTheme === 'angel') {
          drawAngelWing(-1);
          drawAngelWing(1);
        } else if (resolvedTheme === 'eclipse') {
          drawDemonWing(-1);
          drawAngelWing(1);
        }
      }

      // Soft floating contact shadow underneath sphere
      const shadowGrad = ctx.createRadialGradient(
        cx,
        cy + R * 1.08,
        R * 0.08,
        cx,
        cy + R * 1.08,
        R * 0.78
      );
      shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.46)');
      shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.translate(cx, cy + R * 1.08);
      ctx.scale(1, 0.22);
      ctx.translate(-cx, -(cy + R * 1.08));
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.arc(cx, cy + R * 1.08, R * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Main Hero Sphere
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);

      // Demon Horns / Angel Floating Halo perched cleanly above the sphere & progress ring
      if (resolvedTheme === 'demon' || resolvedTheme === 'eclipse') {
        const drawHorn = (side: -1 | 1) => {
          ctx.save();
          ctx.scale(side, 1);
          const hGrad = ctx.createLinearGradient(R * 0.2, -R * 0.65, R * 0.92, -R * 1.48);
          hGrad.addColorStop(0, '#090305');
          hGrad.addColorStop(0.5, '#7F1D1D');
          hGrad.addColorStop(1, '#EF4444');
          ctx.fillStyle = hGrad;
          ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          // Sweeping thick obsidian ram/devil horn curving outward and sharply upward
          ctx.moveTo(R * 0.22, -R * 0.92);
          ctx.bezierCurveTo(R * 0.56, -R * 1.06, R * 0.98, -R * 1.1, R * 0.9, -R * 1.56);
          ctx.bezierCurveTo(R * 0.72, -R * 1.24, R * 0.54, -R * 1.04, R * 0.52, -R * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        };
        if (resolvedTheme === 'demon') {
          drawHorn(-1);
          drawHorn(1);
        } else {
          drawHorn(-1);
        }
      }

      if (resolvedTheme === 'angel' || resolvedTheme === 'eclipse') {
        const haloFloat = Math.sin(a.time * 3.1) * 3.5;
        ctx.save();
        ctx.translate(resolvedTheme === 'eclipse' ? R * 0.12 : 0, -R * 1.42 + haloFloat);
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 5;
        ctx.shadowColor = '#FACC15';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          resolvedTheme === 'eclipse' ? R * 0.44 : R * 0.56,
          R * 0.13,
          0,
          resolvedTheme === 'eclipse' ? -Math.PI * 0.55 : 0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }

      // Angel Bless radiant white-gold ring
      if (p.angelBlessActive) {
        ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, R * 1.17, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Turbo golden ring
      if (p.turboActive) {
        ctx.strokeStyle = 'rgba(255, 224, 130, 0.8)';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, R * 1.12, a.time * 2.2, a.time * 2.2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Main sculpted mineral/metallic sphere body
      const lightX = -R * 0.34 + a.pointerTiltX * R * 0.14;
      const lightY = -R * 0.38 + a.pointerTiltY * R * 0.14;
      const bodyGrad = ctx.createRadialGradient(lightX, lightY, R * 0.08, 0, 0, R);
      bodyGrad.addColorStop(0, pal.highlight);
      bodyGrad.addColorStop(0.28, pal.mid);
      bodyGrad.addColorStop(0.75, pal.deep);
      bodyGrad.addColorStop(1, pal.edge);

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fill();

      // Rim bezel escalating with tier
      ctx.strokeStyle = p.infiniteMode
        ? 'rgba(216, 180, 254, 0.9)'
        : tier >= 6
          ? 'rgba(255, 240, 180, 0.82)'
          : p.turboActive
            ? 'rgba(255, 240, 180, 0.85)'
            : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = tier >= 5 ? 2.8 : 2;
      ctx.stroke();

      // TIER 1+: Precision engraved ring
      if (tier >= 1) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.76, 0, Math.PI * 2);
        ctx.stroke();
      }

      // TIER 2+: Rotating dashed meridian ring
      if (tier >= 2) {
        ctx.save();
        ctx.rotate(a.time * 0.38);
        ctx.strokeStyle = 'rgba(255, 245, 210, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([8, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.64, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // TIER 3+: Glowing inner diamond/hex rune lattice!
      if (tier >= 3) {
        ctx.save();
        ctx.rotate(-a.time * 0.3);
        const sides = tier >= 8 ? 8 : tier >= 5 ? 6 : 4;
        ctx.strokeStyle = 'rgba(255, 250, 225, 0.32)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let i = 0; i <= sides; i++) {
          const ang = (Math.PI * 2 * i) / sides;
          const x = Math.cos(ang) * R * 0.72;
          const y = Math.sin(ang) * R * 0.72;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // TIER 4+: Spinning radial kinetic turbine spokes!
      if (tier >= 4) {
        ctx.save();
        ctx.rotate(a.time * 0.55);
        const facets = Math.min(16, 6 + tier);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < facets; i++) {
          const ang = (Math.PI * 2 * i) / facets;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * R * 0.48, Math.sin(ang) * R * 0.48);
          ctx.lineTo(Math.cos(ang) * R * 0.88, Math.sin(ang) * R * 0.88);
          ctx.stroke();
        }
        ctx.restore();
      }

      // TIER 6+: Live crackling electric energy arcs around sphere rim!
      if (tier >= 6 || p.infiniteMode) {
        const arcCount = Math.min(6, 2 + Math.floor((tier - 5) / 2) + (p.infiniteMode ? 2 : 0));
        ctx.strokeStyle = p.infiniteMode ? '#E9D5FF' : '#FFF7D6';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < arcCount; i++) {
          const baseAng = a.time * 1.4 + (Math.PI * 2 * i) / arcCount;
          ctx.beginPath();
          const steps = 6;
          for (let s = 0; s <= steps; s++) {
            const ang = baseAng + (s / steps) * 0.65;
            const jitter = s === 0 || s === steps ? 0 : Math.sin(a.time * 32 + i * 7 + s * 5) * 6;
            const rad = R * 1.03 + jitter;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }

      // Inner luminous core
      const coreGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, R * 0.54);
      coreGrad.addColorStop(0, pal.core);
      coreGrad.addColorStop(0.5, pal.glow);
      coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = Math.min(0.85, 0.36 + tier * 0.04 + (p.turboActive ? 0.25 : 0));
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Specular softbox highlight
      ctx.save();
      ctx.translate(-R * 0.34, -R * 0.36);
      ctx.rotate(-0.62);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.28, R * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Hit flash overlay
      if (a.flash > 0.01) {
        ctx.fillStyle = `rgba(255, 252, 235, ${a.flash * 0.5})`;
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, Math.PI * 2);
        ctx.fill();
      }

      // Centered Power Label
      if (!p.isTitleMode) {
        const label = p.infiniteMode ? `∞ +${formatNumber(p.effectivePower)}` : `+${formatNumber(p.effectivePower)}`;
        const fontSize = Math.round(
          R * (label.length >= 8 ? 0.24 : label.length >= 6 ? 0.29 : label.length >= 4 ? 0.36 : 0.44)
        );
        ctx.font = `800 ${fontSize}px Outfit, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = Math.max(4, fontSize * 0.14);
        ctx.strokeStyle = 'rgba(14, 16, 20, 0.78)';
        ctx.lineJoin = 'round';
        ctx.strokeText(label, 0, 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(label, 0, 2);
      }

      ctx.restore();

      // Orbiting Equipped Companion Pets (max 5 jewel spheres with glowing halos!)
      if (!p.isTitleMode && p.activePets && p.activePets.length > 0) {
        const count = Math.min(5, p.activePets.length);
        const orbitR = R * 1.44;
        for (let i = 0; i < count; i++) {
          const pet = p.activePets[i];
          const baseAng = (Math.PI * 2 * i) / count + a.time * 0.55;
          const bob = Math.sin(a.time * 3.1 + i * 1.7) * 4;
          const px = cx + Math.cos(baseAng) * orbitR;
          const py = cy + Math.sin(baseAng) * (orbitR * 0.72) + bob;
          const pr = Math.max(11, R * 0.145);

          ctx.save();
          // Outer soft glow
          const pg = ctx.createRadialGradient(px, py, pr * 0.15, px, py, pr * 2.1);
          pg.addColorStop(0, `${pet.accent}99`);
          pg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(px, py, pr * 2.1, 0, Math.PI * 2);
          ctx.fill();

          // Jewel sphere body
          const pBody = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.35, 1, px, py, pr);
          pBody.addColorStop(0, '#FFFFFF');
          pBody.addColorStop(0.42, pet.accent);
          pBody.addColorStop(1, '#0F172A');
          ctx.fillStyle = pBody;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Crisp glyph rune
          ctx.font = `700 ${Math.round(pr * 1.08)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = 'rgba(10, 12, 18, 0.75)';
          ctx.lineWidth = 2.4;
          ctx.strokeText(pet.symbol, px, py + 0.5);
          ctx.fillText(pet.symbol, px, py + 0.5);
          ctx.restore();
        }
      }

      // Draw spark particles
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const pt = a.particles[i];
        if (!pt.active) continue;
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw floating tap gain popups
      for (let i = 0; i < FLOAT_POOL_SIZE; i++) {
        const ft = a.floats[i];
        if (!ft.active) continue;
        const t = ft.life / ft.maxLife;
        const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8);
        const popScale = t < 0.15 ? 0.85 + (t / 0.15) * 0.3 : 1.05 - t * 0.12;
        const fontSize = Math.round(20 * ft.scale * popScale);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `800 ${fontSize}px Outfit, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = 'rgba(14, 16, 20, 0.88)';
        ctx.lineJoin = 'round';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  const lastPointerTapTs = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (isTitleMode) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    lastPointerTapTs.current = performance.now();
    onOrbTap(e.clientX, e.clientY);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isTitleMode) return;
    if (performance.now() - lastPointerTapTs.current < 120) return;
    const rect = e.currentTarget.getBoundingClientRect();
    onOrbTap(
      e.clientX || rect.left + rect.width / 2,
      e.clientY || rect.top + rect.height / 2
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center select-none"
    >
      <canvas
        ref={canvasRef}
        data-testid="orb-canvas"
        className="pointer-events-none block h-full w-full"
      />
      {!isTitleMode && (
        <button
          ref={buttonRef}
          type="button"
          data-testid="orb-button"
          aria-label={`Sferani bosish (+${formatNumber(effectivePower)})`}
          onPointerDown={handlePointerDown}
          onClick={handleClick}
          className="absolute cursor-pointer rounded-full bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0E1014]"
          style={{ touchAction: 'manipulation' }}
        />
      )}
    </div>
  );
});
