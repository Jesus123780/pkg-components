'use client'

import React, { type JSX, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react' // <- nuevo import correcto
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

  // Después de los hooks: un retorno anticipado antes cambiaría su número entre renders.
  if (value?.trim() === '') return <></>

  // Colores fijos: los tokens cambian en modo oscuro y el QR dejaría de escanearse.
  return (
    <Column className={styles.container} >
      <QRCodeSVG
        value={value}
        size={qrSize}
        style={{ width: '100%', height: '100%' }}
        level={level}
        marginSize={marginSize}
        bgColor='#ffffff'
        fgColor='#000000'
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
