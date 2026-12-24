import React, { useId, useRef, useState } from 'react'

import styles from './styles.module.css'

export interface ImageGalleryItem {
  id: string
  src: string
  isCover: boolean
}

/** Another place to take images from, besides the device (e.g. the Instagram of the store). */
export interface ImageGallerySource {
  id: string
  label: string
  icon?: React.ReactNode
  onSelect: () => void
  /** Why it cannot be used yet: the option stays visible, disabled, with this text. */
  lockedReason?: string
}

export interface ImageGalleryProps {
  images: ImageGalleryItem[]
  /** Maximum images allowed. */
  limit: number
  title?: string
  /** Helper text under the title (formats, optimization…). */
  hint?: string
  /** Name used in accessible labels ("Imagen 2 de Hamburguesa"). */
  itemName?: string
  /** Uploading / saving: blocks every action. */
  busy?: boolean
  busyLabel?: string
  error?: string | null
  disabled?: boolean
  accept?: string
  /** Optional ref to the hidden file input (to open the picker from elsewhere). */
  fileInputRef?: React.RefObject<HTMLInputElement | null>
  /**
   * `compact`: miniaturas menores y, sin imágenes, una franja de carga de una sola línea
   * en lugar del recuadro cuadrado (la altura crece con la cantidad de imágenes).
   */
  density?: 'default' | 'compact'
  /** Oculta el título visualmente (sigue nombrando la región) cuando un contenedor ya lo muestra. */
  hideTitle?: boolean
  /** Additional sources, offered under the images while there is room for more. */
  sources?: readonly ImageGallerySource[]
  onAddFiles: (files: File[]) => void
  onRemove: (id: string) => void
  onSetCover: (id: string) => void
  onReorder: (orderedIds: string[]) => void
}

const Svg: React.FC<{ size?: number, children: React.ReactNode }> = ({ size = 16, children }) => (
  <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true' focusable='false'>
    {children}
  </svg>
)

const CameraIcon = (): React.JSX.Element => (
  <Svg size={24}>
    <path d='M5 7h1a2 2 0 0 0 2-2a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2' />
    <path d='M9 13a3 3 0 1 0 6 0a3 3 0 0 0-6 0' />
  </Svg>
)

const StarIcon = (): React.JSX.Element => (
  <Svg><path d='M12 17.75l-6.172 3.245l1.179-6.873l-5-4.867l6.9-1l3.086-6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z' /></Svg>
)
const LeftIcon = (): React.JSX.Element => <Svg><path d='M15 6l-6 6l6 6' /></Svg>
const RightIcon = (): React.JSX.Element => <Svg><path d='M9 6l6 6l-6 6' /></Svg>
const CloseIcon = (): React.JSX.Element => <Svg><path d='M18 6L6 18M6 6l12 12' /></Svg>

const move = (ids: string[], from: number, to: number): string[] => {
  const next = [...ids]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/**
 * Image gallery editor (products, complements, categories). Stateless: the app
 * owns uploading/optimization and passes the resulting images back.
 * The first image is the default cover; any image can be made the cover.
 */
export const ImageGallery: React.FC<ImageGalleryProps> = ({
  images,
  limit,
  title = 'Imágenes',
  hint,
  itemName = '',
  busy = false,
  busyLabel = 'Guardando…',
  error = null,
  disabled = false,
  accept = 'image/jpeg,image/jpg,image/png,image/webp,image/gif',
  fileInputRef,
  density = 'default',
  hideTitle = false,
  sources = [],
  onAddFiles,
  onRemove,
  onSetCover,
  onReorder
}) => {
  const uid = useId()
  const ownInputRef = useRef<HTMLInputElement>(null)
  const inputRef = fileInputRef ?? ownInputRef
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  const [dropping, setDropping] = useState(false)

  const locked = busy || disabled
  const remaining = Math.max(0, limit - images.length)
  const canAdd = !locked && remaining > 0
  const ids = images.map(image => image.id)
  const label = itemName.trim()

  const pickFiles = (): void => {
    if (canAdd) inputRef.current?.click()
  }

  const addFiles = (list: FileList | null): void => {
    const files = Array.from(list ?? []).filter(file => file.type.startsWith('image/'))
    if (files.length > 0) onAddFiles(files)
  }

  const handleDropOnGallery = (event: React.DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    setDropping(false)
    if (dragId !== null) return
    if (canAdd) addFiles(event.dataTransfer.files)
  }

  const handleDropOnTile = (event: React.DragEvent<HTMLLIElement>, targetId: string): void => {
    event.preventDefault()
    event.stopPropagation()
    setOverId(null)
    if (dragId === null || dragId === targetId || locked) {
      setDragId(null)
      return
    }
    onReorder(move(ids, ids.indexOf(dragId), ids.indexOf(targetId)))
    setDragId(null)
  }

  return (
    <section className={styles.gallery} aria-labelledby={`${uid}-title`} aria-busy={busy} data-density={density} data-empty={images.length === 0 || undefined}>
      <header className={styles.header}>
        <div>
          <p id={`${uid}-title`} className={hideTitle ? styles.srOnly : styles.title}>{title}</p>
          {hint != null && hint !== '' && <p className={styles.hint}>{hint}</p>}
        </div>
        <span className={styles.counter} aria-label={`${images.length} de ${limit} imágenes`}>
          {images.length}/{limit}
        </span>
      </header>

      <div
        className={styles.dropArea}
        data-dropping={dropping || undefined}
        onDragOver={event => {
          event.preventDefault()
          if (dragId === null && canAdd) setDropping(true)
        }}
        onDragLeave={() => { setDropping(false) }}
        onDrop={handleDropOnGallery}
      >
        <ol className={styles.grid}>
          {images.map((image, index) => {
            const position = `Imagen ${index + 1}${label !== '' ? ` de ${label}` : ''}`
            return (
              <li
                key={image.id}
                className={styles.tile}
                data-cover={image.isCover || undefined}
                data-dragging={dragId === image.id || undefined}
                data-over={(overId === image.id && dragId !== image.id) || undefined}
                draggable={!locked}
                onDragStart={event => {
                  setDragId(image.id)
                  event.dataTransfer.effectAllowed = 'move'
                }}
                onDragEnd={() => { setDragId(null); setOverId(null) }}
                onDragOver={event => {
                  if (dragId === null) return
                  event.preventDefault()
                  setOverId(image.id)
                }}
                onDrop={event => { handleDropOnTile(event, image.id) }}
              >
                <img src={image.src} alt={position} className={styles.image} draggable={false} />
                {image.isCover && <span className={styles.coverBadge}>Portada</span>}
                <div className={styles.toolbar}>
                  {!image.isCover && (
                    <button type='button' className={styles.tool} disabled={locked} aria-label={`Usar ${position} como portada`} title='Usar como portada' onClick={() => { onSetCover(image.id) }}>
                      <StarIcon />
                    </button>
                  )}
                  <button type='button' className={styles.tool} disabled={locked || index === 0} aria-label={`Mover ${position} a la izquierda`} title='Mover a la izquierda' onClick={() => { onReorder(move(ids, index, index - 1)) }}>
                    <LeftIcon />
                  </button>
                  <button type='button' className={styles.tool} disabled={locked || index === images.length - 1} aria-label={`Mover ${position} a la derecha`} title='Mover a la derecha' onClick={() => { onReorder(move(ids, index, index + 1)) }}>
                    <RightIcon />
                  </button>
                  <button type='button' className={`${styles.tool} ${styles.toolDanger}`} disabled={locked} aria-label={`Quitar ${position}`} title='Quitar imagen' onClick={() => { onRemove(image.id) }}>
                    <CloseIcon />
                  </button>
                </div>
              </li>
            )
          })}

          {remaining > 0 && (
            <li className={styles.addTile}>
              <button
                type='button'
                className={styles.addButton}
                disabled={!canAdd}
                aria-label={`Agregar imágenes${label !== '' ? ` a ${label}` : ''} (quedan ${remaining})`}
                onClick={pickFiles}
              >
                <CameraIcon />
                <span>{images.length === 0 ? 'Agregar imágenes' : 'Agregar'}</span>
                <small>Quedan {remaining}</small>
              </button>
            </li>
          )}
        </ol>

        {busy && (
          <div className={styles.busy} role='status' aria-live='polite'>
            <span className={styles.spinner} aria-hidden='true' />
            {busyLabel}
          </div>
        )}
      </div>

      {sources.length > 0 && remaining > 0 && (
        <div className={styles.sources}>
          {sources.map(source => (
            <React.Fragment key={source.id}>
              <button
                type='button'
                className={styles.source}
                disabled={!canAdd || Boolean(source.lockedReason)}
                aria-describedby={source.lockedReason !== undefined && source.lockedReason !== '' ? `${uid}-${source.id}-locked` : undefined}
                onClick={source.onSelect}
              >
                {source.icon}
                {source.label}
              </button>
              {source.lockedReason !== undefined && source.lockedReason !== '' && <span id={`${uid}-${source.id}-locked`} className={styles.sourceNote}>{source.lockedReason}</span>}
            </React.Fragment>
          ))}
        </div>
      )}

      {error != null && error !== '' && <p className={styles.error} role='alert'>{error}</p>}

      <input
        ref={inputRef}
        type='file'
        accept={accept}
        multiple
        hidden
        aria-label={`Seleccionar imágenes${label !== '' ? ` de ${label}` : ''}`}
        onChange={event => {
          addFiles(event.target.files)
          event.target.value = ''
        }}
      />
    </section>
  )
}
