import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { paletteColor } from './palette';

/**
 * A slowly rotating icosahedron at the origin with a custom shader that
 * produces iridescent surface shading driven by viewing angle. Acts as the
 * focal anchor of the scene and the hover/click target.
 */
export function CentralObject({form}:{form:number}) {
  const aspect=useThree(state=>state.size.width / Math.max(1,state.size.height));
  const meshRef = useRef<THREE.Mesh>(null);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: paletteColor(0) },
        uColorB: { value: paletteColor(2) },
        uColorC: { value: paletteColor(4) },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vPos;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          vPos = position;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vPos;
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;

        // Cheap iridescence: blend three palette colors by fresnel + slow phase.
        void main() {
          float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.2);
          float phase = uTime * 0.35 + vPos.y * 1.4;
          float w1 = 0.5 + 0.5 * sin(phase);
          float w2 = 0.5 + 0.5 * sin(phase + 2.094); // 120°
          float w3 = 0.5 + 0.5 * sin(phase + 4.188); // 240°
          vec3 base = uColorA * w1 + uColorB * w2 + uColorC * w3;
          base = mix(base, vec3(1.0), fresnel * 0.6);
          gl_FragColor = vec4(base, 0.92);
        }
      `,
    });
  }, []);

  useFrame((_, dt) => {
    if (!meshRef.current) return;
    dt=Math.min(dt,0.05);
    meshRef.current.rotation.x += dt * 0.18;
    meshRef.current.rotation.y += dt * 0.22;
    material.uniforms.uTime.value += dt;
  });

  return (
    <mesh ref={meshRef} scale={Math.min(1.15,aspect*1.83)}>
      {form===0 ? <torusKnotGeometry args={[0.76,0.225,260,32,2,3]} /> :
       form===1 ? <torusGeometry args={[0.91,0.29,48,150]} /> :
       <icosahedronGeometry args={[1, 4]} />}
      <primitive object={material} attach="material" />
    </mesh>
  );
}
