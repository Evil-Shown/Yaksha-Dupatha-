import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const LIMIT = 220
// Signed distance proxy shared by the map, beach material and walking boundary.
export function coast(x,z){
  const a=Math.atan2(z,x)
  return 155*(1+.07*Math.sin(5*a)+.038*Math.cos(9*a)-Math.hypot(x/(137+z*.14),z/181))
}
export const crossing=z=>[-105,-20,86].some(t=>Math.abs(z-t)<1.9)
export const RIVER_X = 32
export const circles = []   // {x, z, r}
export const boxes = []     // {x1, x2, z1, z2}

let seed = 197719
export const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)

const clamp01 = v => Math.min(1, Math.max(0, v))
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz)
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(hash(i, j), hash(i + 1, j), u),
    THREE.MathUtils.lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v)
}

// How far (x,z) is from the walking paths.
const PATHS = [[0, 40, 0, 6], [0, -6, 0, -33], [-22, -13, 22, -13], [-13, 3, 13, 3], [13, -13, 27, -20], [37, -20, 40, -20], [-13, -13, -23, -27], [-13, 3, -24, 15]]
function pathDistance(x, z) {
  let best = 1e9
  for (const [ax, az, bx, bz] of PATHS) {
    const dx = bx - ax, dz = bz - az
    const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return best
}

// The great rock: a ramp of stone stairs up to a flat summit in the north.
export const SUMMIT = 7
const stairHeight = z => SUMMIT * smooth(-35, -48, z)
export function height(x, z) {
  if (Math.abs(x) < 5 && z < -34 && z > -58) return stairHeight(z)
  if (Math.abs(x - RIVER_X) < 6.5 && crossing(z)) return 0.55   // bridge deck
  const flat = smooth(24, 46, Math.max(Math.abs(x), Math.abs(z + 2)))
  let h = (noise(x * 0.07, z * 0.07) - 0.35) * 4.5 * flat
  const rim=coast(x,z)
  const high=smooth(48,95,Math.hypot(x,z))
  h+=high*(2+noise(x*.025,z*.025)*4+Math.exp(-((x+57)**2+(z+99)**2)/950)*22)
  h=THREE.MathUtils.lerp(-1.25,-.14,smooth(0,9,rim))+smooth(9,34,rim)*(Math.max(-.34,h)+.14)
  if(rim<0) return -1.25+rim*.25
  const bank=Math.abs(x-RIVER_X)
  h=THREE.MathUtils.lerp(.35,h,smooth(6.5,19,bank))
  h -= smooth(6.5,3,bank)*(1.75)
  return h
}

export function blocked(x, z, r = 0.45) {
  if (coast(x,z)<5.7) return true
  if (Math.abs(x - RIVER_X) < 4.6 && !crossing(z)) return true
  if (z < -34 && z > -58 && Math.abs(x) > 4.6 && Math.abs(x) < 13) return true
  if (z <= -54 && z > -59 && Math.abs(x) < 13) return true
  for (const b of boxes) if (!b.off && x > b.x1 - r && x < b.x2 + r && z > b.z1 - r && z < b.z2 + r) return true
  for (const c of circles) if (!c.off && Math.hypot(x - c.x, z - c.z) < c.r + r) return true
  return false
}

export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, ...extra })
export function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material)
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true
  parent.add(m); return m
}

const wind = { value: 0 }
function windy(material, amount) {
  material.onBeforeCompile = s => {
    s.uniforms.uTime = wind
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix * vec4(position, 1.0);
      float sway = max(position.y, 0.0) * ${amount.toFixed(4)};
      transformed.x += sin(uTime * 1.7 + wp.x * 0.35 + wp.z * 0.21) * sway;
      transformed.z += cos(uTime * 1.3 + wp.z * 0.31) * sway * 0.6;`)
  }
  return material
}

// Paint a geometry with one vertex colour so several parts can be merged.
function tint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count
  const data = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { const k = 0.86 + rand() * 0.28; data.set([c.r * k, c.g * k, c.b * k], i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3))
  g.deleteAttribute('uv')
  return g
}

export const sightTarget = {value:new THREE.Vector3()}
function scatter(scene, geo, material, places, cast = true) {
  const m = new THREE.InstancedMesh(geo, material, places.length), d = new THREE.Object3D()
  places.forEach((p, i) => {
    d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.ry, 0); d.scale.setScalar(p.s); d.updateMatrix()
    m.setMatrixAt(i, d.matrix)
  })
  m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false
  scene.add(m); return m
}

function palmGeometry() {
  const parts = [], lean = t => t * t * 1.3, H = 7
  for (let i = 0; i < 9; i++) {
    const t = i / 9, seg = new THREE.CylinderGeometry(0.17 - t * 0.06, 0.21 - t * 0.06, H / 9 + 0.05, 7)
    seg.translate(lean(t), t * H + H / 18, 0); parts.push(tint(seg, i % 2 ? 0x8a6d49 : 0x75593b))
  }
  for (let f = 0; f < 9; f++) {
    const a = f / 9 * Math.PI * 2, len = 3.3 + (f % 3) * 0.3, lift = (f % 2) * 0.35
    const frond = new THREE.PlaneGeometry(len, 1.25, 10, 2), p = frond.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + len / 2) / len, side = p.getY(i) / 0.625
      const jag = side ? 0.55 + 0.45 * (Math.round(u * 10) % 2) : 1
      const w = side * Math.sin(Math.PI * Math.min(0.94, u * 0.9 + 0.07)) * 0.62 * jag
      p.setXYZ(i, u * len, (lift + 1.1) * u - 2.3 * u * u - Math.abs(w) * 0.35, w)
    }
    frond.computeVertexNormals(); frond.rotateY(a); frond.translate(lean(1), H, 0)
    parts.push(tint(frond, f % 2 ? 0x4f8a34 : 0x3d7a2e))
  }
  for (let i = 0; i < 5; i++) {
    const nut = new THREE.SphereGeometry(0.2, 7, 5)
    nut.translate(lean(1) + Math.cos(i * 1.3) * 0.25, H - 0.22, Math.sin(i * 1.3) * 0.25)
    parts.push(tint(nut, 0xa68a2c))
  }
  return mergeGeometries(parts)
}

function treeGeometry() {
  const parts = []
  const trunk = new THREE.CylinderGeometry(0.22, 0.42, 3.2, 8); trunk.translate(0, 1.6, 0); parts.push(tint(trunk, 0x5d4430))
  for (let i = 0; i < 4; i++) {
    const limb = new THREE.CylinderGeometry(0.08, 0.15, 1.8, 6); limb.rotateZ(0.8); limb.rotateY(i * 1.7); limb.translate(Math.cos(i * 1.7) * 0.55, 3, -Math.sin(i * 1.7) * 0.55)
    parts.push(tint(limb, 0x5d4430))
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = i ? 1.5 : 0, clump = new THREE.IcosahedronGeometry(1.15 + rand() * 0.45, 1), p = clump.attributes.position
    for (let k = 0; k < p.count; k++) {
      const n = 0.82 + hash(p.getX(k) * 9 + p.getY(k) * 5, p.getZ(k) * 7) * 0.36
      p.setXYZ(k, p.getX(k) * n, p.getY(k) * n * 0.75, p.getZ(k) * n)
    }
    clump.computeVertexNormals()
    clump.translate(Math.cos(a) * r, 3.7 + (i % 3) * 0.55 + (i ? 0 : 0.9), Math.sin(a) * r)
    parts.push(tint(clump, [0x2f6b2f, 0x3f7d34, 0x528a36][i % 3]))
  }
  return mergeGeometries(parts)
}

function grassGeometry() {
  const parts = []
  for (let i = 0; i < 7; i++) {
    const h = 0.28 + rand() * 0.38, blade = new THREE.PlaneGeometry(0.07, h, 1, 2), p = blade.attributes.position
    for (let k = 0; k < p.count; k++) {
      const u = p.getY(k) / h + 0.5
      p.setXYZ(k, p.getX(k) * (1.4 - u * 1.25), u * h, u * u * 0.14)
    }
    blade.rotateY(rand() * 6.3); blade.translate(rand() * 0.5 - 0.25, 0, rand() * 0.5 - 0.25)
    const front = blade.toNonIndexed(), back = front.clone(), bp = back.attributes.position
    for (let k = 0; k < bp.count; k += 3) for (const c of ['X', 'Y', 'Z']) { const v = bp['get' + c](k + 1); bp['set' + c](k + 1, bp['get' + c](k + 2)); bp['set' + c](k + 2, v) }
    const g = mergeGeometries([front, back]), n = g.attributes.position.count, col = new Float32Array(n * 3)
    for (let k = 0; k < n; k++) {
      const c = new THREE.Color(0x4f8230).lerp(new THREE.Color(0xb4cc5e), g.attributes.position.getY(k) / h)
      col.set([c.r, c.g, c.b], k * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv')
    g.computeVertexNormals()
    const nm = g.attributes.normal
    for (let k = 0; k < n; k++) nm.setXYZ(k, 0, 1, 0)
    parts.push(g)
  }
  return mergeGeometries(parts)
}

function canvasTexture(size, paint, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = size
  paint(c.getContext('2d'), size)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
const speckle = (base, dots, n, size) => (g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s)
  for (let i = 0; i < n; i++) {
    g.fillStyle = dots[i % dots.length]
    g.beginPath(); g.ellipse(rand() * s, rand() * s, rand() * size + 0.5, rand() * size * 0.5 + 0.5, rand() * 6, 0, 7); g.fill()
  }
}

function terrain(scene) {
  const g = new THREE.PlaneGeometry(440, 440, 460, 460)
  g.rotateX(-Math.PI / 2)
  const p = g.attributes.position, col = new Float32Array(p.count * 3)
  const grass = new THREE.Color(0x5f8f3a), dry = new THREE.Color(0x94a04a), dirt = new THREE.Color(0xb98a58), sand = new THREE.Color(0xcdb483), bed = new THREE.Color(0x4a5a48), rock = new THREE.Color(0x8d8373), c = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), rv = Math.abs(x - RIVER_X)
    const h = rv < 6.5 && crossing(z) ? -1.4 : (Math.abs(x) < 5 && z < -34 && z > -58 ? 0 : height(x, z))
    p.setY(i, h)
    c.copy(grass).lerp(dry, smooth(0.4, 0.75, noise(x * 0.11, z * 0.11)))
    c.lerp(dirt, smooth(2.6, 1.0, pathDistance(x, z) + (noise(x * 0.9, z * 0.9) - 0.5) * 1.4))
    c.lerp(sand, smooth(7.5, 5.5, rv)); c.lerp(bed, smooth(5, 3.5, rv)); c.lerp(rock, smooth(2.5, 5.5, h))
    c.lerp(sand,1-smooth(10,22,coast(x,z)))
    c.multiplyScalar(0.88 + noise(x * 0.45, z * 0.45) * 0.24)
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.computeVertexNormals()
  const grain = canvasTexture(512, speckle('#d8d8d8', ['#b9b9b9', '#ffffff', '#c6c6c6', '#eeeeee'], 14000, 4), 45)
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: grain, roughness: 1 }))
  m.receiveShadow = true; scene.add(m)
}

function river(scene) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uDay: { value: 0 } }])
  uniforms.uTime = wind
  const m = new THREE.Mesh(new THREE.PlaneGeometry(11, 380, 12, 330).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms, fog: true, transparent: true,
    vertexShader: `uniform float uTime; varying vec3 vP; varying vec3 vW;
      #include <fog_pars_vertex>
      void main(){ vec3 p = position;
        p.y += sin(p.z*.9+uTime*1.8)*.05 + sin(p.x*1.7+p.z*.4+uTime*1.1)*.04;
        vP = p; vW = (modelMatrix*vec4(p,1.)).xyz; vec4 mvPosition = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uTime; uniform float uDay; varying vec3 vP; varying vec3 vW;
      #include <fog_pars_fragment>
      void main(){
        float a = sin(vP.z*2.3+uTime*2.2+sin(vP.x*1.9)*2.), b = sin(vP.x*3.1-vP.z*1.3+uTime*1.4);
        vec3 n = normalize(vec3(b*.18, 1., a*.18));
        vec3 view = normalize(cameraPosition - vW);
        float fres = pow(1.-max(dot(view,n),0.), 3.);
        vec3 col = mix(mix(vec3(.01,.05,.09), vec3(.03,.22,.24), uDay), mix(vec3(.1,.18,.3), vec3(.6,.82,.9), uDay), fres);
        col += pow(max(a*b,0.), 10.)*mix(vec3(.25,.35,.55), vec3(.8,.9,.8), uDay);
        col += smoothstep(3.7, 4.8, abs(vP.x))*(.5+.5*a)*mix(.08,.35,uDay);
        gl_FragColor = vec4(col, .9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  }))
  m.position.set(RIVER_X, -0.45, 0); scene.add(m)
  return uniforms
}

function sky(scene) {
  const uniforms = { uDay: { value: 0 }, uTime: wind, uSun: { value: new THREE.Vector3(-0.4, 0.5, -0.75).normalize() } }
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uDay; uniform float uTime; uniform vec3 uSun; varying vec3 vDir;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(vec3(i,0.)),h(vec3(i+vec2(1,0),0.)),f.x), mix(h(vec3(i+vec2(0,1),0.)),h(vec3(i+1.,0.)),f.x), f.y); }
      void main(){
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.);
        vec3 night = mix(vec3(.035,.07,.14), vec3(.004,.008,.03), pow(y,.5));
        vec3 day = mix(vec3(.95,.66,.42), vec3(.16,.4,.75), pow(y,.45));
        vec3 col = mix(night, day, uDay);
        float s = max(dot(d,uSun),0.);
        col += mix(vec3(.75,.82,1.)*(smoothstep(.9992,.9996,s)*1.6+pow(s,90.)*.18), vec3(1.,.72,.36)*(smoothstep(.9988,.9995,s)*4.+pow(s,18.)*.5), uDay);
        vec3 cell = floor(d*220.);
        col += step(.9965, h(cell))*(.4+.6*sin(uTime*2.+h(cell+1.)*30.))*(1.-uDay)*smoothstep(.02,.2,d.y);
        vec2 uv = d.xz/(y+.18)*1.6 + vec2(uTime*.008, 0.);
        float cl = smoothstep(.5,.85, n(uv)*.6+n(uv*2.7)*.3+n(uv*7.)*.1) * smoothstep(0.,.15,d.y);
        col = mix(col, mix(vec3(.05,.08,.15), vec3(1.,.93,.86), uDay), cl*.6);
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  m.renderOrder = -1; scene.add(m)
  return { mesh: m, uniforms }
}

const thatch = () => canvasTexture(256, (g, s) => {
  g.fillStyle = '#8a6a36'; g.fillRect(0, 0, s, s)
  for (let i = 0; i < 2600; i++) {
    const x = rand() * s, y = rand() * s
    g.strokeStyle = ['#b08c4a', '#6b4f26', '#c7a45c', '#57401f'][i % 4]; g.lineWidth = 1 + rand() * 1.5
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand() * 4 - 2, y + 14 + rand() * 18); g.stroke()
  }
  for (let y = 0; y < s; y += 64) { g.fillStyle = 'rgba(30,18,6,.45)'; g.fillRect(0, y + 56, s, 8) }
}, 1)

let thatchMat, plaster, wood, stone
function materials() {
  thatchMat = mat(0xffffff, { map: thatch(), side: THREE.DoubleSide })
  plaster = mat(0xffffff, { map: canvasTexture(256, speckle('#c79a68', ['#bf9262', '#cfa272', '#c19464'], 2500, 6), 1) })
  wood = mat(0x5a3b22)
  stone = mat(0xffffff, { map: canvasTexture(256, speckle('#9d9486', ['#857d70', '#b5ad9f', '#6f685d'], 2000, 7), 2) })
}

// A hipped thatch roof: square pyramid stretched to the footprint.
function hipRoof(parent, w, d, h, y) {
  const g = new THREE.CylinderGeometry(0.12, Math.SQRT1_2, 1, 4, 4, true)
  g.rotateY(Math.PI / 4)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 3)
  const r = add(parent, g.toNonIndexed(), thatchMat, 0, y + h / 2, 0)
  r.geometry.computeVertexNormals(); r.scale.set(w, h, d)
  add(parent, new THREE.BoxGeometry(w * 0.19, 0.22, d * 0.19), wood, 0, y + h + 0.05, 0)
  return r
}

function hut(scene, x, z, ry) {
  const g = new THREE.Group(); g.position.set(x, height(x, z), z); g.rotation.y = ry; scene.add(g)
  add(g, new THREE.BoxGeometry(6.4, 0.5, 5.8), stone, 0, 0.2, 0)
  add(g, new THREE.BoxGeometry(5.2, 2.6, 4.2), plaster, 0, 1.75, -0.3)
  add(g, new THREE.BoxGeometry(5.3, 0.45, 4.3), mat(0x8c3b26), 0, 0.68, -0.3)
  add(g, new THREE.BoxGeometry(1.25, 2, 0.12), wood, 0.2, 1.45, 1.83)
  for (const dx of [-1.6, 1.8]) {
    add(g, new THREE.BoxGeometry(1, 0.85, 0.1), mat(0x1c120a), dx, 1.9, 1.82)
    for (let i = -1; i <= 1; i++) add(g, new THREE.BoxGeometry(0.07, 0.85, 0.14), wood, dx + i * 0.25, 1.9, 1.85)
  }
  for (const dx of [-2.9, -1, 1.4, 2.9]) add(g, new THREE.CylinderGeometry(0.09, 0.12, 2.6, 8), wood, dx, 1.7, 2.6)
  hipRoof(g, 7.6, 7, 2.6, 2.95)
  const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry))
  const w = 3.1 * c + 2.8 * s, d = 2.8 * c + 3.1 * s
  boxes.push({ x1: x - w, x2: x + w, z1: z - d, z2: z + d })
}

// The house Seya's sibling claims as home: enterable, with a door at +z.
function mainHouse(scene) {
  const g = new THREE.Group(); scene.add(g)
  const floor = add(g, new THREE.BoxGeometry(11, 0.12, 11), mat(0xffffff, { map: canvasTexture(256, speckle('#8a5b3a', ['#7a4d30', '#9b6a45', '#6b4128'], 2200, 5), 2) }), 0, 0.02, 0)
  floor.castShadow = false
  const walls = []
  const wall = (x, z, w, d) => {
    const m = add(g, new THREE.BoxGeometry(w, 3.3, d), plaster, x, 1.65, z)
    add(m, new THREE.BoxGeometry(w + 0.04, 0.5, d + 0.04), mat(0x8c3b26), 0, -1.35, 0)
    add(m, new THREE.BoxGeometry(w + 0.1, 0.18, d + 0.1), wood, 0, 1.65, 0)
    boxes.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2 })
    walls.push(m)
  }
  wall(-5.4, 0, 0.3, 11.1); wall(5.4, 0, 0.3, 11.1); wall(0, -5.4, 11.1, 0.3); wall(-3.3, 5.4, 4.5, 0.3); wall(3.3, 5.4, 4.5, 0.3)
  for (const [x, z] of [[-5.4, -5.4], [5.4, -5.4], [-5.4, 5.4], [5.4, 5.4], [-1.05, 5.4], [1.05, 5.4]]) add(g, new THREE.CylinderGeometry(0.17, 0.2, 3.5, 8), wood, x, 1.75, z)
  add(g, new THREE.BoxGeometry(2.1, 0.45, 0.3), plaster, 0, 3.1, 5.4)   // wall above the door
  const roof = new THREE.Group(); g.add(roof); hipRoof(roof, 14.5, 14.5, 4.6, 3.3)
  const door = new THREE.Group(); door.position.set(-0.95, 0, 5.4); g.add(door)
  add(door, new THREE.BoxGeometry(1.9, 2.9, 0.16), wood, 0.95, 1.45, 0)
  for (const y of [0.6, 1.5, 2.4]) add(door, new THREE.BoxGeometry(1.9, 0.14, 0.22), mat(0x35220f), 0.95, y, 0)
  const doorBox = { x1: -1.05, x2: 1.05, z1: 5.25, z2: 5.55, off: true }
  boxes.push(doorBox)
  return { walls, roof, door, doorBox }
}

export function buildWorld(scene) {
  materials()
  terrain(scene)
  const water = river(scene), heaven = sky(scene)
  const ocean=add(scene,new THREE.PlaneGeometry(850,850).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    uniforms:{clock:wind,day:water.uDay},
    vertexShader:`varying vec3 W;void main(){ W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
    fragmentShader:`varying vec3 W;uniform float clock,day;
    void main(){
      vec2 p=W.xz;float a=atan(p.y,p.x);
      float d=155.*(1.+.07*sin(5.*a)+.038*cos(9.*a)-length(p/vec2(max(20.,137.+p.y*.14),181.)));
      float ripple=sin(p.x*2.+sin(p.y*3.+clock)+clock)*cos(p.y*4.-clock);
      float foam=smoothstep(.55,1.,sin(d*2.1+clock*1.7+ripple*.65))*smoothstep(-5.,6.,d);
      vec3 sea=mix(vec3(.008,.09,.17),vec3(.035,.59,.54),smoothstep(-32.,6.,d));
      sea+=foam*.68+pow(max(0.,ripple),9.)*.32;
      vec3 horizon=mix(vec3(.018,.035,.073),vec3(.56,.77,.85),day);
      gl_FragColor=vec4(mix(sea*(.12+.88*day),horizon,smoothstep(35.,155.,distance(cameraPosition,W))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }),0,-.47,0)
  ocean.castShadow=ocean.receiveShadow=false
  for(const z of [-105,86]){
    for(let j=-12;j<=12;j++)add(scene,new THREE.BoxGeometry(.54,.24,3.9),mat(0x90623b),32+j*.55,.43,z)
  }
  const house = mainHouse(scene)
  hut(scene, -14, -2, Math.PI / 2); hut(scene, 15, -3, -Math.PI / 2); hut(scene, -15, -20, 0.5); hut(scene, 15, -22, -0.4)

  // Palms, broadleaf trees, rocks and grass.
  const palms = [], trees = [], rocks = [], tufts = [], flowers = []
  const clearOfStory = (x, z) =>
    pathDistance(x, z) > 3 && Math.abs(x - RIVER_X) > 7 && !(Math.abs(x) < 20 && z > -28 && z < 18) && !(Math.abs(x) < 14 && z < -30) &&
    [[-24, 15], [22, 11], [42, -20], [-23, -27], [28, -20], [-13, -22], [9, 14]].every(([a, b]) => Math.hypot(x - a, z - b) > 7)
  const place = (list, x, z, s, r) => {
    const ry=rand()*6.3
    if((r||list===rocks)&&[[0,80],[-88,121],[13,184],[-54,44],[-105,25],[-60,-100],[-17,-150],[98,-108],[60,40],[110,103],[133,0]].some(([a,b])=>Math.hypot(a-x,b-z)<5))return
    const grove=Math.abs(x)<10.5 && z>10 && z<26
    if(grove && r && Math.abs(x)>3.8) x=Math.sign(x)*(10.7+Math.abs(x)*.2)
    if(grove && !r && Math.abs(x)>3) {
      if(list===rocks) return
      s*=.36
    }
    list.push({x,y:height(x,z)-.1,z,s,ry})
    if(r) circles.push({x,z,r:r*s,tree:true})
  }
  for (let i = 0; i < 620; i++) {
    const x = (rand() - 0.5) * 150, z = (rand() - 0.5) * 150
    if (!clearOfStory(x, z)) continue
    rand() < 0.45 ? place(palms, x, z, 0.75 + rand() * 0.5, 0.28) : place(trees, x, z, 0.75 + rand() * 0.7, 0.45)
  }
  for (let i = 0; i < 14; i++) for (const side of [-1, 1]) {   // trees crowding the opening road
    const z = 9 + i * 3 + rand() * 2, x = side * (4.6 + rand() * 4)
    i % 3 === 0 ? place(palms, x, z, 0.9 + rand() * 0.35, 0.28) : place(trees, x, z, 0.85 + rand() * 0.5, 0.45)
  }
  for (let i = 0; i < 260; i++) {
    const x = (rand() - 0.5) * 140, z = (rand() - 0.5) * 140
    if (pathDistance(x, z) > 1.5 && Math.abs(x - RIVER_X) > 4) place(rocks, x, z, 0.15 + rand() ** 3 * 0.9)
  }
  for (let i = 0; i < 9000; i++) {
    const x = (rand() - 0.5) * 120, z = (rand() - 0.5) * 120
    if (pathDistance(x, z) < 1.7 || Math.abs(x - RIVER_X) < 5.2 || Math.abs(x) < 6.2 && Math.abs(z) < 6.2 || Math.abs(x) < 6 && z < -34) continue
    place(tufts, x, z, 0.6 + rand() * 0.8)
    if (i % 11 === 0) place(flowers, x + 0.3, z, 0.7 + rand() * 0.6)
  }
  // Bunded rice paddies on the village plain, with narrow banks between plots.
  const shoots=new THREE.ConeGeometry(.038,.42,4),rice=[]
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
    const x=-31+j*6,z=17+k*6
    add(scene,new THREE.BoxGeometry(5.82,.11,5.82),mat(0x725e32),x,.02,z)
    add(scene,new THREE.BoxGeometry(5.48,.09,5.48),mat(0x579594,{roughness:.24}),x,.05,z)
    for(let i=0;i<14;i++)for(let n=0;n<14;n++)rice.push({x:x-2.45+i*.37,y:.22,z:z-2.45+n*.37,s:.7+hash(i,n)*.6,ry:n})
  }
  scatter(scene,shoots,windy(mat(0xb0ca42),.13),rice,false)
  // White dagoba above the western coast.
  const ivory=mat(0xfff2c9),brass=mat(0xd3a044,{metalness:.5})
  const hilltop=new THREE.Group()
  hilltop.position.set(-55,height(-55,-97),-97);scene.add(hilltop)
  for(let i=0;i<4;i++)add(hilltop,new THREE.CylinderGeometry(5-i*.42,5.3-i*.42,.75,48),ivory,0,i*.5,0)
  add(hilltop,new THREE.SphereGeometry(3.52,40,24,0,Math.PI*2,0,Math.PI/2),ivory,0,1.8,0)
  add(hilltop,new THREE.BoxGeometry(1.7,1.35,1.7),ivory,0,5.5,0)
  for(let i=0;i<10;i++)add(hilltop,new THREE.CylinderGeometry(.76-i*.075,.86-i*.075,.34,24),brass,0,6.25+i*.32,0)
  circles.push({x:-55,z:-97,r:4.9})
  // Outer rainforest, coastal palm belts and granite outcrops.
  for(let i=0;i<3900;i++){
    const x=rand()*334-167,z=rand()*404-202,d=coast(x,z)
    if(d<10||Math.hypot(x,z)<68||Math.abs(x-32)<8||crossing(z)||Math.abs(x%20)<2||Math.abs(z%20)<2)continue
    if(i%4===0)place(rocks,x,z,.45+rand()*1.6)
    else if(i%3===0||d<26)place(d<30?palms:trees,x,z,.72+rand()*.77,d<30?.26:.41)
    for(let j=0;j<5;j++)place(tufts,x+rand()*4,z+rand()*4,.6+rand())
  }
  const leafy = windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.012)
  // Clip only fragments between the lens and the subject. Keep distant trees and shadows.
  const windShader=leafy.onBeforeCompile
  leafy.onBeforeCompile=shader=>{
    windShader(shader)
    shader.uniforms.sightTarget=sightTarget
    shader.fragmentShader='uniform vec3 sightTarget;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
      vec3 focus = -(viewMatrix*vec4(sightTarget,1.)).xyz;
      float u = dot(vViewPosition,focus)/max(dot(focus,focus),.001);
      float radius = length(vViewPosition-u*focus);
      if(u<1.04){
        float edge = smoothstep(.82,1.35,radius/max(.9,u*length(focus)*.48));
        float noise = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        if(edge<=noise || length(vViewPosition)<1.1) discard;
      }`)
  }
  scatter(scene, palmGeometry(), leafy, palms)
  scatter(scene, treeGeometry(), leafy, trees)
  scatter(scene, grassGeometry(), windy(new THREE.MeshStandardMaterial({ vertexColors: true }), 0.22), tufts, false)
  const flowerGeo = new THREE.IcosahedronGeometry(0.07); flowerGeo.translate(0, 0.38, 0)
  scatter(scene, flowerGeo, mat(0xffc94d, { emissive: 0x3a2400 }), flowers, false)
  const rockGeo = new THREE.DodecahedronGeometry(1, 0); rockGeo.scale(1, 0.65, 0.85)
  scatter(scene, rockGeo, stone, rocks)

  // Wooden bridge.
  for (let x = RIVER_X - 6.5; x <= RIVER_X + 6.5; x += 0.62) add(scene, new THREE.BoxGeometry(0.55, 0.14, 3.7), wood, x, 0.48, -20)
  for (const z of [-21.8, -18.2]) {
    add(scene, new THREE.BoxGeometry(13.2, 0.13, 0.13), wood, RIVER_X, 1.6, z)
    for (let x = RIVER_X - 6.4; x <= RIVER_X + 6.5; x += 3.2) add(scene, new THREE.CylinderGeometry(0.11, 0.13, 3, 7), wood, x, 0.2, z)
  }

  // Sigiriya-like great rock with stone stairs.
  for (let i = 0; i < 10; i++) {
    const z0 = -35 - i * 0.5, h = stairHeight(z0 - 0.5)
    add(scene, new THREE.BoxGeometry(10, Math.max(0.1, h + 0.5), 0.52), stone, 0, (h - 0.5) / 2, z0 - 0.25)
  }
  add(scene, new THREE.BoxGeometry(10, SUMMIT + 1, 10), stone, 0, (SUMMIT - 1) / 2, -53)
  for (let i = 0; i < 90; i++) {
    const side = i % 2 ? 1 : -1, back = i > 66
    const x = back ? (rand() - 0.5) * 30 : side * (8 + rand() * 6), z = back ? -59 - rand() * 6 : -36 - rand() * 22
    const m = add(scene, new THREE.DodecahedronGeometry(1, 1), stone, x, rand() * 4, z)
    m.scale.set(2.5 + rand() * 2.5, 3 + rand() * (back ? 11 : 6) * smooth(-34, -48, z), 2.5 + rand() * 2); m.rotation.set(rand() * 0.3, rand() * 6, rand() * 0.3)
  }
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = -35.5 - i * 3.4
    add(scene, new THREE.CylinderGeometry(0.22, 0.3, 2.2, 8), stone, side * 4.9, height(0, z) + 1, z)
    add(scene, new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffa845 }), side * 4.9, height(0, z) + 2.3, z)
  }

  // Low offshore islets leave the southern horizon open.
  
  const hill = new THREE.ConeGeometry(1, 1, 9, 4), hp = hill.attributes.position
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) < 0.45) { const k = 0.75 + hash(Math.round(hp.getX(i) * 50), Math.round(hp.getZ(i) * 50) + Math.round(hp.getY(i) * 9)) * 0.5; hp.setX(i, hp.getX(i) * k); hp.setZ(i, hp.getZ(i) * k) }
  hill.computeVertexNormals()
  for (let i = 0; i < 10; i++) {
    const a = Math.PI+i / 10 * Math.PI + rand() * 0.2, r = 238 + rand() * 22, h = 20 + rand() * 24
    const m = add(scene, hill, mat(i % 2 ? 0x45684e : 0x587862, { flatShading: true }), Math.cos(a) * r, h / 2 - 3, Math.sin(a) * r)
    m.scale.set(22 + rand() * 14, h, 22 + rand() * 14); m.castShadow = false
  }

  // Fireflies.
  const fly = [], ph = []
  for (let i = 0; i < 260; i++) { const x = (rand() - 0.5) * 80, z = (rand() - 0.5) * 90; fly.push(x, height(x, z) + 0.4 + rand() * 2.4, z); ph.push(rand() * 6.3) }
  const fg = new THREE.BufferGeometry()
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fly, 3)); fg.setAttribute('phase', new THREE.Float32BufferAttribute(ph, 1))
  const fireflies = new THREE.Points(fg, new THREE.ShaderMaterial({
    uniforms: { uTime: wind }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime; attribute float phase; varying float vA;
      void main(){ vec3 p = position + vec3(sin(uTime*.6+phase), sin(uTime+phase*2.)*.35, cos(uTime*.5+phase));
        vec4 mv = modelViewMatrix*vec4(p,1.); vA = .3+.7*pow(.5+.5*sin(uTime*2.+phase*5.),2.);
        gl_PointSize = 90./-mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1.6,1.3,.45, smoothstep(.5,.05,d)*vA); }`
  }))
  scene.add(fireflies)

  return { house, water, heaven, fireflies, wind, stone, wood, plaster, hipRoof }
}
