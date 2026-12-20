import type { FlipDirection } from '../types'

export interface PanLimits {
  x: number
  y: number
}

export const getPanLimits = (zoom: number, _pageAspect: number, singlePage: boolean): PanLimits => {
  const extra = Math.max(0, zoom - 1)
  if (extra > 0.001) {
    return {
      x: Number.POSITIVE_INFINITY,
      y: Number.POSITIVE_INFINITY,
    }
  }
  return {
    x: singlePage ? 0.42 : 0,
    y: 0,
  }
}

export const isFastPageSwipe = (
  deltaX: number,
  deltaY: number,
  elapsedMs: number,
  singlePage: boolean,
  zoom: number,
  minimumZoom = 1,
): boolean => singlePage
  && zoom <= minimumZoom + 0.001
  && elapsedMs <= 320
  && Math.abs(deltaX) >= 28
  && Math.abs(deltaX) >= Math.abs(deltaY) * 1.25

export const clampAtPageBoundary = (
  rawPosition: number,
  startPosition: number,
  boundaryPosition: number,
  direction: FlipDirection,
): number => direction === 'next'
  ? Math.max(boundaryPosition, Math.min(startPosition, rawPosition))
  : Math.min(boundaryPosition, Math.max(startPosition, rawPosition))

export const distancePastPageBoundary = (
  rawPosition: number,
  boundaryPosition: number,
  direction: FlipDirection,
): number => Math.max(0, (direction === 'next' ? -1 : 1) * (rawPosition - boundaryPosition))

export const pageTurnProgressFromDrag = (
  distancePastBoundary: number,
  pageWidth = 1,
): number => Math.max(0, Math.min(1, distancePastBoundary / Math.max(pageWidth, 0.001)))

export const focusSettleDuration = (
  remainingDistance: number,
  baseDuration: number,
): number => Math.max(90, baseDuration * Math.min(1, Math.max(0, remainingDistance)))
