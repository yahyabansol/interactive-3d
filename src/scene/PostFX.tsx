import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

/**
 * Postprocessing chain. Order matters — effects render top-to-bottom.
 * - Bloom: makes emissive surfaces glow (the biggest "wow" lever)
 * - Vignette: darkens the corners so the eye stays on the center
 */
export function PostFX() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom
        intensity={1.1}
        luminanceThreshold={0.18}
        luminanceSmoothing={0.6}
        mipmapBlur
      />
      <Vignette eskil={false} offset={0.2} darkness={0.65} />
    </EffectComposer>
  );
}