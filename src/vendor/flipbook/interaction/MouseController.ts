export interface PointerCallbacks {
  onStart(x: number, y: number): void
  onMove(x: number, y: number): void
  onEnd(x: number, y: number): void
  onPinchStart?(): void
  onPinch?(scale: number): void
  onPinchEnd?(): void
}

export class MouseController {
  private pointerId: number | null = null

  constructor(
    private readonly element: HTMLElement,
    private readonly callbacks: PointerCallbacks,
  ) {
    element.addEventListener('pointerdown', this.onPointerDown)
    element.addEventListener('pointermove', this.onPointerMove)
    element.addEventListener('pointerup', this.onPointerUp)
    element.addEventListener('pointercancel', this.onPointerUp)
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' || event.button !== 0) return
    this.pointerId = event.pointerId
    this.element.setPointerCapture(event.pointerId)
    this.callbacks.onStart(event.clientX, event.clientY)
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return
    this.callbacks.onMove(event.clientX, event.clientY)
  }

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return
    this.pointerId = null
    this.callbacks.onEnd(event.clientX, event.clientY)
  }

  dispose(): void {
    this.element.removeEventListener('pointerdown', this.onPointerDown)
    this.element.removeEventListener('pointermove', this.onPointerMove)
    this.element.removeEventListener('pointerup', this.onPointerUp)
    this.element.removeEventListener('pointercancel', this.onPointerUp)
  }
}
