import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PALETTE } from './palette';
import type { Ripple } from '../hooks/useRipples';

interface ParticleFieldProps {
  count?: number;
  pointer: React.MutableRefObject<THREE.Vector3>;
  ripples: React.MutableRefObject<Ripple[]>;
  radius?: number;
}

const TMP_COLOR = new THREE.Color();
const TMP_OBJ = new THREE.Object3D();

/**
 * Instanced sphere particles scattered in a thick spherical shell around
 * the origin. Each particle has a base orbit angle, a radius jitter, and
 * a per-instance palette color.
 *
 * Per-frame we:
 *  - drift the particles in a gentle sinusoidal pattern
 *  - boost scale + brightness for particles near the pointer ray
 *  - push particles outward briefly when a ripple front passes through them
 */
export function ParticleField({
  count = 2000,
  pointer,
  ripples,
  radius = 6,
}: ParticleFieldProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  // Per-instance attributes generated once.
  const data = useMemo(() => {
    const basePositions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const paletteIndex = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Distribute roughly in a shell between radius*rInner and radius*rOuter.
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = radius * (0.45 + Math.random() * 0.55);

      basePositions[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta);
      basePositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      basePositions[i * 3 + 2] = r * Math.cos(phi);

      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 0.25 + Math.random() * 0.6;

      const idx = Math.floor(Math.random() * PALETTE.length);
      paletteIndex[i] = idx;
      const c = PALETTE[idx];
      colors[i * 3 + 0] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    return { basePositions, phases, speeds, colors, paletteIndex };
  }, [count, radius]);

  // Reset init flag whenever count or radius changes — fresh layout requires
// re-writing instance positions.
  const initialized = useRef(false);
  useEffect(() => {
    initialized.current = false;
  }, [count, radius]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;

    if (!initialized.current) {
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        TMP_OBJ.position.set(
          data.basePositions[i3 + 0],
          data.basePositions[i3 + 1],
          data.basePositions[i3 + 2],
        );
        TMP_OBJ.scale.setScalar(0.018);
        TMP_OBJ.updateMatrix();
        mesh.setMatrixAt(i, TMP_OBJ.matrix);

        const idx = Math.floor(data.paletteIndex[i]) % PALETTE.length;
        const base = PALETTE[idx];
        TMP_COLOR.setRGB(base.r, base.g, base.b);
        mesh.setColorAt(i, TMP_COLOR);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      initialized.current = true;
    }

    const p = pointer.current;
    const ptrActive = p.lengthSq() > 0.0001;

    const ripplesList = ripples.current;
    const now = performance.now();

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const bx = data.basePositions[i3 + 0];
      const by = data.basePositions[i3 + 1];
      const bz = data.basePositions[i3 + 2];

      const phase = data.phases[i];
      const speed = data.speeds[i];

      // Gentle drift — small tangential oscillation.
      const drift = 0.18;
      const px = bx + Math.sin(t * speed + phase) * drift;
      const py = by + Math.cos(t * speed * 0.7 + phase) * drift;
      const pz = bz + Math.sin(t * speed * 0.5 + phase * 1.3) * drift;

      TMP_OBJ.position.set(px, py, pz);

      // Pointer proximity — boost scale when near pointer.
      let scale = 0.02;
      let boost = 0;
      if (ptrActive) {
        const dx = px - p.x;
        const dy = py - p.y;
        const dz = pz - p.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        const falloff = 1.6;
        const influence = Math.exp(-distSq / (falloff * falloff));
        boost = influence;
        scale = 0.02 + influence * 0.085;
      }

      // Ripple influence — outward push as the ring sweeps past this particle.
      for (let r = 0; r < ripplesList.length; r++) {
        const ripple = ripplesList[r];
        const age = (now - ripple.bornAt) / ripple.duration; // 0..1
        if (age < 0 || age > 1) continue;
        const ringR = age * ripple.maxRadius;
        const dxr = px - ripple.origin.x;
        const dyr = py - ripple.origin.y;
        const dzr = pz - ripple.origin.z;
        const d = Math.sqrt(dxr * dxr + dyr * dyr + dzr * dzr);
        const ringWidth = 0.7;
        const proximity = Math.max(0, 1 - Math.abs(d - ringR) / ringWidth);
        if (proximity > 0) {
          // Push outward from origin.
          const len = d + 0.0001;
          const push = proximity * 0.18;
          TMP_OBJ.position.x += (dxr / len) * push;
          TMP_OBJ.position.y += (dyr / len) * push;
          TMP_OBJ.position.z += (dzr / len) * push;
          boost = Math.max(boost, proximity * 0.9);
        }
      }

      // Final scale with ripple boost included.
      if (boost > 0.001) {
        scale += boost * 0.06;
      }

      TMP_OBJ.scale.setScalar(scale);

      // Rotate the instance slightly so the small spheres catch light.
      TMP_OBJ.rotation.set(phase + t * 0.2, phase + t * 0.15, 0);

      TMP_OBJ.updateMatrix();
      mesh.setMatrixAt(i, TMP_OBJ.matrix);

      // Only re-write the per-instance color when something is influencing this
      // particle — saves a bunch of work in the uninfluenced case.
      if (boost > 0.001) {
        const baseIdx = Math.floor(data.paletteIndex[i]) % PALETTE.length;
        const base = PALETTE[baseIdx];
        // Multiply by (1 + boost*2) so the color brightens rather than
        // desaturating toward white.
        const k = 1 + boost * 2.2;
        TMP_COLOR.setRGB(
          Math.min(1, base.r * k),
          Math.min(1, base.g * k),
          Math.min(1, base.b * k),
        );
        mesh.setColorAt(i, TMP_COLOR);
      }
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      frustumCulled={false}
    >
      <sphereGeometry args={[1, 6, 6]} />
      <meshStandardMaterial
        toneMapped={false}
        emissiveIntensity={1}
        roughness={0.35}
        metalness={0.4}
      />
    </instancedMesh>
  );
}
