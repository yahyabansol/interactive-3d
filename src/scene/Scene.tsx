import { useCallback, useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

import { CentralObject } from './CentralObject';
import { ParticleField } from './ParticleField';
import { Ripples } from './Ripples';
import { PostFX } from './PostFX';
import { usePointerRaycast } from '../hooks/usePointerRaycast';
import { useRipples } from '../hooks/useRipples';

const RIPPLE_POOL_SIZE = 16;

export function Scene({form,moving,dense}:{form:number; moving:boolean; dense:boolean}) {
  const pointer = usePointerRaycast();
  const { ripples, spawn } = useRipples(RIPPLE_POOL_SIZE);
  const lastColorIndex = useRef(0);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const { gl } = useThree();

  // Callback ref for OrbitControls — R3F calls this when the instance mounts
  // and again with null on unmount, which gives us a clean attach/detach pair.
  const attachControls = useCallback((controls: OrbitControlsImpl | null) => {
    if (controlsRef.current && controlsRef.current !== controls) {
      // detach listeners on the outgoing instance
      const prev = controlsRef.current as unknown as { __cleanup?: () => void };
      prev.__cleanup?.();
    }
    controlsRef.current = controls;
    if (!controls) return;
    const onStart = () => {
      controls.autoRotate = false;
    };
    const onEnd = () => {
      controls.autoRotate = moving;
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);
    (controls as unknown as { __cleanup?: () => void }).__cleanup = () => {
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
    };
  }, [moving]);

  // Click → spawn a ripple. Distinguish click from drag by movement delta.
  useEffect(() => {
    const dom = gl.domElement;
    let downAt = { x: 0, y: 0 };
    let isDown = false;
    const onDown = (ev: PointerEvent) => {
      isDown = true;
      downAt = { x: ev.clientX, y: ev.clientY };
    };
    const onUp = (ev: PointerEvent) => {
      if (!isDown || !moving) return;
      isDown = false;
      const dx = ev.clientX - downAt.x;
      const dy = ev.clientY - downAt.y;
      if (Math.sqrt(dx * dx + dy * dy) > 6) return;
      const target = pointer.current;
      if (target.lengthSq() < 0.0001) return;
      lastColorIndex.current = (lastColorIndex.current + 1) % 6;
      spawn(target, lastColorIndex.current);
    };
    const onCancel = () => {
      isDown = false;
    };
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointercancel', onCancel);
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointercancel', onCancel);
    };
  }, [gl, pointer, spawn, moving]);

  return (
    <>
      {/* Deep gradient background + soft fog so distant particles fade out. */}
      <color attach="background" args={['#0a0620']} />
      <fog attach="fog" args={['#0a0620', 8, 22]} />

      {/* Lighting */}
      <ambientLight intensity={0.55} color="#bda9ff" />
      <directionalLight position={[5, 6, 4]} intensity={1.1} color="#ffd9a8" />
      <pointLight position={[-4, -2, 3]} intensity={2.2} color="#7ad9ff" distance={12} decay={2} />

      {/* Focal anchor + particle shell + ripple pool. */}
      <CentralObject form={form} />
      <ParticleField key={String(dense)} count={dense?2000:600} pointer={pointer} ripples={ripples} radius={5.5} />
      <Ripples ripples={ripples} poolSize={RIPPLE_POOL_SIZE} />

      {/* Slow auto-orbit. autoRotate is toggled via start/end events above. */}
      <OrbitControls
        ref={attachControls}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={3.5}
        maxDistance={11}
        autoRotate={moving}
        autoRotateSpeed={0.35}
      />

      <PostFX />
    </>
  );
}
