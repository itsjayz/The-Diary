import * as THREE from 'three'
import pageCurlVertex from '../shader/pageCurl.vert?raw'
import pageCurlFragment from '../shader/pageCurl.frag?raw'
import { TURNING_PAGE_LAYER } from './layers'

export const createPageGeometry = (
  side: 'left' | 'right',
  pageHeight: number,
): THREE.PlaneGeometry => {
  const geometry = new THREE.PlaneGeometry(1, pageHeight, 40, 32)
  geometry.translate(side === 'right' ? 0.5 : -0.5, 0, 0)
  return geometry
}

export class PageMesh {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private readonly material: THREE.ShaderMaterial
  private dragY = 0

  constructor(
    side: 'left' | 'right',
    pageHeight: number,
    fallbackTexture: THREE.Texture,
    shadow: boolean,
  ) {
    this.material = new THREE.ShaderMaterial({
      vertexShader: pageCurlVertex,
      fragmentShader: pageCurlFragment,
      side: THREE.DoubleSide,
      transparent: false,
      uniforms: {
        uProgress: { value: 0 },
        uDirection: { value: side === 'right' ? 1 : -1 },
        uDragY: { value: 0 },
        uCurlStrength: { value: 1 },
        uFrontTexture: { value: fallbackTexture },
        uBackTexture: { value: fallbackTexture },
        uShadowStrength: { value: shadow ? 0.35 : 0 },
      },
    })
    this.mesh = new THREE.Mesh(createPageGeometry(side, pageHeight), this.material)
    this.mesh.position.z = 0
    this.mesh.layers.set(TURNING_PAGE_LAYER)
    this.mesh.renderOrder = 3
    this.mesh.visible = false
  }

  setTextures(front: THREE.Texture, back: THREE.Texture): void {
    this.material.uniforms.uFrontTexture!.value = front
    this.material.uniforms.uBackTexture!.value = back
  }

  setProgress(progress: number): void {
    this.material.uniforms.uProgress!.value = THREE.MathUtils.clamp(progress, 0, 1)
  }

  setDragY(value: number): void {
    this.dragY = THREE.MathUtils.clamp(value, -1, 1)
    this.material.uniforms.uDragY!.value = this.dragY
  }

  setCurlEnabled(enabled: boolean): void {
    this.material.uniforms.uCurlStrength!.value = enabled ? 1 : 0
  }

  getDragY(): number {
    return this.dragY
  }

  setPageHeight(side: 'left' | 'right', pageHeight: number): void {
    const previous = this.mesh.geometry
    this.mesh.geometry = createPageGeometry(side, pageHeight)
    previous.dispose()
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    this.material.dispose()
  }
}

export const createStaticPage = (
  side: 'left' | 'right',
  pageHeight: number,
  fallbackTexture: THREE.Texture,
): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> => {
  // Static and turning pages intentionally share an unlit base color. Curl
  // lighting is added only while the sheet bends, preventing color jumps when
  // the mesh swaps at progress 0 and 1.
  const material = new THREE.MeshBasicMaterial({
    map: fallbackTexture,
    side: THREE.DoubleSide,
  })
  const mesh = new THREE.Mesh(createPageGeometry(side, pageHeight), material)
  mesh.receiveShadow = true
  return mesh
}
