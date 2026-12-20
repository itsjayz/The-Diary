import * as THREE from 'three'

export class ShadowRenderer {
  readonly group = new THREE.Group()
  private readonly fold: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>

  constructor(pageHeight: number, enabled: boolean) {
    const geometry = new THREE.PlaneGeometry(0.55, pageHeight * 0.98)
    const material = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.MultiplyBlending,
      premultipliedAlpha: true,
    })
    this.fold = new THREE.Mesh(geometry, material)
    this.fold.position.set(0, 0, -0.012)
    this.fold.renderOrder = 2
    this.fold.visible = enabled
    this.group.add(this.fold)
  }

  update(progress: number, direction: 1 | -1): void {
    const strength = Math.sin(progress * Math.PI)
    this.fold.position.x = direction * (0.12 + progress * 0.4)
    this.fold.material.opacity = strength * 0.2
    this.fold.scale.x = 0.55 + strength * 0.45
  }

  setPageHeight(pageHeight: number): void {
    const previous = this.fold.geometry
    this.fold.geometry = new THREE.PlaneGeometry(0.55, pageHeight * 0.98)
    previous.dispose()
  }

  dispose(): void {
    this.fold.geometry.dispose()
    this.fold.material.dispose()
  }
}
