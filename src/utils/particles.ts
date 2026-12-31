export type ParticleBurstKind = 'button' | 'victory' | 'hover';

export interface ParticleBurstEvent {
  kind: ParticleBurstKind;
  x: number;
  y: number;
  width?: number;
  height?: number;
  colors?: string[];
}

type Listener = (ev: ParticleBurstEvent) => void;

const listeners = new Set<Listener>();
let activePalette: string[] = ['#38BDF8', '#F472B6', '#FBBF24', '#34D399', '#A78BFA'];

export function setGlobalParticlePalette(colors: string[]) {
  if (colors.length > 0) {
    activePalette = colors;
  }
}

export function getGlobalParticlePalette(): string[] {
  return activePalette;
}

export function subscribeParticles(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitButtonSparkles(
  x: number,
  y: number,
  width = 120,
  height = 40,
  colors?: string[],
) {
  const ev: ParticleBurstEvent = {
    kind: 'button',
    x,
    y,
    width,
    height,
    colors: colors ?? activePalette,
  };
  listeners.forEach((fn) => fn(ev));
}

export function emitHoverSparkles(x: number, y: number, width = 120, height = 40) {
  const ev: ParticleBurstEvent = {
    kind: 'hover',
    x,
    y,
    width,
    height,
    colors: activePalette,
  };
  listeners.forEach((fn) => fn(ev));
}

export function emitVictoryParticles(x?: number, y?: number, colors?: string[]) {
  const cx = x ?? (typeof window !== 'undefined' ? window.innerWidth / 2 : 500);
  const cy = y ?? (typeof window !== 'undefined' ? window.innerHeight * 0.42 : 340);
  const ev: ParticleBurstEvent = {
    kind: 'victory',
    x: cx,
    y: cy,
    colors: colors ?? activePalette,
  };
  listeners.forEach((fn) => fn(ev));
}
