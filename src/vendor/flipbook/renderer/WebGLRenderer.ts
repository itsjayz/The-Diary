import * as THREE from 'three'
import { STATIC_BOOK_LAYER, TURNING_PAGE_LAYER } from './layers'

export class FlipBookRenderer {
  readonly instance: THREE.WebGLRenderer

  constructor(canvas: HTMLCanvasElement, pixelRatio?: number) {
    this.instance = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.instance.setPixelRatio(Math.min(pixelRatio ?? window.devicePixelRatio, 2))
    this.instance.outputColorSpace = THREE.SRGBColorSpace
    this.instance.autoClear = false
    this.instance.shadowMap.enabled = true
    this.instance.shadowMap.type = THREE.PCFSoftShadowMap
  }

  render(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    turningPageVisible: boolean,
  ): void {
    this.instance.clear(true, true, true)
    camera.layers.set(STATIC_BOOK_LAYER)
    try {
      this.instance.render(scene, camera)

      if (turningPageVisible) {
        // Preserve the static spread's color while giving the active sheet an
        // independent depth buffer. Its own triangles still depth-test against
        // one another, but can never z-fight with the static pages underneath.
        this.instance.clearDepth()
        camera.layers.set(TURNING_PAGE_LAYER)
        this.instance.render(scene, camera)
      }
    } finally {
      camera.layers.set(STATIC_BOOK_LAYER)
    }
  }

  resize(width: number, height: number): void {
    this.instance.setSize(width, height, false)
  }

  dispose(): void {
    this.instance.dispose()
  }
}
