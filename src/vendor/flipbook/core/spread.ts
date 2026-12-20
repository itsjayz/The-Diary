import type { FlipDirection } from '../types'

export const initialSpread = (cover: boolean): number => cover ? -1 : 0

export const spreadForPage = (pageIndex: number, totalPages: number, cover: boolean): number => {
  const bounded = Math.max(0, Math.min(totalPages - 1, pageIndex))
  if (!cover) return Math.floor(bounded / 2) * 2
  if (bounded === 0) return -1
  return Math.floor((bounded - 1) / 2) * 2 + 1
}

export const isHardCoverTurn = (
  sourceSpread: number,
  targetSpread: number,
  totalPages: number,
  cover: boolean,
): boolean => {
  if (!cover) return false
  const backCoverSpread = spreadForPage(totalPages - 1, totalPages, cover)
  const hasSingleBackCover = backCoverSpread + 1 >= totalPages
  return sourceSpread === -1
    || targetSpread === -1
    || (hasSingleBackCover && (
      sourceSpread === backCoverSpread
      || targetSpread === backCoverSpread
    ))
}

export const canFlipSpread = (
  spreadStart: number,
  totalPages: number,
  direction: FlipDirection,
  cover: boolean,
): boolean => direction === 'next'
  ? spreadStart + 2 < totalPages
  : spreadStart > initialSpread(cover)

export const spreadOffset = (spreadStart: number, totalPages: number, cover: boolean): number => {
  if (cover && spreadStart === -1) return -0.5
  if (spreadStart >= 0 && spreadStart + 1 >= totalPages) return 0.5
  return 0
}

export const singlePageTarget = (
  spreadStart: number,
  focusPage: number,
  totalPages: number,
  direction: FlipDirection,
): number | null => {
  if (spreadStart < 0) return null
  if (direction === 'next' && focusPage === spreadStart && spreadStart + 1 < totalPages) {
    return spreadStart + 1
  }
  if (direction === 'previous' && focusPage === spreadStart + 1) return spreadStart
  return null
}
