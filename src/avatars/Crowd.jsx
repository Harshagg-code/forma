import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rng } from '../environments/canvasTextures.js'

// Instanced stylised people: long coat, porcelain face with hair bun. Three draw calls for the whole crowd.
// similarity 0..1: how alike the faces are (head shapes converge; scene 08 uses 1).

const COATS = ['#e6dfd2', '#d6cbb7', '#b9ad9a', '#dfd4c0', '#a39b90', '#c4b8a3', '#2f2d2c']
const HAIRS = ['#1f1a17', '#2d231d', '#4a3a2e', '#6b5846']
const SKINS = ['#ffffff', '#f2dcc6', '#dcb593', '#b88c68']

function paint(geo, [r, g, b]) {
  const n = geo.attributes.position.count
  const c = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.set([r, g, b], i * 3)
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3))
  return geo
}
const at = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)))

function makeGeometry() {
  const coat = new THREE.LatheGeometry(
    [[0.001, 0.08], [0.24, 0.08], [0.23, 0.6], [0.19, 1.1], [0.22, 1.36], [0.15, 1.5], [0.06, 1.52], [0.001, 1.52]].map(([x, y]) => new THREE.Vector2(x, y)),
    18,
  )
  const head = mergeGeometries([
    paint(at(new THREE.SphereGeometry(0.115, 20, 14), 0, 0, 0, 0.92, 1.15, 0.98), [1, 1, 1]), // skin (tinted per instance)
    paint(at(new THREE.CylinderGeometry(0.045, 0.05, 0.14, 8), 0, -0.14, 0), [1, 1, 1]),
    paint(at(new THREE.ConeGeometry(0.016, 0.05, 6).rotateX(Math.PI / 2), 0, -0.012, 0.112), [1, 1, 1]),
    paint(at(new THREE.SphereGeometry(0.012, 8, 6), -0.04, 0.025, 0.103, 1, 0.6, 0.6), [0.16, 0.12, 0.1]),
    paint(at(new THREE.SphereGeometry(0.012, 8, 6), 0.04, 0.025, 0.103, 1, 0.6, 0.6), [0.16, 0.12, 0.1]),
    paint(at(new THREE.SphereGeometry(0.014, 8, 6), 0, -0.052, 0.1, 1.6, 0.5, 0.6), [0.78, 0.52, 0.48]),
  ])
  const hair = mergeGeometries([
    at(new THREE.SphereGeometry(0.122, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), 0, 0.01, -0.006, 0.95, 1.12, 1.02),
    at(new THREE.SphereGeometry(0.05, 10, 8), 0, 0.085, -0.1),
  ])
  return { coat, head, hair }
}

const dummy = new THREE.Object3D()
const tmp = new THREE.Color()

// groups: [{ at:[x,z], face:[x,z], n, r, y? }] standing people side by side facing a point (y = floor height).
// walkers: number of people walking straight lanes (north-south or east-west) across `area`.
export default function Crowd({ groups = [], walkers = 40, area = { x: [-20, 20], z: [-12, 22] }, similarity = 0.5, seed = 3 }) {
  const geo = useMemo(makeGeometry, [])
  const people = useMemo(() => {
    const r = rng(seed)
    const out = []
    const shape = (1 - similarity) * 0.12
    const mk = (extra) => ({
      sc: 0.95 + r() * 0.1,
      hs: [1 + (r() - 0.5) * 2 * shape, 1 + (r() - 0.5) * 2 * shape, 1 + (r() - 0.5) * 2 * shape],
      coat: COATS[Math.floor(r() * (1 + Math.round((1 - similarity) * 6)))],
      hair: HAIRS[Math.floor(r() * (1 + Math.round((1 - similarity) * 3)))],
      skin: SKINS[Math.floor(r() * SKINS.length)],
      ph: r() * 10,
      sp: 0,
      ...extra,
    })
    groups.forEach((gp) => {
      // people stand side by side, a little staggered, all facing the target point
      const dx = gp.face[0] - gp.at[0]
      const dz = gp.face[1] - gp.at[1]
      const len = Math.hypot(dx, dz) || 1
      const [fx, fz] = [dx / len, dz / len] // towards the target
      const [px, pz] = [fz, -fx] // sideways
      for (let i = 0; i < gp.n; i++) {
        const side = (i - (gp.n - 1) / 2) * gp.r * 0.45 + (r() - 0.5) * 0.3
        const back = r() * gp.r * 0.8
        const x = gp.at[0] + px * side - fx * back
        const z = gp.at[1] + pz * side - fz * back
        out.push(mk({ x, z, y: gp.y ?? 0, h: Math.atan2(gp.face[0] - x, gp.face[1] - z) + (r() - 0.5) * 0.25 }))
      }
    })
    for (let i = 0; i < walkers; i++) {
      const ns = r() < 0.6 // north-south or east-west lane
      const dir = r() < 0.5 ? 1 : -1
      const sp = 0.7 + r() * 0.7
      const x = area.x[0] + r() * (area.x[1] - area.x[0])
      const z = area.z[0] + r() * (area.z[1] - area.z[0])
      out.push(mk({ x, z, sp, ns, dir, h: ns ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2 }))
    }
    return out
  }, [groups, walkers, area, similarity, seed])

  const body = useRef()
  const head = useRef()
  const hair = useRef()

  useLayoutEffect(() => {
    people.forEach((p, i) => {
      body.current.setColorAt(i, tmp.set(p.coat))
      head.current.setColorAt(i, tmp.set(p.skin))
      hair.current.setColorAt(i, tmp.set(p.hair))
    })
    ;[body, head, hair].forEach((m) => { m.current.instanceColor.needsUpdate = true })
  }, [people])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const d = Math.min(dt, 0.05)
    people.forEach((p, i) => {
      if (p.sp) {
        const [lo, hi] = p.ns ? area.z : area.x
        if (p.ns) { p.z += p.dir * p.sp * d; if (p.z > hi) p.z = lo; if (p.z < lo) p.z = hi } else { p.x += p.dir * p.sp * d; if (p.x > hi) p.x = lo; if (p.x < lo) p.x = hi }
      }
      const bob = p.sp ? Math.abs(Math.sin(t * p.sp * 5 + p.ph)) * 0.035 : Math.sin(t * 0.8 + p.ph) * 0.004
      const sway = p.sp ? Math.sin(t * p.sp * 2.5 + p.ph) * 0.05 : Math.sin(t * 0.3 + p.ph) * 0.08
      dummy.position.set(p.x, (p.y ?? 0) + bob, p.z)
      dummy.rotation.set(0, p.h, 0)
      dummy.scale.setScalar(p.sc)
      dummy.updateMatrix()
      body.current.setMatrixAt(i, dummy.matrix)
      dummy.position.set(p.x, (p.y ?? 0) + bob + 1.62 * p.sc, p.z)
      dummy.rotation.set(0, p.h + sway, 0)
      dummy.scale.set(p.sc * p.hs[0], p.sc * p.hs[1], p.sc * p.hs[2])
      dummy.updateMatrix()
      head.current.setMatrixAt(i, dummy.matrix)
      hair.current.setMatrixAt(i, dummy.matrix)
    })
    ;[body, head, hair].forEach((m) => { m.current.instanceMatrix.needsUpdate = true })
  })

  const n = people.length
  return (
    <group>
      <instancedMesh ref={body} args={[geo.coat, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.75} />
      </instancedMesh>
      <instancedMesh ref={head} args={[geo.head, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={hair} args={[geo.hair, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
    </group>
  )
}
