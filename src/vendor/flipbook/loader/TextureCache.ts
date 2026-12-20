import * as THREE from 'three'

interface CacheEntry {
  texture: THREE.Texture
  lastUsed: number
}

export class TextureCache {
  private readonly loader = new THREE.TextureLoader()
  private readonly entries = new Map<number, CacheEntry>()
  private readonly pending = new Map<number, Promise<THREE.Texture>>()
  private generation = 0

  constructor(
    private pages: string[],
    private readonly radius = 2,
    private readonly onError?: (index: number, url: string, error: unknown) => void,
    private readonly onLoad?: (index: number, texture: THREE.Texture) => void,
  ) {
    this.loader.setCrossOrigin('anonymous')
  }

  get(index: number): THREE.Texture | undefined {
    const entry = this.entries.get(index)
    if (entry) entry.lastUsed = performance.now()
    return entry?.texture
  }

  async load(index: number): Promise<THREE.Texture | undefined> {
    if (index < 0 || index >= this.pages.length) return undefined
    const cached = this.get(index)
    if (cached) return cached
    const currentPending = this.pending.get(index)
    if (currentPending) return currentPending

    const url = this.pages[index]
    const requestGeneration = this.generation
    let promise: Promise<THREE.Texture>
    promise = this.loader.loadAsync(url).then((texture) => {
      if (requestGeneration !== this.generation) {
        texture.dispose()
        return texture
      }
      texture.colorSpace = THREE.SRGBColorSpace
      texture.minFilter = THREE.LinearMipmapLinearFilter
      texture.magFilter = THREE.LinearFilter
      texture.anisotropy = 4
      texture.wrapS = THREE.ClampToEdgeWrapping
      texture.wrapT = THREE.ClampToEdgeWrapping
      this.entries.set(index, { texture, lastUsed: performance.now() })
      this.onLoad?.(index, texture)
      return texture
    }).catch((error: unknown) => {
      if (requestGeneration === this.generation) this.onError?.(index, url, error)
      throw error
    }).finally(() => {
      if (this.pending.get(index) === promise) this.pending.delete(index)
    })
    this.pending.set(index, promise)
    return promise
  }

  async warm(center: number, evict = true): Promise<void> {
    const start = Math.max(0, center - this.radius)
    const end = Math.min(this.pages.length - 1, center + this.radius + 1)
    await Promise.allSettled(
      Array.from({ length: end - start + 1 }, (_, offset) => this.load(start + offset)),
    )
    if (evict) this.evict(center)
  }

  setPages(pages: string[]): void {
    this.dispose()
    this.pages = pages
  }

  evict(center: number): void {
    for (const [index, entry] of this.entries) {
      if (Math.abs(index - center) > this.radius + 1) {
        entry.texture.dispose()
        this.entries.delete(index)
      }
    }
  }

  dispose(): void {
    this.generation += 1
    for (const entry of this.entries.values()) entry.texture.dispose()
    this.entries.clear()
    this.pending.clear()
  }
}
