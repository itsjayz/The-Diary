import * as THREE from 'three'
import { Book } from './Book'
import { BookCamera } from './Camera'
import {
  clampAtPageBoundary,
  distancePastPageBoundary,
  focusSettleDuration,
  getPanLimits,
  isFastPageSwipe,
  pageTurnProgressFromDrag,
} from './pan'
import {
  canFlipSpread,
  initialSpread,
  isHardCoverTurn,
  singlePageTarget,
  spreadForPage,
  spreadOffset,
} from './spread'
import {
  defaultLayoutInset,
  DEFAULT_PAGE_RATIO,
  imagePageRatio,
  normalizePageRatio,
  resolveLayout,
} from './layout'
import { Gesture } from '../interaction/Gesture'
import { MouseController, type PointerCallbacks } from '../interaction/MouseController'
import { TouchController } from '../interaction/TouchController'
import { TextureCache } from '../loader/TextureCache'
import { FlipBookRenderer } from '../renderer/WebGLRenderer'
import type {
  FlipBookOptions,
  FlipCancelDetail,
  FlipDetail,
  FlipDirection,
  FlipProgressDetail,
  FlipBookView,
  LayoutChangeDetail,
  PageChangeDetail,
  PageChangeReason,
  PageErrorDetail,
  PageStateDetail,
  PanChangeDetail,
  ResolvedBookView,
  ZoomChangeDetail,
} from '../types'
const defaultPageTurnSoundUrl = undefined

const defaults: FlipBookOptions = {
  pages: [],
  shadow: true,
  duration: 760,
  view: 'auto',
  cover: true,
  hardCover: true,
  minZoom: 1,
  maxZoom: 3,
  preloadRadius: 2,
  ariaLabel: '3D flipbook reader',
  pageTurnSound: false,
  pageTurnSoundVolume: 0.55,
}

const easeInOutCubic = (value: number): number =>
  value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2

const easeOutCubic = (value: number): number => 1 - Math.pow(1 - value, 3)

interface SpreadTextures {
  left: THREE.Texture
  right: THREE.Texture
}

interface ActiveTurn {
  direction: FlipDirection
  sourceSpread: number
  targetSpread: number
  sourceTextures: SpreadTextures
  targetTextures: SpreadTextures
}

export class FlipBook {
  readonly ready: Promise<void>

  private readonly options: FlipBookOptions
  private readonly canvas: HTMLCanvasElement
  private readonly scene = new THREE.Scene()
  private readonly camera: BookCamera
  private readonly renderer: FlipBookRenderer
  private readonly fallback: THREE.CanvasTexture
  readonly book: Book
  private readonly cache: TextureCache
  private readonly gesture = new Gesture()
  private readonly mouse: MouseController
  private readonly touch: TouchController
  private readonly resizeObserver: ResizeObserver
  private readonly pageTurnAudio: HTMLAudioElement | null
  private spreadStart: number
  private focusPage = 0
  private resolvedView: ResolvedBookView = 'spread'
  private detectedPageRatio = DEFAULT_PAGE_RATIO
  private ratioSourceIndex = Number.POSITIVE_INFINITY
  private lastLayoutSignature = ''
  private focusAnimating = false
  private navigationAnimating = false
  private pendingFocusTarget: number | null = null
  private focusPanProgress = 0
  private progress = 0
  private activeDirection: FlipDirection | null = null
  private activeTurn: ActiveTurn | null = null
  private animationFrame = 0
  private transitionFrame = 0
  private transitionResolve: ((completed: boolean) => void) | null = null
  private zoomFrame = 0
  private zoomResolve: (() => void) | null = null
  private dragWidth = 1
  private dragHeight = 1
  private dragStartY = 0
  private zoom = 1
  private pinchStartZoom = 1
  private readonly pan = new THREE.Vector2()
  private readonly panStart = new THREE.Vector2()
  private panPointerStartX = 0
  private panPointerStartY = 0
  private panning = false
  private panMoved = false
  private mobileSlideStartX = 0
  private mobileSlideTarget: number | null = null
  private mobileTurnBoundaryX = 0
  private mobileTurnDragging = false
  private panStartedAt = 0
  private pagesRevision = 0
  private disposed = false

  constructor(private readonly container: HTMLElement, options: Partial<FlipBookOptions>) {
    this.options = { ...defaults, ...options }
    this.spreadStart = initialSpread(this.options.cover ?? true)
    if (!this.options.pages.length) throw new Error('FlipBook requires at least one page image.')

    this.canvas = document.createElement('canvas')
    this.canvas.className = 'flipbook-webgl-canvas'
    this.canvas.setAttribute('aria-label', this.options.ariaLabel ?? defaults.ariaLabel!)
    this.canvas.tabIndex = 0
    this.container.appendChild(this.canvas)

    this.pageTurnAudio = this.createPageTurnAudio()

    this.fallback = this.createFallbackTexture()
    this.renderer = new FlipBookRenderer(this.canvas, this.options.pixelRatio)
    this.camera = new BookCamera()
    this.cache = new TextureCache(
      this.options.pages,
      this.options.preloadRadius,
      (pageIndex, url, error) => this.emitPageError({ pageIndex, url, error }),
      (pageIndex, texture) => this.onTextureLoad(pageIndex, texture),
    )
    this.book = new Book(1 / this.pageRatio, this.fallback, this.options.shadow)
    this.scene.add(this.book.group)
    this.addLighting()

    const callbacks: PointerCallbacks = {
      onStart: (x, y) => this.onPointerStart(x, y),
      onMove: (x, y) => this.onPointerMove(x, y),
      onEnd: (x, y) => this.onPointerEnd(x, y),
      onPinchStart: () => this.onPinchStart(),
      onPinch: (scale) => this.setZoom(this.pinchStartZoom * scale),
    }
    this.mouse = new MouseController(this.canvas, callbacks)
    this.touch = new TouchController(this.canvas, callbacks)
    this.canvas.addEventListener('keydown', this.onKeyDown)
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    window.visualViewport?.addEventListener('resize', this.onViewportResize)
    window.addEventListener('orientationchange', this.onViewportResize)
    this.resize()
    this.renderLoop()
    this.ready = this.loadSpread().then(() => {
      this.container.dispatchEvent(new CustomEvent<PageStateDetail>('ready', {
        detail: this.pageState(),
      }))
    })
  }

  get currentPage(): number {
    return this.focusPage
  }

  get totalPages(): number {
    return this.options.pages.length
  }

  get pageRatio(): number {
    return normalizePageRatio(this.options.pageRatio ?? this.detectedPageRatio)
  }

  get view(): ResolvedBookView {
    return this.resolvedView
  }

  setView(view: FlipBookView): void {
    this.options.view = view
    this.resize()
  }

  setPageRatio(pageRatio?: number): void {
    this.resetInteractionState()
    this.options.pageRatio = pageRatio
    this.applyPageRatio()
  }

  canFlip(direction: FlipDirection): boolean {
    if (this.focusTarget(direction) !== null) return true
    return canFlipSpread(this.spreadStart, this.totalPages, direction, this.options.cover ?? true)
  }

  async next(): Promise<boolean> {
    if (this.activeDirection || this.focusAnimating || this.navigationAnimating) return false
    const target = this.focusTarget('next')
    this.navigationAnimating = true
    try {
      this.cancelZoomAnimation()
      if (!await this.centerCurrentPage()) return false
      if (target !== null) return await this.panFocus(target)
      return await this.flip('next')
    } finally {
      this.navigationAnimating = false
    }
  }

  async previous(): Promise<boolean> {
    if (this.activeDirection || this.focusAnimating || this.navigationAnimating) return false
    const target = this.focusTarget('previous')
    this.navigationAnimating = true
    try {
      this.cancelZoomAnimation()
      if (!await this.centerCurrentPage()) return false
      if (target !== null) return await this.panFocus(target)
      return await this.flip('previous')
    } finally {
      this.navigationAnimating = false
    }
  }

  setZoom(value: number): void {
    this.cancelZoomAnimation()
    this.applyZoom(value)
  }

  animateZoom(value: number): Promise<void> {
    this.cancelZoomAnimation()
    const minimum = this.options.minZoom ?? 1
    const maximum = Math.max(minimum, this.options.maxZoom ?? 3)
    const target = THREE.MathUtils.clamp(value, minimum, maximum)
    const start = this.zoom
    if (Math.abs(target - start) < 0.001) return Promise.resolve()
    const startedAt = performance.now()
    const duration = 220
    return new Promise((resolve) => {
      this.zoomResolve = resolve
      const tick = (now: number): void => {
        const elapsed = Math.min(1, (now - startedAt) / duration)
        this.applyZoom(THREE.MathUtils.lerp(start, target, easeInOutCubic(elapsed)))
        if (elapsed < 1 && !this.disposed) {
          this.zoomFrame = requestAnimationFrame(tick)
        } else {
          this.zoomFrame = 0
          this.zoomResolve = null
          resolve()
        }
      }
      this.zoomFrame = requestAnimationFrame(tick)
    })
  }

  private applyZoom(value: number): void {
    const minimum = this.options.minZoom ?? 1
    const maximum = Math.max(minimum, this.options.maxZoom ?? 3)
    this.zoom = THREE.MathUtils.clamp(value, minimum, maximum)
    this.book.group.scale.setScalar(this.zoom)
    if (this.zoom <= minimum + 0.001) this.pan.set(0, 0)
    this.clampPan()
    this.book.group.position.x = this.bookOffset()
    this.book.group.position.y = this.pan.y
    this.container.dispatchEvent(new CustomEvent<ZoomChangeDetail>('zoom-change', {
      detail: { zoom: this.zoom },
    }))
  }

  resetZoom(): void {
    this.pan.set(0, 0)
    this.setZoom(1)
  }

  async goTo(pageIndex: number): Promise<void> {
    const bounded = Math.max(0, Math.min(this.totalPages - 1, pageIndex))
    this.resetInteractionState()
    this.pan.set(0, 0)
    this.spreadStart = spreadForPage(bounded, this.totalPages, this.options.cover ?? true)
    this.focusPage = bounded
    await this.loadSpread()
    this.emitChange('go-to')
  }

  async updatePages(pages: string[]): Promise<void> {
    if (!pages.length) throw new Error('FlipBook requires at least one page image.')
    const revision = ++this.pagesRevision
    this.resetInteractionState()
    this.options.pages = pages
    this.ratioSourceIndex = Number.POSITIVE_INFINITY
    this.detectedPageRatio = DEFAULT_PAGE_RATIO
    this.spreadStart = initialSpread(this.options.cover ?? true)
    this.focusPage = 0
    this.pan.set(0, 0)
    if (this.options.pageRatio === undefined) this.applyPageRatio()
    this.zoom = this.options.minZoom ?? 1
    this.book.group.scale.setScalar(this.zoom)
    this.cache.setPages(pages)
    await this.loadSpread()
    if (this.disposed || revision !== this.pagesRevision) return
    this.container.dispatchEvent(new CustomEvent<ZoomChangeDetail>('zoom-change', {
      detail: { zoom: this.zoom },
    }))
    this.emitChange('pages-update')
  }

  private async flip(direction: FlipDirection): Promise<boolean> {
    if (this.activeDirection || this.focusAnimating || !canFlipSpread(
      this.spreadStart,
      this.totalPages,
      direction,
      this.options.cover ?? true,
    )) return false
    this.prepareTurn(direction)
    if (!await this.animateProgress(1)) return false
    await this.completeTurn()
    return true
  }

  private prepareTurn(direction: FlipDirection): void {
    if (!this.canFlip(direction)) return
    this.activeDirection = direction
    this.progress = 0
    const sourceSpread = this.spreadStart
    const targetSpread = sourceSpread + (direction === 'next' ? 2 : -2)
    const turning = direction === 'next' ? this.book.turningRight : this.book.turningLeft
    const frontIndex = direction === 'next' ? sourceSpread + 1 : sourceSpread
    const backIndex = direction === 'next' ? sourceSpread + 2 : sourceSpread - 1
    const frontTexture = this.texture(frontIndex)
    const backTexture = this.texture(backIndex)
    const sourceTextures = {
      left: this.book.leftPage.material.map ?? this.fallback,
      right: this.book.rightPage.material.map ?? this.fallback,
    }
    const targetTextures = {
      left: direction === 'next' ? backTexture : this.texture(targetSpread),
      right: direction === 'next' ? this.texture(targetSpread + 1) : backTexture,
    }
    this.activeTurn = {
      direction,
      sourceSpread,
      targetSpread,
      sourceTextures,
      targetTextures,
    }
    turning.setTextures(frontTexture, backTexture)
    turning.setProgress(0)
    turning.setDragY(0)
    const isCoverTransition = isHardCoverTurn(
      sourceSpread,
      targetSpread,
      this.totalPages,
      this.options.cover ?? true,
    )
    const useRigidCover = (this.options.hardCover ?? true) && isCoverTransition
    turning.setCurlEnabled(!useRigidCover)
    turning.mesh.visible = true

    if (direction === 'next') {
      this.setStaticTexture(this.book.leftPage, sourceSpread, sourceTextures.left)
      this.setStaticTexture(this.book.rightPage, targetSpread + 1, targetTextures.right)
    } else {
      this.setStaticTexture(this.book.leftPage, targetSpread, targetTextures.left)
      this.setStaticTexture(this.book.rightPage, sourceSpread + 1, sourceTextures.right)
    }
    this.container.dispatchEvent(new CustomEvent<FlipDetail>('flip-start', {
      detail: this.flipDetail(direction),
    }))
  }

  private setTurnProgress(value: number): void {
    this.progress = THREE.MathUtils.clamp(value, 0, 1)
    const direction = this.activeDirection
    if (!direction) return
    const page = direction === 'next' ? this.book.turningRight : this.book.turningLeft
    page.setProgress(this.progress)
    const targetSpread = this.spreadStart + (direction === 'next' ? 2 : -2)
    const targetFocus = direction === 'next'
      ? Math.max(0, targetSpread)
      : Math.min(targetSpread + 1, this.totalPages - 1)
    this.book.group.position.x = THREE.MathUtils.lerp(
      this.bookOffset(this.spreadStart, this.focusPage) / this.zoom,
      this.bookOffset(targetSpread, targetFocus) / this.zoom,
      this.progress,
    ) * this.zoom
    this.book.shadow.update(this.progress, direction === 'next' ? 1 : -1)
    this.container.dispatchEvent(new CustomEvent<FlipProgressDetail>('flip-progress', {
      detail: { ...this.flipDetail(direction), progress: this.progress },
    }))
  }

  private animateProgress(
    target: 0 | 1,
    easing: (value: number) => number = easeInOutCubic,
    maximumDuration = Number.POSITIVE_INFINITY,
  ): Promise<boolean> {
    this.cancelTransition()
    if (target === 1) this.playPageTurnSound()
    const startValue = this.progress
    const turningPage = this.activeDirection === 'next'
      ? this.book.turningRight
      : this.activeDirection === 'previous'
        ? this.book.turningLeft
        : null
    const startDragY = turningPage?.getDragY() ?? 0
    const startedAt = performance.now()
    const duration = Math.max(120, Math.min(
      maximumDuration,
      this.options.duration * Math.abs(target - startValue),
    ))
    return new Promise((resolve) => {
      this.transitionResolve = resolve
      const tick = (now: number): void => {
        const elapsed = Math.min(1, (now - startedAt) / duration)
        const eased = easing(elapsed)
        this.setTurnProgress(THREE.MathUtils.lerp(startValue, target, eased))
        turningPage?.setDragY(THREE.MathUtils.lerp(startDragY, 0, eased))
        if (elapsed < 1 && !this.disposed) {
          this.transitionFrame = requestAnimationFrame(tick)
        } else {
          this.transitionFrame = 0
          this.transitionResolve = null
          resolve(true)
        }
      }
      this.transitionFrame = requestAnimationFrame(tick)
    })
  }

  private async completeTurn(): Promise<void> {
    const turn = this.activeTurn
    if (!turn || !this.activeDirection || turn.direction !== this.activeDirection) return
    const direction = turn.direction
    const detail = this.flipDetail(direction)
    this.spreadStart = turn.targetSpread
    this.focusPage = direction === 'next'
      ? Math.max(0, this.spreadStart)
      : Math.min(this.spreadStart + 1, this.totalPages - 1)
    this.applyStaticSpread(this.spreadStart, turn.targetTextures)
    this.book.group.position.x = this.bookOffset()
    this.book.group.position.y = this.pan.y
    this.hideTurningPages()
    this.activeDirection = null
    this.activeTurn = null
    this.progress = 0
    void this.loadSpread()
    this.emitChange('flip')
    this.container.dispatchEvent(new CustomEvent<FlipDetail>('flip-end', { detail }))
  }

  private async cancelTurn(): Promise<void> {
    const canceledAt = this.progress
    if (!await this.animateProgress(0, easeOutCubic)) return
    const detail = this.clearTurn('gesture', canceledAt)
    if (!detail) return
    void this.loadSpread()
    this.container.dispatchEvent(new CustomEvent<FlipCancelDetail>('flip-cancel', { detail }))
  }

  private hideTurningPages(): void {
    this.book.turningLeft.mesh.visible = false
    this.book.turningRight.mesh.visible = false
    this.book.shadow.update(0, 1)
  }

  private async loadSpread(): Promise<void> {
    const spread = this.spreadStart
    this.book.group.position.x = this.bookOffset()
    this.book.group.position.y = this.pan.y
    // Loading may overlap a newly-started turn. Delay eviction until the
    // captured spread is still current and no active mesh references those
    // textures.
    await this.cache.warm(spread, false)
    if (this.disposed || spread !== this.spreadStart || this.activeDirection) return
    this.cache.evict(spread)
    this.applyStaticSpread(spread)
  }

  private texture(index: number): THREE.Texture {
    return this.cache.get(index) ?? this.fallback
  }

  private applyStaticSpread(spread: number, textures?: SpreadTextures): void {
    this.setStaticTexture(this.book.leftPage, spread, textures?.left)
    this.setStaticTexture(this.book.rightPage, spread + 1, textures?.right)
  }

  private setStaticTexture(
    mesh: typeof this.book.leftPage,
    index: number,
    texture = this.texture(index),
  ): void {
    mesh.material.map = texture
    mesh.visible = index >= 0 && index < this.totalPages
  }

  private onPointerStart(x: number, y: number): void {
    if (this.activeDirection || this.focusAnimating || this.navigationAnimating) return
    const rect = this.canvas.getBoundingClientRect()
    if (this.resolvedView === 'single' || this.zoom > (this.options.minZoom ?? 1) + 0.001) {
      this.panning = true
      this.panMoved = false
      this.panPointerStartX = x
      this.panPointerStartY = y
      this.panStartedAt = performance.now()
      this.panStart.copy(this.pan)
      this.mobileSlideStartX = this.book.group.position.x
      this.mobileSlideTarget = null
      this.mobileTurnDragging = false
      return
    }
    const direction: FlipDirection = x - rect.left >= rect.width / 2 ? 'next' : 'previous'
    if (!this.canFlip(direction)) return
    this.dragWidth = Math.max(rect.width * 0.55, 1)
    this.dragHeight = Math.max(rect.height, 1)
    this.dragStartY = y
    this.gesture.begin(x, y)
    const target = this.focusTarget(direction)
    if (target !== null) {
      this.pendingFocusTarget = target
      this.focusPanProgress = 0
      return
    }
    this.prepareTurn(direction)
  }

  private onPointerMove(x: number, y: number): void {
    if (this.panning) {
      const rect = this.canvas.getBoundingClientRect()
      const distance = this.camera.instance.position.z
      const viewHeight = 2 * distance * Math.tan(THREE.MathUtils.degToRad(this.camera.instance.fov / 2))
      const viewWidth = viewHeight * this.camera.instance.aspect
      const deltaX = x - this.panPointerStartX
      this.panMoved = Math.hypot(deltaX, y - this.panPointerStartY) >= 10

      if (this.resolvedView === 'single' && this.zoom <= (this.options.minZoom ?? 1) + 0.001) {
        const direction: FlipDirection = this.activeDirection ?? (deltaX <= 0 ? 'next' : 'previous')
        const target = this.focusTarget(direction)
        const rawX = this.mobileSlideStartX + deltaX * viewWidth / Math.max(rect.width, 1)

        if (this.mobileTurnDragging && this.activeDirection) {
          const beyondBoundary = distancePastPageBoundary(rawX, this.mobileTurnBoundaryX, direction)
          this.setTurnProgress(pageTurnProgressFromDrag(beyondBoundary))
          const page = direction === 'next' ? this.book.turningRight : this.book.turningLeft
          page.setDragY((y - this.panPointerStartY) / Math.max(rect.height, 1) * 2)
          return
        }

        const targetX = target === null
          ? this.mobileSlideStartX
          : this.bookOffset(this.spreadStart, target)
        this.book.group.position.x = clampAtPageBoundary(
          rawX,
          this.mobileSlideStartX,
          targetX,
          direction,
        )
        this.book.group.position.y = 0
        this.mobileSlideTarget = target

        const beyondBoundary = distancePastPageBoundary(rawX, targetX, direction)
        if (this.panMoved && beyondBoundary > 0 && canFlipSpread(
          this.spreadStart,
          this.totalPages,
          direction,
          this.options.cover ?? true,
        )) {
          if (target !== null) this.focusPage = target
          this.book.group.position.x = this.bookOffset()
          this.mobileTurnBoundaryX = targetX
          this.mobileTurnDragging = true
          this.mobileSlideTarget = null
          this.emitChange('focus')
          this.prepareTurn(direction)
          this.setTurnProgress(pageTurnProgressFromDrag(beyondBoundary))
          const page = direction === 'next' ? this.book.turningRight : this.book.turningLeft
          page.setDragY((y - this.panPointerStartY) / Math.max(rect.height, 1) * 2)
        }
        return
      }

      this.pan.set(
        this.panStart.x + deltaX * viewWidth / Math.max(rect.width, 1),
        this.panStart.y - (y - this.panPointerStartY) * viewHeight / Math.max(rect.height, 1),
      )
      this.clampPan()
      this.book.group.position.x = this.bookOffset()
      this.book.group.position.y = this.pan.y
      this.container.dispatchEvent(new CustomEvent<PanChangeDetail>('pan-change', {
        detail: { x: this.pan.x, y: this.pan.y },
      }))
      return
    }
    if (!this.gesture.isActive) return
    const delta = this.gesture.move(x)
    if (this.pendingFocusTarget !== null) {
      const direction = this.pendingFocusTarget > this.focusPage ? 'next' : 'previous'
      const signed = direction === 'next' ? -delta : delta
      this.focusPanProgress = THREE.MathUtils.clamp(signed / this.dragWidth, 0, 1)
      this.book.group.position.x = THREE.MathUtils.lerp(
        this.bookOffset(),
        this.bookOffset(this.spreadStart, this.pendingFocusTarget),
        this.focusPanProgress,
      )
      return
    }
    if (!this.activeDirection) return
    const signed = this.activeDirection === 'next' ? -delta : delta
    this.setTurnProgress(signed / this.dragWidth)
    const page = this.activeDirection === 'next' ? this.book.turningRight : this.book.turningLeft
    page.setDragY((y - this.dragStartY) / this.dragHeight * 2)
  }

  private onPointerEnd(x: number, y: number): void {
    if (this.panning) {
      const swipeDeltaX = x - this.panPointerStartX
      const swipeDeltaY = y - this.panPointerStartY
      const swipeElapsed = performance.now() - this.panStartedAt
      const fastSwipe = isFastPageSwipe(
        swipeDeltaX,
        swipeDeltaY,
        swipeElapsed,
        this.resolvedView === 'single',
        this.zoom,
        this.options.minZoom ?? 1,
      )
      if (this.mobileTurnDragging && this.activeDirection) {
        const shouldComplete = this.progress > 0.28 || fastSwipe
        this.panning = false
        this.mobileTurnDragging = false
        this.mobileSlideTarget = null
        void (shouldComplete
          ? this.animateProgress(
              1,
              easeOutCubic,
              fastSwipe ? 300 : Number.POSITIVE_INFINITY,
            ).then((completed) => {
              if (completed) return this.completeTurn()
            })
          : this.cancelTurn())
        return
      }
      const shouldTurn = this.resolvedView === 'single' && !this.panMoved
      const slideTarget = this.mobileSlideTarget
      const slideDistance = Math.abs(this.book.group.position.x - this.mobileSlideStartX)
      const targetDistance = slideTarget === null
        ? 0
        : Math.abs(this.bookOffset(this.spreadStart, slideTarget) - this.mobileSlideStartX)
      this.panning = false
      this.mobileSlideTarget = null
      if (fastSwipe) {
        void (slideTarget !== null
          ? this.panFocus(slideTarget, true)
          : swipeDeltaX < 0 ? this.next() : this.previous())
      } else if (shouldTurn) {
        const rect = this.canvas.getBoundingClientRect()
        void (x - rect.left >= rect.width / 2 ? this.next() : this.previous())
      } else if (this.resolvedView === 'single' && this.zoom <= (this.options.minZoom ?? 1) + 0.001) {
        void (slideTarget !== null && slideDistance / Math.max(targetDistance, 0.001) >= 0.28
          ? this.panFocus(slideTarget, true)
          : this.animateBookX(this.bookOffset(), easeOutCubic, true))
      }
      return
    }
    if (!this.gesture.isActive) return
    const result = this.gesture.end(x, y)
    if (this.pendingFocusTarget !== null) {
      const target = this.pendingFocusTarget
      const complete = this.focusPanProgress > 0.2 || result.isTap
      this.pendingFocusTarget = null
      void (complete
        ? this.panFocus(target, true)
        : this.animateBookX(this.bookOffset(), easeOutCubic, true).then(() => false))
      return
    }
    if (!this.activeDirection) return
    const shouldComplete = this.progress > 0.28 || result.isTap
    void (shouldComplete
      ? this.animateProgress(1, easeOutCubic).then((completed) => {
          if (completed) return this.completeTurn()
        })
      : this.cancelTurn())
  }

  private onPinchStart(): void {
    this.cancelZoomAnimation()
    this.pinchStartZoom = this.zoom
    this.panning = false
    this.mobileSlideTarget = null
    this.mobileTurnDragging = false
    if (this.navigationAnimating) {
      this.cancelTransition()
      this.navigationAnimating = false
      this.book.group.position.x = this.bookOffset()
    }
    if (this.focusAnimating) {
      this.cancelTransition()
      this.focusAnimating = false
      this.book.group.position.x = this.bookOffset()
    }
    if (!this.activeDirection) return
    this.cancelTransition()
    this.abortTurn('interrupted')
    void this.loadSpread()
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      event.preventDefault()
      void this.next()
    } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault()
      void this.previous()
    }
  }

  private resize(): void {
    const { width, height } = this.container.getBoundingClientRect()
    if (!width || !height) {
      if (import.meta.env.DEV) {
        console.warn(
          'FlipBook container has no size. Set width and height, min-height, or aspect-ratio on its parent.',
        )
      }
      return
    }
    const layout = resolveLayout({
      width,
      height,
      pageRatio: this.pageRatio,
      view: this.options.view ?? 'auto',
      inset: this.layoutInset(width, height),
    })
    const viewChanged = layout.view !== this.resolvedView
    if (viewChanged) {
      this.resolvedView = layout.view
      this.focusPage = this.spreadStart < 0 ? 0 : Math.max(this.spreadStart, this.focusPage)
      this.clampPan()
      this.book.group.position.x = this.bookOffset()
      this.emitChange('layout')
    }
    this.renderer.resize(width, height)
    this.camera.resize(width, height, layout)
    const signature = [
      Math.round(width * 100) / 100,
      Math.round(height * 100) / 100,
      layout.view,
      Math.round(layout.pageRatio * 10000) / 10000,
    ].join(':')
    if (signature !== this.lastLayoutSignature) {
      this.lastLayoutSignature = signature
      const detail: LayoutChangeDetail = {
        view: layout.view,
        pageRatio: layout.pageRatio,
        containerWidth: width,
        containerHeight: height,
      }
      this.container.dispatchEvent(new CustomEvent<LayoutChangeDetail>('layout-change', { detail }))
    }
  }

  private layoutInset(width: number, height: number): number {
    const value = getComputedStyle(this.container)
      .getPropertyValue('--flipbook-inset')
      .trim()
    return /^-?\d+(?:\.\d+)?px$/.test(value)
      ? Math.max(0, Number.parseFloat(value))
      : defaultLayoutInset(width, height)
  }

  private onTextureLoad(pageIndex: number, texture: THREE.Texture): void {
    if (pageIndex > this.ratioSourceIndex) return
    const nextRatio = imagePageRatio(texture.image)
    if (nextRatio === undefined) return
    this.ratioSourceIndex = pageIndex
    if (Math.abs(nextRatio - this.detectedPageRatio) < 0.0001) return
    this.detectedPageRatio = nextRatio
    if (this.options.pageRatio === undefined) this.applyPageRatio()
  }

  private applyPageRatio(): void {
    this.book.setPageHeight(1 / this.pageRatio)
    this.clampPan()
    this.book.group.position.x = this.bookOffset()
    this.resize()
  }

  private addLighting(): void {
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x5e5a4b, 1.7))
    const directional = new THREE.DirectionalLight(0xffffff, 2.2)
    directional.position.set(-2, 3, 4)
    directional.castShadow = this.options.shadow
    directional.layers.enable(1)
    this.scene.add(directional)
  }

  private renderLoop = (): void => {
    if (this.disposed) return
    this.renderer.render(
      this.scene,
      this.camera.instance,
      this.book.turningLeft.mesh.visible || this.book.turningRight.mesh.visible,
    )
    this.animationFrame = requestAnimationFrame(this.renderLoop)
  }

  private pageState(): PageStateDetail {
    const canPrevious = this.canFlip('previous')
    const canNext = this.canFlip('next')
    return {
      leftPage: this.spreadStart,
      rightPage: Math.min(this.spreadStart + 1, this.totalPages - 1),
      currentPage: this.focusPage,
      view: this.resolvedView,
      pageRatio: this.pageRatio,
      totalPages: this.totalPages,
      isFirstPage: !canPrevious,
      isLastPage: !canNext,
      canPrevious,
      canNext,
    }
  }

  private emitChange(reason: PageChangeReason): void {
    const detail: PageChangeDetail = {
      ...this.pageState(),
      reason,
    }
    this.container.dispatchEvent(new CustomEvent<PageChangeDetail>('page-change', { detail }))
  }

  private emitPageError(detail: PageErrorDetail): void {
    this.container.dispatchEvent(new CustomEvent<PageErrorDetail>('page-error', { detail }))
  }

  private resetInteractionState(): void {
    this.cancelTransition()
    this.cancelZoomAnimation()
    if (this.activeDirection) this.abortTurn('interrupted')
    this.focusAnimating = false
    this.navigationAnimating = false
    this.pendingFocusTarget = null
    this.focusPanProgress = 0
    this.panning = false
    this.panMoved = false
    this.mobileSlideTarget = null
    this.mobileTurnDragging = false
  }

  private focusTarget(direction: FlipDirection): number | null {
    return this.resolvedView === 'single'
      ? singlePageTarget(this.spreadStart, this.focusPage, this.totalPages, direction)
      : null
  }

  private bookOffset(spread = this.spreadStart, focus = this.focusPage): number {
    if (this.resolvedView === 'spread') {
      return spreadOffset(spread, this.totalPages, this.options.cover ?? true) * this.zoom + this.pan.x
    }
    if (spread < 0) return -0.5 * this.zoom + this.pan.x
    return (focus === spread ? 0.5 : -0.5) * this.zoom + this.pan.x
  }

  private clampPan(): void {
    const limits = getPanLimits(
      this.zoom,
      1 / this.pageRatio,
      this.resolvedView === 'single',
    )
    this.pan.x = THREE.MathUtils.clamp(this.pan.x, -limits.x, limits.x)
    this.pan.y = THREE.MathUtils.clamp(this.pan.y, -limits.y, limits.y)
  }

  private centerCurrentPage(): Promise<boolean> {
    const start = this.pan.clone()
    if (start.lengthSq() < 0.000001) return Promise.resolve(true)
    this.cancelTransition()
    const startedAt = performance.now()
    const duration = Math.max(220, this.options.duration * 0.36)
    return new Promise((resolve) => {
      this.transitionResolve = resolve
      const tick = (now: number): void => {
        const elapsed = Math.min(1, (now - startedAt) / duration)
        const eased = easeInOutCubic(elapsed)
        this.pan.set(
          THREE.MathUtils.lerp(start.x, 0, eased),
          THREE.MathUtils.lerp(start.y, 0, eased),
        )
        this.book.group.position.x = this.bookOffset()
        this.book.group.position.y = this.pan.y
        this.container.dispatchEvent(new CustomEvent<PanChangeDetail>('pan-change', {
          detail: { x: this.pan.x, y: this.pan.y },
        }))
        if (elapsed < 1 && !this.disposed) {
          this.transitionFrame = requestAnimationFrame(tick)
        } else {
          this.transitionFrame = 0
          this.transitionResolve = null
          resolve(true)
        }
      }
      this.transitionFrame = requestAnimationFrame(tick)
    })
  }

  private async panFocus(target: number, fromDrag = false): Promise<boolean> {
    if (this.focusAnimating || this.activeDirection) return false
    this.focusAnimating = true
    if (!fromDrag) this.focusPanProgress = 0
    const easing = fromDrag ? easeOutCubic : easeInOutCubic
    if (!await this.animateBookX(this.bookOffset(this.spreadStart, target), easing, fromDrag)) {
      this.focusAnimating = false
      return false
    }
    this.focusPage = target
    this.focusAnimating = false
    this.focusPanProgress = 0
    this.emitChange('focus')
    return true
  }

  private flipDetail(direction: FlipDirection): FlipDetail {
    const targetSpread = this.spreadStart + (direction === 'next' ? 2 : -2)
    return {
      direction,
      fromPage: this.focusPage,
      toPage: direction === 'next'
        ? Math.max(0, targetSpread)
        : Math.min(targetSpread + 1, this.totalPages - 1),
    }
  }

  private abortTurn(reason: FlipCancelDetail['reason'], progress = this.progress): void {
    const detail = this.clearTurn(reason, progress)
    if (!detail) return
    this.container.dispatchEvent(new CustomEvent<FlipCancelDetail>('flip-cancel', { detail }))
  }

  private clearTurn(
    reason: FlipCancelDetail['reason'],
    progress: number,
  ): FlipCancelDetail | null {
    if (!this.activeDirection) return null
    const turn = this.activeTurn
    const detail: FlipCancelDetail = {
      ...this.flipDetail(this.activeDirection),
      progress,
      reason,
    }
    if (turn) {
      this.applyStaticSpread(turn.sourceSpread, turn.sourceTextures)
      this.book.group.position.x = this.bookOffset(turn.sourceSpread, this.focusPage)
      this.book.group.position.y = this.pan.y
    } else {
      this.applyStaticSpread(this.spreadStart)
    }
    this.hideTurningPages()
    this.activeDirection = null
    this.activeTurn = null
    this.progress = 0
    return detail
  }

  private animateBookX(
    target: number,
    easing: (value: number) => number = easeInOutCubic,
    proportionalDuration = false,
  ): Promise<boolean> {
    this.cancelTransition()
    const start = this.book.group.position.x
    const distance = Math.abs(target - start)
    if (distance < 0.0001) return Promise.resolve(true)
    const startedAt = performance.now()
    const baseDuration = Math.max(180, this.options.duration * 0.45)
    const duration = proportionalDuration
      ? focusSettleDuration(distance, baseDuration)
      : baseDuration
    return new Promise((resolve) => {
      this.transitionResolve = resolve
      const tick = (now: number): void => {
        const elapsed = Math.min(1, (now - startedAt) / duration)
        this.book.group.position.x = THREE.MathUtils.lerp(start, target, easing(elapsed))
        if (elapsed < 1 && !this.disposed) {
          this.transitionFrame = requestAnimationFrame(tick)
        } else {
          this.transitionFrame = 0
          this.transitionResolve = null
          resolve(true)
        }
      }
      this.transitionFrame = requestAnimationFrame(tick)
    })
  }

  private createFallbackTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 16
    const context = canvas.getContext('2d')
    if (context) {
      context.fillStyle = '#f4f0e6'
      context.fillRect(0, 0, 16, 16)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }

  private readonly onViewportResize = (): void => {
    this.resize()
  }

  private cancelTransition(): void {
    if (this.transitionFrame) cancelAnimationFrame(this.transitionFrame)
    this.transitionFrame = 0
    const resolve = this.transitionResolve
    this.transitionResolve = null
    resolve?.(false)
  }

  private cancelZoomAnimation(): void {
    if (this.zoomFrame) cancelAnimationFrame(this.zoomFrame)
    this.zoomFrame = 0
    const resolve = this.zoomResolve
    this.zoomResolve = null
    resolve?.()
  }

  private createPageTurnAudio(): HTMLAudioElement | null {
    if (this.options.pageTurnSound === false || typeof Audio === 'undefined') return null
    const source = typeof this.options.pageTurnSound === 'string'
      ? this.options.pageTurnSound
      : defaultPageTurnSoundUrl
    const audio = new Audio(source)
    audio.preload = 'auto'
    audio.volume = THREE.MathUtils.clamp(this.options.pageTurnSoundVolume ?? 0.55, 0, 1)
    return audio
  }

  private playPageTurnSound(): void {
    if (!this.pageTurnAudio) return
    this.pageTurnAudio.currentTime = 0
    void this.pageTurnAudio.play().catch(() => {
      // Browsers may reject audio started without a user gesture.
    })
  }

  dispose(): void {
    this.disposed = true
    this.pagesRevision += 1
    this.cancelTransition()
    this.cancelZoomAnimation()
    cancelAnimationFrame(this.animationFrame)
    this.resizeObserver.disconnect()
    window.visualViewport?.removeEventListener('resize', this.onViewportResize)
    window.removeEventListener('orientationchange', this.onViewportResize)
    this.mouse.dispose()
    this.touch.dispose()
    this.canvas.removeEventListener('keydown', this.onKeyDown)
    this.book.dispose()
    this.cache.dispose()
    this.pageTurnAudio?.pause()
    this.fallback.dispose()
    this.renderer.dispose()
    this.canvas.remove()
  }
}
