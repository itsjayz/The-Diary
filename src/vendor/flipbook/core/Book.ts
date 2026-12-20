import * as THREE from 'three'
import { createPageGeometry, createStaticPage, PageMesh } from '../renderer/PageMesh'
import { ShadowRenderer } from '../renderer/ShadowRenderer'

export class Book {
  readonly group = new THREE.Group()
  readonly leftPage: ReturnType<typeof createStaticPage>
  readonly rightPage: ReturnType<typeof createStaticPage>
  readonly turningRight: PageMesh
  readonly turningLeft: PageMesh
  readonly shadow: ShadowRenderer

  constructor(pageHeight: number, fallback: THREE.Texture, shadow: boolean) {
    this.leftPage = createStaticPage('left', pageHeight, fallback)
    this.rightPage = createStaticPage('right', pageHeight, fallback)
    this.leftPage.position.z = 0
    this.rightPage.position.z = 0
    this.turningRight = new PageMesh('right', pageHeight, fallback, shadow)
    this.turningLeft = new PageMesh('left', pageHeight, fallback, shadow)
    this.shadow = new ShadowRenderer(pageHeight, shadow)

    this.group.add(
      this.leftPage,
      this.rightPage,
      this.shadow.group,
      this.turningRight.mesh,
      this.turningLeft.mesh,
    )
  }

  setPageHeight(pageHeight: number): void {
    const previousLeft = this.leftPage.geometry
    const previousRight = this.rightPage.geometry
    this.leftPage.geometry = createPageGeometry('left', pageHeight)
    this.rightPage.geometry = createPageGeometry('right', pageHeight)
    previousLeft.dispose()
    previousRight.dispose()
    this.turningLeft.setPageHeight('left', pageHeight)
    this.turningRight.setPageHeight('right', pageHeight)
    this.shadow.setPageHeight(pageHeight)
  }

  dispose(): void {
    this.leftPage.geometry.dispose()
    this.leftPage.material.dispose()
    this.rightPage.geometry.dispose()
    this.rightPage.material.dispose()
    this.turningRight.dispose()
    this.turningLeft.dispose()
    this.shadow.dispose()
  }
}
