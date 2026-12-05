'use client'

import React, { type JSX, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react' // <- nuevo import correcto
import { getGlobalStyle } from '../../../utils'
import { Column } from '../Column'
import styles from './styles.module.css'

interface QRCodeProps {
  excavateImage?: boolean
  imageSize?: number
  value: string
  innerImg?: string
  level?: 'L' | 'M' | 'Q' | 'H'
  marginSize?: number
  size?: number
  withImage?: boolean
}

export const ImageQRCode: React.FC<QRCodeProps> = ({
  value = '',
  size = 100,
  excavateImage = true,
  imageSize = 60,
  innerImg = '/images/3dstore.png',
  level = 'Q',
  marginSize,
  withImage = false
}): JSX.Element => {
  if (value?.trim() === '') return <></>
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [qrSize, setQrSize] = React.useState<number>(size)
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const containerWidth = containerRef.current.offsetWidth
        const containerHeight = containerRef.current.offsetHeight
        setQrSize(Math.min(containerWidth, containerHeight, size))
      }
    }

    const resizeObserver = new ResizeObserver(updateSize)
    const currentContainer = containerRef.current

    if (currentContainer) {
      resizeObserver.observe(currentContainer)
    }

    // También reaccionar al cambio de tamaño de la ventana (por si el contenedor no cambia directamente)
    window.addEventListener('resize', updateSize)

    // Llamar una vez inmediatamente
    updateSize()

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('resize', updateSize)
    }
  }, [size])

  return (
    <Column className={styles.container} >
      <QRCodeSVG
        value={value}
        size={qrSize}
        style={{ width: '100%', height: '100%' }}
        level={level}
        marginSize={marginSize}
        bgColor={getGlobalStyle('--color-base-white')}
        fgColor={getGlobalStyle('--color-base-black')}
        imageSettings={withImage
          ? {
              src: innerImg, // Ruta del logo (puede ser URL o local public/)
              x: undefined, // auto-center
              y: undefined, // auto-center
              height: imageSize,
              width: imageSize,
              excavate: excavateImage
            }
          : undefined
        }
      />
    </Column>
  )
}
ImageQRCode.displayName = 'ImageQRCode'
