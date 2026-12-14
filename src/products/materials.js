import * as THREE from 'three'

// Shared FORMA materials and one small geometry helper. Reuse these everywhere.
export const COLORS = {
  ivory: '#efe8da',
  porcelain: '#f5f1e9',
  silver: '#c4c4c6',
  chrome: '#ececee',
  champagne: '#e3c58a',
  charcoal: '#2b2a2a',
}

const porcelainOpts = { color: COLORS.porcelain, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.3 }

export const mats = {
  porcelain: new THREE.MeshPhysicalMaterial(porcelainOpts),
  porcelainShell: new THREE.MeshPhysicalMaterial({ ...porcelainOpts, side: THREE.DoubleSide }),
  silver: new THREE.MeshStandardMaterial({ color: COLORS.silver, metalness: 1, roughness: 0.45 }), // brushed
  chrome: new THREE.MeshStandardMaterial({ color: COLORS.chrome, metalness: 1, roughness: 0.2 }),
  champagne: new THREE.MeshStandardMaterial({
    color: COLORS.champagne, emissive: COLORS.champagne, emissiveIntensity: 1.9,
  }),
  charcoal: new THREE.MeshStandardMaterial({ color: '#34312f', roughness: 0.65, metalness: 0.15 }),
  ivory: new THREE.MeshStandardMaterial({ color: COLORS.ivory, roughness: 0.8 }),
  charcoalSoft: new THREE.MeshStandardMaterial({ color: '#d4d0c8', roughness: 0.6 }), // pearl stone for decks
}

// Revolve a [[radius, y], ...] profile around the Y axis (bottom to top, outward normals).
export function lathe(points, segments = 64) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments)
}
