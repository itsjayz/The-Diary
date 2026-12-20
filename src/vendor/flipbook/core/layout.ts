import type { FlipBookView, ResolvedBookView } from '../types'

export const DEFAULT_PAGE_RATIO = 2 / 3
export const CAMERA_FOV = 14
export const CAMERA_SAFE_AREA = 1.08
export const MIN_SPREAD_PAGE_WIDTH = 240

export interface LayoutInput {
  width: number
  height: number
  pageRatio: number
  view: FlipBookView
  inset: number
}

export interface ResolvedLayout {
  view: ResolvedBookView
  pageRatio: number
  inset: number
  availableWidth: number
  availableHeight: number
}

export interface ImageDimensions {
  naturalWidth?: number
  naturalHeight?: number
  width?: number
  height?: number
}

export const normalizePageRatio = (value: number | undefined): number =>
  Number.isFinite(value) && value! > 0 ? value! : DEFAULT_PAGE_RATIO

export const imagePageRatio = (image: ImageDimensions): number | undefined => {
  const width = image.naturalWidth ?? image.width ?? 0
  const height = image.naturalHeight ?? image.height ?? 0
  return width > 0 && height > 0 ? width / height : undefined
}

export const defaultLayoutInset = (width: number, height: number): number =>
  Math.min(40, Math.max(12, Math.min(width, height) * 0.03))

export const resolveView = (
  requested: FlipBookView,
  availableWidth: number,
  availableHeight: number,
  pageRatio: number,
): ResolvedBookView => {
  if (requested !== 'auto') return requested
  const spreadAspect = pageRatio * 2
  const containerAspect = availableWidth / Math.max(availableHeight, 1)
  const renderedPageWidth = Math.min(availableWidth / 2, availableHeight * pageRatio)
  return containerAspect >= spreadAspect * 0.72 && renderedPageWidth >= MIN_SPREAD_PAGE_WIDTH
    ? 'spread'
    : 'single'
}

export const resolveLayout = ({
  width,
  height,
  pageRatio: rawPageRatio,
  view,
  inset: rawInset,
}: LayoutInput): ResolvedLayout => {
  const pageRatio = normalizePageRatio(rawPageRatio)
  const maximumInset = Math.max(0, Math.min(width, height) / 2 - 1)
  const inset = Math.min(Math.max(0, rawInset), maximumInset)
  const availableWidth = Math.max(1, width - inset * 2)
  const availableHeight = Math.max(1, height - inset * 2)
  return {
    view: resolveView(view, availableWidth, availableHeight, pageRatio),
    pageRatio,
    inset,
    availableWidth,
    availableHeight,
  }
}

export const calculateCameraDistance = (
  width: number,
  height: number,
  layout: ResolvedLayout,
  verticalFovDegrees = CAMERA_FOV,
): number => {
  const verticalFov = verticalFovDegrees * Math.PI / 180
  const aspect = width / Math.max(height, 1)
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * aspect)
  const widthFraction = layout.availableWidth / Math.max(width, 1)
  const heightFraction = layout.availableHeight / Math.max(height, 1)
  const objectWidth = layout.view === 'single' ? 1 : 2
  const objectHeight = 1 / layout.pageRatio
  const distanceForWidth = objectWidth
    / (2 * Math.tan(horizontalFov / 2) * Math.max(widthFraction, 0.001))
  const distanceForHeight = objectHeight
    / (2 * Math.tan(verticalFov / 2) * Math.max(heightFraction, 0.001))
  return Math.max(distanceForWidth, distanceForHeight) * CAMERA_SAFE_AREA
}
