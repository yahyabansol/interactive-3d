import * as THREE from 'three';

// Curated palette: cool indigo → magenta → coral → gold → teal.
// Used by particles, ripples, and shader uniforms.
export const PALETTE_HEX = [
  '#5b3df5', // indigo
  '#b985ff', // lavender
  '#ff7eb6', // magenta
  '#ff9f6e', // coral
  '#ffd66e', // gold
  '#6ee7d6', // teal
] as const;

export const PALETTE: THREE.Color[] = PALETTE_HEX.map((hex) => new THREE.Color(hex));

export function paletteColor(index: number): THREE.Color {
  const i = ((index % PALETTE.length) + PALETTE.length) % PALETTE.length;
  return PALETTE[i];
}
