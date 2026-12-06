import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const DEFAULT_FOV = 38
const DEFAULT_BASE_POSITION = new THREE.Vector3(0, 2.22, 1.52)
const DEFAULT_BASE_TARGET = new THREE.Vector3(0, 0.0, 0.04)

export class CameraRig {
  public readonly camera: THREE.PerspectiveCamera
  public readonly controls: OrbitControls

  private readonly basePosition = DEFAULT_BASE_POSITION.clone()
  private readonly baseTarget = DEFAULT_BASE_TARGET.clone()
  private readonly desiredPosition = DEFAULT_BASE_POSITION.clone()
  private readonly desiredTarget = DEFAULT_BASE_TARGET.clone()
  private readonly currentTarget = DEFAULT_BASE_TARGET.clone()
  private reducedMotion = false

  constructor(aspect: number, controlElement: HTMLElement) {
    this.camera = new THREE.PerspectiveCamera(DEFAULT_FOV, aspect, 0.1, 30)
    this.camera.position.copy(this.basePosition)
    this.camera.lookAt(this.baseTarget)

    // Prepared for Milestone 2 artifact inspection; strictly disabled in desk POV.
    this.controls = new OrbitControls(this.camera, controlElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.target.copy(this.baseTarget)
    this.controls.enabled = false
  }

  public setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled
  }

  public resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) {
      return
    }
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  public update(deltaSeconds: number, elapsedSeconds: number): void {
    if (this.controls.enabled) {
      this.controls.update()
      return
    }

    // Gentle organic first-person breathing camera sway (damped sine motion)
    if (this.reducedMotion) {
      this.desiredPosition.copy(this.basePosition)
      this.desiredTarget.copy(this.baseTarget)
    } else {
      const swayX =
        Math.sin(elapsedSeconds * 0.42) * 0.022 +
        Math.sin(elapsedSeconds * 0.19 + 1.2) * 0.009
      const swayY =
        Math.sin(elapsedSeconds * 0.68 + 0.4) * 0.016 +
        Math.cos(elapsedSeconds * 0.31) * 0.006
      const swayZ = Math.cos(elapsedSeconds * 0.37) * 0.012

      this.desiredPosition.set(
        this.basePosition.x + swayX,
        this.basePosition.y + swayY,
        this.basePosition.z + swayZ,
      )

      this.desiredTarget.set(
        this.baseTarget.x + Math.sin(elapsedSeconds * 0.28) * 0.008,
        this.baseTarget.y,
        this.baseTarget.z + Math.cos(elapsedSeconds * 0.33) * 0.006,
      )
    }

    const dampingAlpha = 1 - Math.exp(-3.5 * deltaSeconds)
    this.camera.position.lerp(this.desiredPosition, dampingAlpha)
    this.currentTarget.lerp(this.desiredTarget, dampingAlpha)
    this.camera.lookAt(this.currentTarget)
  }

  public dispose(): void {
    this.controls.dispose()
  }
}
