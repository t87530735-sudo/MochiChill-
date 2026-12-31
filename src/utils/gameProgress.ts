import {GameId} from '../types/hub';
import {emitVictoryParticles} from './particles';

type ProgressListener = (gameId: GameId, amount: number, isWin: boolean) => void;

const listeners = new Set<ProgressListener>();

export function subscribeGameProgress(fn: ProgressListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function reportGameProgress(gameId: GameId, amount = 1) {
  listeners.forEach((fn) => fn(gameId, amount, false));
}

export function reportGameWin(gameId: GameId, amount = 1, x?: number, y?: number) {
  emitVictoryParticles(x, y);
  listeners.forEach((fn) => fn(gameId, amount, true));
}
