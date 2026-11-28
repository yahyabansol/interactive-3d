import { useCallback, useRef } from 'react';
import * as THREE from 'three';

export interface Ripple {
  id: number;
  origin: THREE.Vector3;
  bornAt: number;
  duration: number;
  maxRadius: number;
  colorIndex: number;
}

export interface UseRipplesResult {
  ripples: React.MutableRefObject<Ripple[]>;
  spawn: (origin: THREE.Vector3, colorIndex?: number) => void;
  tick: (now: number) => void;
}

/**
 * Pool of expanding ripples. Old ripples are recycled when the pool is full.
 * Call `spawn(origin)` from a click handler; call `tick(now)` once per frame
 * from the rendering component to prune dead ripples.
 */
export function useRipples(
  poolSize = 12,
  durationMs = 1600,
  maxRadius = 8,
): UseRipplesResult {
  const ripples = useRef<Ripple[]>([]);
  const nextId = useRef(0);

  const spawn = useCallback(
    (origin: THREE.Vector3, colorIndex = 0) => {
      const list = ripples.current;
      const ripple: Ripple = {
        id: nextId.current++,
        origin: origin.clone(),
        bornAt: performance.now(),
        duration: durationMs,
        maxRadius,
        colorIndex,
      };
      if (list.length >= poolSize) {
        // Recycle the oldest.
        list.shift();
      }
      list.push(ripple);
    },
    [poolSize, durationMs, maxRadius],
  );

  const tick = useCallback((now: number) => {
    const list = ripples.current;
    // Drop ripples whose lifetime has elapsed.
    while (list.length > 0 && now - list[0].bornAt > list[0].duration) {
      list.shift();
    }
  }, []);

  return { ripples, spawn, tick };
}
