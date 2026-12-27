'use client'

import Image from 'next/image'
import React from 'react'

import {
  getGlobalStyle,
  numberFormat
} from '../../../utils'

import { type ProductFood } from '../../pages/GenerateSales/types'
import { Icon } from '../../atoms'
import { MeasureUnitLabel } from '../../atoms/MeasureUnitLabel'
import { PercentBadge } from '../../molecules'
import { HoverGallery, useHoverGallery } from '../../molecules/HoverGallery'
import { normalizeImageName } from '../MiniCardProduct/normalizeImageName'

import clsx from 'clsx'
import styles from './styles.module.css'
import { getProductAvailabilityInfo } from './helpers'
import { useProductAvailability } from './Context/ProductAvailabilityContext'

export interface CardProductsProps {
  /**
   * Renderiza el contenido (nombre, precio, imagen y disponibilidad).
   * En `false` solo se pinta el contenedor; sirve para diferir el contenido
   * hasta que la tarjeta entre en el viewport.
   */
  isVisible?: boolean
  /**
   * Imagen personalizada. Con `null` se usa `next/image` con `food.ProImage`
   * (o el banner por defecto si está vacío). Cualquier otro valor se pinta tal cual.
   */
  image?: string | React.ReactNode | null
  /**
   * Producto. Campos usados: `pId`, `pName`, `ProDescription`, `ProPrice`,
   * `ProDescuento`, `ProImage` y `product_availables` / `getAllAvailableProduct`.
   */
  food?: ProductFood
  /** Ref al contenedor raíz (callback u objeto). */
  setRef?: React.Ref<HTMLDivElement> | null
  /** Muestra las acciones Editar y Eliminar. */
  isEdit?: boolean
  /** Muestra la insignia de porcentaje cuando `ProDescuento > 0`. */
  showDiscount?: boolean
  /** Muestra el indicador y el panel de horario de disponibilidad. */
  showAvailability?: boolean
  /** Estado de carga visual (skeleton) del contenedor. */
  loading?: boolean
  /** Clic en la superficie de la tarjeta. Cierra antes el panel de horario. */
  onClick?: () => void
  /** Acción Editar. Requiere `isEdit`. */
  redirect?: () => void
  /** Acción Eliminar; recibe el producto. Requiere `isEdit`. */
  handleDelete?: (food?: ProductFood) => void
}

/**
 * Tarjeta de producto del catálogo.
 *
 * - Precio con `numberFormat`; si `ProPrice <= 0` muestra «Gratis».
 * - Si `ProDescuento > 0` muestra ese valor y, con `showDiscount`, su porcentaje.
 * - Disponibilidad calculada por `getProductAvailabilityInfo` con la hora local:
 *   `dayAvailable` 0 (domingo) a 6 (sábado), `startDate`/`endDate` en `HH:mm`,
 *   sin hora = todo el día, `start > end` cruza la medianoche, `state !== 1` se ignora.
 *   Sin registros, el producto se considera disponible siempre.
 * - El panel de horario se cierra con clic fuera, Escape, pérdida de foco,
 *   ventana oculta, al salir el puntero (no táctil) o al usar una acción.
 * - Dentro de `ProductAvailabilityProvider` solo una tarjeta puede tener el
 *   panel abierto; fuera de él cada tarjeta guarda su propio estado.
 */
export const CardProductsComponent: React.FC<CardProductsProps> = ({
  isVisible = false,
  image = null,
  food = {
    ProDescription: '',
    ProDescuento: 0,
    ProImage: '',
    ProPrice: 0,
    pName: '',
    pId: null
  },
  setRef = null,
  isEdit = true,
  showDiscount = true,
  showAvailability = true,
  loading = false,
  onClick = () => {},
  redirect = () => {},
  handleDelete = () => {}
}) => {
  /* =========================================
     CONTEXTO DE DISPONIBILIDAD
  ========================================= */

  const availabilityContext = useProductAvailability()

  const {
    activeAvailabilityId,
    openAvailability: openSharedAvailability,
    closeAvailability: closeSharedAvailability,
    closeAvailabilityExcept,
    toggleAvailability: toggleSharedAvailability
  } = availabilityContext ?? {
    activeAvailabilityId: null,
    openAvailability: undefined,
    closeAvailability: undefined,
    closeAvailabilityExcept: undefined,
    toggleAvailability: undefined
  }

  /*
   * Fallback para uso fuera del Provider.
   */
  const [localAvailabilityOpen, setLocalAvailabilityOpen] =
    React.useState(false)

  /*
   * Identificador estable del componente.
   */
  const generatedId = React.useId()

  const cardId =
    food?.pId !== null &&
    food?.pId !== undefined &&
    String(food.pId).trim() !== ''
      ? `product-${String(food.pId)}`
      : `product-${generatedId}`

  /*
   * Referencias.
   * Mantenemos setRef para no romper los componentes
   * que ya utilizan la referencia original.
   */
  const rootRef = React.useRef<HTMLDivElement>(null)

  const assignRootRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node

      if (typeof setRef === 'function') {
        setRef(node)
      } else if (setRef !== null && setRef !== undefined) {
        ;(
          setRef as React.MutableRefObject<HTMLDivElement | null>
        ).current = node
      }
    },
    [setRef]
  )

  /*
   * Cuando existe Provider, el estado se comparte.
   * Sin Provider, se utiliza el estado local.
   */
  const showAvailabilityDetails = openSharedAvailability
    ? activeAvailabilityId === cardId
    : localAvailabilityOpen

  /* =========================================
     DISPONIBILIDAD DEL PRODUCTO
  ========================================= */

  const availabilityRecords =
    food?.product_availables ??
    food?.getAllAvailableProduct ??
    []

  const availability = React.useMemo(() => {
    return getProductAvailabilityInfo(availabilityRecords)
  }, [availabilityRecords])

  /* =========================================
     IMAGEN
  ========================================= */

  const productImage =
    typeof food?.ProImage === 'string' &&
    food.ProImage.trim() !== ''
      ? food.ProImage
      : '/images/default-banner.png'

  // Al pasar por la tarjeta se recorren las demás imágenes del producto.
  const gallery = useHoverGallery({
    entityType: 'PRODUCT',
    entityId: food?.pId,
    cover: `/api/images/${normalizeImageName(food?.ProImage)}`
  })

  /* =========================================
     ICONOS
  ========================================= */

  const availabilityIcon = availability.isAvailableNow
    ? 'IconSuccess'
    : 'time'

  const availabilityColor = availability.isAvailableNow
    ? getGlobalStyle('--color-feedback-success-light')
    : getGlobalStyle('--color-neutral-gray-dark')

  /* =========================================
     ABRIR DISPONIBILIDAD
  ========================================= */

  const openCurrentAvailability = React.useCallback(() => {
    if (openSharedAvailability) {
      openSharedAvailability(cardId)
      return
    }

    setLocalAvailabilityOpen(true)
  }, [openSharedAvailability, cardId])

  /* =========================================
     CERRAR DISPONIBILIDAD
  ========================================= */

  const closeCurrentAvailability = React.useCallback(() => {
    if (closeSharedAvailability) {
      closeSharedAvailability(cardId)
      return
    }

    setLocalAvailabilityOpen(false)
  }, [closeSharedAvailability, cardId])

  /* =========================================
     ALTERNAR DISPONIBILIDAD
  ========================================= */

  const toggleCurrentAvailability = React.useCallback(() => {
    if (toggleSharedAvailability) {
      toggleSharedAvailability(cardId)
      return
    }

    setLocalAvailabilityOpen(previous => !previous)
  }, [toggleSharedAvailability, cardId])

  /* =========================================
     CERRAR OTRAS TARJETAS
  ========================================= */

  const handleCardPointerEnter = React.useCallback(() => {
    closeAvailabilityExcept?.(cardId)
  }, [closeAvailabilityExcept, cardId])

  /*
   * Al salir de toda la tarjeta, cerramos su panel.
   *
   * No hacemos esto con touch porque los navegadores
   * pueden emitir pointerleave al terminar un toque.
   */
  const handleCardPointerLeave = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'touch') return

      closeCurrentAvailability()
    },
    [closeCurrentAvailability]
  )

  /*
   * También controlamos la navegación por teclado.
   */
  const handleCardFocus = React.useCallback(() => {
    closeAvailabilityExcept?.(cardId)
  }, [closeAvailabilityExcept, cardId])

  /* =========================================
     CLIC EN EL INDICADOR
  ========================================= */

  const handleToggleAvailability = (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault()
    event.stopPropagation()

    toggleCurrentAvailability()
  }

  /* =========================================
     CERRAR PANEL
  ========================================= */

  const handleCloseAvailability = (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault()
    event.stopPropagation()

    closeCurrentAvailability()
  }

  /* =========================================
     EVENTOS GLOBALES

     - Clic fuera.
     - Escape.
     - Pérdida de foco.
     - Cambio de visibilidad.
  ========================================= */

  React.useEffect(() => {
    if (!showAvailabilityDetails) return

    const handleOutsidePointerDown = (
      event: PointerEvent
    ) => {
      const target = event.target

      if (
        target instanceof Node &&
        rootRef.current?.contains(target)
      ) {
        return
      }

      closeCurrentAvailability()
    }

    const handleOutsideFocus = (event: FocusEvent) => {
      const target = event.target

      if (
        target instanceof Node &&
        rootRef.current?.contains(target)
      ) {
        return
      }

      closeCurrentAvailability()
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return

      event.preventDefault()
      closeCurrentAvailability()
    }

    const handleWindowBlur = () => {
      closeCurrentAvailability()
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        closeCurrentAvailability()
      }
    }

    document.addEventListener(
      'pointerdown',
      handleOutsidePointerDown,
      true
    )

    document.addEventListener(
      'focusin',
      handleOutsideFocus,
      true
    )

    document.addEventListener(
      'keydown',
      handleEscape
    )

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange
    )

    window.addEventListener(
      'blur',
      handleWindowBlur
    )

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsidePointerDown,
        true
      )

      document.removeEventListener(
        'focusin',
        handleOutsideFocus,
        true
      )

      document.removeEventListener(
        'keydown',
        handleEscape
      )

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      )

      window.removeEventListener(
        'blur',
        handleWindowBlur
      )
    }
  }, [
    showAvailabilityDetails,
    closeCurrentAvailability
  ])

  /* =========================================
     LIMPIEZA AL DESMONTAR
  ========================================= */

  React.useEffect(() => {
    return () => {
      /*
       * Solo limpiamos el estado compartido.
       * No actualizamos estado local durante el desmontaje.
       */
      closeSharedAvailability?.(cardId)
    }
  }, [closeSharedAvailability, cardId])

  /*
   * Si el producto deja de mostrar disponibilidad,
   * no debe conservar un panel abierto.
   */
  React.useEffect(() => {
    if (!showAvailability || !isVisible) {
      closeCurrentAvailability()
    }
  }, [
    showAvailability,
    isVisible,
    closeCurrentAvailability
  ])

  /* =========================================
     ACCIONES DEL PRODUCTO
  ========================================= */

  const handleEdit = (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault()
    event.stopPropagation()

    closeCurrentAvailability()
    redirect()
  }

  const handleRemove = (
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault()
    event.stopPropagation()

    closeCurrentAvailability()
    handleDelete(food)
  }

  /*
   * Clic en la superficie del producto.
   */
  const handleProductClick = () => {
    closeCurrentAvailability()
    onClick()
  }

  /* =========================================
     RENDER
  ========================================= */

  return (
    <div
      ref={assignRootRef}
      className={styles.card_shell}
      data-availability-open={showAvailabilityDetails}
      onPointerEnter={event => {
        gallery.hostProps.onPointerEnter?.(event)
        handleCardPointerEnter()
      }}
      onPointerLeave={event => {
        gallery.hostProps.onPointerLeave?.(event)
        handleCardPointerLeave(event)
      }}
      onFocus={gallery.hostProps.onFocus}
      onBlur={gallery.hostProps.onBlur}
      onFocusCapture={handleCardFocus}
    >
      {/* =====================================
          ACCIONES DEL PRODUCTO
          EDITAR / ELIMINAR
      ====================================== */}

      {isEdit && (
        <div
          className={styles.card_actions}
          aria-label='Acciones del producto'
        >
          <button
            type='button'
            className={styles.card_action}
            onClick={handleEdit}
            aria-label='Editar producto'
            title='Editar producto'
          >
            <Icon icon='IconEdit' size={18} color={getGlobalStyle('--color-icons-black')} />
          </button>

          <button
            type='button'
            className={styles.card_action}
            onClick={handleRemove}
            aria-label='Eliminar producto'
            title='Eliminar producto'
          >
            <Icon icon='IconDelete' size={18} color={getGlobalStyle('--color-icons-primary')} />
          </button>
        </div>
      )}

      {/* =====================================
          SUPERFICIE DE LA TARJETA
      ====================================== */}

      <div className={styles.card_surface}>
        <div className={clsx(styles.card_wrapper, Boolean(loading) && styles.card_loading)}>
          <div className={styles.card_content} onClick={handleProductClick}>
            <div className={styles.card_box}>
              {isVisible && (
                <>
                  <h3 className={clsx(styles.card__description, styles.card__title)}>
                    {food?.pName}
                  </h3>

                  {food?.ProDescription?.length > 0 && (
                    <h3 className={styles.card__description}>
                      {food.ProDescription}
                    </h3>
                  )}

                  {/* PRECIO */}

                  <div className={styles['card__price-container']}>
                    <span
                      className={clsx(styles.card__price, !(Number(food?.ProPrice) > 0) && styles.card__price_free)}
                    >
                      {Number(food?.ProPrice) > 0
                        ? numberFormat(food?.ProPrice)
                        : 'Gratis'}
                      {Number(food?.ProPrice) > 0 && <MeasureUnitLabel unit={food?.measureUnit} />}
                    </span>

                    <span className={styles.card__des}>
                      {food?.ProDescuento > 0
                        ? numberFormat(food?.ProDescuento)
                        : null}
                    </span>

                    {showDiscount && food?.ProDescuento > 0 && (
                      <PercentBadge
                        baseValue={food?.ProDescuento}
                        compareValue={food?.ProPrice}
                        precision={0}
                        size='small'
                      />
                    )}
                  </div>
                </>
              )}
            </div>

            {/* IMAGEN */}

            <div className={styles.card_box}>
              <HoverGallery alt={food?.pName ?? 'Producto'} className={styles.card_gallery} fit='contain' gallery={gallery}>
                {image === null && isVisible && (
                  <Image
                    alt={
                      food?.ProDescription?.length > 0
                        ? food.ProDescription
                        : 'Producto'
                    }
                    blurDataURL='/images/default-banner.png'
                    fill
                    sizes='(max-width: 768px) 100vw, 300px'
                    src={productImage}
                    style={{
                      objectFit: 'cover'
                    }}
                  />
                )}

                {image}
              </HoverGallery>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================
          DISPONIBILIDAD
      ====================================== */}

      {showAvailability && isVisible && (
        <div
          className={styles.availability_container}
          data-open={showAvailabilityDetails}
        >
          {/* INDICADOR */}

          <button
            type='button'
            className={styles.availability_badge}
            data-status={availability.status}
            onClick={handleToggleAvailability}
            aria-expanded={showAvailabilityDetails}
            aria-label='Consultar horario de disponibilidad'
            title='Consultar horario de disponibilidad'
          >
            <Icon
              icon={availabilityIcon}
              size={14}
              color={availabilityColor}
            />

            <span className={styles.availability_badge_text}>
              {availability.badgeLabel}
            </span>

            <span className={styles.availability_chevron}>
              <Icon
                icon='IconArrowBottom'
                size={12}
                color={availabilityColor}
              />
            </span>
          </button>

          {/* =====================================
              DETALLE DEL HORARIO
          ====================================== */}

          <div
            className={`${styles.availability_details} ${
              showAvailabilityDetails
                ? styles.availability_details_open
                : ''
            }`}
            role='region'
            aria-label='Información de disponibilidad del producto'
            aria-hidden={!showAvailabilityDetails}
          >
            {/* ENCABEZADO */}

            <div className={styles.availability_details_header}>
              <strong>Horario de disponibilidad</strong>

              <button
                type='button'
                onClick={handleCloseAvailability}
                aria-label='Cerrar horarios'
                className={styles.availability_close}
                tabIndex={showAvailabilityDetails ? 0 : -1}
              >
                <Icon
                  icon='IconClose'
                  size={16}
                  color={getGlobalStyle('--color-neutral-gray-dark')}
                />
              </button>
            </div>

            {/* ESTADO ACTUAL */}

            <div
              className={styles.availability_status}
              data-status={availability.status}
            >
              <Icon
                icon={availabilityIcon}
                size={16}
                color={availabilityColor}
              />

              <span>{availability.message}</span>
            </div>

            {/* HORARIO DE HOY */}

            <div className={styles.availability_today}>
              <div className={styles.availability_section_title}>
                <Icon
                  icon='IconSimpleCalendar'
                  size={15}
                  color={getGlobalStyle('--color-neutral-gray-dark')}
                />

                <strong>Horario de hoy</strong>
              </div>

              <div className={styles.availability_today_hours}>
                {availability.todayHours.map((hour, index) => (
                  <span key={`${hour}-${index}`}>
                    {hour}
                  </span>
                ))}
              </div>
            </div>

            {/* PRÓXIMA APERTURA */}

            {availability.nextOpeningLabel && (
              <div className={styles.availability_next}>
                <Icon
                  icon='time'
                  size={14}
                  color={getGlobalStyle('--color-neutral-gray-dark')}
                />

                <span>
                  Próxima apertura:
                  <strong> {availability.nextOpeningLabel}</strong>
                </span>
              </div>
            )}

            {/* HORARIO SEMANAL */}

            <div className={styles.availability_weekly}>
              <div className={styles.availability_section_title}>
                <Icon
                  icon='IconCalendar'
                  size={15}
                  color={getGlobalStyle('--color-neutral-gray-dark')}
                />

                <strong>Horario semanal</strong>
              </div>

              <div className={styles.availability_days}>
                {availability.weeklySchedule.map(day => (
                  <div
                    key={day.day}
                    className={`${styles.availability_day} ${
                      day.isToday
                        ? styles.availability_day_today
                        : ''
                    }`}
                  >
                    <span className={styles.availability_day_name}>
                      {day.name}

                      {day.isToday && (
                        <small>Hoy</small>
                      )}
                    </span>

                    <span
                      className={
                        day.hasAvailability
                          ? styles.availability_day_hours
                          : styles.availability_day_closed
                      }
                    >
                      {day.summary}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* INFORMACIÓN ADICIONAL */}

            <div className={styles.availability_footer}>
              <Icon
                icon='IconInfo'
                size={12}
                color={getGlobalStyle('--color-neutral-gray-dark')}
              />

              <span>
                Los horarios se muestran según la hora local
                del dispositivo.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export const CardProducts = React.memo(CardProductsComponent)
