import React, { useEffect, useId, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import Cropper, { type Area } from 'react-easy-crop'

import { getGlobalStyle } from '../../../helpers'
import { AwesomeModal } from '../AwesomeModal'
import { MODAL_SIZES } from '../AwesomeModal/constanst'
import styles from './styles.module.css'

export interface ImageCropFlip {
  horizontal: boolean
  vertical: boolean
}

export interface IImageCropModal {
  show: boolean
  imageSrc: string | null
  crop: { x: number, y: number }
  zoom: number
  rotation: number
  setCrop: (crop: { x: number, y: number }) => void
  setZoom: (zoom: number) => void
  setRotation: (rotation: number) => void
  onCropComplete: (croppedArea: Area, croppedAreaPixels: Area) => void
  /** Applies the crop (e.g. `showCroppedImage` of `useImageUploaderProduct`). */
  onConfirm: () => Promise<void> | void
  onClose: () => void
  /**
   * Mirror state. Flip buttons only render when `setFlip` is provided, because the
   * consumer must also apply it when producing the cropped file.
   */
  flip?: ImageCropFlip
  setFlip?: (flip: ImageCropFlip) => void
  title?: string
  /** Crop aspect ratio (width / height). */
  aspect?: number
  cropShape?: 'rect' | 'round'
  minZoom?: number
  maxZoom?: number
  zIndex?: string | number
}

const NO_FLIP: ImageCropFlip = { horizontal: false, vertical: false }
const ZOOM_STEP = 0.1

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

/** Keeps the angle in [-180, 180] so it always fits the slider. */
const normalizeAngle = (angle: number): number => {
  const wrapped = ((((angle + 180) % 360) + 360) % 360) - 180
  return wrapped === -180 && angle > 0 ? 180 : wrapped
}

const fillStyle = (value: number, min: number, max: number): CSSProperties & Record<'--fill', string> => {
  const style: CSSProperties & Record<'--fill', string> = { '--fill': `${((value - min) / (max - min)) * 100}%` }
  return style
}

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    aria-hidden='true'
    fill='none'
    height='18'
    stroke='currentColor'
    strokeLinecap='round'
    strokeLinejoin='round'
    strokeWidth='2'
    viewBox='0 0 24 24'
    width='18'
  >
    {children}
  </svg>
)

const ICONS = {
  rotateLeft: <Svg><path d='M3 12a9 9 0 1 0 3-6.7L3 8' /><path d='M3 3v5h5' /></Svg>,
  rotateRight: <Svg><path d='M21 12a9 9 0 1 1-3-6.7L21 8' /><path d='M21 3v5h-5' /></Svg>,
  flipH: <Svg><path d='M12 3v18' /><path d='M8 7 3 12l5 5V7Z' /><path d='m16 7 5 5-5 5V7Z' /></Svg>,
  flipV: <Svg><path d='M3 12h18' /><path d='M7 8 12 3l5 5H7Z' /><path d='m7 16 5 5 5-5H7Z' /></Svg>,
  grid: <Svg><rect height='18' rx='2' width='18' x='3' y='3' /><path d='M9 3v18M15 3v18M3 9h18M3 15h18' /></Svg>,
  reset: <Svg><path d='M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' /><path d='M3 3v5h5' /></Svg>,
  minus: <Svg><path d='M5 12h14' /></Svg>,
  plus: <Svg><path d='M12 5v14M5 12h14' /></Svg>
}

interface ToolButtonProps {
  label: string
  icon: React.ReactNode
  onClick: () => void
  active?: boolean
  disabled?: boolean
}

const ToolButton: React.FC<ToolButtonProps> = ({ label, icon, onClick, active, disabled }) => (
  <button
    aria-label={label}
    aria-pressed={active}
    className={`${styles.tool} ${active === true ? styles.toolActive : ''}`}
    disabled={disabled}
    onClick={onClick}
    title={label}
    type='button'
  >
    {icon}
  </button>
)

/**
 * Crop / zoom / rotate / flip modal built on react-easy-crop. Stateless: pair it with
 * `useImageUploaderProduct` (npm-pkg-hook), which owns the state and produces the
 * cropped File. Render it outside other modals so it stacks on top of them.
 */
export const ImageCropModal: React.FC<IImageCropModal> = ({
  show,
  imageSrc,
  crop,
  zoom,
  rotation,
  setCrop,
  setZoom,
  setRotation,
  onCropComplete,
  onConfirm,
  onClose,
  flip = NO_FLIP,
  setFlip,
  title = 'Edita la imagen',
  aspect = 10 / 9,
  cropShape = 'rect',
  minZoom = 1,
  maxZoom = 4,
  // Se monta en <body>, así que compite con TODOS los modales de la página (no solo con el que
  // lo abre): usa la capa más alta de modales para quedar siempre encima.
  zIndex = getGlobalStyle('--z-index-modal')
}) => {
  const [showGrid, setShowGrid] = useState(true)
  // El portal solo existe en el navegador: hasta montar no se renderiza nada (SSR).
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  const uid = useId()
  const rotationId = `${uid}-rotation`
  const zoomId = `${uid}-zoom`

  const changeZoom = (value: number): void => {
    setZoom(Number(clamp(value, minZoom, maxZoom).toFixed(2)))
  }
  const rotateBy = (delta: number): void => { setRotation(normalizeAngle(rotation + delta)) }
  const isPristine = rotation === 0 && zoom === minZoom && crop.x === 0 && crop.y === 0 &&
    !flip.horizontal && !flip.vertical

  const reset = (): void => {
    setRotation(0)
    setZoom(minZoom)
    setCrop({ x: 0, y: 0 })
    setFlip?.(NO_FLIP)
  }

  // Same order as the canvas helper (rotate, then mirror) so preview and output match.
  const transform = `translate(${crop.x}px, ${crop.y}px) rotate(${rotation}deg) scale(${zoom}) ` +
    `scaleX(${flip.horizontal ? -1 : 1}) scaleY(${flip.vertical ? -1 : 1})`

  if (!mounted) return null

  // Se renderiza en <body>: dentro de otro modal quedaba recortado, porque un ancestro con
  // `transform` u `overflow` pasa a ser el marco de un elemento `position: fixed`.
  return createPortal(
    <AwesomeModal
      borderRadius={getGlobalStyle('--border-radius-md')}
      btnCancel={true}
      btnConfirm={true}
      customHeight='auto'
      footer={true}
      height='auto'
      onCancel={onClose}
      onHide={onClose}
      onConfirm={() => { void Promise.resolve(onConfirm()) }}
      question={false}
      show={show}
      size={MODAL_SIZES.medium}
      title={title}
      zIndex={zIndex}
    >
      <div className={styles.editor}>
        <div className={styles.stage}>
          <Cropper
            aspect={aspect}
            crop={crop}
            cropShape={cropShape}
            image={imageSrc ?? ''}
            maxZoom={maxZoom}
            minZoom={minZoom}
            onCropChange={setCrop}
            onCropComplete={onCropComplete}
            onRotationChange={setRotation}
            onZoomChange={changeZoom}
            rotation={rotation}
            showGrid={showGrid}
            transform={transform}
            zoom={zoom}
          />
        </div>

        <div aria-label='Herramientas de edición' className={styles.toolbar} role='toolbar'>
          <div className={styles.group}>
            <ToolButton icon={ICONS.rotateLeft} label='Girar 90° a la izquierda' onClick={() => { rotateBy(-90) }} />
            <ToolButton icon={ICONS.rotateRight} label='Girar 90° a la derecha' onClick={() => { rotateBy(90) }} />
          </div>
          {setFlip != null && (
            <div className={styles.group}>
              <ToolButton
                active={flip.horizontal}
                icon={ICONS.flipH}
                label='Voltear horizontal'
                onClick={() => { setFlip({ ...flip, horizontal: !flip.horizontal }) }}
              />
              <ToolButton
                active={flip.vertical}
                icon={ICONS.flipV}
                label='Voltear vertical'
                onClick={() => { setFlip({ ...flip, vertical: !flip.vertical }) }}
              />
            </div>
          )}
          <div className={styles.group}>
            <ToolButton
              active={showGrid}
              icon={ICONS.grid}
              label='Cuadrícula'
              onClick={() => { setShowGrid(value => !value) }}
            />
            <ToolButton disabled={isPristine} icon={ICONS.reset} label='Restablecer' onClick={reset} />
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.control}>
            <div className={styles.controlHeader}>
              <label htmlFor={rotationId}>Rotación</label>
              <output className={styles.value} htmlFor={rotationId}>{Math.round(rotation)}°</output>
            </div>
            <div className={styles.sliderRow}>
              <input
                className={styles.slider}
                id={rotationId}
                max={180}
                min={-180}
                onChange={(e) => { setRotation(Number(e.target.value)) }}
                step={1}
                style={fillStyle(rotation, -180, 180)}
                type='range'
                value={rotation}
              />
            </div>
          </div>

          <div className={styles.control}>
            <div className={styles.controlHeader}>
              <label htmlFor={zoomId}>Zoom</label>
              <output className={styles.value} htmlFor={zoomId}>{zoom.toFixed(1)}×</output>
            </div>
            <div className={styles.sliderRow}>
              <ToolButton
                disabled={zoom <= minZoom}
                icon={ICONS.minus}
                label='Alejar'
                onClick={() => { changeZoom(zoom - ZOOM_STEP) }}
              />
              <input
                className={styles.slider}
                id={zoomId}
                max={maxZoom}
                min={minZoom}
                onChange={(e) => { changeZoom(Number(e.target.value)) }}
                step={0.01}
                style={fillStyle(zoom, minZoom, maxZoom)}
                type='range'
                value={zoom}
              />
              <ToolButton
                disabled={zoom >= maxZoom}
                icon={ICONS.plus}
                label='Acercar'
                onClick={() => { changeZoom(zoom + ZOOM_STEP) }}
              />
            </div>
          </div>
        </div>

        <p className={styles.hint}>Arrastra para encuadrar · usa la rueda o pellizca para hacer zoom</p>
      </div>
    </AwesomeModal>,
    document.body
  )
}
