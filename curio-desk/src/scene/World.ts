import * as THREE from 'three'
import { CameraRig } from './CameraRig.ts'
import { DeskBuilder, type DeskBuildResult } from './DeskBuilder.ts'
import { DeskRaycaster } from './Raycaster.ts'

const STUDIO_BG_HEX = '#12100e'

export class World {
  public readonly canvas: HTMLCanvasElement

  private readonly scene: THREE.Scene
  private readonly renderer: THREE.WebGLRenderer
  private readonly cameraRig: CameraRig
  private readonly desk: DeskBuildResult
  private readonly raycaster: DeskRaycaster

  private rafId: number | null = null
  private lastTimestampMs = 0
  private elapsedSeconds = 0
  private disposed = false

  constructor(initialWidth: number, initialHeight: number, pixelRatio: number) {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(STUDIO_BG_HEX)
    this.scene.fog = new THREE.FogExp2(STUDIO_BG_HEX, 0.135)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(pixelRatio, 2))
    this.renderer.setSize(initialWidth, initialHeight, false)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.canvas = this.renderer.domElement

    const aspect = initialHeight > 0 ? initialWidth / initialHeight : 16 / 9
    this.cameraRig = new CameraRig(aspect, this.canvas)

    this.setupLighting()

    const deskBuilder = new DeskBuilder(
      this.renderer.capabilities.getMaxAnisotropy(),
    )
    this.desk = deskBuilder.build()
    this.scene.add(this.desk.root)

    this.raycaster = new DeskRaycaster(
      this.cameraRig.camera,
      this.desk.artifacts,
    )
  }

  public start(): void {
    if (this.rafId !== null || this.disposed) {
      return
    }
    this.lastTimestampMs = performance.now()
    this.rafId = requestAnimationFrame(this.tick)
  }

  public resize(width: number, height: number, pixelRatio: number): void {
    if (width <= 0 || height <= 0) {
      return
    }
    this.renderer.setPixelRatio(Math.min(pixelRatio, 2))
    this.renderer.setSize(width, height, false)
    this.cameraRig.resize(width, height)
  }

  public setPointer(ndcX: number, ndcY: number): void {
    this.raycaster.setPointer(ndcX, ndcY)
  }

  public clearPointer(): void {
    this.raycaster.clearPointer()
  }

  public setReducedMotion(enabled: boolean): void {
    this.cameraRig.setReducedMotion(enabled)
  }

  public dispose(): void {
    this.disposed = true
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.raycaster.clearPointer()
    this.cameraRig.dispose()
    this.desk.dispose()
    this.renderer.dispose()
  }

  private setupLighting(): void {
    // Soft warm studio ambient bounce so shadows stay rich and readable
    const hemiLight = new THREE.HemisphereLight('#695442', '#17110d', 0.62)
    this.scene.add(hemiLight)

    const warmAmbient = new THREE.AmbientLight('#36281e', 0.35)
    this.scene.add(warmAmbient)

    // Primary overhead architect desk lamp (warm tungsten cone + soft PCF shadows)
    const deskLampSpot = new THREE.SpotLight(
      '#ffd19b',
      22,
      8.5,
      Math.PI / 3.1,
      0.72,
      1.6,
    )
    deskLampSpot.position.set(0.75, 2.45, -0.52)
    deskLampSpot.target.position.set(0.0, 0.0, 0.04)
    deskLampSpot.castShadow = true
    deskLampSpot.shadow.mapSize.set(2048, 2048)
    deskLampSpot.shadow.camera.near = 0.6
    deskLampSpot.shadow.camera.far = 6.5
    deskLampSpot.shadow.bias = -0.00025
    deskLampSpot.shadow.normalBias = 0.015
    deskLampSpot.shadow.radius = 3.2

    this.scene.add(deskLampSpot)
    this.scene.add(deskLampSpot.target)

    // Warm desk-lamp bulb bounce fill for cozy falloff across planks & paper edges
    const lampFillPoint = new THREE.PointLight('#ffb76e', 2.4, 5.2, 1.8)
    lampFillPoint.position.set(0.62, 1.48, -0.35)
    this.scene.add(lampFillPoint)

    // Subtle cool night-window rim light from far left to separate clay/origami silhouettes
    const windowRim = new THREE.DirectionalLight('#7e8fa8', 0.24)
    windowRim.position.set(-2.4, 1.5, -1.7)
    this.scene.add(windowRim)
  }

  private readonly tick = (timestampMs: number): void => {
    if (this.disposed) {
      return
    }

    const deltaSeconds = Math.min(
      Math.max((timestampMs - this.lastTimestampMs) / 1000, 0.001),
      0.05,
    )
    this.lastTimestampMs = timestampMs
    this.elapsedSeconds += deltaSeconds

    this.cameraRig.update(deltaSeconds, this.elapsedSeconds)
    this.raycaster.update(deltaSeconds)
    this.renderer.render(this.scene, this.cameraRig.camera)

    this.rafId = requestAnimationFrame(this.tick)
  }
}
