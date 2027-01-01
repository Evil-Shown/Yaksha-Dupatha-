import {island} from './island.js'
import {coast} from './world.js'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { sightTarget, buildWorld, height, blocked, add, mat, circles, boxes } from './world.js'
import { loadModels, Actor, prop, makeTorch, SCALE } from './actors.js'
import { missions, CHAPTERS } from './story.js'
import { initAudio, mix, toggleEffects, soundOn, sfx, tone } from './audio.js'

const $ = id => document.getElementById(id)
const V = THREE.Vector3
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
$('view').append(renderer.domElement)

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
composer.addPass(new RenderPass(scene, camera))
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.5, 0.92)
composer.addPass(bloom)
composer.addPass(new OutputPass())
function resize() {
  const ratio = Math.min(devicePixelRatio, 1.5)
  renderer.setPixelRatio(ratio); composer.setPixelRatio(ratio)
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
}
addEventListener('resize', resize); resize()

scene.fog = new THREE.FogExp2(0x101c30, 0.03)
const hemi = new THREE.HemisphereLight(0x8fa8d8, 0x2a2418, 1), sun = new THREE.DirectionalLight(0xffffff, 1)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 })
sun.shadow.normalBias = 0.04
const torchLight = new THREE.PointLight(0xff9238, 0, 20, 1.6)
const hearthLight = new THREE.PointLight(0xff8a2a, 0, 14, 1.5)
hearthLight.position.set(0, 1.4, -3.4)
scene.add(hemi, sun, sun.target, torchLight, hearthLight)

let world, hero, torch, props = [], cast = {}, foes = [], orbs = [], sparks = []
let wild,roam=false,nearby=null
const SAVE = 'yaksha5'
const JOURNAL='yaksha.island.v1'
function openChart(){
  menu('Island journal',wild.done.length+' / 12 discoveries. Choose a trail to follow its gold marker.',[
    ...wild.tasks.filter(q=>q.ready).map(q=>[q.name,()=>{wild.track(q);resume()}]),
    [roam?'Clear marker':'Track main story',()=>{wild.track(null);resume()}],
    ['Back',resume]
  ])
  const canvas=document.createElement('canvas')
  canvas.width=560;canvas.height=520
  canvas.style.cssText='width:min(88vw,47vh);height:auto'
  $('buttons').before(canvas);canvas.id='chart'
  const c=canvas.getContext('2d')
  c.translate(280,260);c.scale(1.22,1.22)
  c.fillStyle='#0a3140';c.fillRect(-230,-220,460,440)
  for(let x=-176;x<176;x+=2)for(let z=-200;z<200;z+=2){
    const d=coast(x,z)
    if(d<0)continue
    c.fillStyle=d<12?'#ddc797':height(x,z)>10?'#786448':'#37644f'
    if(Math.abs(x-32)<5)c.fillStyle='#168394'
    c.fillRect(x,z,2.2,2.2)
  }
  c.fillStyle='#f1d89e';for(const z of [-105,-20,86])c.fillRect(25,z-1,14,3)
  function pin(x,z,color,label){
    c.fillStyle=color;c.beginPath();c.arc(x,z,4,0,7);c.fill()
    c.font='bold 11px system-ui';c.textAlign=x>65?'right':'left'
    const tx=x+(x>65?-7:7)
    c.strokeStyle='#071c25';c.lineWidth=3;c.strokeText(label,tx,z+4);c.fillText(label,tx,z+4)
  }
  pin(0,0,'#fff0c9','Village')
  for(const q of wild.tasks)if(q.ready)pin(q.x,q.z,'#74ffdf',q.label)
  if(!roam)pin(mission().x,mission().z,'#ffc547','Story')
  const p=hero.root.position;pin(p.x,p.z,'white','You')
  pin(-194,-182,'white','N')
}
function explore(){
  roam=true;initAudio()
  let data
  try{data=JSON.parse(localStorage.getItem(JOURNAL))}catch{}
  wild.load(data?.done)
  game.index=0;game.hp=game.stamina=100;game.dayMix=1
  hero.root.position.fromArray(data?.pos||[0,height(0,56),56])
  hero.root.rotation.y=Math.PI;yaw=0
  $('hud').hidden=false;setup(true);props[0].visible=false;resume()
  banner('Island exploration')
}

const readSave = () => { try { return JSON.parse(localStorage.getItem(SAVE)) } catch { return null } }

const game = {
  mode: 'loading', index: 0, choices: [], hp: 100, stamina: 100, hold: 0, wave: 0, waveDelay: 0,
  combo: 0, comboTimer: 0, roll: 0, rollDir: new V(), invincible: 0, hitQueue: [], freeze: 0, shake: 0,
  timer: 150, dayMix: 0, stepTimer: 0, dead: 0, sleeping: 0, fade: 0, ambushed: false,
}
const keys = {}
let yaw = 0, pitch = 0.3, zoom = 5.3, blocking = false, firstPerson = false, wasIndoor = false
const mission = () => missions[game.index]

// ───────────────────────── story props ─────────────────────────
function makeProp(m) {
  const g = new THREE.Group(); g.position.set(m.x, height(m.x, m.z), m.z); scene.add(g)
  const wood = world.wood, stone = world.stone
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb347).multiplyScalar(2) })
  if (m.type === 'tracks') {
    for(let i=0;i<9;i++){
      const x=(i%2 ? .13:-.13), z=1.7-i*.45
      add(g,new THREE.SphereGeometry(1,12,6),mat(0x402d21),x,.026,z).scale.set(.069,.023,.14)
    }
  } else if (m.type === 'rag' || m.type === 'bell') {
    for(const x of [-.7,.7])add(g,new THREE.CylinderGeometry(.056,.088,1.9,9),wood,x,.95,0)
    add(g,new THREE.BoxGeometry(1.75,.1,.13),wood,0,1.77,0)
    if(m.type==='rag'){
      const blue=mat(0x248ccf)
      for(let i=0;i<3;i++)add(g,new THREE.SphereGeometry(.093,12,8),blue,0,1.63-i*.29,0)
      add(g,new THREE.BoxGeometry(.12,1.12,.06),blue,0,1.21,0)
    }else{
      const brass=mat(0xc19348,{metalness:.46,roughness:.33})
      add(g,new THREE.CylinderGeometry(.12,.32,.44,24),brass,0,1.46,0)
      add(g,new THREE.SphereGeometry(.078,12,8),brass,0,1.21,0)
    }
  } else if(m.type==='camp'||m.type==='rice'){
    if(m.type==='camp'){
      add(g,new THREE.BoxGeometry(1.7,.05,1.1),wood,0,.05,0)
      for(const x of [-.45,.45]){
        add(g,new THREE.CylinderGeometry(.22,.11,.18,20),mat(0x975131),x,.16,0)
        add(g,new THREE.CylinderGeometry(.2,.2,.02,20),mat(0xf8e2b5),x,.25,0)
      }
    }
    const grain=mat(0xffdfa3),geo=new THREE.SphereGeometry(.033,6,4)
    for(let i=0;i<50;i++)add(g,geo,grain,Math.sin(i*91)*.33,.055,(m.type==='camp'?-1:3)-i*.08).scale.z=1.8
  } else if(m.type==='beacon'){
    add(g,new THREE.CylinderGeometry(.115,.19,1.15,10),wood,0,.575,0)
    add(g,new THREE.CylinderGeometry(.38,.17,.26,18),stone,0,1.2,0)
    const flame=makeTorch(); flame.position.y=.36;g.add(flame);g.beacon=flame
    const lamp=new THREE.PointLight(0xff9237,6,6);lamp.position.y=1.35;flame.add(lamp)
  } else if (m.type === 'toy') {
    const clay = mat(0xd9774a, { emissive: 0x401800 })
    add(g, new THREE.SphereGeometry(0.28, 12, 10), clay, 0, 0.42, 0).scale.set(1.25, 1, 0.9)
    add(g, new THREE.SphereGeometry(0.19, 12, 10), clay, 0.36, 0.56, 0)
    add(g, new THREE.TorusGeometry(0.16, 0.055, 8, 12, 2.2), clay, 0.5, 0.42, 0).rotation.z = 3.6
    for (const [x, z, h] of [[-0.18, 0.15, 0.26], [0.18, 0.15, 0.26], [-0.18, -0.15, 0.26], [0.18, -0.15, 0.09]]) add(g, new THREE.CylinderGeometry(0.07, 0.08, h, 8), clay, x, 0.34 - h / 2, z)
  } else if (m.type === 'wax') {
    const c = prop('candle_triple', 0.8); g.add(c)
    g.flame = new THREE.Group(); g.add(g.flame)
    for (const [x, y] of [[0, 0.78], [0.12, 0.64], [-0.12, 0.56]]) add(g.flame, new THREE.SphereGeometry(0.045, 8, 8), glowMat, x, y, 0).scale.y = 2.2
  } else if (m.type === 'fire') {
    for (let i = 0; i < 10; i++) add(g, new THREE.DodecahedronGeometry(0.24), stone, Math.cos(i * 0.628) * 0.75, 0.15, Math.sin(i * 0.628) * 0.75)
    for (let i = 0; i < 4; i++) { const log = add(g, new THREE.CylinderGeometry(0.09, 0.1, 1, 7), wood, 0, 0.2, 0); log.rotation.set(0, i * 0.8, 1.35) }
    g.flame = makeTorch().userData.flames; g.flame.position.set(0, 0.45, 0); g.flame.scale.setScalar(2); g.add(g.flame)
  } else if (m.type === 'sleep') {
    const bed = prop('bed_floor', 0.62); bed.position.set(-0.9, 0, 0); g.add(bed)
  } else if (m.type === 'shrine' || m.type === 'temple') {
    const big = m.type === 'temple' ? 1.7 : 0.55, s = new THREE.Group(); s.position.z = -2.4 * big; s.scale.setScalar(big); g.add(s)
    const white = mat(0xece5d2), gold = mat(0xd9a441, { metalness: 0.7, roughness: 0.3, emissive: 0x2a1c00 })
    ;[[2.3, 0.3], [2.0, 0.3], [1.75, 0.3]].forEach(([r, h], i) => add(s, new THREE.CylinderGeometry(r, r + 0.06, h, 32), i === 2 ? gold : white, 0, 0.15 + i * 0.3, 0))
    add(s, new THREE.SphereGeometry(1.55, 32, 18, 0, 6.3, 0, 1.57), white, 0, 0.9, 0)
    add(s, new THREE.BoxGeometry(0.8, 0.45, 0.8), white, 0, 2.55, 0)
    add(s, new THREE.ConeGeometry(0.38, 1.7, 20), gold, 0, 3.6, 0)
    add(s, new THREE.SphereGeometry(0.13, 10, 8), glowMat, 0, 4.55, 0)
    if (m.type === 'temple') circles.push(g.solid = { x: m.x, z: m.z - 2.4 * big, r: 2.3 * big })
  } else if (m.type === 'well') {
    add(g, new THREE.CylinderGeometry(1, 1.05, 0.9, 18, 1, true), mat(0x8d8578, { side: THREE.DoubleSide }), 0, 0.45, -1.3)
    add(g, new THREE.CircleGeometry(0.96, 18).rotateX(-Math.PI / 2), mat(0x153845, { roughness: 0.1, metalness: 0.4 }), 0, 0.5, -1.3)
    for (const x of [-0.95, 0.95]) add(g, new THREE.BoxGeometry(0.14, 2.3, 0.14), wood, x, 1.15, -1.3)
    add(g, new THREE.BoxGeometry(2.2, 0.14, 0.14), wood, 0, 2.3, -1.3)
    circles.push({ x: m.x, z: m.z - 1.3, r: 1.1 })
  } else if (m.type === 'farm') {
    add(g, new THREE.BoxGeometry(6, 0.08, 4.4), mat(0x4a3320), 0, 0.05, 0)
    g.flame = new THREE.Group(); g.add(g.flame)
    const blade = new THREE.ConeGeometry(0.09, 0.6, 5), green = mat(0x9fd04a)
    for (let x = -2.6; x <= 2.6; x += 0.45) for (let z = -1.8; z <= 1.8; z += 0.45) add(g.flame, blade, green, x, 0.38, z).castShadow = false
  } else if (m.type === 'fruit') {
    add(g, new THREE.IcosahedronGeometry(0.75, 1), mat(0x3f7d34), 0, 0.55, 0)
    for (let i = 0; i < 14; i++) add(g, new THREE.SphereGeometry(0.11, 8, 6), mat(0xe8481f, { emissive: 0x3a0800 }), Math.cos(i * 2.4) * 0.68, 0.4 + (i % 4) * 0.2, Math.sin(i * 2.4) * 0.68)
  } else if (m.type === 'wood') {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) add(g, new THREE.CylinderGeometry(0.14, 0.14, 1.3, 8), wood, (i - (3 - row) / 2) * 0.29, 0.14 + row * 0.25, 0).rotation.x = Math.PI / 2
  } else if (m.type === 'dust') {
    const leaf = new THREE.CircleGeometry(0.13, 5).rotateX(-Math.PI / 2)
    for (let i = 0; i < 40; i++) add(g, leaf, mat([0x6d4a22, 0x8a6a2c, 0x4f3a1c][i % 3]), Math.sin(i * 17) * 0.9, 0.11 + i * 0.001, Math.cos(i * 11) * 0.9).rotation.y = i
  } else if (m.type === 'seal') {
    for (let i = 0; i < 3; i++) add(g, new THREE.BoxGeometry(0.16, 1.5, 0.22), wood, -0.3 + i * 0.3, 0.75, 0)
  } else if (m.type === 'page') {
    add(g, new THREE.PlaneGeometry(0.5, 0.7).rotateX(-1.2), new THREE.MeshBasicMaterial({ color: 0xfff0c0, side: THREE.DoubleSide }), 0, 0.7, 0)
  } else if (m.type === 'rescue') {
    g.flame = add(g, new THREE.BoxGeometry(3.2, 0.32, 0.36), wood, 0, 0.55, 0.3); g.flame.rotation.set(0, 0.5, 0.12)
  }
  return g
}

// ───────────────────────── characters ─────────────────────────
function makeNagaKing() {
  const g = new THREE.Group(), skin = mat(0x1f8f7a, { metalness: 0.45, roughness: 0.35 }), gold = mat(0xe0ac3d, { metalness: 0.75, roughness: 0.3 })
  const curve = new THREE.CatmullRomCurve3([new V(0, -1.5, 0), new V(0.6, 0.4, -0.4), new V(-0.5, 1.6, 0), new V(0, 3.1, 0.2), new V(0, 3.9, 0.7)])
  add(g, new THREE.TubeGeometry(curve, 48, 0.42, 14), skin)
  add(g, new THREE.SphereGeometry(0.55, 16, 12), skin, 0, 4, 0.8).scale.set(1, 0.85, 1.3)
  for (let i = -3; i <= 3; i++) {
    const h = add(g, new THREE.SphereGeometry(0.3, 10, 8), skin, i * 0.42, 4.35 - Math.abs(i) * 0.2, 0.25)
    h.scale.set(1.1, 1.6, 0.4); h.rotation.z = -i * 0.22
  }
  for (const x of [-0.22, 0.22]) add(g, new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd23c).multiplyScalar(3) }), x, 4.1, 1.4)
  add(g, new THREE.ConeGeometry(0.34, 0.8, 8), gold, 0, 4.85, 0.6)
  return g
}

function person(model, x, z, ry, opts = {}) {
  const a = new Actor(model, opts)
  a.root.position.set(x, height(x, z), z); a.root.rotation.y = ry
  a.loop('Idle')
  a.mixer.update(Math.random() * 2)
  scene.add(a.root)
  return a
}

function buildCast() {
  const find = (type, c) => missions.findIndex(m => m.type === type && (c === undefined || m.c === c))
  const who = label => missions.findIndex(m => m.label === label)
  const list = {
    healer: [person('Mage', 9.5, -12, -0.5), who('Lift the fallen beam')],
    mother: [person('Barbarian', -8, 9, 1.8, { scale: SCALE * 0.92, tint: 0xffd9c4 }), who('Welcome the family')],
    child: [person('Rogue', -7, 10, 2.1, { scale: SCALE * 0.55 }), who('Welcome the family')],
    hunter: [person('Rogue', -9, -8, 1), who('Recruit the hunter')],
    potter: [person('Barbarian', 8, 13, -1.8, { scale: SCALE * 0.9, tint: 0xd6c2ff }), who('Help the potter')],
    kuveni: [person('Mage', -23, -28, 0.7, { scale: SCALE * 1.25, tint: 0x6dffb0 }), find('queen')],
    seya: [person('Rogue_Hooded', -20, -26, 0.5, { scale: SCALE * 0.6, tint: 0xfff0a0 }), find('child')],
  }
  for (const k in list) cast[k] = { actor: list[k][0], from: list[k][1], x: list[k][0].root.position.x, z: list[k][0].root.position.z }
  cast.hunter.actor.equip('Rogue', '2H_Crossbow')
  cast.healer.actor.equip('Mage', '2H_Staff')
  const naga = makeNagaKing()
  naga.position.set(31, -0.4, -13); naga.rotation.y = -1.9; scene.add(naga)
  cast.naga = naga
}

// Who is standing where, given how far the story has got.
function placeCast() {
  const i = game.index, at = label => missions.findIndex(m => m.label === label)
  const visible = {
    healer: i >= at('Lift the fallen beam'), mother: i >= at('Welcome the family'), child: i >= at('Welcome the family'),
    hunter: i >= at('Recruit the hunter'), potter: i >= at('Help the potter'),
    kuveni: i >= at('Face Kuveni') && i <= at('Return to the village with Seya'),
    seya: (i >= at('Bring Seya home') && i <= at('Find the torn page')) || mission().type === 'final',
  }
  for (const k in visible) {
    const c = cast[k]
    c.actor.root.visible = visible[k]
    c.following = k === 'seya' && i > at('Bring Seya home') && mission().type !== 'final'
    if (!c.following) c.actor.root.position.set(c.x, height(c.x, c.z), c.z)
  }
  if (cast.seya.following && cast.seya.actor.root.position.distanceTo(hero.root.position) > 12) cast.seya.actor.root.position.copy(hero.root.position).add(new V(1, 0, 1))
  if (mission().type === 'final') { cast.seya.actor.root.position.set(3, height(3, -52), -52); cast.seya.actor.root.rotation.y = 0 }
  if (i === at('Lift the fallen beam')) { cast.healer.actor.release(); cast.healer.actor.once('Lie_Down', { hold: true, speed: 3 }) }
  else if (cast.healer.down) { cast.healer.actor.release(); cast.healer.actor.loop('Idle') }
  cast.healer.down = i === at('Lift the fallen beam')
  cast.naga.visible = i >= at('Meet the Naga King') && i <= at('Build the river temple')
}

// ───────────────────────── enemies ─────────────────────────
const KINDS = {
  minion: { model: 'Skeleton_Minion', hp: 50, speed: 3.3, damage: 8, reach: 1.7, weapon: ['Knight', '1H_Sword'] },
  rogue: { model: 'Skeleton_Rogue', hp: 40, speed: 4.3, damage: 7, reach: 1.6, weapon: ['Knight', '1H_Sword'] },
  warrior: { model: 'Skeleton_Warrior', hp: 95, speed: 2.6, damage: 14, reach: 1.9, weapon: ['Barbarian', '1H_Axe'] },
  mage: { model: 'Skeleton_Mage', hp: 45, speed: 2.4, damage: 11, reach: 11, weapon: ['Mage', '2H_Staff'], ranged: true },
  boss: { model: 'Skeleton_Mage', hp: 620, speed: 3.1, damage: 20, reach: 3.2, weapon: ['Mage', '2H_Staff'], scale: 1.5, tint: 0x7755cc },
}
const chiefs = {
  1: {name:'The Bell Keeper', base:'warrior',hp:175,damage:18,speed:3.5,reach:2.9,tint:0xffa35a,fan:3,scale:1.17,call:'minion'},
  7: {name:'Thorn Sister',base:'rogue',hp:290,damage:21,speed:5.5,reach:2.6,tint:0x69ffab,fan:2,scale:1.14,call:'rogue'},
  9: {name:'Ash Marshal',base:'warrior',hp:430,damage:29,speed:3.4,reach:3.6,tint:0xff5241,fan:4,scale:1.52,call:'warrior'},
  11:{name:'Keeper of Tides',base:'mage',hp:480,damage:19,speed:3.2,reach:8,tint:0x63caff,fan:7,scale:1.36,call:'mage'},
  12:{name:'The Hollow One',base:'boss',hp:820,fan:6,call:'rogue'}
}
function spawnFoe(kind, x, z) {
  const chief=kind==='boss'?chiefs[mission().c]:null
  const k=chief?{...KINDS[chief.base],...chief}:{...KINDS[kind],damage:Math.ceil(KINDS[kind].damage*1.35),hp:Math.ceil(KINDS[kind].hp*1.16)}
  const a = new Actor(k.model, { skeleton: true, scale: k.scale || SCALE, tint: k.tint })
  if(chief){
    const warning=new THREE.Mesh(new THREE.RingGeometry(.91,1,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:chief.tint||0xbb77ff,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}))
    warning.visible=false;a.root.add(warning);a.warning=warning;warning.position.y=.08
    sfx.roar();say(k.name, {1:'Every voice in these trees belongs to me.',7:'One more step and the roots drink deep.',9:'Your gate will burn before dawn.',11:'You cannot outrun the tide.',12:'You have brought me every shard.'}[mission().c])}
  a.equip(...k.weapon)
  a.root.position.set(x, height(x, z), z)
  a.root.rotation.y = Math.atan2(hero.root.position.x - x, hero.root.position.z - z)
  scene.add(a.root)
  a.once('Spawn_Ground_Skeletons', { speed: 1.4 })
  foes.push({ ...k, kind, actor: a, hp: k.hp, max: k.hp, cool: 1 + Math.random(), strike: -1, dying: -1, casts: 0 })
  burstAt(a.root.position, 0x8a6a48, 18, 0.4)
}

function spawnWave() {
  const m = mission(), size = m.waves[game.wave]
  if(game.wave===m.waves.length-1 && (m.boss||m.c===9||m.label==='Storm the stairs'))spawnFoe('boss',m.x,m.z)
  const mix = ['minion', 'minion', 'rogue', 'warrior', 'mage', 'minion', 'warrior']
  for (let i = 0; i < size; i++) {
    let x, z, tries = 0
    do {
      const a = i / size * 6.28 + Math.random(), r = 5 + Math.random() * 4
      x = m.x + Math.cos(a) * r; z = m.z + Math.sin(a) * r
    } while (blocked(x, z, 0.6) && ++tries < 30)
    if (tries >= 30) { x = m.x; z = m.z + 2 }
    spawnFoe(i===0 && game.wave>0?'mage':mix[(i + game.wave * 2) % mix.length], x, z)
  }
  sfx.roar()
  banner(`Wave ${game.wave + 1} of ${m.waves.length}`)
}

function clearFoes() {
  for (const f of foes) scene.remove(f.actor.root)
  for (const o of orbs) scene.remove(o.mesh)
  foes = []; orbs = []
}

// ───────────────────────── effects ─────────────────────────
const sparkGeo = new THREE.TetrahedronGeometry(0.07)
function burstAt(pos, color, n = 10, lift = 1) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.8) })
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(sparkGeo, m)
    s.position.copy(pos); s.position.y += lift
    scene.add(s)
    sparks.push({ mesh: s, v: new V((Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6), life: 0.35 + Math.random() * 0.35 })
  }
}
const slash = new THREE.Mesh(new THREE.RingGeometry(1.1, 2.3, 32, 1, 0, 2.4).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd08a).multiplyScalar(0.9), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }))
scene.add(slash)

const beacon = new THREE.Group()
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 14, 16, 1, true).translate(0, 7, 0), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying float vY; void main(){ vY = position.y/14.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying float vY; void main(){ gl_FragColor = vec4(1.,.72,.28, pow(1.-vY,2.)*.1); }'
}))
const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc261).multiplyScalar(1.6), transparent: true, opacity: 0.85 }))
ring.position.y = 0.12
beacon.add(beam, ring); scene.add(beacon)

// ───────────────────────── interface ─────────────────────────
let bannerTime = 0, lineTime = 0, typed = 0, lineText = ''
function banner(text) { $('banner').textContent = text; bannerTime = 2.6; $('banner').classList.add('on') }
let film=null
// Dialogue stays subtitle-only until human recordings are available.
window.speechSynthesis?.cancel()
function settings(back){
  menu('Audio settings','Character voices are off. Dialogue appears as subtitles. Background music and ambient loops are disabled.',[
    ['Sound effects: '+(soundOn?'On':'Off'),()=>{toggleEffects();settings(back)}],
    ['Back',back]
  ])
}
const scenes={
  opening:['The night I woke',
    ['hero','You','I woke with mud in my mouth. My hand was still closed around hers.'],
    ['tracks','You','Only it was empty. Seya? Can you hear me?'],
    ['hero','A voice like Seya','Can you hear me?']],
  rag:['Three knots',
    ['hero','Seya','If we lose each other, tie one knot for the road.'],
    ['bell','Seya','Two for water. Three if something is listening.'],
    ['hero','You','She made me practise until I could do it in the dark.']],
  rescue:['The missing page',
    ['healer','Gurunnanse','I had a daughter once. She drew a bird on every page of my book.'],
    ['hero','You','Who tore the last page out?'],
    ['healer','Gurunnanse','I did. I could not bear to see the last bird.']],
  family:['Counting fingers',
    ['mother','Mother','Every night I count his fingers. The one who came to our door had eleven.'],
    ['child','Mother','This one has ten. Will you leave a lamp burning?'],
    ['hero','You','All night. I promise.']],
  child:['The long way home',
    ['seya','Seya','She taught me the names of the trees we cut down.'],
    ['kuveni','Kuveni','Ask her which one used to stand where your house is.'],
    ['hero','You','We took the long way home. She named every stump.']],
  page:['A borrowed face',
    ['hero','You','I found a paper bird on the sleeping mat.'],
    ['healer','Gurunnanse','What did she tell you before she left?'],
    ['hero','You','She asked why I had come home twice.']]
}
function playFilm(id){
  const [title,...shots]=scenes[id]
  film={shots,index:-1,remaining:0};game.mode='film';hero.root.visible=true
  for(const k in keys)keys[k]=false
  velocity.set(0,0,0);blocking=false;beacon.visible=false
  $('hud').classList.add('cinema');$('filmTitle').textContent=title
}
function endFilm(){
  film=null;game.mode='play';lineTime=0
  $('talk').hidden=true;$('hud').classList.remove('cinema');$('fade').style.opacity=0
}
function shoot(){
  const now=performance.now()
  if(now>=film.remaining){
    const shot=film.shots[++film.index]
    if(!shot){endFilm();return}
    const [key,who,text]=shot
    const actor=key==='hero'?hero:cast[key]?.actor
    const subject=actor?.root||props[missions.findIndex(m=>m.type===key)]
    film.center=subject.position.clone();film.center.y+=actor?(key==='child'||key==='seya'?.84:1.26):key==='bell'?1.22:.12
    film.angle=subject.rotation.y+(film.index%2?-.58:.55)
    film.start=now;film.remaining=now+Math.max(3500,1550+text.length*66)
    say(who,text);$('line').textContent=text
    if(actor && actor!==hero)actor.once('Interact',{speed:.85})
  }
  const u=(now-film.start)/(film.remaining-film.start),angle=film.angle+u*.42
  const r=3.55-u*.9,c=film.center
  camera.position.set(c.x+r*Math.sin(angle),c.y+.5+.24*(1-u),c.z+r*Math.cos(angle))
  if(Math.abs(c.x)<5.4&&Math.abs(c.z)<5.4){   // indoor shots stay inside the walls
    camera.position.x=THREE.MathUtils.clamp(camera.position.x,-5,5);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-5,5);camera.position.y=Math.min(camera.position.y,3.1)
  }
  sightTarget.value.copy(c);camera.lookAt(c)
  $('fade').style.opacity=Math.max(0,1-10*Math.min(u,1-u))
}
function say(who, text) {

  $('who').textContent = who; lineText = text; typed = 0; lineTime = 3.5 + text.length * 0.055
  $('line').textContent = ''; $('talk').hidden = false
}
function menu(title, text, buttons, big = false) {
  mix(false);game.mode = 'menu'; blocking = false
  for (const k in keys) keys[k] = false
  document.exitPointerLock?.()
  $('menu').hidden = false; $('menu').classList.toggle('title', big)
  $('menuTitle').innerHTML = title; $('menuText').textContent = text
  $('buttons').replaceChildren(...buttons.map(([name, fn]) => {
    const b = document.createElement('button'); b.textContent = name; b.onclick = fn; return b
  }))
}
function resume() {
  $('chart')?.remove();$('menu').hidden = true; game.mode = 'play'; capture()
}
function capture() {
  try { renderer.domElement.requestPointerLock?.()?.catch(() => {}) } catch {}
}
function pause() {

  menu('Paused', roam?'Island exploration':mission().label, [['Resume', resume], ['Settings',()=>settings(pause)], roam?['Island map',openChart]:['Restart this mission', () => { setup(true); resume() }], ['Quit to title', () => {if(roam)save();location.reload()}]])
}

// ───────────────────────── mission flow ─────────────────────────
function save() {
  if(roam){
    try{localStorage.setItem(JOURNAL,JSON.stringify({done:wild.done,pos:hero.root.position.toArray()}))}catch{}
    return
  }
  try { localStorage.setItem(SAVE, JSON.stringify({ discoveries:wild.done, revision: 2, index: game.index, choices: game.choices, pos: hero.root.position.toArray() })) } catch {}
}

function setup(restart = false) {
  const m = mission(), previous = missions[game.index - 1]
  clearFoes()
  game.hold = 0; game.wave = 0; game.waveDelay = 1.2; game.ambushed = false
  if (m.c === 3 && previous?.c !== 3) game.timer = 150
  props.forEach((g, i) => {
    const t = missions[i].type
    const lasting = ['wax', 'fire', 'well', 'sleep'].includes(t) || ['farm', 'shrine', 'temple'].includes(t) && i < game.index
    g.visible = lasting || i === game.index || (t==='beacon' && i<game.index)
    if(g.beacon)g.beacon.visible=i<game.index
    if (g.solid) g.solid.off = i >= game.index   // solid only once built
    if (g.flame) g.flame.visible = t === 'rescue' ? i >= game.index : i < game.index
  })
  placeCast()
  const inside = m.c === 2 || m.c === 3 && m.label.startsWith('Bar')
  world.house.doorBox.off = m.c !== 2
  $('chapter').textContent = `Chapter ${m.c} · ${CHAPTERS[m.c]}`
  $('goal').textContent = m.label
  if (previous && previous.c !== m.c && !restart) banner(`Chapter ${m.c} — ${CHAPTERS[m.c]}`)
  game.indoorMission = inside
  save()
}

function start(load) {
  initAudio()
  const data = load && readSave()
  velocity.set(0,0,0); footDistance=0
  game.index = data ? Math.min(data.revision === 2 ? data.index : [1,4,9][data.index] ?? data.index + 7, missions.length - 1) : 0
  wild.load(data?.discoveries)
  game.choices = data?.choices || []
  hero.root.position.fromArray(data?.pos || [0, height(0, 33), 33])
  hero.root.rotation.y = Math.PI
  hero.release(); hero.loop('Idle')
  game.hp = 100; game.dead = 0; yaw = 0; pitch = 0.3
  $('hud').hidden = false
  setup(true); resume()
  if(data)say('You',mission().label);else playFilm('opening')
}

function finishMission() {
  const m = mission()
  game.hold = 0
  sfx.done()
  say(m.who, m.line)
  if(['door','toy','fight','final'].includes(m.type)) hero.once(['beacon','wax', 'fire', 'seal', 'door'].includes(m.type) ? 'Interact' : m.type === 'fight' || m.type === 'final' ? 'Cheer' : 'PickUp', { speed: 1.5 })
  const next = choice => { if(choice==='ring'){for(const f of [440,884,1312])tone(f,2,.055,'sine',.997)} if (choice) game.choices.push(choice); game.index++; game.hp = Math.min(100, game.hp + 15); setup() }
  const pick = (title, options) => menu(title, m.line, options.map(([name, id]) => [name, () => { resume(); next(id) }]))
  if (m.type === 'bell') return pick('Three knots', [['Stay silent', 'quiet'],['Ring the bell', 'ring']])
  if (m.type === 'choice') return pick('First offering', [['Kalavela, guard of the gate (tougher)', 'guard'], ['Cittaraja, lord of water (faster healing)', 'water']])
  if (m.type === 'queen') return pick('The sacred grove', [['Promise to protect it', 'promise'], ['Raise the spear', 'axe']])
  if (m.type === 'pact') return pick('The cost', [['Call Maha Sona (stronger strikes, deeper wounds)', 'fear'], ['Accept the endless grain', 'grain']])
  if (m.type === 'final') {
    const kept = game.choices.includes('promise')
    const end = title => () => menu(title, {
      'Oath renewed': 'I join the stone and carry Seya home. It was very dark, I was very afraid, and I walked anyway.',
      'Iron crown': 'I keep the shards. The city grows rich. The forest never speaks again.',
      'Forest queen': 'Kuveni takes us beneath the trees. The jungle reclaims the roads.',
      'Hollow dawn': 'I wake alone. There is mud in my mouth and a torch in my hand.',
    }[title], [['Play again', () => { localStorage.removeItem(SAVE); location.reload() }]], true)
    return menu('The fifth oath', m.line, [['Join the stone', end(kept ? 'Oath renewed' : 'Hollow dawn')], ['Keep the shards', end('Iron crown')], ['Follow Kuveni', end(kept ? 'Forest queen' : 'Hollow dawn')], ['Surrender', end('Hollow dawn')]])
  }
  if (m.type === 'door') { hero.root.position.set(0, height(0, 3.4), 3.4); sfx.knock() }
  if (m.type === 'sleep') { game.sleeping = 3.2; hero.root.position.set(-3.9, height(-3.9, 1.8), 1.8); hero.once('Lie_Down', { hold: true }) }
  next()
  const side=m.label==='Welcome the family'?'family':m.type
  if(scenes[side])playFilm(side)
}

// ───────────────────────── combat ─────────────────────────
const ATTACKS = [
  { clip: '1H_Melee_Attack_Slice_Horizontal', speed: 1.8, hit: 0.24, damage: 22, arc: 1.5 },
  { clip: '1H_Melee_Attack_Slice_Diagonal', speed: 1.8, hit: 0.24, damage: 26, arc: 1.5 },
  { clip: '1H_Melee_Attack_Chop', speed: 1.6, hit: 0.34, damage: 40, arc: 1.3 },
]
const SPIN = { clip: '2H_Melee_Attack_Spin', speed: 1.7, hit: 0.3, damage: 45, arc: 3.2 }

function nearestFoe(range) {
  let best = null, d = range
  for (const f of foes) if (f.dying < 0) { const k = f.actor.root.position.distanceTo(hero.root.position); if (k < d) { d = k; best = f } }
  return best
}

function attack(spin = false) {
  if (game.mode !== 'play' || game.dead || game.sleeping || game.roll > 0) return
  if (game.attacking > 0) { game.queued = true; return }
  const cost = spin ? 45 : 8
  if (game.stamina < cost) return
  game.stamina -= cost
  const a = spin ? SPIN : ATTACKS[game.comboTimer > 0 ? game.combo % 3 : 0]
  game.combo = game.comboTimer > 0 ? game.combo + 1 : 1
  const target = nearestFoe(4.5)   // gentle aim assist
  if (target) {
    const d = target.actor.root.position.clone().sub(hero.root.position)
    hero.root.rotation.y = Math.atan2(d.x, d.z)
  } else hero.root.rotation.y = yaw + Math.PI
  hero.release()
  const time = hero.once(a.clip, { speed: a.speed, trim: 0.12 })
  game.attacking = time * 0.72
  game.comboTimer = time + 0.35
  game.hitQueue.push({ in: a.hit, a })
  sfx.swing()
}

function resolveHit(a) {
  const p = hero.root.position, ry = hero.root.rotation.y
  slash.position.copy(p); slash.position.y += 1.1
  slash.rotation.y = ry - Math.PI / 2 - 1.2
  slash.scale.setScalar(a === SPIN ? 1.3 : 1)
  slash.material.opacity = 0.45
  let landed = false
  for (const f of foes) {
    if (f.dying >= 0) continue
    const d = f.actor.root.position.clone().sub(p); d.y = 0
    const dist = d.length()
    const angle = Math.abs(Math.atan2(Math.sin(Math.atan2(d.x, d.z) - ry), Math.cos(Math.atan2(d.x, d.z) - ry)))
    if (dist > (f.kind === 'boss' ? 3.8 : 2.8) || angle > a.arc && dist > 1) continue
    landed = true
    f.hp -= a.damage * (game.choices.includes('fear') ? 1.35 : 1)
    f.actor.hurtFlash()
    burstAt(f.actor.root.position, 0xffd27a, 9, 1.2)
    if (f.kind !== 'boss') {
      const push = d.normalize().multiplyScalar(a.damage > 30 ? 1.1 : 0.45), q = f.actor.root.position
      if (!blocked(q.x + push.x, q.z + push.z)) q.add(push)
      if (f.kind !== 'warrior' || a.damage > 30) { f.actor.release(); f.actor.once('Hit_A', { speed: 1.5 }); f.strike = -1; f.cool = Math.max(f.cool, 0.7) }
    }
    if (f.hp <= 0) { f.dying = 2.4; f.strike = -1; f.actor.release(); f.actor.once('Death_C_Skeletons', { hold: true }); sfx.die() }
  }
  if (landed) { sfx.hit(); game.freeze = 0.06; game.shake = a.damage > 30 ? 0.35 : 0.18 }
}

function hurt(amount, from) {
  if (game.invincible > 0 || game.dead) return
  const toward = Math.atan2(from.x - hero.root.position.x, from.z - hero.root.position.z)
  const front = Math.cos(toward - hero.root.rotation.y) > 0.3
  if (blocking && front && game.stamina > 5) {
    game.stamina -= amount; sfx.block(); game.shake = 0.15
    burstAt(hero.root.position, 0xbfd8ff, 8, 1.3)
    hero.release(); hero.once('Block_Hit', { speed: 1.6 })
    return
  }
  game.hp -= amount * (game.choices.includes('guard') ? 0.7 : 1) * (game.choices.includes('fear') ? 1.2 : 1)
  game.invincible = 0.45; game.shake = 0.3; sfx.hurt(); hero.hurtFlash()
  $('hurt').style.opacity = 1
  if (game.hp <= 0) {
    game.hp = 0; game.dead = 3
    hero.release(); hero.once('Death_A', { hold: true })
    banner('The dark takes you')
  } else if (!game.attacking) { hero.release(); hero.once('Hit_A', { speed: 1.7 }) }
}

function updateFoes(dt) {
  const p = hero.root.position
  for (const f of foes) {
    const a = f.actor, q = a.root.position
    a.update(dt)
    if (f.dying >= 0) {
      if(a.warning)a.warning.visible=false
      f.dying = Math.max(0,f.dying-dt)
      if (f.dying < 0.8) q.y -= dt
      continue
    }
    const dx = p.x - q.x, dz = p.z - q.z, dist = Math.hypot(dx, dz)
    f.cool -= dt
    if(a.warning){
      a.warning.visible=f.strike>=0 && !f.ranged
      a.warning.scale.setScalar(f.reach+.5)
      a.warning.material.opacity=.38+.55*(1-Math.min(1,Math.max(0,f.strike)/.65))
    }
    if (f.strike >= 0) {
      f.strike -= dt
      if (f.strike < 0) {
        if (f.ranged || f.kind === 'boss' && dist > f.reach + 0.6) {
          const count = (f.fan || 1)+(f.base==='mage'&&f.hp<f.max/2?4:0)
          for (let i = 0; i < count; i++) {
            const angle = Math.atan2(dx, dz) + (i - (count - 1) / 2) * (f.base==='mage'?.19:.28)
            const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9b5cff).multiplyScalar(3) }))
            mesh.position.set(q.x, q.y + 1.3, q.z); scene.add(mesh)
            orbs.push({ mesh, v: new V(Math.sin(angle) * 9, 0, Math.cos(angle) * 9), life: 3, damage: f.damage })
          }
          sfx.cast()
        } else if (dist < f.reach + 0.5) hurt(f.damage, q)
      }
    }
    if (a.busy > 0 || game.dead) { if (game.dead) a.loop('Taunt'); continue }
    a.face(Math.atan2(dx, dz), dt, 8)
    if (f.kind === 'boss' && f.hp < f.max * (0.66 - f.casts * 0.33)) {   // summons at 66% and 33%
      f.casts++; a.once('Spellcast_Shoot'); sfx.roar(); banner(f.name+' calls the dead')
      for(const side of [-1,1]){
        const x=q.x+side*2.6,z=q.z+1
        spawnFoe(side===1?f.call:'minion',blocked(x,z)?q.x:x,blocked(x,z)?q.z:z)
      }
      break
    }
    if(f.kind==='boss' && f.base==='rogue' && dist>4 && dist<10 && f.cool<=0){
      const x=p.x-dz/dist*2.2,z=p.z+dx/dist*2.2
      if(!blocked(x,z)){
        burstAt(q,0x69ffab,16);q.set(x,height(x,z),z);burstAt(q,0x69ffab,16)
        f.cool=.42;continue
      }
    }
    const inRange = dist < f.reach
    if (inRange && f.cool <= 0 || f.kind === 'boss' && f.cool <= 0 && dist < 14) {
      const far = f.ranged || f.kind === 'boss' && !inRange
      a.once(far ? 'Spellcast_Shoot' : '1H_Melee_Attack_Chop', { speed: far ? 1 : 1.15 })
      f.strike = far ? 0.45 : f.kind==='boss'?.64:.55
      f.cool = (f.kind==="boss" ? (f.hp<f.max/2?1.2:1.65) : 1.65) + Math.random()*.65
      burstAt(q, 0xff4a3c, 4, f.kind === 'boss' ? 3.4 : 2.1)   // warns that a blow is coming
    } else if (!inRange && dist < 30) {
      let vx = dx / dist, vz = dz / dist
      for (const o of foes) if (o !== f && o.dying < 0) {
        const sx = q.x - o.actor.root.position.x, sz = q.z - o.actor.root.position.z, s = Math.hypot(sx, sz)
        if (s < 1.4 && s > 0.01) { vx += sx / s * 0.8; vz += sz / s * 0.8 }
      }
      const len = Math.hypot(vx, vz) || 1, step = f.speed * dt
      const nx = q.x + vx / len * step, nz = q.z + vz / len * step
      if (!blocked(nx, q.z, 0.35)) q.x = nx
      if (!blocked(q.x, nz, 0.35)) q.z = nz
      if ((f.check = (f.check || 0) - dt) <= 0) {
        if (f.from && Math.hypot(q.x - f.from.x, q.z - f.from.z) < 0.8 && dist > 4) {
          const x = p.x - dx / dist * 3.5, z = p.z - dz / dist * 3.5
          if (!blocked(x, z, 0.35)) { q.set(x, height(x, z), z); burstAt(q, 0x8a6a48, 14, 0.4) }
        }
        f.check = 2.5; f.from = q.clone()
      }
      a.loop(f.speed > 3 ? 'Running_A' : 'Walking_D_Skeletons', 0.2, f.speed > 3 ? 0.85 : 1.3)
    } else a.loop('Idle_Combat')
    q.y = height(q.x, q.z)
  }
  for (const f of foes) if (f.dying >= 0 && f.dying - 0 <= 0.02) scene.remove(f.actor.root)
  foes = foes.filter(f => f.dying < 0 || f.dying > 0.02)
  for (const o of orbs) {
    o.life -= dt
    o.mesh.position.addScaledVector(o.v, dt)
    o.mesh.position.y += (height(o.mesh.position.x, o.mesh.position.z) + 1.2 - o.mesh.position.y) * dt * 5
    if (Math.hypot(o.mesh.position.x - p.x, o.mesh.position.z - p.z) < 0.7 && game.invincible <= 0) { hurt(o.damage, o.mesh.position.clone().sub(o.v)); o.life = 0 }
    if (o.life <= 0) { burstAt(o.mesh.position, 0x9b5cff, 6, 0); scene.remove(o.mesh) }
  }
  orbs = orbs.filter(o => o.life > 0)
}

// ───────────────────────── input ─────────────────────────
addEventListener('keydown', e => {
  const k = e.code
  if(k==='Escape'&&$('chart')){resume();return}
  if(k==='Tab'){
    e.preventDefault()
    if(!e.repeat&&game.mode==='play'&&!game.dead&&!game.sleeping)openChart()
    else if(!e.repeat&&$('chart'))resume()
    return
  }
  if(k==='KeyR'&&!e.repeat&&game.mode==='play'&&nearby&&!foes.length&&!game.dead){
    const result=wild.complete()
    if(result){hero.once('Interact');say('Island journal',result);save();nearby=null}
    return
  }
  if(k==='KeyM'&&!e.repeat&&game.mode==='play'){toggleEffects();banner(soundOn?'Effects on':'Muted');return}
  if(k==='KeyC'&&!e.repeat&&game.mode==='play'){firstPerson=!firstPerson;banner(firstPerson?'First-person view':'Third-person view');return}
  if(film){if(['Space','Escape','Enter'].includes(k)){e.preventDefault();endFilm()}return}
  if (k === 'Escape' || k === 'KeyP') { if (game.mode === 'play') pause(); else if (game.mode === 'menu' && $('menuTitle').textContent === 'Paused') resume(); return }
  if (game.mode !== 'play') return
  if (k === 'Space') { e.preventDefault(); if (!e.repeat) dodge() }
  if (k === 'KeyF' && !e.repeat) attack()
  if (k === 'KeyQ' && !e.repeat) attack(true)
  keys[k] = true
})
addEventListener('keyup', e => keys[e.code] = false)
addEventListener('blur', () => { for (const k in keys) keys[k] = false; blocking = false })
let dragging = false
renderer.domElement.addEventListener('mousedown', e => {
  if (game.mode !== 'play') return
  dragging = true
  if (e.button === 2) { blocking = true; return }
  if (!document.pointerLockElement) capture()
  attack()
})
addEventListener('mouseup', e => { dragging = false; if (e.button === 2) blocking = false })
addEventListener('contextmenu', e => e.preventDefault())
addEventListener('mousemove', e => {
  if (game.mode !== 'play' || !document.pointerLockElement && !dragging) return
  yaw -= e.movementX * 0.0026
  pitch = THREE.MathUtils.clamp(pitch + e.movementY * 0.0022, firstPerson ? -1.2 : -0.35, 1.2)
})
addEventListener('wheel', e => zoom = THREE.MathUtils.clamp(zoom + e.deltaY * 0.004, 3.5, 11))
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && game.mode === 'play') pause() })

function moveInput() {
  const x = +!!(keys.KeyD || keys.ArrowRight) - +!!(keys.KeyA || keys.ArrowLeft)
  const z = +!!(keys.KeyS || keys.ArrowDown) - +!!(keys.KeyW || keys.ArrowUp)
  return new V(x, 0, z).normalize().applyAxisAngle(new V(0, 1, 0), yaw)
}
function dodge() {
  if (game.roll > 0 || game.stamina < 22 || game.dead || game.sleeping) return
  const d = moveInput()
  if (!d.lengthSq()) d.set(Math.sin(hero.root.rotation.y), 0, Math.cos(hero.root.rotation.y))
  game.rollDir.copy(d); game.roll = 0.48; game.invincible = 0.45; game.stamina -= 22; game.attacking = 0; game.hitQueue = []
  hero.root.rotation.y = Math.atan2(d.x, d.z)
  hero.release(); hero.once('Dodge_Forward', { speed: 0.9 }); sfx.roll()
}

// ───────────────────────── update ─────────────────────────
function walk(dx, dz) {
  const p = hero.root.position
  if (!blocked(p.x + dx, p.z)) p.x += dx
  if (!blocked(p.x, p.z + dz)) p.z += dz
}

const velocity = new V()
let footDistance=0
function updateHero(dt, t) {
  const p = hero.root.position, m = mission()
  game.invincible = Math.max(0, game.invincible - dt)
  game.attacking = Math.max(0, (game.attacking || 0) - dt)
  game.comboTimer = Math.max(0, game.comboTimer - dt)
  if (game.dead) {
    game.dead = Math.max(0, game.dead - dt)
    if (!game.dead) {
      const back = missions[game.index]
      game.hp = 100; game.stamina = 100
      let x = back.x, z = back.z + 9
      if (blocked(x, z)) { x = back.x; z = back.z + 1 }
      p.set(x, height(x, z), z); hero.release(); hero.loop('Idle'); setup(true)
      say('You', 'The oath draws me back. Again.')
    }
    return
  }
  if (game.sleeping) return
  for (const h of game.hitQueue) { h.in -= dt; if (h.in <= 0) resolveHit(h.a) }
  game.hitQueue = game.hitQueue.filter(h => h.in > 0)
  if (game.queued && !game.attacking) { game.queued = false; attack() }

  if(game.roll>0 || game.attacking) velocity.set(0,0,0)
  const dir = moveInput(), moving = dir.lengthSq() > 0
  const sprint = moving && (keys.ShiftLeft || keys.ShiftRight) && game.stamina > 1 && !blocking
  if (game.roll > 0) {
    game.roll -= dt
    walk(game.rollDir.x * 11 * dt, game.rollDir.z * 11 * dt)
  } else if (game.attacking) {
    walk(Math.sin(hero.root.rotation.y) * 1.6 * dt, Math.cos(hero.root.rotation.y) * 1.6 * dt)
  } else {
    const desired = !moving ? 0 : blocking ? 1.55 : sprint ? 6.9 : foes.length ? 4.3 : 2.85
    velocity.lerp(dir.clone().multiplyScalar(desired),1-Math.exp(-dt*(moving?12:22)))
    const x0=p.x,z0=p.z
    walk(velocity.x*dt, velocity.z*dt)
    const travelled=Math.hypot(p.x-x0,p.z-z0)
    const speed=travelled/Math.max(.001,dt)
    footDistance+=travelled
    if (moving) { hero.face(Math.atan2(dir.x, dir.z), dt); game.hold = 0 }
    if (blocking) { if (hero.busy > 0 && moving) hero.release(); hero.loop('Blocking', 0.1) }
    else {
      if (moving && hero.busy > 0) hero.release()
      const run=speed>3.45
      const clip=speed<.22?'Idle':run?(sprint?'Running_B':'Running_A'):'Walking_A'
      hero.loop(clip,.18,clip==='Idle'?1:THREE.MathUtils.clamp(speed/(run?(sprint?5.9:4.3):2.45),.65,1.32))
    }
    if(footDistance > (speed>3.45?1.48:.92)){footDistance=0;sfx.step()}
  }
  game.stamina = THREE.MathUtils.clamp(game.stamina + dt * (sprint ? -14 : blocking ? 8 : 24), 0, 100)
  p.y += (height(p.x, p.z) - p.y) * Math.min(1, dt * 18)

  nearby=wild.update(dt,t,p,!foes.length&&!game.sleeping)
  if(roam){
    $('prompt').innerHTML=nearby?'<b>R</b> '+nearby.action:''
    return
  }
  // Mission progress.
  const dist = Math.hypot(p.x - m.x, p.z - m.z)
  const fighting = foes.length > 0
  if (!fighting) game.hp = Math.min(100, game.hp + dt * (game.choices.includes('water') ? 3 : 1))
  let prompt = ''
  if (m.ambush && !game.ambushed && dist < 6.5) {
    game.ambushed = true
    for (let i = 0; i < (m.c===1 && game.choices.includes('quiet') ? 1 : m.c===1 && game.choices.includes('ring') ? 3 : m.ambush); i++) {
      const x = p.x + (i % 2 ? 3.5 : -3.5), z = p.z - 3 - Math.floor(i / 2) * 2
      spawnFoe('minion', blocked(x, z) ? m.x : x, blocked(x, z) ? m.z : z)
    }
    spawnFoe('boss',m.x,m.z)
    return
  }
  if (m.type === 'fight' || m.type === 'final') {
    if (dist < (m.boss ? 14 : 9) && game.wave === 0 && !fighting && game.waveDelay > 0) {
      game.waveDelay -= dt
      if (game.waveDelay <= 0) { if (m.boss) say(m.who, m.line); spawnWave(); game.wave = 1; game.waveDelay = 2 }
    } else if (game.wave > 0 && !fighting) {
      game.waveDelay -= dt
      if (game.waveDelay <= 0) {
        if (game.wave < m.waves.length) { spawnWave(); game.wave++; game.waveDelay = 2 }
        else finishMission()
      }
    }
  } else if (!fighting) {
    if (m.type === 'toy' || m.type === 'door' || m.type === 'walk') {
      if (dist < (m.type === 'walk' ? 2.6 : 1.8)) finishMission()
    } else if (dist < 2.4) {
      if (keys.KeyE && !moving) { game.hold += dt; hero.face(Math.atan2(m.x - p.x, m.z - p.z), dt) } else game.hold = 0
      if(game.hold>0 && game.hold<=dt && hero.busy<=0.05) hero.once(['tracks','camp','rice','fruit','wood','dust','page'].includes(m.type)?'PickUp':'Interact',{speed:1.18})
      prompt = `<b>E</b> ${game.hold ? '' : 'Hold to '}${m.label}<i style="width:${Math.min(100, game.hold / m.hold * 100)}%"></i>`
      if (game.hold >= m.hold) { keys.KeyE = false; prompt = ''; finishMission() }
    } else game.hold = 0
  }
  if(nearby)prompt='<b>R</b> '+nearby.action
  if ($('prompt').innerHTML !== prompt) $('prompt').innerHTML = prompt

  // Chapter 3: beat the sunset.
  if (m.c === 3 && game.timer > 0) {
    game.timer -= dt
    if (game.timer <= 0) { banner('Night falls'); say('You', 'Claws on the wall. Hurry.'); spawnFoe('rogue', p.x + 4, p.z + 4); spawnFoe('rogue', p.x - 4, p.z + 4) }
  }


  const seya = cast.seya
  if (seya.following && seya.actor.root.visible) {
    const q = seya.actor.root.position, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz)
    if (d > 2.2) {
      const step = Math.min(d - 2.2, (d > 6 ? 8 : 4.6) * dt)
      q.x += dx / d * step; q.z += dz / d * step; q.y = height(q.x, q.z)
      seya.actor.loop('Running_A'); seya.actor.face(Math.atan2(dx, dz), dt)
    } else seya.actor.loop('Idle')
  }
}

const nightSky = new THREE.Color(0x14223c), daySky = new THREE.Color(0xd9b794), indoorSky = new THREE.Color(0x0a0806)
const fill=new THREE.PointLight(0xb5ceff,0,5)
scene.add(fill)
const signal=add(scene,new THREE.SphereGeometry(.21,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffa83f).multiplyScalar(6)}),0,7,-9)
signal.visible=false
function updateLight(dt, t) {
  const m = mission(), p = hero.root.position
  const night = !roam && m.c <= 2 || m.c === 9 || m.c >= 10 && m.c <= 12 || m.c === 3 && game.timer <= 0
  const target = night ? 0 : m.c === 3 ? THREE.MathUtils.clamp(0.25 + game.timer / 90, 0, 1) : 1
  game.dayMix += (target - game.dayMix) * Math.min(1, dt * 1.2)
  const d = game.dayMix
  const indoor = Math.abs(p.x) < 5.4 && Math.abs(p.z) < 5.4
  const candles = missions.filter((q,i)=>q.type==='wax' && i<game.index).length
  const lit = candles/4
  for(const g of props)if(g.beacon?.visible)g.beacon.userData.flicker(t+g.position.x)
  hemi.color.set(0x7d9ad6).lerp(new THREE.Color(0xfff0d8), d)
  hemi.groundColor.set(0x1b1d26).lerp(new THREE.Color(0x6b5a3a), d)
  hemi.intensity = indoor && night ? 0.3 + lit * 0.35 : 0.75 + d * 0.8
  sun.color.set(0x8fadff).lerp(new THREE.Color(0xffdcae), d)
  sun.intensity = indoor && night ? 0.12 : 0.75 + d * 2
  sun.target.position.copy(p)
  sun.position.set(p.x - 22, p.y + 26 + d * 6, p.z + 12)
  scene.fog.color.copy(nightSky).lerp(daySky, d)
  if (indoor && night) scene.fog.color.lerp(indoorSky, 0.6)
  scene.fog.density = (night ? (m.c === 1 ? 0.04 : 0.024) : 0.009)
  world.heaven.uniforms.uDay.value = d
  world.heaven.uniforms.uSun.value.set(-0.45, 0.3 + d * 0.25, -0.8).normalize()
  world.water.uDay.value = d
  world.fireflies.visible = d < 0.4 && !indoor
  renderer.toneMappingExposure = 1.15 - d * 0.1
  bloom.strength = 0.75 - d * 0.5
  bloom.threshold = 0.85 + d * 0.25

  // Keep the torch in the striking hand.
  fill.position.copy(p).lerp(camera.position,.32)
  fill.position.y=p.y+2.45
  fill.intensity=(1-d)*4.8
  const carry = !game.sleeping && !roam
  torch.visible = carry
  torch.userData.flicker(t)
  torch.getWorldQuaternion(torch.userData.q ||= new THREE.Quaternion())
  torch.userData.flames.quaternion.copy(torch.userData.q).invert()   // flames always rise
  const face = hero.root.rotation.y
  torch.userData.flames.getWorldPosition(torchLight.position)
  torchLight.position.y+=.38
  torchLight.position.x+=Math.sin(face)*.24
  torchLight.position.z+=Math.cos(face)*.24
  if (indoor) for (const axis of ['x', 'z']) torchLight.position[axis] = THREE.MathUtils.clamp(torchLight.position[axis], -4.3, 4.3)   // no glare on walls
  torchLight.intensity = carry ? (1 - d) * (12 + Math.sin(t * 17) * 1.2 + Math.sin(t * 43)) : 0

  {
    if(m.type==='door' && (t%3.2<.32 || (t%3.2>.58 && t%3.2<.9))) signal.visible=true
    else signal.visible=false
  }
  const fireAt = missions.findIndex(x => x.type === 'fire')
  hearthLight.intensity = (game.index > fireAt ? 16 : candles * 2) + Math.sin(t * 11)
  for (const g of props) if (g.visible && g.flame?.userData !== undefined && g.flame.children.length === 3) g.flame.children.forEach((c, i) => { if (c.material.blending === THREE.AdditiveBlending) c.scale.y = 1 + Math.sin(t * 17 + i * 2) * 0.22 })

  // The house stays closed around you. The door swings shut unless you walk up to it.
  const door = world.house.door
  const open = world.house.doorBox.off && (!indoor || Math.hypot(p.x, p.z - 5.4) < 2.4)
  door.rotation.y += ((open ? -2 : 0) - door.rotation.y) * Math.min(1, dt * 6)
  roomLight.intensity = indoor ? (night ? 1.5 + lit * 2 : 8) : 0
  return { indoor, night }
}

const roomLight = new THREE.PointLight(0xffc58a, 0, 13, 1.2)   // soft fill while you are indoors
roomLight.position.set(0, 3, 0)
scene.add(roomLight)

// How far the camera can pull back from `from` before it would pass through something.
function clearDistance(from, dir, distance, indoor) {
  if (indoor) {   // stay between the walls, floor and ceiling
    let reach = distance
    for (const [axis, low, high] of [['x', -5.05, 5.05], ['z', -5.05, 5.05], ['y', 0.35, 3.1]]) {
      if (dir[axis] > 1e-4) reach = Math.min(reach, (high - from[axis]) / dir[axis])
      if (dir[axis] < -1e-4) reach = Math.min(reach, (low - from[axis]) / dir[axis])
    }
    return Math.max(0, reach)
  }
  for (let d = 0.4; d <= distance; d += 0.2) {
    const x = from.x + dir.x * d, y = from.y + dir.y * d, z = from.z + dir.z * d
    const wall = y < 5 && boxes.some(b => !b.off && x > b.x1 - 0.3 && x < b.x2 + 0.3 && z > b.z1 - 0.3 && z < b.z2 + 0.3)
    if (wall || y < height(x, z) + 0.3) return Math.max(0.4, d - 0.4)
  }
  return distance
}

function updateCamera(dt, indoor) {
  const p = hero.root.position
  const distance = indoor ? Math.min(zoom, 4.5) : foes.length ? zoom + 1.2 : zoom
  const pace=Math.min(1,velocity.length()/6.9)
  const target = new V(p.x, p.y + 1.43 + Math.sin(footDistance*6.83)*pace*.024, p.z)
  camera.fov += ((indoor||firstPerson?72:54+pace*6)-camera.fov)*(1-Math.exp(-dt*5))
  camera.updateProjectionMatrix()
  if (indoor) { target.x = THREE.MathUtils.clamp(target.x, -5, 5); target.z = THREE.MathUtils.clamp(target.z, -5, 5) }
  const offset = new V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
  const reach = firstPerson ? 0 : clearDistance(target, offset, distance, indoor)
  const want = target.clone().addScaledVector(offset, reach)
  // Snap indoors and in first person so the view never drifts through a wall.
  if (indoor || wasIndoor || firstPerson) camera.position.copy(want)
  else camera.position.lerp(want, 1 - Math.exp(-18 * dt))
  wasIndoor = indoor
  hero.root.visible = !firstPerson && reach > 1.1   // your own head would fill the screen
  if (game.shake > 0.01) {
    if (!indoor) { camera.position.x += (Math.random() - 0.5) * game.shake * 0.4; camera.position.y += (Math.random() - 0.5) * game.shake * 0.4 }
    game.shake *= Math.exp(-9 * dt)
  }
  sightTarget.value.copy(target)
  camera.lookAt(camera.position.clone().sub(offset))
}

const radar = $('radar').getContext('2d')
function drawRadar(dest) {
  const p = hero.root.position, s = 4.2
  radar.save(); radar.clearRect(0, 0, 360, 360)
  radar.beginPath(); radar.arc(180, 180, 176, 0, 7); radar.clip()
  radar.fillStyle = '#20362c'; radar.fillRect(0, 0, 360, 360)
  radar.translate(180, 180); radar.rotate(yaw); radar.scale(s, s); radar.translate(-p.x, -p.z)
  radar.fillStyle = '#1f6079'; radar.fillRect(27, -200, 10, 400)
  for(let x=Math.floor(p.x)-43;x<p.x+43;x+=3)for(let z=Math.floor(p.z)-43;z<p.z+43;z+=3){
    if(coast(x,z)<6)radar.fillRect(x,z,3.1,3.1)
  }
  radar.fillStyle='#80ffdb'
  for(const q of wild.tasks)if(q.ready)radar.fillRect(q.x-1.6,q.z-1.6,3.2,3.2)
  for(const z of [-105,-20,86])radar.fillRect(25,z-1,14,2)
  radar.strokeStyle = '#a68c62'; radar.lineWidth = 2.6; radar.lineCap = 'round'; radar.beginPath()
  for (const [a, b, c, d] of [[0, 40, 0, 6], [0, -6, 0, -33], [-22, -13, 22, -13], [-13, 3, 13, 3], [13, -13, 40, -20], [-13, -13, -23, -27], [-13, 3, -24, 15]]) { radar.moveTo(a, b); radar.lineTo(c, d) }
  radar.stroke()
  radar.fillStyle = '#c8a46a'; radar.fillRect(-5.5, -5.5, 11, 11)
  for (const [x, z] of [[-14, -2], [15, -3], [-15, -20], [15, -22]]) radar.fillRect(x - 3, z - 3, 6, 6)
  radar.fillStyle = '#8a8274'; radar.fillRect(-6, -58, 12, 23)
  radar.fillStyle = '#ff5b4d'
  for (const f of foes) if (f.dying < 0) { radar.beginPath(); radar.arc(f.actor.root.position.x, f.actor.root.position.z, f.kind === 'boss' ? 2 : 1, 0, 7); radar.fill() }
  radar.restore()
  const a = Math.atan2(dest.x - p.x, dest.z - p.z) - yaw, d = Math.min(158, Math.hypot(dest.x - p.x, dest.z - p.z) * s)
  radar.fillStyle = '#ffc94a'; radar.strokeStyle = '#221a08'; radar.lineWidth = 4
  if(!roam||wild.focus){radar.beginPath(); radar.arc(180 + Math.sin(a) * d, 180 + Math.cos(a) * d, 12, 0, 7); radar.fill(); radar.stroke()}
  radar.save(); radar.translate(180, 180); radar.rotate(yaw - hero.root.rotation.y + Math.PI)
  radar.fillStyle = '#fff'; radar.beginPath(); radar.moveTo(0, -18); radar.lineTo(12, 13); radar.lineTo(0, 7); radar.lineTo(-12, 13); radar.closePath(); radar.stroke(); radar.fill(); radar.restore()
  radar.fillStyle = '#fff'; radar.font = 'bold 26px sans-serif'; radar.textAlign = 'center'; radar.textBaseline = 'middle'
  radar.fillText('N', 180 + Math.sin(yaw) * 154, 180 - Math.cos(yaw) * 154)
}

function updateHud(dt) {
  const p = hero.root.position, m = mission()
  $('hp').style.width = game.hp + '%'
  $('sp').style.width = game.stamina + '%'
  const boss = foes.find(f => f.kind === 'boss')
  $('boss').hidden = !boss
  if(boss) $('boss').firstElementChild.textContent=boss.name
  if (boss) $('bossHp').style.width = Math.max(0, boss.hp / boss.max * 100) + '%'
  const left = foes.filter(f => f.dying < 0).length
  const clock = m.c === 3 && game.timer > 0 ? `Sunset in ${Math.ceil(game.timer)}s` : ''
  $('status').textContent = left ? `${left} ${left > 1 ? 'enemies' : 'enemy'}` : (clock||'Tab   Island map')

  const target = nearestFoe(60)
  const task=wild.focus
  const goal=task||m
  $('chapter').textContent=task?task.name:roam?'Island journal':('Chapter '+m.c+' / '+CHAPTERS[m.c])
  $('goal').textContent=task?task.action:roam?wild.done.length+' / 12 discoveries':m.label
  const dest = target ? target.actor.root.position : new V(goal.x,height(goal.x,goal.z),goal.z)
  beacon.visible = !left && (!roam||!!task)
  beacon.position.copy(dest)
  ring.rotation.y += dt
  ring.scale.setScalar(1 + Math.sin(performance.now() * 0.004) * 0.08)
  const dist = Math.hypot(dest.x - p.x, dest.z - p.z)
  beam.visible = dist > 4

  const marker = $('marker')
  const screen = dest.clone(); screen.y += target ? 2.6 : 2.2; screen.project(camera)
  const behind = screen.z > 1
  let x = (screen.x * (behind ? -1 : 1) + 1) / 2 * innerWidth, y = (1 - screen.y * (behind ? -1 : 1)) / 2 * innerHeight
  if (behind) y = innerHeight - 90
  marker.style.left = THREE.MathUtils.clamp(x, 50, innerWidth - 50) + 'px'
  marker.style.top = THREE.MathUtils.clamp(y, 60, innerHeight - 90) + 'px'
  marker.classList.toggle('enemy', !!target)
  marker.firstElementChild.textContent = Math.ceil(dist) + ' m'
  marker.hidden = roam&&!task || dist < 2.4 || bannerTime > 0
  drawRadar(dest)

  if (bannerTime > 0 && (bannerTime -= dt) <= 0) $('banner').classList.remove('on')
  if (lineTime > 0) {
    lineTime -= dt
    if (typed < lineText.length) { typed = Math.min(lineText.length, typed + dt * 45); $('line').textContent = lineText.slice(0, typed | 0) }
    if (lineTime <= 0) $('talk').hidden = true
  }
  const hurtBox = $('hurt')
  hurtBox.style.opacity = Math.max(game.hp < 30 ? 0.45 : 0, +hurtBox.style.opacity - dt * 2.5)
}

const clock = new THREE.Clock()
let time = 0
function frame() {
  requestAnimationFrame(frame)
  let dt = Math.min(0.05, clock.getDelta())
  if (game.mode === 'menu' && $('menuTitle').textContent === 'Paused') { composer.render(); return }
  time += dt
  world.wind.value = time

  if (game.freeze > 0) { game.freeze -= dt; dt *= 0.08 }
  if (game.mode === 'play') {
    updateHero(dt, time)
    if(game.mode==='play')updateFoes(dt)
  }
  hero.update(dt)
  for (const k in cast) if (cast[k].actor) cast[k].actor.update(dt)
  if (cast.naga.visible) { cast.naga.position.y = -0.4 + Math.sin(time * 1.3) * 0.18; cast.naga.rotation.z = Math.sin(time * 0.9) * 0.05 }
  for (const s of sparks) {
    s.life -= dt; s.v.y -= 14 * dt; s.mesh.position.addScaledVector(s.v, dt); s.mesh.scale.setScalar(Math.max(0.01, s.life * 2))
    if (s.life <= 0) scene.remove(s.mesh)
  }
  sparks = sparks.filter(s => s.life > 0)
  slash.material.opacity = Math.max(0, slash.material.opacity - dt * 6)

  if (game.sleeping) {
    game.sleeping = Math.max(0, game.sleeping - dt)
    $('fade').style.opacity = Math.min(1, Math.sin(Math.PI * (1 - game.sleeping / 3.2)) * 1.6)
    if (!game.sleeping) { $('fade').style.opacity = 0; hero.release(); hero.loop('Idle'); hero.root.position.set(-2.4, height(-2.4, 2), 2); banner('Morning — Level 2') }
  }

  const { indoor, night } = updateLight(dt, time)
  if(film)shoot()
  else if (game.mode === 'title') {
    const a = Math.sin(time * 0.12) * 0.35
    camera.position.set(hero.root.position.x + Math.sin(a) * 4.6 + 0.6, hero.root.position.y + 2, hero.root.position.z + Math.cos(a) * 4.6)
    sightTarget.value.copy(hero.root.position).y+=1.3
    camera.lookAt(hero.root.position.x - 1.5, hero.root.position.y + 1.3, hero.root.position.z)
  } else {
    updateCamera(dt, indoor)
    updateHud(dt)
  }
  world.heaven.mesh.position.copy(camera.position)
  mix(game.mode==="play")
  composer.render()
}

async function boot() {
  world = buildWorld(scene)
  wild=island(scene)
  await loadModels(f => $('menuText').textContent = `Waking the island… ${Math.round(f * 100)}%`)
  hero = new Actor('Rogue')

  torch = makeTorch()
  torch.position.y = -0.25
  hero.body.getObjectByName('handslotr').add(torch)
  hero.root.position.set(0, height(0, 33), 33)
  hero.root.rotation.y = 0.25
  hero.loop('Idle')
  scene.add(hero.root)
  props = missions.map(makeProp)
  props.forEach((g, i) => g.visible = ['wax', 'fire', 'well'].includes(missions[i].type))
  props.forEach(g => { if (g.flame) g.flame.visible = false })
  buildCast()
  for (const k in cast) if (cast[k].actor) cast[k].actor.root.visible = false
  cast.naga.visible = false
  // Small furnishings that make the house feel lived in.
  for (const [name, x, z, ry, s] of [['shelf_large', -2.2, -4.9, 0, 0.55], ['barrel_large', 4.4, -4.4, 0, 0.55], ['table_medium', 3.4, -1.9, 0, 0.55], ['stool', 2.3, -1.6, 0, 0.7], ['crates_stacked', 4.3, 4.3, 0.3, 0.45], ['barrel_small_stack', 12.2, 2.2, 0.5, 0.7], ['keg', -10.6, -6, 1, 0.7], ['crates_stacked', -10.4, 2.4, 0.2, 0.6]]) {
    const o = prop(name, s); o.position.set(x, height(x, z) + (name === 'shelf_large' ? 1.3 : 0), z); o.rotation.y = ry; scene.add(o)
    if (name !== 'shelf_large') circles.push({ x, z, r: 0.55 })
  }
  game.mode = 'title'
  function title(){
  const buttons = [['Begin the journey', () => start(false)],['Explore island',explore],['Settings',()=>settings(title)]]
  if (readSave()) buttons.unshift(['Continue', () => start(true)])
  menu('Yaksha<br>Dupata', 'I called for Seya. When the forest answered, it used my voice.', buttons, true)
  game.mode = 'title'
  }
  title()
  frame()
  window.debug = { keys, blocked, game, hero, missions, foes: () => foes, jump(i) { game.index = i; const m = missions[i]; hero.root.position.set(m.x, height(m.x, m.z + 5), m.z + 5); setup(true) }, start, view(y, p, z) { yaw = y; pitch = p; zoom = z }, attack }
}
boot()
