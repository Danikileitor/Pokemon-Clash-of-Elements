/**
 * Efectos visuales de los ataques: proyectiles, estallidos y auras dibujados con la API de animaciones
 * del navegador sobre una capa transparente que cubre el campo de batalla. Cada tipo de Pokémon tiene sus
 * colores y su forma de partículas.
 */

export interface Point {
  x: number;
  y: number;
}

type Shape = 'round' | 'shard' | 'leaf' | 'bolt' | 'star' | 'ring';

interface TypeFx {
  colors: string[];
  shape: Shape;
  /** Desplazamiento vertical de las partículas con el tiempo (px; negativo = suben). */
  gravity: number;
  /** Cuántas partículas suelta un estallido normal. */
  count: number;
}

export const TYPE_FX: Record<string, TypeFx> = {
  normal: { colors: ['#ffffff', '#d8d8d8'], shape: 'star', gravity: 20, count: 10 },
  fire: { colors: ['#ff5a1f', '#ffb347', '#ffe27a'], shape: 'round', gravity: -50, count: 16 },
  water: { colors: ['#4aa8ff', '#a6dcff', '#ffffff'], shape: 'round', gravity: 60, count: 16 },
  electric: { colors: ['#ffe94d', '#ffffff', '#fff3a0'], shape: 'bolt', gravity: 0, count: 12 },
  grass: { colors: ['#5ed17a', '#2f9e44', '#b7f0a0'], shape: 'leaf', gravity: 40, count: 14 },
  ice: { colors: ['#aeeaff', '#ffffff', '#6fd3f5'], shape: 'shard', gravity: 30, count: 14 },
  fighting: { colors: ['#e0642a', '#f5cba7', '#ffffff'], shape: 'star', gravity: 10, count: 12 },
  poison: { colors: ['#a64dff', '#d9a6ff', '#7b2fd6'], shape: 'round', gravity: -40, count: 14 },
  ground: { colors: ['#b08850', '#d9bf8c', '#7a5a2e'], shape: 'shard', gravity: 70, count: 14 },
  flying: { colors: ['#dfe9ff', '#ffffff', '#b7c8f5'], shape: 'leaf', gravity: -10, count: 12 },
  psychic: { colors: ['#ff6ec7', '#ffc2e8', '#ffffff'], shape: 'ring', gravity: 0, count: 5 },
  bug: { colors: ['#a8c93a', '#d6e87a', '#5d7a14'], shape: 'round', gravity: 20, count: 14 },
  rock: { colors: ['#8d8268', '#c9bb97', '#5f5744'], shape: 'shard', gravity: 70, count: 12 },
  ghost: { colors: ['#6e4aa8', '#b79be0', '#2d1b4e'], shape: 'ring', gravity: -20, count: 5 },
  dragon: { colors: ['#5a4aff', '#ff6a4a', '#b9b2ff'], shape: 'star', gravity: 0, count: 14 },
  dark: { colors: ['#3a2a4a', '#7a5aa8', '#16101f'], shape: 'ring', gravity: 0, count: 6 },
  steel: { colors: ['#c5ccd6', '#ffffff', '#8b95a5'], shape: 'shard', gravity: 20, count: 12 },
  fairy: { colors: ['#ffb6e1', '#ffffff', '#ff8cc9'], shape: 'star', gravity: -20, count: 14 },
  typeless: { colors: ['#ffffff', '#cccccc'], shape: 'star', gravity: 20, count: 8 },
};

const fxOf = (type: string): TypeFx => TYPE_FX[type] ?? TYPE_FX.normal;

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Crea un elemento de partícula con la forma pedida. */
function particle(layer: HTMLElement, shape: Shape, color: string, size: number): HTMLElement {
  const el = document.createElement('div');
  const st = el.style;
  st.position = 'absolute';
  st.left = '0';
  st.top = '0';
  st.pointerEvents = 'none';
  st.willChange = 'transform, opacity';
  switch (shape) {
    case 'round':
      st.width = st.height = `${size}px`;
      st.borderRadius = '50%';
      st.background = `radial-gradient(circle, #fff 0%, ${color} 55%, transparent 100%)`;
      st.boxShadow = `0 0 ${size}px ${color}`;
      break;
    case 'shard':
      st.width = `${size * 0.45}px`;
      st.height = `${size * 1.3}px`;
      st.background = color;
      st.clipPath = 'polygon(50% 0, 100% 100%, 0 100%)';
      break;
    case 'leaf':
      st.width = `${size * 0.8}px`;
      st.height = `${size * 1.2}px`;
      st.background = color;
      st.borderRadius = '0 100% 0 100%';
      break;
    case 'bolt':
      st.width = `${size * 0.3}px`;
      st.height = `${size * 1.8}px`;
      st.background = color;
      st.boxShadow = `0 0 ${size * 0.7}px ${color}`;
      st.clipPath = 'polygon(60% 0, 0 55%, 45% 55%, 25% 100%, 100% 40%, 55% 40%)';
      break;
    case 'star':
      st.width = st.height = `${size}px`;
      st.background = color;
      st.clipPath = 'polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)';
      break;
    case 'ring':
      st.width = st.height = `${size * 2}px`;
      st.borderRadius = '50%';
      st.border = `3px solid ${color}`;
      st.boxShadow = `0 0 ${size}px ${color}, inset 0 0 ${size}px ${color}`;
      break;
  }
  layer.appendChild(el);
  return el;
}

/** Anima un elemento y lo quita al terminar. */
async function run(el: HTMLElement, frames: Keyframe[], duration: number, easing = 'ease-out', delay = 0): Promise<void> {
  const anim = el.animate(frames, { duration, easing, delay, fill: 'forwards' });
  try {
    await anim.finished;
  } catch {
    /* cancelada */
  }
  el.remove();
}

const centered = (p: Point) => `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;

/** Proyectil que viaja de un Pokémon a otro: una bola con estela de partículas del color del tipo. */
export async function projectile(layer: HTMLElement, from: Point, to: Point, type: string, ms = 420): Promise<void> {
  if (reduced()) return;
  const fx = fxOf(type);
  const orb = particle(layer, fx.shape === 'bolt' || fx.shape === 'shard' ? 'round' : fx.shape === 'ring' ? 'ring' : 'round', fx.colors[0], 26);
  const spin = fx.shape === 'bolt' || fx.shape === 'shard' || fx.shape === 'leaf' ? 540 : 0;
  const trail: Promise<void>[] = [];
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    const dot = particle(layer, fx.shape === 'ring' ? 'round' : fx.shape, pick(fx.colors), rand(8, 14));
    trail.push(
      run(dot, [
        { transform: `${centered(at)} scale(1)`, opacity: 0.9 },
        { transform: `${centered({ x: at.x + rand(-10, 10), y: at.y + rand(-10, 10) + fx.gravity * 0.2 })} scale(0.1)`, opacity: 0 },
      ], 380, 'ease-out', t * ms),
    );
  }
  await Promise.all([
    run(orb, [
      { transform: `${centered(from)} rotate(0deg) scale(0.6)`, opacity: 1 },
      { transform: `${centered(to)} rotate(${spin}deg) scale(1.1)`, opacity: 1 },
    ], ms, 'ease-in'),
    ...trail,
  ]);
}

/** Estallido de partículas al recibir un golpe; `power` 0.6 poco eficaz, 1 normal, 1.5 supereficaz. */
export async function burst(layer: HTMLElement, at: Point, type: string, power = 1, crit = false): Promise<void> {
  if (reduced()) return;
  const fx = fxOf(type);
  const jobs: Promise<void>[] = [];

  // Destello y onda de choque
  const ring = particle(layer, 'ring', fx.colors[0], 18 * power);
  jobs.push(run(ring, [
    { transform: `${centered(at)} scale(0.2)`, opacity: 0.9 },
    { transform: `${centered(at)} scale(${1.6 * power})`, opacity: 0 },
  ], 450));
  if (crit) {
    const flash = particle(layer, 'round', '#ffffff', 90);
    jobs.push(run(flash, [
      { transform: `${centered(at)} scale(0.3)`, opacity: 1 },
      { transform: `${centered(at)} scale(1.6)`, opacity: 0 },
    ], 350));
  }

  const n = Math.round(fx.count * power * (crit ? 1.5 : 1));
  for (let i = 0; i < n; i++) {
    const angle = rand(0, Math.PI * 2);
    const dist = rand(28, 70) * power;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist + fx.gravity * 0.5;
    const size = rand(8, 18) * Math.max(0.8, power);
    const el = particle(layer, fx.shape === 'ring' ? 'round' : fx.shape, pick(fx.colors), size);
    const spin = rand(-300, 300);
    jobs.push(run(el, [
      { transform: `${centered(at)} rotate(0deg) scale(0.3)`, opacity: 1 },
      { transform: `${centered({ x: at.x + dx * 0.7, y: at.y + dy * 0.7 })} rotate(${spin * 0.6}deg) scale(1)`, opacity: 1, offset: 0.55 },
      { transform: `${centered({ x: at.x + dx, y: at.y + dy + fx.gravity * 0.4 })} rotate(${spin}deg) scale(0.2)`, opacity: 0 },
    ], rand(450, 700), 'ease-out'));
  }
  await Promise.all(jobs);
}

/** Aura con un símbolo que flota hacia arriba o abajo sobre un Pokémon (estados, mejoras, curación…). */
export async function aura(layer: HTMLElement, at: Point, glyph: string, color: string, rise = -1): Promise<void> {
  if (reduced()) return;
  const jobs: Promise<void>[] = [];
  const ring = particle(layer, 'ring', color, 22);
  jobs.push(run(ring, [
    { transform: `${centered(at)} scale(0.4)`, opacity: 0.9 },
    { transform: `${centered(at)} scale(1.5)`, opacity: 0 },
  ], 650));
  for (let i = 0; i < 3; i++) {
    const el = document.createElement('div');
    el.textContent = glyph;
    Object.assign(el.style, {
      position: 'absolute', left: '0', top: '0', pointerEvents: 'none', color, fontSize: '28px', fontWeight: '700',
      textShadow: `0 0 8px ${color}, 0 2px 0 #000`, fontFamily: 'sans-serif',
    });
    layer.appendChild(el);
    const x = at.x + (i - 1) * 26;
    jobs.push(run(el, [
      { transform: `${centered({ x, y: at.y - rise * 4 })} scale(0.6)`, opacity: 0 },
      { transform: `${centered({ x, y: at.y + rise * 12 })} scale(1.1)`, opacity: 1, offset: 0.3 },
      { transform: `${centered({ x, y: at.y + rise * 46 })} scale(1)`, opacity: 0 },
    ], 850, 'ease-out', i * 120));
  }
  await Promise.all(jobs);
}

/** Símbolo y color de cada estado alterado. */
export const AILMENT_FX: Record<string, { glyph: string; color: string; type: string }> = {
  paralysis: { glyph: '⚡', color: '#ffe94d', type: 'electric' },
  burn: { glyph: '🔥', color: '#ff7a30', type: 'fire' },
  poison: { glyph: '☠', color: '#b56bff', type: 'poison' },
  sleep: { glyph: 'Z', color: '#9bb4ff', type: 'psychic' },
  freeze: { glyph: '❄', color: '#9be8ff', type: 'ice' },
  confusion: { glyph: '✦', color: '#ff8cd8', type: 'psychic' },
};
