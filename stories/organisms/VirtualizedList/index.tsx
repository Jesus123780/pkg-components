import React, {
  useRef,
  useState,
  useMemo,
  useCallback,
  useEffect
} from 'react'
import { findIndexByScroll } from './helpers/find-index-by-scroll'
import { buildPrefix } from './helpers/build-orefix.helper'
import { getScrollParent } from './helpers/get-scroll-parent'
import styles from './VirtualizedList.module.css'
import { type VirtualizedListProps } from './types/index'

/**
 * VirtualizedList - Grid + List virtualization with smooth non-overlapping transitions.
 * - Grid mode uses fixed itemHeight (required) and calculates itemWidth responsively.
 * - Includes safety logic to avoid overlap on small screens and friendly layout collapse.
 *
 * JSDoc in English.
 * @template T - Type of items in the list.
 */
/**
 * VirtualizedList component
 * @template T
 */
export const VirtualizedList = <T,>(props: VirtualizedListProps<T>) => {
  const {
    viewHeight = 'auto',
    items,
    render,
    itemHeight,
    itemGap = 0,
    overscan = 2,
    as = 'div',
    itemKey,
    className,
    style,
    observeResize = true,
    grid = false,
    columns: fixedColumns,
    minColumnWidth = 120,
    columnGap = 15,
    emptyComponent,
    parentScroll = false
  } = props

  // animation config
  const ANIM_DURATION_MS = 220
  const ANIM_EASING = 'cubic-bezier(.2,.8,.2,1)'

  // Defensive checks
  if (!Array.isArray(items)) {
    // eslint-disable-next-line no-console
    console.error('VirtualizedList: \'items\' must be an array')
    return null
  }
  if (typeof itemHeight !== 'number' && typeof itemHeight !== 'function') {
    console.error('VirtualizedList: \'itemHeight\' must be a number or function')
    return null
  }

  const Container = as as any
  const outerRef = useRef<HTMLDivElement | null>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const ticking = useRef(false)
  const readScrollRef = useRef<(() => number) | null>(null)

  // container dims
  const [containerWidth, setContainerWidth] = useState(0)
  const [containerHeight, setContainerHeight] = useState<number>(() =>
    typeof viewHeight === 'number' ? viewHeight : 300
  )

  // fixed height detection
  const isFixed = typeof itemHeight === 'number'

  // warn fallback if grid + variable heights
  if (grid && !isFixed) {
    // eslint-disable-next-line no-console
    console.warn(
      'VirtualizedList: grid mode requires fixed numeric itemHeight for correct virtualization. Falling back to list mode.'
    )
  }

  // variable heights (list)
  const heights = useMemo(() => {
    if (isFixed) return undefined
    return items.map((it, idx) =>
      Math.max(0, (itemHeight as (i: T, n: number) => number)(it, idx))
    )
  }, [isFixed, itemHeight, items])

  const prefix = useMemo(() => {
    if (isFixed) return undefined
    const withGaps = heights!.map((h) => h + itemGap)
    return buildPrefix(withGaps)
  }, [isFixed, heights, itemGap])

  // measure container size & observe (debounced-ish via rAF inside RO)
  useEffect(() => {
    const el = outerRef.current
    if (!el) return

    let scheduled = false
    const measure = () => {
      if (scheduled) return
      scheduled = true
      window.requestAnimationFrame(() => {
        scheduled = false
        // Items are laid out inside the content box: clientWidth/Height include
        // padding, so it is subtracted to keep the last column from overflowing.
        const cs = window.getComputedStyle(el)
        const px = (v: string): number => {
          const n = Number.parseFloat(v)
          return Number.isNaN(n) ? 0 : n
        }
        const padX = px(cs.paddingLeft) + px(cs.paddingRight)
        const padY = px(cs.paddingTop) + px(cs.paddingBottom)
        const w = Math.max(0, Math.floor(el.clientWidth - padX))
        const scroller = parentScroll ? getScrollParent(el) : null
        let h: number
        if (parentScroll) {
          // The viewport is the scrolling ancestor (or the window)
          h = scroller != null ? scroller.clientHeight : window.innerHeight
        } else {
          h = viewHeight === 'auto' ? Math.max(0, Math.floor(el.clientHeight - padY)) : (viewHeight)
        }
        setContainerWidth(w)
        setContainerHeight(h)
      })
    }

    measure()

    if (!observeResize) return

    const RO =
      (window as any).ResizeObserver && new (window as any).ResizeObserver(measure)

    if (RO) {
      RO.observe(el)
      const scroller = parentScroll ? getScrollParent(el) : null
      if (scroller != null) RO.observe(scroller)
    }
    window.addEventListener('orientationchange', measure)
    if (parentScroll) window.addEventListener('resize', measure)
    return () => {
      if (RO) RO.disconnect()
      window.removeEventListener('orientationchange', measure)
      window.removeEventListener('resize', measure)
    }
  }, [observeResize, viewHeight, parentScroll])

  // rAF scroll handler
  useEffect(() => {
    const el = outerRef.current
    if (!el) return
    const scroller = parentScroll ? getScrollParent(el) : null
    const target: HTMLElement | Window = parentScroll ? (scroller ?? window) : el

    /**
     * Scroll position relative to the list. With parentScroll it is the distance
     * scrolled past the list top, so it is negative while the list is below the
     * viewport top and grows beyond its height once it is left behind.
     */
    const read = (): number => {
      if (!parentScroll) return el.scrollTop
      const viewportTop = scroller != null
        ? scroller.getBoundingClientRect().top + scroller.clientTop
        : 0
      return Math.round(viewportTop - el.getBoundingClientRect().top)
    }

    const onScroll = () => {
      if (!ticking.current) {
        ticking.current = true
        window.requestAnimationFrame(() => {
          setScrollTop(read())
          ticking.current = false
        })
      }
    }
    readScrollRef.current = read
    target.addEventListener('scroll', onScroll, { passive: true })
    if (parentScroll) window.addEventListener('resize', onScroll)
    setScrollTop(read())
    return () => {
      readScrollRef.current = null
      target.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [parentScroll])

  // Content above the list can move it without any scroll event (e.g. a
  // sibling list changing its items); re-sync after every render. Setting the
  // same value is a no-op, so this cannot loop.
  useEffect(() => {
    if (parentScroll && readScrollRef.current != null) {
      setScrollTop(readScrollRef.current())
    }
  })

  /**
   * GRID & LIST layout calculations
   *
   * Enhancements for UX & anti-overlap:
   * - Ensure itemWidth >= minColumnWidth by decreasing columns if necessary
   * - Add `stackSafety` vertical spacing (small fraction of itemHeight) to avoid warp overlap during transitions
   * - Collapse to single column on very small screens (mobile-first UX)
   */
  const {
    columns,
    itemWidth,
    rowHeight,
    totalHeight,
    startIndex,
    endIndex,
    topOffset
  } = useMemo(() => {
    if (!grid || !isFixed) {
      if (items.length === 0) return { columns: 1, itemWidth: 0, rowHeight: 0, totalHeight: 0, startIndex: 0, endIndex: -1, topOffset: 0 }

      if (isFixed) {
        const h = itemHeight
        // Must match the offset used by getItemStyle (index * stride)
        const stride = h + itemGap
        const effectiveViewHeight = parentScroll || viewHeight === 'auto' ? containerHeight : (viewHeight)
        const rawStart = Math.floor(Math.max(0, scrollTop) / stride)
        const start = Math.max(0, rawStart - overscan)
        const visibleCount = Math.ceil(effectiveViewHeight / stride) + overscan * 2
        // parentScroll: the window is bounded by the real viewport edge, so a
        // list entirely outside of it renders nothing (end < start).
        const end = parentScroll
          ? Math.min(items.length - 1, Math.floor((scrollTop + effectiveViewHeight) / stride) + overscan)
          : Math.min(items.length - 1, start + visibleCount - 1)
        const offset = start * stride
        const totalH = items.length * stride - itemGap
        return { columns: 1, itemWidth: containerWidth, rowHeight: stride, totalHeight: totalH, startIndex: start, endIndex: end, topOffset: offset }
      }

      // variable heights list
      const effectiveViewHeight = viewHeight === 'auto' ? containerHeight : (viewHeight)
      const start = Math.max(0, findIndexByScroll(prefix!, scrollTop) - overscan)
      const end = Math.min(items.length - 1, findIndexByScroll(prefix!, scrollTop + effectiveViewHeight) + overscan)
      const offset = prefix![start]
      const totalH = prefix![prefix!.length - 1] - itemGap
      return { columns: 1, itemWidth: containerWidth, rowHeight: 0, totalHeight: totalH, startIndex: start, endIndex: end, topOffset: offset }
    }

    // GRID mode (fixed itemHeight)
    const cw = Math.max(1, containerWidth)

    // Cards keep a bounded width: the column count follows the available space
    // (minColumnWidth / MAX_CARD_WIDTH) instead of fixed breakpoints, which
    // stretched cells far beyond the card width on narrow panels.
    const MAX_CARD_WIDTH = 160

    // start with either fixedColumns or estimate by minColumnWidth
    const estimatedColumns = Math.max(1, Math.floor((cw + columnGap) / (minColumnWidth + columnGap)))
    const initialColCount = fixedColumns && fixedColumns > 0
      ? Math.max(1, Math.floor(fixedColumns))
      : Math.max(estimatedColumns, Math.ceil((cw + columnGap) / (MAX_CARD_WIDTH + columnGap)))

    const colCount = initialColCount

    // reduce columns until item width >= minColumnWidth (prevents tiny cards and overlap)
    let colCountClamped = Math.max(1, colCount)
    let totalGaps = columnGap * (colCountClamped - 1)
    let rawItemWidth = Math.floor((cw - totalGaps) / colCountClamped)
    let itemW = Math.max(1, rawItemWidth)

    while (colCountClamped > 1 && itemW < minColumnWidth) {
      colCountClamped = colCountClamped - 1
      totalGaps = columnGap * (colCountClamped - 1)
      rawItemWidth = Math.floor((cw - totalGaps) / colCountClamped)
      itemW = Math.max(1, rawItemWidth)
    }

    // final safety: if still < minColumnWidth (extremely narrow), collapse to 1 column
    if (itemW < minColumnWidth) {
      colCountClamped = 1
      totalGaps = 0
      rawItemWidth = cw
      itemW = Math.max(1, rawItemWidth)
    }

    // vertical stride (row height) with stackSafety to avoid overlap during transitions
    const stackSafety = Math.min(12, Math.max(2, Math.floor((itemHeight) * 0.04)))
    const rowH = (itemHeight) + itemGap + stackSafety

    const totalRows = Math.max(1, Math.ceil(items.length / colCountClamped))
    const totalH = totalRows * rowH - itemGap - stackSafety

    const effectiveViewHeight = parentScroll || viewHeight === 'auto' ? containerHeight : (viewHeight)
    const rawStartRow = Math.floor(Math.max(0, scrollTop) / rowH)
    const startRow = Math.max(0, rawStartRow - overscan)
    const visibleRows = Math.ceil(effectiveViewHeight / rowH) + overscan * 2
    // parentScroll: bounded by the real viewport edge, so a list entirely
    // outside of it renders nothing (endRow < startRow).
    const endRow = parentScroll
      ? Math.min(totalRows - 1, Math.floor((scrollTop + effectiveViewHeight) / rowH) + overscan)
      : Math.min(totalRows - 1, startRow + visibleRows - 1)

    const startIdx = startRow * colCountClamped
    const endIdx = Math.min(items.length - 1, (endRow + 1) * colCountClamped - 1)
    const offsetTop = startRow * rowH

    return {
      columns: colCountClamped,
      itemWidth: itemW,
      rowHeight: rowH,
      totalHeight: totalH,
      startIndex: startIdx,
      endIndex: endIdx,
      topOffset: offsetTop
    }
  }, [
    grid,
    isFixed,
    itemHeight,
    itemGap,
    items.length,
    scrollTop,
    overscan,
    viewHeight,
    containerHeight,
    containerWidth,
    fixedColumns,
    minColumnWidth,
    columnGap,
    prefix,
    parentScroll
  ])

  // slice to render
  const slice = useMemo(() => {
    if (startIndex > endIndex) return []
    return items.slice(startIndex, endIndex + 1)
  }, [items, startIndex, endIndex])

  // refs map (keeps references for potential future measurements)
  const itemRefs = useRef<Map<number, HTMLElement | null>>(new Map())

  /**
   * Position each item using translate3d. Using transform (instead of top/left)
   * prevents visual overlap because changes animate smoothly on GPU.
   *
   * For list mode: translateY only (x = 0).
   * For grid mode: compute (left, top) based on columns & rowHeight.
   *
   * Note: the wrapper width is `itemWidth` (grid) and the child (MiniCardProduct)
   * should use `width: 100%` (CSS) and `min-width: 0` to avoid overflow causing overlap.
   */
  const getItemStyle = useCallback(
    (index: number) => {
      // animation values
      const transition = `transform ${ANIM_DURATION_MS}ms ${ANIM_EASING}, opacity ${ANIM_DURATION_MS / 2}ms ease`

      if (!grid || !isFixed) {
        const top = isFixed ? index * ((itemHeight) + itemGap) : (prefix ? prefix[index] : 0)
        return {
          position: 'absolute',
          top: 0,
          left: 0,
          transform: `translate3d(0px, ${top}px, 0)`,
          width: '100%',
          boxSizing: 'border-box',
          transition,
          willChange: 'transform, opacity',
          pointerEvents: 'auto'
        } as React.CSSProperties
      }
      // grid mode
      const col = index % columns
      const row = Math.floor(index / columns)
      const top = row * rowHeight
      const left = col * (itemWidth + columnGap)
      return {
        position: 'absolute',
        top: 0,
        left: 0,
        transform: `translate3d(${left}px, ${top}px, 0)`,
        width: `${itemWidth}px`,
        boxSizing: 'border-box',
        transition,
        willChange: 'transform, opacity',
        pointerEvents: 'auto'
      } as React.CSSProperties
    },
    [grid, isFixed, itemHeight, itemGap, prefix, columns, rowHeight, itemWidth, columnGap]
  )

  // inner style (keeps measured totalHeight so native scrollbar works)
  const innerStyle: React.CSSProperties = {
    position: 'relative',
    height: `${totalHeight}px`,
    width: '100%'
  }

  const emptyStyle = emptyComponent && items.length === 0
    ? {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }
    : {}

  return (
    <Container
      ref={outerRef}
      style={{
        // Items are absolutely positioned: a grid/flex display coming from
        // className would shrink the inner wrapper to a single track.
        display: 'block',
        overflowY: parentScroll ? undefined : 'auto',
        height: parentScroll || viewHeight === 'auto' ? undefined : `${viewHeight}px`,
        WebkitOverflowScrolling: 'touch',
        position: 'relative',
        ...style,
        ...emptyStyle
      }}
      className={className}
      role='list'
      aria-label='virtualized-list'
    >
      <div style={innerStyle}>
        {items.length > 0
          ? slice.map((item, idx) => {
            const realIndex = startIndex + idx
            const key = itemKey ? itemKey(item, realIndex) : realIndex
            return (
            <div
              key={key}
              ref={(el) => itemRefs.current.set(realIndex, el) as any}
              className={styles.item}
              style={getItemStyle(realIndex)}
              role='listitem'
              data-virtual-index={realIndex}
            >
              {render(item, realIndex)}
            </div>
            )
          })
          : emptyComponent
        }
      </div>
    </Container>
  )
}
