import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Tracks the world-space position of the pointer by raycasting against an
 * invisible plane that always faces the camera. The result is written to a
 * ref so consumers can read it inside useFrame without re-rendering.
 *
 * The returned ref is a Vector3 — its `.x/.y/.z` reflect the latest hit point.
 * When the pointer leaves the canvas, it decays toward the last known point
 * (the consumer decides whether that means "no influence" or "lingering glow").
 */
export function usePointerRaycast(
  options: { planeOffset?: number } = {},
): React.MutableRefObject<THREE.Vector3> {
  const { planeOffset = 0 } = options;
  const { camera, raycaster, pointer, gl } = useThree();
  const hit = useRef(new THREE.Vector3());
  const plane = useRef(new THREE.Plane(new THREE.Vector3(0, 0, 1), -planeOffset));
  const hasPointer = useRef(false);

  useEffect(() => {
    const canvas = gl.domElement;
    const onLeave = () => {
      hasPointer.current = false;
    };
    const onEnter = () => {
      hasPointer.current = true;
    };
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointerenter', onEnter);
    return () => {
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerenter', onEnter);
    };
  }, [gl]);

  useFrame(() => {
    // Re-orient the plane to face the camera each frame so the hit point
    // stays roughly in front of whatever the user is looking at.
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    plane.current.setFromNormalAndCoplanarPoint(camDir.negate(), new THREE.Vector3(0, 0, planeOffset));

    if (!hasPointer.current) return;

    raycaster.setFromCamera(pointer, camera);
    const intersection = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(plane.current, intersection)) {
      hit.current.copy(intersection);
    }
  });

  return hit;
}
