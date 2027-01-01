// Packs the game so that double-clicking yaksha-dupata.html works (no server needed).
// Run after changing anything in src/:  node build.js
const fs = require('fs')

const HERO_CLIPS = ['Idle','Walking_A','Running_A','Running_B','Dodge_Forward','1H_Melee_Attack_Slice_Horizontal','1H_Melee_Attack_Slice_Diagonal','1H_Melee_Attack_Chop','2H_Melee_Attack_Spin','Block','Blocking','Block_Hit','Hit_A','Death_A','Interact','PickUp','Lie_Down','Lie_Idle','Lie_StandUp','Sit_Floor_Idle','Cheer','Spellcasting','Spellcast_Raise']
const SKELETON_CLIPS = ['Idle','Idle_Combat','Walking_D_Skeletons','Running_A','1H_Melee_Attack_Chop','1H_Melee_Attack_Slice_Diagonal','Spellcast_Shoot','Hit_A','Death_C_Skeletons','Spawn_Ground_Skeletons','Taunt']

// Drop unused animations from a .glb so the download stays small.
function slim(file, keep) {
  const buf = fs.readFileSync(file)
  const jsonLen = buf.readUInt32LE(12)
  const json = JSON.parse(buf.slice(20, 20 + jsonLen))
  const bin = buf.slice(28 + jsonLen)
  json.animations = (json.animations || []).filter(a => keep.includes(a.name))
  if (!json.animations.length) delete json.animations
  const used = new Set()
  for (const m of json.meshes || []) for (const p of m.primitives) {
    Object.values(p.attributes).forEach(i => used.add(i))
    if (p.indices != null) used.add(p.indices)
  }
  for (const s of json.skins || []) if (s.inverseBindMatrices != null) used.add(s.inverseBindMatrices)
  for (const a of json.animations || []) for (const s of a.samplers) { used.add(s.input); used.add(s.output) }
  const accessorMap = new Map(), viewMap = new Map(), accessors = [], views = [], chunks = []
  let size = 0
  const view = i => {
    if (!viewMap.has(i)) {
      const v = json.bufferViews[i], start = v.byteOffset || 0
      const data = bin.slice(start, start + v.byteLength), pad = (4 - data.length % 4) % 4
      viewMap.set(i, views.length); views.push({ ...v, byteOffset: size })
      chunks.push(data, Buffer.alloc(pad)); size += data.length + pad
    }
    return viewMap.get(i)
  }
  for (const i of [...used].sort((a, b) => a - b)) {
    accessorMap.set(i, accessors.length)
    const a = { ...json.accessors[i] }; a.bufferView = view(a.bufferView); accessors.push(a)
  }
  for (const m of json.meshes || []) for (const p of m.primitives) {
    for (const k in p.attributes) p.attributes[k] = accessorMap.get(p.attributes[k])
    if (p.indices != null) p.indices = accessorMap.get(p.indices)
  }
  for (const s of json.skins || []) if (s.inverseBindMatrices != null) s.inverseBindMatrices = accessorMap.get(s.inverseBindMatrices)
  for (const a of json.animations || []) for (const s of a.samplers) { s.input = accessorMap.get(s.input); s.output = accessorMap.get(s.output) }
  for (const img of json.images || []) if (img.bufferView != null) img.bufferView = view(img.bufferView)
  json.accessors = accessors; json.bufferViews = views; json.buffers = [{ byteLength: size }]
  let text = Buffer.from(JSON.stringify(json))
  text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)])
  const head = Buffer.alloc(20), binHead = Buffer.alloc(8)
  head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + text.length + size, 8)
  head.writeUInt32LE(text.length, 12); head.write('JSON', 16)
  binHead.writeUInt32LE(size, 0); binHead.write('BIN\0', 4)
  return Buffer.concat([head, text, binHead, ...chunks])
}

const out = {}
for (const f of fs.readdirSync('assets/models')) {
  const name = f.replace('.glb', '')
  const keep = name === 'Rogue_Hooded' ? HERO_CLIPS : name === 'Skeleton_Warrior' ? SKELETON_CLIPS : []
  out[name] = slim('assets/models/' + f, keep).toString('base64')
}
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/assets.js', 'window.ASSETS=' + JSON.stringify(out))
require('esbuild').buildSync({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', outfile: 'dist/game.js' })
console.log('Built. assets', (fs.statSync('dist/assets.js').size / 1e6).toFixed(1) + ' MB')
