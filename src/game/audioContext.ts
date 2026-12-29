/**
 * El contexto de audio compartido (efectos y gritos) y un limitador a la salida. Igualar los niveles sube sonidos que eran
 * muy bajos; el limitador evita que, si varios suenan a la vez, la suma distorsione.
 */
let ctx: AudioContext | null = null;
let bus: DynamicsCompressorNode | null = null;

export function audioContext(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  return ctx;
}

/** Salida común de los efectos y los gritos: un compresor que actúa de limitador. */
export function outputBus(c: AudioContext): AudioNode {
  if (bus && bus.context === c) return bus;
  bus = c.createDynamicsCompressor();
  bus.threshold.value = -3;
  bus.knee.value = 0;
  bus.ratio.value = 20;
  bus.attack.value = 0.002;
  bus.release.value = 0.12;
  bus.connect(c.destination);
  return bus;
}
