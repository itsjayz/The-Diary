import * as THREE from 'three'
import { calculateCameraDistance, CAMERA_FOV, type ResolvedLayout } from './layout'

export class BookCamera {
  readonly instance: THREE.PerspectiveCamera

  constructor() {
    this.instance = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.01, 50)
    this.instance.position.set(0, 0, 2.6)
    this.instance.lookAt(0, 0, 0)
  }

  resize(width: number, height: number, layout: ResolvedLayout): void {
    this.instance.aspect = width / Math.max(height, 1)
    this.instance.position.z = calculateCameraDistance(width, height, layout, this.instance.fov)
    this.instance.updateProjectionMatrix()
  }
}
