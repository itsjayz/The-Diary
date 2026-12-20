import type { PointerCallbacks } from './MouseController'

export class TouchController {
  private readonly pointers = new Map<number, { x: number; y: number }>()
  private pinchDistance = 0
  private pinching = false

  constructor(
    private readonly element: HTMLElement,
    private readonly callbacks: PointerCallbacks,
  ) {
    element.style.touchAction = 'none'
    element.addEventListener('pointerdown', this.onPointerDown)
    element.addEventListener('pointermove', this.onPointerMove)
    element.addEventListener('pointerup', this.onPointerUp)
    element.addEventListener('pointercancel', this.onPointerUp)
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') return
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    this.element.setPointerCapture(event.pointerId)
    if (this.pointers.size === 1) {
      this.callbacks.onStart(event.clientX, event.clientY)
    } else if (this.pointers.size === 2) {
      this.pinching = true
      this.pinchDistance = this.distance()
      this.callbacks.onPinchStart?.()
    }
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.pointers.has(event.pointerId)) return
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (this.pinching && this.pointers.size >= 2) {
      this.callbacks.onPinch?.(this.distance() / Math.max(this.pinchDistance, 1))
    } else if (!this.pinching && this.pointers.size === 1) {
      this.callbacks.onMove(event.clientX, event.clientY)
    }
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (!this.pointers.has(event.pointerId)) return
    const wasPinching = this.pinching
    this.pointers.delete(event.pointerId)
    if (wasPinching) {
      this.pinching = false
      this.callbacks.onPinchEnd?.()
      const remaining = this.pointers.values().next().value
      if (remaining) this.callbacks.onStart(remaining.x, remaining.y)
      return
    }
    if (this.pointers.size === 0) this.callbacks.onEnd(event.clientX, event.clientY)
  }

  private distance(): number {
    const [first, second] = [...this.pointers.values()]
    if (!first || !second) return 0
    return Math.hypot(second.x - first.x, second.y - first.y)
  }

  dispose(): void {
    this.element.removeEventListener('pointerdown', this.onPointerDown)
    this.element.removeEventListener('pointermove', this.onPointerMove)
    this.element.removeEventListener('pointerup', this.onPointerUp)
    this.element.removeEventListener('pointercancel', this.onPointerUp)
  }
}
