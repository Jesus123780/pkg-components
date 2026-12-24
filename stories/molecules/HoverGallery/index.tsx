import React from 'react'
import { Carousel } from '../Slider'
import type { HoverGalleryState } from './useHoverGallery'
import styles from './styles.module.css'

export * from './CatalogImagesContext'
export { useHoverGallery, type HoverGalleryState } from './useHoverGallery'

interface HoverGalleryProps {
  gallery: HoverGalleryState
  /** Imagen en reposo. Permanece debajo de la galería: activarla no parpadea. */
  children: React.ReactNode
  alt: string
  fit?: 'cover' | 'contain'
  /**
   * `sides`: flechas a los lados, a media altura. `bar`: flechas y puntos en una franja inferior,
   * para imágenes pequeñas o con otro control en el centro. `mini`: miniaturas de 40 a 60 px; cada
   * mitad de la imagen es una flecha.
   */
  controls?: 'sides' | 'bar' | 'mini'
  className?: string
}

/** Las flechas y los puntos solo mueven la galería: el clic no llega a la tarjeta (que abre o agrega el producto). */
const keepControlClicks = (event: React.MouseEvent): void => {
  if (event.target instanceof Element && event.target.closest('[data-carousel-arrow], [data-carousel-pagination]') !== null) {
    event.stopPropagation()
  }
}

/** Imagen de una tarjeta que, al activarse, permite recorrer las demás imágenes del elemento. */
export const HoverGallery: React.FC<HoverGalleryProps> = ({
  gallery,
  children,
  alt,
  fit = 'cover',
  controls = 'sides',
  className
}) => {
  const { images, active, cover, dropImage } = gallery
  return (
    <div className={[styles.root, className].filter(Boolean).join(' ')} data-controls={controls}>
      {children}
      {images.length > 1 && (
        <div className={styles.layer} onClick={keepControlClicks}>
          <Carousel
            key={cover}
            ariaLabel={`Imágenes de ${alt}`}
            className={styles.carousel}
            navigation={active}
            pagination={active}
            slidesPerView={1}
            spaceBetween={0}
          >
            {images.map((src, index) => (
              <img
                key={src}
                alt={`${alt}, imagen ${index + 1}`}
                className={styles.image}
                data-fit={fit}
                draggable={false}
                src={src}
                onError={() => { dropImage(src) }}
              />
            ))}
          </Carousel>
        </div>
      )}
    </div>
  )
}
