import React from 'react'
import { type CarouselBreakpoint, resolveLayout, type SlidesPerView } from './helpers'
import { useCarousel } from './useCarousel'
import styles from './styles.module.css'

interface CarouselProps {
  children: React.ReactNode[] | React.ReactNode
  navigation?: boolean
  pagination?: boolean
  scrollbar?: boolean
  /** Ajustes por ancho mínimo de ventana (px). */
  breakpoints?: Record<string, CarouselBreakpoint>
  /** 'auto' (por defecto) conserva el ancho natural de cada diapositiva. */
  slidesPerView?: SlidesPerView
  spaceBetween?: number
  className?: string
  /** Accessible name for the carousel region. */
  ariaLabel?: string
}

const subscribeToResize = (onChange: () => void): (() => void) => {
  window.addEventListener('resize', onChange)
  return () => { window.removeEventListener('resize', onChange) }
}

interface ArrowProps {
  direction: 'prev' | 'next'
  disabled: boolean
  onClick: () => void
}

/**
 * `data-carousel-arrow`, `data-carousel-arrow-icon` y `data-carousel-pagination` son los puntos de estilo para quien use el carrusel.
 * Se usa aria-disabled y no disabled para no perder el foco al llegar al extremo.
 */
const Arrow: React.FC<ArrowProps> = ({ direction, disabled, onClick }) => (
  <button
    type='button'
    className={`${styles.arrow} ${direction === 'prev' ? styles.prev : styles.next}`}
    data-carousel-arrow={direction}
    aria-label={direction === 'prev' ? 'Anterior' : 'Siguiente'}
    aria-disabled={disabled}
    tabIndex={disabled ? -1 : 0}
    onClick={() => { if (!disabled) onClick() }}
  >
    <span className={styles.arrow_icon} data-carousel-arrow-icon aria-hidden='true'>
      <svg viewBox='0 0 12 20' fill='none' stroke='currentColor' strokeWidth='3' strokeLinecap='round' strokeLinejoin='round'>
        <path d={direction === 'prev' ? 'M10 2 2 10l8 8' : 'm2 2 8 8-8 8'} />
      </svg>
    </span>
  </button>
)

/** Secuencia horizontal de diapositivas. Los controles solo aparecen cuando no caben todas. */
export const Carousel: React.FC<CarouselProps> = ({
  children,
  navigation = true,
  pagination = true,
  scrollbar = false,
  breakpoints,
  slidesPerView = 'auto',
  spaceBetween = 30,
  className,
  ariaLabel
}) => {
  const slides = React.Children.toArray(children)
  const windowWidth = React.useSyncExternalStore(subscribeToResize, () => window.innerWidth, () => 0)
  const layout = resolveLayout({ slidesPerView, spaceBetween }, breakpoints, windowWidth)
  const { overflow, active, stops, viewportRef, dragging, goTo, step, viewportProps } = useCarousel(
    `${slides.length}|${layout.slidesPerView}|${layout.spaceBetween}`
  )
  const slideWidth = layout.slidesPerView === 'auto'
    ? undefined
    : `calc((100% - ${(layout.slidesPerView - 1) * layout.spaceBetween}px) / ${layout.slidesPerView})`

  return (
    <div
      className={[styles.container, className].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      role={ariaLabel !== undefined && ariaLabel !== '' ? 'region' : undefined}
    >
      <div
        {...viewportProps}
        ref={viewportRef}
        className={[styles.viewport, scrollbar && styles.with_scrollbar, dragging && styles.dragging].filter(Boolean).join(' ')}
        style={{ gap: layout.spaceBetween }}
        data-overflow={overflow}
      >
        {slides.map((slide, index) => (
          <div
            key={React.isValidElement(slide) ? slide.key : index}
            className={styles.slide}
            style={{ width: slideWidth }}
            role='group'
            aria-label={`${index + 1} de ${slides.length}`}
          >
            {slide}
          </div>
        ))}
      </div>
      {navigation && overflow && (
        <>
          <Arrow direction='prev' disabled={active === 0} onClick={() => { step(-1) }} />
          <Arrow direction='next' disabled={active === stops - 1} onClick={() => { step(1) }} />
        </>
      )}
      {pagination && overflow && (
        <div className={styles.pagination} data-carousel-pagination>
          {Array.from({ length: stops }, (_, index) => (
            <button
              key={index}
              type='button'
              className={styles.bullet}
              aria-label={`Ir a la posición ${index + 1}`}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => { goTo(index) }}
            />
          ))}
        </div>
      )}
    </div>
  )
}
