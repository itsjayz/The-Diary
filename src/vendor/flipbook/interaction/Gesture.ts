import type { FlipDirection } from '../types'

export class Gesture {
  private startX = 0
  private startY = 0
  private active = false

  constructor(private readonly minimumDistance = 18) {}

  begin(x: number, y: number): void {
    this.startX = x
    this.startY = y
    this.active = true
  }

  move(x: number): number {
    return x - this.startX
  }

  end(x: number, y: number): { direction?: FlipDirection; distance: number; isTap: boolean } {
    const dx = x - this.startX
    const dy = y - this.startY
    this.active = false
    return {
      direction: Math.abs(dx) >= this.minimumDistance ? (dx < 0 ? 'next' : 'previous') : undefined,
      distance: Math.hypot(dx, dy),
      isTap: Math.hypot(dx, dy) < this.minimumDistance,
    }
  }

  get isActive(): boolean {
    return this.active
  }
}
