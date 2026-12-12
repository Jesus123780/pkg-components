import React from 'react'
import SwiperCore from 'swiper'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, A11y } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import 'swiper/css/scrollbar'
import styles from './styles.module.css'

SwiperCore.use([Navigation, Pagination, A11y])

interface CarouselProps {
  children: React.ReactNode[] | React.ReactNode
  navigation?: boolean
  pagination?: boolean
  scrollbar?: boolean
  breakpoints?: Record<string, {
    slidesPerView: number
    spaceBetween: number
  }>
  /** 'auto' keeps each slide at its natural width; swiping only activates when they overflow. */
  slidesPerView?: number | 'auto'
  spaceBetween?: number
  className?: string
  /** Accessible name for the carousel region. */
  ariaLabel?: string
}

export const Carousel: React.FC<CarouselProps> = ({
  children,
  navigation = true,
  pagination = true,
  scrollbar = false,
  breakpoints,
  slidesPerView,
  spaceBetween = 30,
  className,
  ariaLabel
}) => {
  return (
    <div className={[styles.swiper_container, className].filter(Boolean).join(' ')} aria-label={ariaLabel} role={ariaLabel !== undefined && ariaLabel !== '' ? 'region' : undefined}>
      <Swiper
        breakpoints={breakpoints}
        slidesPerView={slidesPerView}
        spaceBetween={spaceBetween}
        // Navigation and swiping stay disabled while every slide fits.
        watchOverflow
        className={styles.carousel}
        navigation={navigation}
        pagination={pagination ? { clickable: true } : false}
        scrollbar={scrollbar ? { draggable: true } : false}
      >
        {React.Children.map(children, (child, index) => (
          <SwiperSlide key={index}>
            {child}
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  )
}
