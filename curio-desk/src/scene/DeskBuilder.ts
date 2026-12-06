import * as THREE from 'three'
import type { Artwork } from '../types/artwork.ts'

export interface InteractableArtifact {
  readonly id: string
  readonly artwork: Artwork
  readonly group: THREE.Group
  readonly basePosition: THREE.Vector3
  readonly baseRotation: THREE.Euler
  readonly hoverLiftY: number
  readonly hoverTiltX: number
  readonly hoverTiltZ: number
  readonly highlightMaterials: THREE.MeshStandardMaterial[]
  hoverProgress: number
}

export interface DeskBuildResult {
  readonly root: THREE.Group
  readonly artifacts: InteractableArtifact[]
  dispose(): void
}

const DESK_WIDTH = 4.6
const DESK_DEPTH = 2.8
const DESK_THICKNESS = 0.14

const PLACEHOLDER_ARTWORKS: readonly Artwork[] = [
  {
    id: 'sketch-study-01',
    title: 'Midnight Fern & Lantern Study',
    category: 'rough-sketches',
    type: '2d',
    medium: 'Graphite & sepia ink on 250gsm cotton paper',
    date: '2026',
    placeholderVariant: 'sketch-card-portrait',
    deskPosition: [-0.88, 0, 0.22],
    deskRotation: [0, 0.17, 0],
    story: 'Quick late-night ink sketch drawn under the desk lamp.',
    btsImages: [],
  },
  {
    id: 'original-study-02',
    title: 'Dusk Over Pine Ridge',
    category: 'originals',
    type: '2d',
    medium: 'Gouache & dry brush on cold-press card',
    date: '2026',
    placeholderVariant: 'sketch-card-landscape',
    deskPosition: [0.8, 0, 0.16],
    deskRotation: [0, -0.22, 0],
    story: 'Small nocturnal color study exploring warm cabin light against slate blues.',
    btsImages: [],
  },
  {
    id: 'origami-crane-03',
    title: 'Faceted Paper Bird',
    category: 'paper-origami',
    type: '3d',
    medium: 'Hand-folded 90gsm warm sage-ivory paper',
    date: '2026',
    placeholderVariant: 'origami-polyhedron',
    deskPosition: [0.05, 0, -0.28],
    deskRotation: [0, 0.36, 0],
    story: 'An angular paper study folded from a single square sheet.',
    btsImages: [],
  },
  {
    id: 'clay-totem-04',
    title: 'Quiet Studio Spirit',
    category: 'weird-art',
    type: '3d',
    medium: 'Hand-pinched terracotta air-dry clay',
    date: '2026',
    placeholderVariant: 'clay-trinket-totem',
    deskPosition: [-0.84, 0, -0.46],
    deskRotation: [0, 0.48, 0],
    story: 'A small lopsided clay companion sculpted between drawings.',
    btsImages: [],
  },
  {
    id: 'clay-vessel-05',
    title: 'Pinch Dish with Studio Pebbles',
    category: 'weird-art',
    type: '3d',
    medium: 'Raw stoneware-toned air-dry clay',
    date: '2026',
    placeholderVariant: 'clay-trinket-vessel',
    deskPosition: [-0.08, 0, 0.34],
    deskRotation: [0, -0.42, 0],
    story: 'A shallow thumb-pinched bowl holding two leftover clay beads.',
    btsImages: [],
  },
]

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createCanvasBuffer(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Failed to acquire 2D context for procedural texture')
  }
  return { canvas, ctx }
}

interface WoodTextureSet {
  colorMap: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
}

function createWoodTextures(maxAnisotropy: number): WoodTextureSet {
  const width = 1024
  const height = 1024
  const rand = createSeededRandom(4217)

  const { canvas: colorCanvas, ctx: cCtx } = createCanvasBuffer(width, height)
  const { canvas: roughCanvas, ctx: rCtx } = createCanvasBuffer(width, height)
  const { canvas: bumpCanvas, ctx: bCtx } = createCanvasBuffer(width, height)

  // Base neutral fills for roughness (satin-matte wood) and bump
  rCtx.fillStyle = 'rgb(198, 198, 198)'
  rCtx.fillRect(0, 0, width, height)
  bCtx.fillStyle = 'rgb(128, 128, 128)'
  bCtx.fillRect(0, 0, width, height)

  const plankCount = 6
  const plankHeight = height / plankCount
  const plankPalettes: ReadonlyArray<readonly [number, number, number]> = [
    [92, 60, 38],
    [82, 52, 33],
    [98, 65, 42],
    [87, 56, 35],
    [95, 62, 39],
    [79, 50, 31],
  ]

  for (let p = 0; p < plankCount; p++) {
    const y0 = Math.round(p * plankHeight)
    const ph = Math.ceil(plankHeight)
    const [br, bg, bb] = plankPalettes[p % plankPalettes.length]

    // Subtle lengthwise tonal gradient per plank
    const grad = cCtx.createLinearGradient(0, y0, width, y0 + ph)
    grad.addColorStop(0, `rgb(${br - 6}, ${bg - 5}, ${bb - 4})`)
    grad.addColorStop(0.5, `rgb(${br + 5}, ${bg + 3}, ${bb + 1})`)
    grad.addColorStop(1, `rgb(${br - 8}, ${bg - 6}, ${bb - 5})`)
    cCtx.fillStyle = grad
    cCtx.fillRect(0, y0, width, ph)

    // Layered sinusoidal wood grain fibers
    const fiberCount = 64
    const knotX = (0.18 + rand() * 0.64) * width
    const knotY = y0 + (0.25 + rand() * 0.5) * ph
    const hasKnot = p === 1 || p === 3 || p === 4

    for (let f = 0; f < fiberCount; f++) {
      const baseLineY = y0 + (f / fiberCount) * ph
      const toneShift = (rand() - 0.5) * 26
      const fr = Math.max(18, Math.min(255, Math.round(br + toneShift)))
      const fg = Math.max(12, Math.min(255, Math.round(bg + toneShift * 0.78)))
      const fb = Math.max(8, Math.min(255, Math.round(bb + toneShift * 0.56)))
      const alpha = 0.24 + rand() * 0.28
      const lineWidth = 1.1 + rand() * 2.4
      const freq = 0.004 + rand() * 0.005
      const phase = rand() * Math.PI * 2
      const amp = 1.8 + rand() * 4.5

      cCtx.beginPath()
      bCtx.beginPath()
      rCtx.beginPath()

      for (let x = 0; x <= width; x += 16) {
        let offsetY = Math.sin(x * freq + phase) * amp
        if (hasKnot) {
          const dx = x - knotX
          const dy = baseLineY - knotY
          const dist = Math.hypot(dx * 0.55, dy)
          if (dist < 64) {
            const push = (1 - dist / 64) * 14
            offsetY += dy >= 0 ? push : -push
          }
        }
        const y = Math.max(y0 + 1, Math.min(y0 + ph - 1, baseLineY + offsetY))
        if (x === 0) {
          cCtx.moveTo(x, y)
          bCtx.moveTo(x, y)
          rCtx.moveTo(x, y)
        } else {
          cCtx.lineTo(x, y)
          bCtx.lineTo(x, y)
          rCtx.lineTo(x, y)
        }
      }

      cCtx.strokeStyle = `rgba(${fr}, ${fg}, ${fb}, ${alpha})`
      cCtx.lineWidth = lineWidth
      cCtx.stroke()

      const bumpVal = Math.round(128 + toneShift * 0.7)
      bCtx.strokeStyle = `rgba(${bumpVal}, ${bumpVal}, ${bumpVal}, 0.28)`
      bCtx.lineWidth = lineWidth * 0.8
      bCtx.stroke()

      const roughVal = Math.round(196 - toneShift * 0.45)
      rCtx.strokeStyle = `rgba(${roughVal}, ${roughVal}, ${roughVal}, 0.22)`
      rCtx.lineWidth = lineWidth
      rCtx.stroke()
    }

    // Subtle organic wood knot
    if (hasKnot) {
      for (let ring = 4; ring >= 1; ring--) {
        cCtx.beginPath()
        cCtx.ellipse(
          knotX,
          knotY,
          ring * 7.5,
          ring * 3.2,
          (rand() - 0.5) * 0.12,
          0,
          Math.PI * 2,
        )
        cCtx.fillStyle = `rgba(38, 22, 13, ${0.14 + (5 - ring) * 0.08})`
        cCtx.fill()
      }
    }

    // Fine plank seam groove + warm top bevel catch-light
    cCtx.fillStyle = 'rgba(22, 13, 8, 0.85)'
    cCtx.fillRect(0, y0, width, 3)
    cCtx.fillStyle = 'rgba(138, 96, 62, 0.16)'
    cCtx.fillRect(0, y0 + 3, width, 2)

    bCtx.fillStyle = 'rgb(42, 42, 42)'
    bCtx.fillRect(0, y0, width, 4)

    rCtx.fillStyle = 'rgb(245, 245, 245)'
    rCtx.fillRect(0, y0, width, 5)
  }

  // Subtle lived-in center patina (warmer and slightly smoother where hands work)
  const patinaGrad = cCtx.createRadialGradient(
    width * 0.5,
    height * 0.52,
    width * 0.05,
    width * 0.5,
    height * 0.52,
    width * 0.48,
  )
  patinaGrad.addColorStop(0, 'rgba(145, 98, 58, 0.09)')
  patinaGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0)')
  patinaGrad.addColorStop(1, 'rgba(16, 10, 6, 0.24)')
  cCtx.fillStyle = patinaGrad
  cCtx.fillRect(0, 0, width, height)

  const roughPatina = rCtx.createRadialGradient(
    width * 0.5,
    height * 0.52,
    width * 0.06,
    width * 0.5,
    height * 0.52,
    width * 0.46,
  )
  roughPatina.addColorStop(0, 'rgba(162, 162, 162, 0.35)')
  roughPatina.addColorStop(1, 'rgba(225, 225, 225, 0.2)')
  rCtx.fillStyle = roughPatina
  rCtx.fillRect(0, 0, width, height)

  // Micro studio wear scratches & grain pores
  for (let i = 0; i < 900; i++) {
    const x = rand() * width
    const y = rand() * height
    const len = 8 + rand() * 34
    const isLight = rand() > 0.7
    cCtx.fillStyle = isLight
      ? 'rgba(146, 104, 68, 0.07)'
      : 'rgba(28, 16, 10, 0.14)'
    cCtx.fillRect(x, y, len, 1)
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas)
  colorMap.colorSpace = THREE.SRGBColorSpace
  colorMap.wrapS = THREE.RepeatWrapping
  colorMap.wrapT = THREE.RepeatWrapping
  colorMap.anisotropy = maxAnisotropy

  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.anisotropy = maxAnisotropy

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.anisotropy = maxAnisotropy

  return { colorMap, roughnessMap, bumpMap }
}

function drawPaperBase(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  seed: number,
  baseColor: string,
): void {
  const rand = createSeededRandom(seed)
  ctx.fillStyle = baseColor
  ctx.fillRect(0, 0, width, height)

  // Subtle warm edge aging
  const vignette = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.28,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72,
  )
  vignette.addColorStop(0, 'rgba(255, 252, 245, 0.14)')
  vignette.addColorStop(1, 'rgba(154, 128, 96, 0.24)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, width, height)

  // Paper cotton fibers and subtle tooth speckles
  for (let i = 0; i < 1600; i++) {
    const x = rand() * width
    const y = rand() * height
    const radius = 0.5 + rand() * 1.3
    ctx.fillStyle =
      rand() > 0.45 ? 'rgba(128, 108, 86, 0.08)' : 'rgba(255, 250, 240, 0.12)'
    ctx.fillRect(x, y, radius, radius)
  }

  for (let i = 0; i < 180; i++) {
    const x = rand() * width
    const y = rand() * height
    const angle = rand() * Math.PI * 2
    const len = 4 + rand() * 12
    ctx.strokeStyle = 'rgba(140, 122, 98, 0.09)'
    ctx.lineWidth = 0.7
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len)
    ctx.stroke()
  }
}

function createPortraitSketchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512
  const height = 672
  const { canvas, ctx } = createCanvasBuffer(width, height)
  drawPaperBase(ctx, width, height, 1009, '#efe5d2')

  // Hand-ruled graphite border
  ctx.strokeStyle = 'rgba(72, 62, 53, 0.45)'
  ctx.lineWidth = 2
  ctx.strokeRect(34, 34, width - 68, height - 68)
  ctx.strokeStyle = 'rgba(72, 62, 53, 0.22)'
  ctx.lineWidth = 1
  ctx.strokeRect(42, 42, width - 84, height - 84)

  // Botanical fern / lantern study in sepia-graphite ink
  ctx.save()
  ctx.strokeStyle = '#3b332c'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Central curving stem
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.moveTo(230, 560)
  ctx.bezierCurveTo(222, 430, 275, 290, 266, 132)
  ctx.stroke()

  // Delicate paired fronds along stem
  for (let i = 0; i < 11; i++) {
    const t = i / 10
    const stemX = 230 + Math.sin(t * 2.2) * 32
    const stemY = 505 - t * 335
    const span = (1 - t * 0.62) * 110
    const rise = 24 + (1 - t) * 16

    for (const dir of [-1, 1]) {
      ctx.lineWidth = 2 - t * 0.7
      ctx.strokeStyle = 'rgba(56, 48, 42, 0.85)'
      ctx.beginPath()
      ctx.moveTo(stemX, stemY)
      ctx.quadraticCurveTo(
        stemX + dir * span * 0.55,
        stemY - rise * 0.9,
        stemX + dir * span,
        stemY - rise * 0.35,
      )
      ctx.stroke()

      // Fine graphite hatch shading under frond
      ctx.lineWidth = 0.9
      ctx.strokeStyle = 'rgba(84, 72, 60, 0.42)'
      for (let h = 1; h <= 4; h++) {
        const ht = h / 5
        const hx = stemX + dir * span * ht
        const hy = stemY - rise * Math.sin(ht * Math.PI) * 0.55
        ctx.beginPath()
        ctx.moveTo(hx, hy)
        ctx.lineTo(hx + dir * 8, hy + 11)
        ctx.stroke()
      }
    }
  }

  // Faint compass arc & study margin notes
  ctx.strokeStyle = 'rgba(98, 82, 66, 0.28)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(262, 275, 138, 0.2, Math.PI * 1.45)
  ctx.stroke()

  // Subtle handwritten-like margin ticks in bottom right
  ctx.strokeStyle = 'rgba(66, 56, 48, 0.52)'
  ctx.lineWidth = 1.5
  for (let row = 0; row < 3; row++) {
    const y = 576 + row * 14
    const len = 72 - row * 14
    ctx.beginPath()
    ctx.moveTo(width - 134, y)
    ctx.bezierCurveTo(
      width - 110,
      y - 3,
      width - 90,
      y + 3,
      width - 134 + len,
      y - 1,
    )
    ctx.stroke()
  }
  ctx.restore()

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = maxAnisotropy
  return texture
}

function createLandscapeGouacheTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const width = 672
  const height = 480
  const { canvas, ctx } = createCanvasBuffer(width, height)
  drawPaperBase(ctx, width, height, 2029, '#f2e8d6')

  const pad = 42
  const innerW = width - pad * 2
  const innerH = height - pad * 2

  ctx.save()
  ctx.beginPath()
  ctx.rect(pad, pad, innerW, innerH)
  ctx.clip()

  // Nocturnal gouache sky gradient
  const skyGrad = ctx.createLinearGradient(0, pad, 0, pad + innerH * 0.72)
  skyGrad.addColorStop(0, '#232939')
  skyGrad.addColorStop(0.55, '#3b3a4a')
  skyGrad.addColorStop(0.85, '#8a5d47')
  skyGrad.addColorStop(1, '#c78a59')
  ctx.fillStyle = skyGrad
  ctx.fillRect(pad, pad, innerW, innerH)

  // Warm ochre moon
  const moonGlow = ctx.createRadialGradient(485, 136, 8, 485, 136, 84)
  moonGlow.addColorStop(0, 'rgba(248, 224, 174, 0.96)')
  moonGlow.addColorStop(0.28, 'rgba(241, 198, 130, 0.35)')
  moonGlow.addColorStop(1, 'rgba(241, 198, 130, 0)')
  ctx.fillStyle = moonGlow
  ctx.fillRect(390, 50, 190, 180)

  ctx.fillStyle = '#f4dfb1'
  ctx.beginPath()
  ctx.arc(485, 136, 22, 0, Math.PI * 2)
  ctx.fill()

  // Distant dusk ridge
  ctx.fillStyle = '#36323c'
  ctx.beginPath()
  ctx.moveTo(pad, pad + innerH)
  ctx.lineTo(pad, 268)
  ctx.quadraticCurveTo(185, 225, 315, 256)
  ctx.quadraticCurveTo(475, 290, pad + innerW, 236)
  ctx.lineTo(pad + innerW, pad + innerH)
  ctx.closePath()
  ctx.fill()

  // Foreground warm-umber hills
  ctx.fillStyle = '#241e1b'
  ctx.beginPath()
  ctx.moveTo(pad, pad + innerH)
  ctx.lineTo(pad, 316)
  ctx.quadraticCurveTo(220, 286, 378, 326)
  ctx.quadraticCurveTo(510, 355, pad + innerW, 304)
  ctx.lineTo(pad + innerW, pad + innerH)
  ctx.closePath()
  ctx.fill()

  // Tiny warm studio cabin light in the valley
  ctx.fillStyle = '#f5b762'
  ctx.fillRect(284, 304, 10, 8)
  const cabinHalo = ctx.createRadialGradient(289, 308, 2, 289, 308, 34)
  cabinHalo.addColorStop(0, 'rgba(247, 179, 88, 0.55)')
  cabinHalo.addColorStop(1, 'rgba(247, 179, 88, 0)')
  ctx.fillStyle = cabinHalo
  ctx.fillRect(250, 270, 78, 78)

  // Gouache dry-brush texture overlay
  const rand = createSeededRandom(8891)
  for (let i = 0; i < 520; i++) {
    const x = pad + rand() * innerW
    const y = pad + rand() * innerH
    const w = 8 + rand() * 24
    ctx.fillStyle =
      rand() > 0.5 ? 'rgba(245, 232, 208, 0.045)' : 'rgba(20, 16, 14, 0.05)'
    ctx.fillRect(x, y, w, 1.5)
  }

  ctx.restore()

  // Crisp inner gouache tape frame line
  ctx.strokeStyle = 'rgba(92, 74, 58, 0.25)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(pad, pad, innerW, innerH)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = maxAnisotropy
  return texture
}

function createClayBumpTexture(): THREE.CanvasTexture {
  const size = 256
  const rand = createSeededRandom(6123)
  const { canvas, ctx } = createCanvasBuffer(size, size)

  ctx.fillStyle = 'rgb(128, 128, 128)'
  ctx.fillRect(0, 0, size, size)

  // Soft hand-molded dimples & mineral speckles
  for (let i = 0; i < 420; i++) {
    const x = rand() * size
    const y = rand() * size
    const r = 1.2 + rand() * 5.5
    const v = Math.round(108 + rand() * 40)
    ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.24)`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  return texture
}

function tagArtifactGroup(group: THREE.Group, artworkId: string): void {
  group.userData.artworkId = artworkId
  group.traverse((child) => {
    child.userData.artworkId = artworkId
    if (child instanceof THREE.Mesh) {
      child.castShadow = true
      child.receiveShadow = true
    }
  })
}

export class DeskBuilder {
  private readonly maxAnisotropy: number

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = Math.min(Math.max(maxAnisotropy, 1), 8)
  }

  public build(): DeskBuildResult {
    const root = new THREE.Group()
    root.name = 'StudioDeskRoot'

    const disposableGeometries: THREE.BufferGeometry[] = []
    const disposableMaterials: THREE.Material[] = []
    const disposableTextures: THREE.Texture[] = []

    // 1. Procedural wooden tabletop
    const woodTextures = createWoodTextures(this.maxAnisotropy)
    disposableTextures.push(
      woodTextures.colorMap,
      woodTextures.roughnessMap,
      woodTextures.bumpMap,
    )

    const deskTopGeo = new THREE.BoxGeometry(
      DESK_WIDTH,
      DESK_THICKNESS,
      DESK_DEPTH,
    )
    const deskTopMat = new THREE.MeshStandardMaterial({
      map: woodTextures.colorMap,
      roughnessMap: woodTextures.roughnessMap,
      bumpMap: woodTextures.bumpMap,
      bumpScale: 0.012,
      roughness: 0.86,
      metalness: 0.02,
    })
    disposableGeometries.push(deskTopGeo)
    disposableMaterials.push(deskTopMat)

    const deskTopMesh = new THREE.Mesh(deskTopGeo, deskTopMat)
    deskTopMesh.name = 'WoodenTabletop'
    deskTopMesh.position.set(0, -DESK_THICKNESS / 2, 0)
    deskTopMesh.receiveShadow = true
    root.add(deskTopMesh)

    // Subtle dark recessed table apron underneath
    const apronGeo = new THREE.BoxGeometry(
      DESK_WIDTH - 0.24,
      0.18,
      DESK_DEPTH - 0.24,
    )
    const apronMat = new THREE.MeshStandardMaterial({
      color: '#22160f',
      roughness: 0.94,
      metalness: 0.0,
    })
    disposableGeometries.push(apronGeo)
    disposableMaterials.push(apronMat)

    const apronMesh = new THREE.Mesh(apronGeo, apronMat)
    apronMesh.position.set(0, -DESK_THICKNESS - 0.09, 0)
    root.add(apronMesh)

    // Shared tactile clay/paper bump texture
    const clayBump = createClayBumpTexture()
    disposableTextures.push(clayBump)

    // 2. Spawn 5 procedural placeholder artifacts organically on the wood
    const artifacts: InteractableArtifact[] = []

    for (const artwork of PLACEHOLDER_ARTWORKS) {
      const built = this.createPlaceholderArtifact(
        artwork,
        clayBump,
        disposableGeometries,
        disposableMaterials,
        disposableTextures,
      )
      root.add(built.group)
      artifacts.push(built)
    }

    return {
      root,
      artifacts,
      dispose: () => {
        for (const geometry of disposableGeometries) {
          geometry.dispose()
        }
        for (const material of disposableMaterials) {
          material.dispose()
        }
        for (const texture of disposableTextures) {
          texture.dispose()
        }
      },
    }
  }

  private createPlaceholderArtifact(
    artwork: Artwork,
    clayBump: THREE.CanvasTexture,
    geometries: THREE.BufferGeometry[],
    materials: THREE.Material[],
    textures: THREE.Texture[],
  ): InteractableArtifact {
    const group = new THREE.Group()
    group.name = `Artifact_${artwork.id}`
    const highlightMaterials: THREE.MeshStandardMaterial[] = []

    let hoverLiftY = 0.11
    let hoverTiltX = 0.12
    let hoverTiltZ = -0.05

    switch (artwork.placeholderVariant) {
      case 'sketch-card-portrait': {
        const cardTex = createPortraitSketchTexture(this.maxAnisotropy)
        textures.push(cardTex)

        const cardGeo = new THREE.BoxGeometry(0.64, 0.012, 0.84)
        const edgeMat = new THREE.MeshStandardMaterial({
          color: '#dcd0b9',
          roughness: 0.93,
          metalness: 0.0,
        })
        const faceMat = new THREE.MeshStandardMaterial({
          map: cardTex,
          roughness: 0.9,
          metalness: 0.0,
        })
        geometries.push(cardGeo)
        materials.push(edgeMat, faceMat)
        highlightMaterials.push(faceMat)

        const card = new THREE.Mesh(cardGeo, [
          edgeMat,
          edgeMat,
          faceMat,
          edgeMat,
          edgeMat,
          edgeMat,
        ])
        card.position.y = 0.006
        group.add(card)

        // Subtle tilted backing sheet peeking underneath for organic studio stack feel
        const backGeo = new THREE.BoxGeometry(0.63, 0.008, 0.82)
        const backMat = new THREE.MeshStandardMaterial({
          color: '#d9cbb3',
          roughness: 0.94,
          metalness: 0.0,
        })
        geometries.push(backGeo)
        materials.push(backMat)

        const backSheet = new THREE.Mesh(backGeo, backMat)
        backSheet.position.set(0.018, 0.004, 0.014)
        backSheet.rotation.y = -0.055
        card.position.y = 0.014
        group.add(backSheet)

        hoverLiftY = 0.1
        hoverTiltX = 0.16
        hoverTiltZ = 0.06
        break
      }

      case 'sketch-card-landscape': {
        const cardTex = createLandscapeGouacheTexture(this.maxAnisotropy)
        textures.push(cardTex)

        const cardGeo = new THREE.BoxGeometry(0.84, 0.014, 0.6)
        const edgeMat = new THREE.MeshStandardMaterial({
          color: '#dfd4be',
          roughness: 0.92,
          metalness: 0.0,
        })
        const faceMat = new THREE.MeshStandardMaterial({
          map: cardTex,
          roughness: 0.88,
          metalness: 0.0,
        })
        geometries.push(cardGeo)
        materials.push(edgeMat, faceMat)
        highlightMaterials.push(faceMat)

        const card = new THREE.Mesh(cardGeo, [
          edgeMat,
          edgeMat,
          faceMat,
          edgeMat,
          edgeMat,
          edgeMat,
        ])
        card.position.y = 0.007
        group.add(card)

        hoverLiftY = 0.1
        hoverTiltX = 0.16
        hoverTiltZ = -0.07
        break
      }

      case 'origami-polyhedron': {
        const paperMat = new THREE.MeshStandardMaterial({
          color: '#e6dfd0',
          roughness: 0.86,
          metalness: 0.0,
          flatShading: true,
        })
        const foldAccentMat = new THREE.MeshStandardMaterial({
          color: '#d7cfbe',
          roughness: 0.88,
          metalness: 0.0,
          flatShading: true,
        })
        materials.push(paperMat, foldAccentMat)
        highlightMaterials.push(paperMat, foldAccentMat)

        // Faceted folded core crystal
        const bodyGeo = new THREE.OctahedronGeometry(0.16, 0)
        bodyGeo.scale(1.15, 0.72, 1.35)
        geometries.push(bodyGeo)
        const body = new THREE.Mesh(bodyGeo, paperMat)
        body.position.set(0, 0.115, 0)
        group.add(body)

        // Two crisp folded origami wings
        const wingGeo = new THREE.ConeGeometry(0.145, 0.28, 3)
        geometries.push(wingGeo)

        const leftWing = new THREE.Mesh(wingGeo, foldAccentMat)
        leftWing.scale.set(0.32, 1, 0.92)
        leftWing.position.set(-0.14, 0.175, -0.01)
        leftWing.rotation.set(0.18, 0.22, 0.78)
        group.add(leftWing)

        const rightWing = new THREE.Mesh(wingGeo, paperMat)
        rightWing.scale.set(0.32, 1, 0.92)
        rightWing.position.set(0.14, 0.175, 0.01)
        rightWing.rotation.set(-0.14, -0.22, -0.78)
        group.add(rightWing)

        // Folded tail & beak crest
        const crestGeo = new THREE.TetrahedronGeometry(0.095, 0)
        geometries.push(crestGeo)
        const neck = new THREE.Mesh(crestGeo, paperMat)
        neck.scale.set(0.55, 1.45, 0.7)
        neck.position.set(0, 0.21, -0.14)
        neck.rotation.set(-0.42, 0.3, 0.12)
        group.add(neck)

        hoverLiftY = 0.13
        hoverTiltX = 0.14
        hoverTiltZ = -0.1
        break
      }

      case 'clay-trinket-totem': {
        const clayMat = new THREE.MeshStandardMaterial({
          color: '#b87654',
          roughness: 0.9,
          metalness: 0.02,
          bumpMap: clayBump,
          bumpScale: 0.008,
        })
        const eyeMat = new THREE.MeshStandardMaterial({
          color: '#3a2920',
          roughness: 0.92,
          metalness: 0.0,
        })
        materials.push(clayMat, eyeMat)
        highlightMaterials.push(clayMat)

        // Hand-sculpted organic silhouette via LatheGeometry
        const profile = [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.13, 0.0),
          new THREE.Vector2(0.155, 0.045),
          new THREE.Vector2(0.148, 0.12),
          new THREE.Vector2(0.102, 0.195),
          new THREE.Vector2(0.118, 0.255),
          new THREE.Vector2(0.095, 0.315),
          new THREE.Vector2(0.045, 0.348),
          new THREE.Vector2(0.0, 0.354),
        ]
        const bodyGeo = new THREE.LatheGeometry(profile, 22)
        geometries.push(bodyGeo)
        const body = new THREE.Mesh(bodyGeo, clayMat)
        group.add(body)

        // Two small pinched clay ears/nubbins
        const earGeo = new THREE.ConeGeometry(0.036, 0.078, 10)
        geometries.push(earGeo)

        const leftEar = new THREE.Mesh(earGeo, clayMat)
        leftEar.position.set(-0.056, 0.34, 0.005)
        leftEar.rotation.set(0.08, 0, 0.28)
        group.add(leftEar)

        const rightEar = new THREE.Mesh(earGeo, clayMat)
        rightEar.position.set(0.056, 0.34, -0.005)
        rightEar.rotation.set(-0.06, 0, -0.26)
        group.add(rightEar)

        // Tiny impressed studio eyes
        const eyeGeo = new THREE.SphereGeometry(0.012, 10, 10)
        geometries.push(eyeGeo)
        const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
        leftEye.position.set(-0.036, 0.258, 0.112)
        const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
        rightEye.position.set(0.036, 0.258, 0.112)
        group.add(leftEye, rightEye)

        hoverLiftY = 0.14
        hoverTiltX = 0.12
        hoverTiltZ = 0.09
        break
      }

      case 'clay-trinket-vessel':
      default: {
        const bowlMat = new THREE.MeshStandardMaterial({
          color: '#8f8475',
          roughness: 0.89,
          metalness: 0.02,
          bumpMap: clayBump,
          bumpScale: 0.009,
        })
        const ochrePebbleMat = new THREE.MeshStandardMaterial({
          color: '#c98d59',
          roughness: 0.86,
          metalness: 0.02,
          bumpMap: clayBump,
          bumpScale: 0.006,
        })
        const darkPebbleMat = new THREE.MeshStandardMaterial({
          color: '#4e453f',
          roughness: 0.88,
          metalness: 0.02,
          bumpMap: clayBump,
          bumpScale: 0.006,
        })
        materials.push(bowlMat, ochrePebbleMat, darkPebbleMat)
        highlightMaterials.push(bowlMat, ochrePebbleMat)

        // Thick-rimmed hand-pinched clay dish
        const bowlProfile = [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.11, 0.0),
          new THREE.Vector2(0.17, 0.035),
          new THREE.Vector2(0.19, 0.1),
          new THREE.Vector2(0.175, 0.128),
          new THREE.Vector2(0.152, 0.122),
          new THREE.Vector2(0.14, 0.068),
          new THREE.Vector2(0.088, 0.038),
          new THREE.Vector2(0.0, 0.034),
        ]
        const bowlGeo = new THREE.LatheGeometry(bowlProfile, 24)
        // Subtle organic rim irregularity
        const pos = bowlGeo.attributes.position
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i)
          const y = pos.getY(i)
          const z = pos.getZ(i)
          if (y > 0.04) {
            const angle = Math.atan2(z, x)
            const wobble = 1 + Math.sin(angle * 3) * 0.035 + Math.cos(angle * 5) * 0.02
            pos.setXYZ(i, x * wobble, y + Math.sin(angle * 2) * 0.004, z * wobble)
          }
        }
        bowlGeo.computeVertexNormals()
        geometries.push(bowlGeo)

        const bowl = new THREE.Mesh(bowlGeo, bowlMat)
        group.add(bowl)

        // Two tactile clay pebbles resting inside
        const pebbleGeo = new THREE.DodecahedronGeometry(0.046, 1)
        pebbleGeo.scale(1.15, 0.72, 0.92)
        geometries.push(pebbleGeo)

        const pebbleA = new THREE.Mesh(pebbleGeo, ochrePebbleMat)
        pebbleA.position.set(-0.042, 0.064, 0.02)
        pebbleA.rotation.set(0.2, 0.6, -0.1)
        group.add(pebbleA)

        const pebbleB = new THREE.Mesh(pebbleGeo, darkPebbleMat)
        pebbleB.scale.setScalar(0.76)
        pebbleB.position.set(0.048, 0.056, -0.024)
        pebbleB.rotation.set(-0.3, 1.1, 0.25)
        group.add(pebbleB)

        hoverLiftY = 0.13
        hoverTiltX = 0.14
        hoverTiltZ = -0.08
        break
      }
    }

    const basePosition = new THREE.Vector3(...artwork.deskPosition)
    const baseRotation = new THREE.Euler(...artwork.deskRotation)

    group.position.copy(basePosition)
    group.rotation.copy(baseRotation)
    tagArtifactGroup(group, artwork.id)

    return {
      id: artwork.id,
      artwork,
      group,
      basePosition,
      baseRotation,
      hoverLiftY,
      hoverTiltX,
      hoverTiltZ,
      highlightMaterials,
      hoverProgress: 0,
    }
  }
}
