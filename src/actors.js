import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

export const SCALE = 0.75
const models = {}

export async function loadModels(progress) {
  const loader = new GLTFLoader(), names = Object.keys(window.ASSETS)
  let done = 0
  for (const name of names) {
    const bytes = Uint8Array.from(atob(window.ASSETS[name]), c => c.charCodeAt(0))
    models[name] = await loader.parseAsync(bytes.buffer, '')
    progress(++done / names.length)
  }
}

export function prop(name, scale = 1) {
  const o = models[name].scene.clone(true)
  o.scale.setScalar(scale)
  o.traverse(n => { if (n.isMesh) n.castShadow = n.receiveShadow = true })
  return o
}

const GEAR = /Knife|Crossbow|Throwable|Sword|Shield|Axe|Mug|Spellbook|Wand|Staff|Blade|Quiver/

export class Actor {
  constructor(model, { scale = SCALE, tint, skeleton = false } = {}) {
    this.root = new THREE.Group()
    this.body = clone(models[model].scene)
    this.body.scale.setScalar(scale)
    this.root.add(this.body)
    this.body.traverse(n => {
      if (GEAR.test(n.name)) n.visible = false
      if (!n.isMesh) return
      n.castShadow = n.receiveShadow = true
      n.frustumCulled = false
      n.material = n.material.clone()
      if (tint) n.material.color.set(tint)
    })
    this.materials = []
    this.body.traverse(n => { if (n.isMesh) this.materials.push(n.material) })
    this.mixer = new THREE.AnimationMixer(this.body)
    this.clips = Object.fromEntries([...models.Rogue_Hooded.animations, ...(skeleton ? models.Skeleton_Warrior.animations : [])].map(c => [c.name, c]))
    this.current = null
    this.busy = 0       // seconds left of a one-shot animation
    this.flash = 0
  }

  // Put a weapon from another character model into this one's hand.
  equip(model, mesh, hand = 'r') {
    const source = models[model].scene.getObjectByName(mesh)
    const slot = this.body.getObjectByName('handslot' + hand)
    if (!source || !slot) return null
    const item = source.clone(true)
    item.visible = true
    item.traverse(n => { n.visible = true; if (n.isMesh) n.castShadow = true })
    slot.add(item)
    return item
  }

  loop(name, fade = 0.18, speed = 1) {
    if (this.busy > 0) return
    const action = this.mixer.clipAction(this.clips[name])
    action.timeScale = speed
    if (this.current === action) return
    action.reset().setLoop(THREE.LoopRepeat).setEffectiveWeight(1).fadeIn(fade).play()
    this.current?.fadeOut(fade)
    this.current = action
  }

  // Play once; returns its duration in seconds.
  once(name, { speed = 1, fade = 0.1, hold = false, trim = 0 } = {}) {
    const clip = this.clips[name], action = this.mixer.clipAction(clip)
    action.reset().setLoop(THREE.LoopOnce).setEffectiveWeight(1).fadeIn(fade).play()
    action.timeScale = speed
    action.clampWhenFinished = true
    if (this.current && this.current !== action) this.current.fadeOut(fade)
    this.current = action
    const time = clip.duration / speed
    this.busy = hold ? Infinity : Math.max(0.05, time - trim)
    return time
  }

  release() { this.busy = 0 }

  hurtFlash() { this.flash = 0.16 }

  update(dt) {
    this.busy = Math.max(0, this.busy - dt)
    if (this.flash > 0 || this.lit) {
      this.flash = Math.max(0, this.flash - dt)
      this.lit = this.flash > 0
      for (const m of this.materials) m.emissive.setScalar(this.flash * 1.6)
    }
    this.mixer.update(dt)
  }

  face(angle, dt, rate = 14) {
    const d = angle - this.root.rotation.y
    this.root.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-rate * dt))
  }
}

export function makeTorch() {
  const g = new THREE.Group()
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x4a2f18, roughness: 0.9 }))
  stick.position.y = 0.25
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x2a1c10, roughness: 1 }))
  wrap.position.y = 0.85
  g.add(stick, wrap)
  const flames = new THREE.Group()
  flames.position.y = 1.0
  const parts = [[0.17, 0.55, 0xff5a10, 0.85], [0.11, 0.4, 0xffa424, 0.95], [0.06, 0.26, 0xfff0b0, 1]].map(([r, h, color, opacity]) => {
    const geo = new THREE.SphereGeometry(1, 10, 10), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = Math.max(0, y)
      p.setXYZ(i, p.getX(i) * r * (1 - t * 0.85), y * (y > 0 ? h : r), p.getZ(i) * r * (1 - t * 0.85))
    }
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }))
    flames.add(m)
    return m
  })
  g.add(flames)
  g.userData.flames = flames
  g.userData.flicker = t => parts.forEach((m, i) => {
    m.scale.set(1 + Math.sin(t * 23 + i * 2) * 0.12, 1 + Math.sin(t * 17 + i) * 0.2 + Math.sin(t * 31) * 0.08, 1 + Math.cos(t * 19 + i) * 0.12)
    m.position.x = Math.sin(t * 13 + i) * 0.02
  })
  return g
}
