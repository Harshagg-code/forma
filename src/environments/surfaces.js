// Real PBR surfaces (CC0: Poly Haven and ambientCG, see public/textures/README.txt).
// The textures are stored as greyscale detail, so every surface keeps the FORMA palette colour it is given: the map only
// modulates it. They tile in world metres (box projection in the shader), so walls, floors and furniture of any size or
// shape share one scale with no UV work. For static things only: a moving object would slide through its own texture.
import * as THREE from 'three'

const MEAN = 200 / 255 // average value the detail and roughness maps were normalised to
const base = `${import.meta.env.BASE_URL}textures/`
const loader = new THREE.TextureLoader()
const textures = new Map()
function texture(file) {
  if (!textures.has(file)) {
    const t = loader.load(base + file)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    textures.set(file, t)
  }
  return textures.get(file)
}

// kind -> which maps exist, how large one tile is (m), how strongly the detail and the bumps show
const KINDS = {
  marble: { tile: 2.6, strength: 0.75, bump: 0.35 },
  plaster: { tile: 2.2, strength: 0.45, bump: 0.55 },
  oak: { tile: 2.0, strength: 1.0, bump: 0.7 },
  walnut: { tile: 1.4, strength: 0.9, bump: 0.4 },
  linen: { tile: 0.5, strength: 0.7, bump: 1.0 },
  concrete: { tile: 3.0, strength: 0.8, bump: 0.9 },
  brushed: { tile: 0.6, strength: 0, bump: 0.25, detail: false },
}

const cache = new Map()
export function surface(kind, { color = '#ffffff', roughness = 0.7, metalness = 0, side = THREE.FrontSide, tile, strength } = {}) {
  const key = [kind, color, roughness, metalness, side, tile, strength].join()
  if (cache.has(key)) return cache.get(key)
  const k = KINDS[kind]
  const detail = k.detail !== false
  const m = new THREE.MeshStandardMaterial({
    color, metalness, side,
    roughness: roughness / MEAN,
    roughnessMap: texture(`${kind}_r.jpg`),
    normalMap: texture(`${kind}_n.jpg`),
    normalScale: new THREE.Vector2(k.bump, k.bump),
    map: detail ? texture(`${kind}_c.jpg`) : null,
  })
  const uTile = { value: tile ?? k.tile }
  const uStrength = { value: strength ?? k.strength }
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTile, uStrength })
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vWp;\nvarying vec3 vWn;\nvoid main() {')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWn = mat3(modelMatrix) * objectNormal;')
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `varying vec3 vWp;
varying vec3 vWn;
uniform float uTile;
uniform float uStrength;
vec2 wuv;
#define vMapUv wuv
#define vNormalMapUv wuv
#define vRoughnessMapUv wuv
void main() {
  vec3 an = abs(normalize(vWn));
  wuv = ((an.y > an.x && an.y > an.z) ? vWp.xz : (an.x > an.z ? vWp.zy : vWp.xy)) / uTile;`)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
  diffuseColor.rgb *= mix(1.0, texture2D(map, vMapUv).r / ${MEAN.toFixed(4)}, uStrength);
#endif`)
  }
  m.customProgramCacheKey = () => `forma-surface-${detail}`
  cache.set(key, m)
  return m
}
