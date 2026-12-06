import * as THREE from 'three'
import { appState } from '../state.ts'
import type { InteractableArtifact } from './DeskBuilder.ts'

const HOVER_EMISSIVE_COLOR = new THREE.Color('#2a180a')
const ZERO_COLOR = new THREE.Color('#000000')
const HOVER_DAMPING_SPEED = 10.5

export class DeskRaycaster {
  private readonly raycaster = new THREE.Raycaster()
  private readonly pointerNdc = new THREE.Vector2()
  private readonly camera: THREE.Camera
  private readonly artifacts: readonly InteractableArtifact[]
  private readonly artifactById = new Map<string, InteractableArtifact>()
  private readonly raycastTargets: THREE.Object3D[]
  private pointerActive = false

  constructor(
    camera: THREE.Camera,
    artifacts: readonly InteractableArtifact[],
  ) {
    this.camera = camera
    this.artifacts = artifacts
    this.raycastTargets = artifacts.map((item) => item.group)

    for (const artifact of artifacts) {
      this.artifactById.set(artifact.id, artifact)
    }
  }

  public setPointer(ndcX: number, ndcY: number): void {
    this.pointerNdc.set(ndcX, ndcY)
    this.pointerActive = true
  }

  public clearPointer(): void {
    this.pointerActive = false
    appState.setHoveredArtwork(null)
  }

  public update(deltaSeconds: number): void {
    const hoveredId = this.resolveHoveredArtifactId()
    appState.setHoveredArtwork(hoveredId)

    const lerpAlpha = 1 - Math.exp(-HOVER_DAMPING_SPEED * deltaSeconds)

    for (const artifact of this.artifacts) {
      const targetProgress = artifact.id === hoveredId ? 1 : 0
      artifact.hoverProgress = THREE.MathUtils.lerp(
        artifact.hoverProgress,
        targetProgress,
        lerpAlpha,
      )

      if (Math.abs(artifact.hoverProgress - targetProgress) < 0.0005) {
        artifact.hoverProgress = targetProgress
      }

      const p = artifact.hoverProgress

      // Smoothly lift off the wood and tilt subtly toward the warm desk lamp
      artifact.group.position.y =
        artifact.basePosition.y + artifact.hoverLiftY * p
      artifact.group.rotation.x =
        artifact.baseRotation.x + artifact.hoverTiltX * p
      artifact.group.rotation.z =
        artifact.baseRotation.z + artifact.hoverTiltZ * p

      // Delicate warm lamp-bounce sheen while lifted
      for (const material of artifact.highlightMaterials) {
        material.emissive.copy(ZERO_COLOR).lerp(HOVER_EMISSIVE_COLOR, p)
      }
    }
  }

  private resolveHoveredArtifactId(): string | null {
    if (!this.pointerActive) {
      return null
    }

    this.raycaster.setFromCamera(this.pointerNdc, this.camera)
    const intersections = this.raycaster.intersectObjects(
      this.raycastTargets,
      true,
    )

    for (const hit of intersections) {
      const id = hit.object.userData.artworkId
      if (typeof id === 'string' && this.artifactById.has(id)) {
        return id
      }
    }

    return null
  }
}
