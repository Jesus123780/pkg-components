export interface FloatingAnchor {
  top: number
  bottom: number
  left: number
  width: number
}

export interface FloatingListPlacement {
  top: number
  left: number
  width: number
  maxHeight: number
}

const GAP = 6
const MARGIN = 8
const MIN_HEIGHT = 120

/**
 * Where a fixed list goes relative to its field: below when it fits, above
 * when there is more room there, and never taller than the room available.
 */
export const resolveFloatingListPlacement = (
  anchor: FloatingAnchor,
  listHeight: number,
  viewportHeight: number
): FloatingListPlacement => {
  const below = viewportHeight - anchor.bottom - GAP - MARGIN
  const above = anchor.top - GAP - MARGIN
  const opensAbove = listHeight > below && above > below
  const room = Math.max(MIN_HEIGHT, opensAbove ? above : below)
  const height = Math.min(listHeight, room)
  return {
    top: opensAbove ? anchor.top - GAP - height : anchor.bottom + GAP,
    left: anchor.left,
    width: anchor.width,
    maxHeight: room
  }
}
