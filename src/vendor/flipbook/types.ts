export interface FlipBookOptions {
  pages: string[]
  shadow: boolean
  duration: number
  view?: FlipBookView
  pageRatio?: number
  cover?: boolean
  hardCover?: boolean
  minZoom?: number
  maxZoom?: number
  preloadRadius?: number
  pixelRatio?: number
  ariaLabel?: string
  pageTurnSound?: boolean | string
  pageTurnSoundVolume?: number
}

export type FlipDirection = 'next' | 'previous'

export type FlipBookView = 'auto' | 'single' | 'spread'

export type ResolvedBookView = Exclude<FlipBookView, 'auto'>

export type PageChangeReason = 'flip' | 'focus' | 'go-to' | 'pages-update' | 'layout'

export interface PageStateDetail {
  leftPage: number
  rightPage: number
  currentPage: number
  view: ResolvedBookView
  pageRatio: number
  totalPages: number
  isFirstPage: boolean
  isLastPage: boolean
  canPrevious: boolean
  canNext: boolean
}

export interface PageChangeDetail extends PageStateDetail {
  reason: PageChangeReason
}

export interface LayoutChangeDetail {
  view: ResolvedBookView
  pageRatio: number
  containerWidth: number
  containerHeight: number
}

export interface FlipDetail {
  direction: FlipDirection
  fromPage: number
  toPage: number
}

export interface FlipProgressDetail extends FlipDetail {
  progress: number
}

export interface FlipCancelDetail extends FlipProgressDetail {
  reason: 'gesture' | 'interrupted'
}

export interface ZoomChangeDetail {
  zoom: number
}

export interface PanChangeDetail {
  x: number
  y: number
}

export interface PageErrorDetail {
  pageIndex: number
  url: string
  error: unknown
}
