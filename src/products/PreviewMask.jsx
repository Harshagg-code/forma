import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mats } from './materials.js'
import { maskContourTexture } from '../environments/canvasTextures.js'

const PI = Math.PI

// narrower, longer mask per chosen profile
export const MASK_SCALE = { refined: [0.98, 1.0, 0.97], elevated: [0.95, 1.05, 0.94], signature: [0.92, 1.09, 0.92] }

// Preview Mask: a porcelain face shell with eye apertures and a champagne guide line.
// Natural size ~0.85 wide x 1.1 tall; pass `scale` for teasers.
// `worn`: the translucent try-on version, with amber contour lines over the shell (and no eye apertures, so her eyes show).
export default function PreviewMask({ worn = false, contours = 1, ...props }) {
  const shell = useMemo(() => (worn ? new THREE.MeshPhysicalMaterial({ color: '#f3eee6', roughness: 0.32, metalness: 0, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide }) : mats.porcelainShell), [worn])
  const lines = useMemo(() => (worn ? maskContourTexture() : null), [worn])
  const lineMat = useRef()
  useFrame(({ clock }, dt) => {
    const m = lineMat.current
    if (m) m.opacity += (contours * (0.8 + 0.2 * Math.sin(clock.elapsedTime * 2.2)) - m.opacity) * (1 - Math.exp(-dt * 3))
  })
  return (
    <group {...props}>
      <group rotation={[0.08, 0, 0]}>
        <mesh scale={[0.42, 0.56, 0.3]} material={shell}>
          <sphereGeometry args={[1, 64, 48, PI / 2 - 1.0, 2.0, 0.45, 2.0]} />
        </mesh>
        {worn && (
          <mesh scale={[0.42 * 1.012, 0.56 * 1.012, 0.3 * 1.012]} renderOrder={4}>
            <sphereGeometry args={[1, 64, 48, PI / 2 - 1.0, 2.0, 0.45, 2.0]} />
            <meshBasicMaterial ref={lineMat} map={lines} transparent opacity={0} depthWrite={false} toneMapped={false} fog={false} side={THREE.DoubleSide} />
          </mesh>
        )}
        {/* eye apertures */}
        {!worn && [-0.16, 0.16].map((x) => (
          <mesh key={x} position={[x, 0.14, 0.268]} scale={[0.075, 0.028, 0.02]} material={mats.charcoal}>
            <sphereGeometry args={[1, 24, 16]} />
          </mesh>
        ))}
        {/* champagne centre guide line */}
        <group rotation={[0, -PI / 2, 0]} scale={[0.3 * 1.015, 0.56 * 1.015, 1]}>
          <mesh rotation={[0, 0, PI / 2 - 2.45]} material={mats.champagne}>
            <torusGeometry args={[1, 0.012, 8, 96, 2.0]} />
          </mesh>
        </group>
        {/* chrome brow edge */}
        <mesh position={[0, 0.4, 0.0]} rotation={[0.35, 0, 0]} scale={[1, 1, 0.74]} material={mats.chrome}>
          <torusGeometry args={[0.2, 0.008, 8, 64, PI]} />
        </mesh>
      </group>
    </group>
  )
}

// The mask on a Rocketbox avatar: it follows the head bone and takes the avatar's facing, and scales in over 0.6 s from the
// moment it mounts (mount it together with the avatar so her face is never seen bare). `contours` fades the amber lines.
const FIT = 0.2 // mask metres per mask unit: 1.1 tall -> about 0.22 m, a face
const OFFSET = new THREE.Vector3(0, 0.065, 0.085) // face centre from the head bone, avatar-local
export function WornMask({ target, fit = [1, 1, 1], contours = 1, instant = false }) {
  const ref = useRef()
  const inner = useRef()
  const t0 = useRef(null)
  const v = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  useEffect(() => { t0.current = null }, [target])
  useFrame(({ clock }) => {
    const g = target.current
    const head = g?.getObjectByName('Bip01_Head')
    if (!head || !ref.current) return
    if (t0.current === null) t0.current = clock.elapsedTime
    head.getWorldPosition(v)
    g.getWorldQuaternion(q)
    ref.current.position.copy(v).add(OFFSET.clone().multiplyScalar(g.scale?.x ?? 1).applyQuaternion(q))
    ref.current.quaternion.copy(q)
    const k = instant ? 1 : Math.min(1, (clock.elapsedTime - t0.current) / 0.6)
    const e = 1 - (1 - k) * (1 - k)
    inner.current.scale.set(FIT * fit[0] * e, FIT * fit[1] * e, FIT * fit[2] * e * 1.35) // a little deeper, so the shell stands clear of her face
    ref.current.visible = true
  })
  return (
    <group ref={ref} visible={false}>
      <group ref={inner}><PreviewMask worn contours={contours} /></group>
    </group>
  )
}
