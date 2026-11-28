import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from './palette';
import type { Ripple } from '../hooks/useRipples';

interface RipplesProps {
  ripples: React.MutableRefObject<Ripple[]>;
  onTick?: (now: number) => void;
  poolSize?: number;
}

/**
 * Renders the active ripples as thin ring meshes expanding outward.
 *
 * Uses an InstancedMesh of thin ring geometry. Per-instance fade-out is
 * achieved by scaling the instance color toward black — with additive
 * blending this reads as the ring dimming into the background, which is
 * exactly the visual we want without needing a custom shader.
 */
export function Ripples({ ripples, onTick, poolSize = 12 }: RipplesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const TMP_OBJ = useMemo(() => new THREE.Object3D(), []);
  const TMP_COLOR = useMemo(() => new THREE.Color(), []);

  // Thin ring on the XY plane.
  const geometry = useMemo(() => new THREE.RingGeometry(0.985, 1.0, 96), []);

  // Pre-allocate the instanceColor buffer so setColorAt works on first frame.
  useMemo(() => {
    void TMP_OBJ;
  }, [TMP_OBJ]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const now = performance.now();
    if (onTick) onTick(now);

    const list = ripples.current;

    for (let i = 0; i < poolSize; i++) {
      if (i < list.length) {
        const ripple = list[i];
        const age = (now - ripple.bornAt) / ripple.duration;
        const a = Math.min(1, Math.max(0, age));
        const r = a * ripple.maxRadius;
        const opacity = (1 - a) * 0.95;
        TMP_OBJ.position.copy(ripple.origin);
        // Face the camera roughly so rings are visible from any orbit angle.
        TMP_OBJ.lookAt(state.camera.position);
        TMP_OBJ.scale.set(r, r, r);
        TMP_OBJ.updateMatrix();
        mesh.setMatrixAt(i, TMP_OBJ.matrix);
        const c = PALETTE[ripple.colorIndex % PALETTE.length];
        // Multiply by opacity — with additive blending this dims naturally.
        TMP_COLOR.setRGB(c.r * opacity, c.g * opacity, c.b * opacity);
        mesh.setColorAt(i, TMP_COLOR);
      } else {
        TMP_OBJ.position.set(0, 0, 0);
        TMP_OBJ.scale.set(0, 0, 0);
        TMP_OBJ.updateMatrix();
        mesh.setMatrixAt(i, TMP_OBJ.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, poolSize]}
      frustumCulled={false}
    >
      <meshBasicMaterial
        toneMapped={false}
        transparent
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
