import * as THREE from 'three'

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

/** Seeded PRNG so procedural textures are stable between mounts. */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function softSpriteTexture() {
  const c = canvas(128, 128)
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Dark engineered wood: long planks with grain, used for table and stage. */
export function woodTexture(seed = 3, planks = 8, tint = '#2a1710') {
  const W = 1024
  const c = canvas(W, W)
  const g = c.getContext('2d')!
  const r = rng(seed)
  g.fillStyle = tint
  g.fillRect(0, 0, W, W)
  const pw = W / planks
  for (let p = 0; p < planks; p++) {
    const shade = 0.75 + r() * 0.5
    g.fillStyle = `rgba(${Math.floor(60 * shade)},${Math.floor(34 * shade)},${Math.floor(22 * shade)},1)`
    g.fillRect(p * pw, 0, pw - 2, W)
    for (let i = 0; i < 70; i++) {
      const x = p * pw + r() * pw
      g.strokeStyle = `rgba(${r() > 0.5 ? '15,6,4' : '110,66,40'},${0.04 + r() * 0.1})`
      g.lineWidth = 0.5 + r() * 1.5
      g.beginPath()
      g.moveTo(x, 0)
      let xx = x
      for (let y = 0; y < W; y += 64) {
        xx += (r() - 0.5) * 6
        g.lineTo(xx, y)
      }
      g.stroke()
    }
    g.fillStyle = 'rgba(0,0,0,0.55)'
    g.fillRect(p * pw + pw - 2, 0, 2, W)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

/** Spiral candle stripes. */
export function candleTexture(base = '#f1e7d6', stripe = '#c9a45e') {
  const c = canvas(64, 256)
  const g = c.getContext('2d')!
  g.fillStyle = base
  g.fillRect(0, 0, 64, 256)
  g.fillStyle = stripe
  g.save()
  g.translate(0, 0)
  for (let i = -4; i < 12; i++) {
    g.beginPath()
    g.moveTo(0, i * 32)
    g.lineTo(64, i * 32 - 32)
    g.lineTo(64, i * 32 - 20)
    g.lineTo(0, i * 32 + 12)
    g.closePath()
    g.fill()
  }
  g.restore()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/** Back wall: deep wine damask-ish vertical gradient with faint panel lines. */
export function wallTexture() {
  const c = canvas(512, 512)
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#12060a')
  grad.addColorStop(0.55, '#2b0c15')
  grad.addColorStop(1, '#190a0d')
  g.fillStyle = grad
  g.fillRect(0, 0, 512, 512)
  g.strokeStyle = 'rgba(216,184,120,0.06)'
  g.lineWidth = 2
  for (let x = 0; x < 512; x += 128) {
    g.strokeRect(x + 14, 30, 100, 450)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Spatula-streaked buttercream, used as a bump map. */
export function creamBump(seed = 8) {
  const c = canvas(512, 256)
  const g = c.getContext('2d')!
  const r = rng(seed)
  g.fillStyle = '#808080'
  g.fillRect(0, 0, 512, 256)
  for (let i = 0; i < 420; i++) {
    const y = r() * 256
    const x = r() * 512
    const len = 40 + r() * 220
    g.strokeStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.09})`
    g.lineWidth = 1 + r() * 3
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + len, y + (r() - 0.5) * 4)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(4, 1)
  return t
}
