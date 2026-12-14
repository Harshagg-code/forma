// Finishing pieces shared by the environments: softened geometry and warm practical lights.
//   <bevelBoxGeometry args={[w, h, d]} />                     a box with rounded edges, same outer size
//   <bevelCylinderGeometry args={[rTop, rBottom, h, seg]} />  a cylinder with filleted rims, same outer size
//   <Sconce />, <TableLamp />, <Wash />                        light you can see: an HDR source (it blooms) plus a soft
//                                                             additive wash on the surface. No extra real lights.
import { extend } from '@react-three/fiber'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { canvasTexture } from './canvasTextures.js'
import { surface } from './surfaces.js'

// A soft shadow follows the glyphs, leaving the glass visible between lines.
export const boardShadow = {
  outlineColor: '#191511', outlineWidth: '1%', outlineBlur: '7%',
  outlineOffsetY: '2%', outlineOpacity: 0.48,
}

class BevelBoxGeometry extends RoundedBoxGeometry {
  constructor(w = 1, h = 1, d = 1, r = 0.025) {
    const radius = Math.min(r, Math.min(w, h, d) * 0.4)
    super(w, h, d, radius > 0.012 ? 3 : 2, radius)
  }
}
class BevelCylinderGeometry extends THREE.LatheGeometry {
  constructor(rt = 1, rb = 1, h = 1, seg = 32) {
    const b = Math.min(0.022, h * 0.3, Math.min(rt, rb) * 0.3)
    const y = h / 2
    const pts = [[0, -y], [Math.max(0, rb - b * 2.5), -y], [rb - b, -y], [rb - b * 0.3, -y + b * 0.3], [rb, -y + b],
      [rt, y - b], [rt - b * 0.3, y - b * 0.3], [rt - b, y], [Math.max(0, rt - b * 2.5), y], [0, y]]
    super(pts.map(([x, py]) => new THREE.Vector2(x, py)), Math.max(seg, 12))
  }
}
extend({ BevelBoxGeometry, BevelCylinderGeometry })

// a colour brighter than white: only these cross the bloom threshold
export const hdr = (color, k = 2.2) => new THREE.Color(color).multiplyScalar(k)
export const glowMaterial = (color = '#ffcf93', k = 2.2, extra) => new THREE.MeshBasicMaterial({ color: hdr(color, k), toneMapped: false, ...extra })

const BRASS = surface('brushed', { color: '#c9a96e', metalness: 1, roughness: 0.3 })
const LAMP = glowMaterial('#ffd2a0', 2.6)
const SHADE = new THREE.MeshStandardMaterial({ color: '#efe4cf', emissive: '#ffc98a', emissiveIntensity: 1.25, roughness: 0.9, side: THREE.DoubleSide })

let washTex = null
const textures = () => {
  if (washTex) return washTex
  // 'soft': a pool of light around a point; 'edge': light falling away from a strip along the top edge
  const soft = canvasTexture(128, 128, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2)
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#8a8a8a'); gr.addColorStop(1, '#000000')
    g.fillStyle = gr; g.fillRect(0, 0, W, H)
  }, { srgb: false })
  const edge = canvasTexture(8, 128, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H)
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#5c5c5c'); gr.addColorStop(1, '#000000')
    g.fillStyle = gr; g.fillRect(0, 0, W, H)
  }, { srgb: false })
  washTex = { soft, edge }
  return washTex
}
export const washMaterial = (kind, color = '#ffb568', opacity = 0.35, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({
  color, alphaMap: textures()[kind], transparent: true, opacity, side, blending: THREE.AdditiveBlending, depthWrite: false,
})

// a flat patch of light on a wall, a floor or a ceiling
export function Wash({ size, kind = 'soft', color, opacity, ...props }) {
  return (
    <mesh {...props} material={useWash(kind, color, opacity)} renderOrder={1}>
      <planeGeometry args={size} />
    </mesh>
  )
}
const cache = new Map()
function useWash(kind, color = '#ffb568', opacity = 0.35) {
  const key = `${kind}${color}${opacity}`
  if (!cache.has(key)) cache.set(key, washMaterial(kind, color, opacity))
  return cache.get(key)
}

// wall light facing +z: a brass plate with a lit slot, washing up and down the wall
export function Sconce({ h = 0.5, opacity = 0.4, ...props }) {
  return (
    <group {...props}>
      <Wash size={[h * 1.9, h * 4.2]} position={[0, 0, 0.012]} opacity={opacity} />
      <mesh position={[0, 0, 0.035]} material={BRASS}><bevelBoxGeometry args={[0.09, h, 0.05]} /></mesh>
      <mesh position={[0, 0, 0.066]} material={LAMP}><bevelBoxGeometry args={[0.026, h * 0.82, 0.014]} /></mesh>
    </group>
  )
}

// a small table lamp: brass foot, lit linen shade, a pool on the surface it stands on
export function TableLamp({ scale = 1, ...props }) {
  return (
    <group {...props} scale={scale}>
      <Wash size={[0.9, 0.9]} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} opacity={0.45} />
      <mesh position={[0, 0.02, 0]} material={BRASS}><bevelCylinderGeometry args={[0.07, 0.08, 0.04, 24]} /></mesh>
      <mesh position={[0, 0.15, 0]} material={BRASS}><cylinderGeometry args={[0.009, 0.009, 0.24, 8]} /></mesh>
      <mesh position={[0, 0.31, 0]} material={SHADE}><cylinderGeometry args={[0.085, 0.13, 0.17, 24, 1, true]} /></mesh>
    </group>
  )
}
