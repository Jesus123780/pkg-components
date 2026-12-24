'use client'

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react'

import {
  type BarcodeFormat,
  type ScannerErrorCode,
  type ScannerHint,
  type ScanReading
} from '../../../scanner-engine'
import { useScanner } from '../../../scanner-engine/adapters/react/useScanner'
import { Button, Icon } from '../../atoms'
import { AlertInfo, type AlertInfoProps, InputHooks } from '../../molecules'
import { validateImageFile } from './helpers/validateImageFile'

import styles from './styles.module.css'

interface IScannedCode {
  code: string
  format: string
  count: number
  lastScannedAt: number
}

interface IToast {
  message: string
  type: AlertInfoProps['type']
}

/** Estado del visor de cámara que muestra la cabecera. */
type ScannerStatus =
  | 'initializing'
  | 'ready'
  | 'error'

export interface BarcodeScannerProps {
  /**
   * Se invoca con cada lectura CONFIRMADA (cámara, imagen o entrada manual). Puede
   * devolver una promesa: el componente captura su rechazo. El escáner solo
   * informa "código detectado"; el consumidor decide qué hacer con él.
   */
  onScan?: (code: string) => void | Promise<void>

  /** Igual que `onScan`, con el detalle de la lectura (formato, fuente, evidencia). */
  onReading?: (reading: ScanReading) => void

  /**
   * Activo: el mismo código vuelve a emitirse cuando el producto sale de la
   * vista y se presenta de nuevo (o con «Otra unidad»). Mientras permanece
   * frente a la cámara es una sola lectura.
   * Inactivo: cada código se emite una vez por sesión.
   */
  continuous?: boolean

  /** 'barcode' (por defecto): códigos lineales. 'qr': solo QR. */
  mode?: 'barcode' | 'qr'

  /** Formatos a reconocer. Por defecto, los del modo. */
  formats?: readonly BarcodeFormat[]

  /**
   * Abre esta misma pantalla por una dirección segura (https). Solo se ofrece cuando la
   * cámara en vivo está bloqueada por no ser un contexto seguro (http en la red local).
   */
  onOpenSecure?: () => void

  /**
   * Resultado de la última lectura (p. ej. `ScanResultCard` con el producto y su cantidad).
   * Se muestra sobre el borde inferior del visor, con la cámara encendida; mientras está
   * visible reemplaza a «Otra unidad». Sin cámara en vivo queda debajo del visor.
   */
  result?: React.ReactNode
}

const DUPLICATE_NOTICE_COOLDOWN_MS = 2500
const TOAST_DURATION_MS = 3200
const MAX_HISTORY_ITEMS = 12
/** Tiempo que «Otra unidad» sigue ofrecida tras una lectura de cámara. */
const ANOTHER_UNIT_WINDOW_MS = 8000

/**
 * Formatos lineales por defecto. Todos los lee el decodificador propio del
 * motor, sin descargar binarios adicionales.
 */
const LINEAR_FORMATS: readonly BarcodeFormat[] = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39']
const QR_FORMATS: readonly BarcodeFormat[] = ['qr_code']

/**
 * Tiempo (ms) sin una lectura válida de la CÁMARA tras el cual se resalta la
 * alternativa de subir una imagen.
 */
export const SCAN_FALLBACK_DELAY_MS = 12_000

const CAMERA_ERRORS: Record<ScannerErrorCode, string> = {
  insecure_context: 'Para usar la cámara en vivo necesitas una conexión segura. También puedes tomar una foto o escribir el código.',
  unsupported: 'Este navegador no permite acceder a la cámara.',
  permission_denied: 'No se permitió el acceso a la cámara. Habilita los permisos desde la configuración del navegador.',
  no_camera: 'No encontramos una cámara disponible en este dispositivo.',
  camera_busy: 'La cámara está siendo utilizada por otra aplicación. Ciérrala e intenta nuevamente.',
  camera_constraints: 'La cámara no cumple con los requisitos necesarios para realizar el escaneo.',
  camera_lost: 'Se perdió la conexión con la cámara. Vuelve a intentarlo.',
  decoder_unavailable: 'No pudimos preparar el lector de códigos en este dispositivo.',
  unknown: 'No pudimos iniciar la cámara. Verifica los permisos y vuelve a intentarlo.'
}

/** Sugerencias que el motor emite solo tras varios fotogramas con la misma evidencia. */
const HINTS: Record<ScannerHint, string> = {
  low_light: 'Mejora la iluminación',
  too_bright: 'Evita los reflejos',
  hold_steady: 'Mantén el celular estable',
  low_contrast: 'Acerca el producto',
  move_closer: 'Acerca el producto',
  multiple_codes: 'Hay varios códigos: acerca solo uno'
}

/** Normaliza el nombre del formato para mostrarlo (ean_13 -> EAN-13). */
const formatBarcodeType = (format: string): string => {
  return format.replace(/_/g, '-').toUpperCase()
}

export const BarcodeScanner: React.FC<BarcodeScannerProps> = ({
  onScan,
  onReading,
  continuous = false,
  mode = 'barcode',
  formats,
  onOpenSecure,
  result
}) => {
  const hasResult = result !== undefined && result !== null && result !== false
  const isQrMode = mode === 'qr'

  // IDs únicos por instancia (evita colisiones si hay varios escáneres).
  const reactId = useId()
  const manualInputId = `barcode-manual-${reactId}`

  const videoRef = useRef<HTMLVideoElement>(null)

  // Props frescas sin reiniciar la cámara.
  const onScanRef = useRef(onScan)
  const onReadingRef = useRef(onReading)
  onScanRef.current = onScan
  onReadingRef.current = onReading

  const duplicateNoticeAtRef = useRef<Map<string, number>>(new Map())

  const [retryAttempt, setRetryAttempt] = useState(0)
  const [scanned, setScanned] = useState<IScannedCode[]>([])
  const [toast, setToast] = useState<IToast | null>(null)
  // Última lectura de cámara: habilita «Otra unidad» durante unos segundos.
  const [lastCameraReadAt, setLastCameraReadAt] = useState(0)

  // Entrada manual.
  const [manualCode, setManualCode] = useState('')
  const [manualError, setManualError] = useState('')

  // Lectura por imagen.
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageProcessing, setImageProcessing] = useState(false)
  const [imageError, setImageError] = useState('')
  const imageInputRef = useRef<HTMLInputElement>(null)
  // Ref espejo de la URL de la vista previa: permite revocar la anterior y
  // liberar en el desmontaje sin cerrar sobre un valor de estado obsoleto.
  const imagePreviewUrlRef = useRef<string | null>(null)

  // Sugerencia de fallback a imagen tras SCAN_FALLBACK_DELAY_MS sin lectura.
  const [showImageHint, setShowImageHint] = useState(false)
  const hadValidScanRef = useRef(false)

  /**
   * Muestra una notificación temporal. Reemplaza cualquier toast anterior para
   * no apilar mensajes de la misma lectura.
   */
  const showToast = useCallback(
    (type: AlertInfoProps['type'], message: string): void => {
      setToast({ type, message })
    },
    []
  )

  /** Auto-descarta las notificaciones. */
  useEffect(() => {
    if (toast === null) {
      return
    }
    const timeout = window.setTimeout(() => {
      setToast(null)
    }, TOAST_DURATION_MS)
    return () => {
      window.clearTimeout(timeout)
    }
  }, [toast])

  /**
   * Única salida del escáner: una lectura ya validada, confirmada y admitida
   * por la política de duplicados del motor (cualquier fuente). Actualiza el
   * historial y notifica al padre. El mensaje es NEUTRO ("código detectado"):
   * el escáner no afirma que el producto se agregó al carrito.
   */
  const handleConfirmed = useCallback(
    (reading: ScanReading): void => {
      const code = reading.value
      hadValidScanRef.current = true
      if (reading.source === 'CAMERA') {
        setLastCameraReadAt(reading.at)
      }

      setScanned((previous) => {
        const existing = previous.find((item) => item.code === code)
        const updatedCode: IScannedCode = {
          code,
          format: reading.format,
          count: (existing?.count ?? 0) + 1,
          lastScannedAt: reading.at
        }
        return [
          updatedCode,
          ...previous.filter((item) => item.code !== code)
        ].slice(0, MAX_HISTORY_ITEMS)
      })

      try {
        onReadingRef.current?.(reading)
        const maybePromise = onScanRef.current?.(code)
        if (
          maybePromise !== null &&
          maybePromise !== undefined &&
          typeof maybePromise.then === 'function'
        ) {
          maybePromise.catch((error: unknown) => {
            console.error('Barcode onScan async error:', error)
          })
        }
      } catch (error) {
        console.error('Barcode onScan callback error:', error)
        showToast('error', 'El código fue leído, pero no se pudo procesar.')
        return
      }

      showToast('info', `Código ${code} detectado.`)
    },
    [showToast]
  )

  /** El modo "una vez por sesión" avisa (sin repetir) cuando el código ya se leyó. */
  const handleDuplicate = useCallback(
    (reading: ScanReading): void => {
      const now = Date.now()
      const lastNoticeAt = duplicateNoticeAtRef.current.get(reading.value) ?? 0
      if (now - lastNoticeAt >= DUPLICATE_NOTICE_COOLDOWN_MS) {
        duplicateNoticeAtRef.current.set(reading.value, now)
        showToast('warning', `El código ${reading.value} ya fue leído en esta sesión.`)
      }
    },
    [showToast]
  )

  const activeFormats = formats ?? (isQrMode ? QR_FORMATS : LINEAR_FORMATS)
  const formatsKey = activeFormats.join(',')
  const config = useMemo(
    () => ({
      profile: isQrMode ? 'QR_ONLY' as const : 'RETAIL' as const,
      formats: activeFormats,
      duplicates: continuous ? 'CONTINUOUS' as const : 'INVENTORY_COUNT' as const
    }),
    // `activeFormats` se compara por contenido (formatsKey), no por identidad.
    [isQrMode, formatsKey, continuous]
  )

  const {
    state: engineState,
    error: engineError,
    hint,
    capabilities,
    roi,
    torch,
    toggleTorch,
    switchCamera,
    submit,
    scanImage,
    rearm
  } = useScanner({
    videoRef,
    enabled: true,
    config,
    sessionKey: `${retryAttempt}:${mode}:${formatsKey}:${continuous ? 'c' : 's'}`,
    onConfirmed: handleConfirmed,
    onDuplicate: handleDuplicate
  })

  const scannerStatus: ScannerStatus = engineState === 'error'
    ? 'error'
    : engineState === 'scanning' || engineState === 'paused'
      ? 'ready'
      : 'initializing'
  const scannerError = engineError === null ? '' : CAMERA_ERRORS[engineError.code]
  // http en una dirección de red: reintentar no sirve; sí la foto o la dirección segura.
  const cameraBlockedByAddress = engineError?.code === 'insecure_context'

  /**
   * Temporizador de fallback a imagen. Arranca cuando la cámara está activa y se
   * reinicia al reintentar. Si llega una lectura válida antes del plazo, no se
   * muestra la sugerencia. Un único timer por ciclo (sin duplicados ni fugas).
   */
  useEffect(() => {
    if (scannerStatus !== 'ready') {
      setShowImageHint(false)
      return
    }
    hadValidScanRef.current = false
    setShowImageHint(false)
    const timer = window.setTimeout(() => {
      if (!hadValidScanRef.current) {
        setShowImageHint(true)
      }
    }, SCAN_FALLBACK_DELAY_MS)
    return () => {
      window.clearTimeout(timer)
    }
  }, [scannerStatus, retryAttempt])

  /** «Otra unidad» se retira sola: pasado el plazo ya no se sabe qué producto sigue a la vista. */
  useEffect(() => {
    if (lastCameraReadAt === 0) {
      return
    }
    const timer = window.setTimeout(() => {
      setLastCameraReadAt(0)
    }, ANOTHER_UNIT_WINDOW_MS)
    return () => {
      window.clearTimeout(timer)
    }
  }, [lastCameraReadAt])

  const canAddAnother = continuous && !isQrMode && lastCameraReadAt !== 0

  /** El código que sigue frente a la cámara cuenta como una presentación nueva. */
  const handleAnotherUnit = (): void => {
    rearm()
  }

  /** Limpia el historial visual y permite volver a leer los mismos códigos. */
  const handleClearHistory = (): void => {
    setScanned([])
    setLastCameraReadAt(0)
    duplicateNoticeAtRef.current.clear()
    rearm()
    setToast(null)
  }

  /** Envía el código tecleado por el mismo canal validado que la cámara. */
  const handleManualSubmit = (event: React.FormEvent): void => {
    event.preventDefault()
    const value = manualCode.trim()
    if (value === '') {
      setManualError(isQrMode ? 'Ingresa un código QR.' : 'Ingresa un código.')
      return
    }
    if (submit(value, 'MANUAL') !== null) {
      setManualCode('')
      setManualError('')
    } else {
      setManualError(
        isQrMode
          ? 'No se pudo procesar el código.'
          : 'El código no tiene un formato válido.'
      )
    }
  }

  /**
   * Asigna la vista previa de la imagen liberando SIEMPRE la URL anterior.
   *
   * @param url - Nueva object URL o null para limpiar.
   */
  const setPreview = useCallback((url: string | null): void => {
    const previous = imagePreviewUrlRef.current
    if (previous !== null && previous !== url) {
      URL.revokeObjectURL(previous)
    }
    imagePreviewUrlRef.current = url
    setImagePreview(url)
  }, [])

  /** Lee un código desde la imagen seleccionada, en el propio dispositivo. */
  const handleImageSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const file = event.target.files?.[0]
    // Permite volver a elegir el mismo archivo más tarde.
    event.target.value = ''
    if (file === undefined) {
      return
    }

    setImageError('')
    const validation = await validateImageFile(file)
    if (!validation.valid) {
      setPreview(null)
      setImageError(validation.message)
      return
    }
    setPreview(URL.createObjectURL(file))
    setImageProcessing(true)
    try {
      const result = await scanImage(file)
      if (result.status === 'ambiguous') {
        setImageError('La imagen tiene varios códigos distintos. Sube una foto con uno solo.')
      } else if (result.status === 'none') {
        setImageError(
          isQrMode
            ? 'No pudimos leer un código QR en esa imagen. Prueba con otra foto más nítida.'
            : 'No pudimos leer un código de barras en esa imagen. Prueba con otra foto más nítida.'
        )
      }
    } catch (error) {
      console.error('BarcodeScanner image error:', error)
      setImageError(
        'No pudimos procesar la imagen. Intenta con otra foto más nítida.'
      )
    } finally {
      setImageProcessing(false)
    }
  }

  /** Limpia la vista previa de imagen y libera su URL. */
  const handleClearImage = useCallback((): void => {
    setPreview(null)
    setImageError('')
  }, [setPreview])

  // Libera la URL de la vista previa al desmontar (sin cerrar sobre estado).
  useEffect(() => {
    return () => {
      if (imagePreviewUrlRef.current !== null) {
        URL.revokeObjectURL(imagePreviewUrlRef.current)
        imagePreviewUrlRef.current = null
      }
    }
  }, [])

  const statusLabels: Record<ScannerStatus, string> = {
    initializing: 'Conectando cámara',
    ready: 'Cámara activa',
    error: 'Cámara no disponible'
  }

  const modeLabel = isQrMode ? 'QR' : 'Barras'
  const totalUniqueCodes = scanned.length
  // El recuadro dibujado ES la región que procesa el motor (fracciones del vídeo visible).
  const roiStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${roi.x * 100}%`,
    top: `${roi.y * 100}%`,
    width: `${roi.width * 100}%`,
    height: `${roi.height * 100}%`,
    maxWidth: 'none',
    aspectRatio: 'auto'
  }
  const guideText = hint !== null
    ? HINTS[hint]
    : isQrMode ? 'Centra el código QR' : 'Centra el código de barras'

  return (
    <div
      className={`${styles.wrapper} ${isQrMode ? styles['wrapper--qr'] : ''}`}
    >
      {/* Cabecera: en pantallas angostas la oculta el CSS (el modal ya trae título). */}
      <header className={styles.header}>
        <div className={styles.heading}>
          <div className={styles.titleRow}>
            <h2 className={styles.title}>
              {isQrMode ? 'Escáner QR' : 'Escáner de productos'}
            </h2>
            <span className={styles.modeBadge}>{modeLabel}</span>
          </div>
          <p className={styles.subtitle}>
            {isQrMode
              ? 'Apunta la cámara al QR'
              : 'Apunta la cámara al código de barras'}
          </p>
        </div>
      </header>

      <div className={styles.body}>
        {/* VISOR DE CÁMARA */}
        <section
          className={`${styles.cameraPane} ${isQrMode ? styles['cameraPane--qr'] : ''}`}
          aria-label='Visor de cámara'
        >
          <div className={styles.scanner} data-state={scannerStatus}>
            <video
              ref={videoRef}
              className={styles.qrVideo}
              muted
              playsInline
              autoPlay
              aria-hidden='true'
            />

            {/* Guía visual: el recuadro ES la región que procesa el motor. */}
            {scannerStatus === 'ready' && (
              <div className={styles.scanGuide} aria-hidden='true'>
                <div
                  className={`${styles.scanFrame} ${isQrMode ? styles['scanFrame--qr'] : ''}`}
                  style={roiStyle}
                >
                  <span className={styles.scanCorner} data-corner='tl' />
                  <span className={styles.scanCorner} data-corner='tr' />
                  <span className={styles.scanCorner} data-corner='bl' />
                  <span className={styles.scanCorner} data-corner='br' />
                  <span className={styles.scanLine} />
                </div>
              </div>
            )}

            {/* Barra superior: estado a la izquierda, controles de cámara a la derecha. */}
            <div className={styles.overlayTop}>
              <div
                className={`${styles.status} ${styles.statusChip} ${styles[`status--${scannerStatus}`]}`}
                role='status'
                aria-live='polite'
              >
                <span className={styles.statusDot} />
                <span className={styles.statusLabel}>
                  {statusLabels[scannerStatus]}
                </span>
              </div>

              {scannerStatus === 'ready' && (capabilities.torch || capabilities.devices > 1) && (
                <div className={styles.cameraControls}>
                  {capabilities.torch && (
                    <Button
                      neutral
                      padding='0'
                      className={styles.cameraControl}
                      title={torch ? 'Apagar linterna' : 'Encender linterna'}
                      aria-pressed={torch}
                      onClick={() => { void toggleTorch() }}
                    >
                      <Icon icon='IconFlashlight' size={24} color='currentColor' />
                    </Button>
                  )}
                  {capabilities.devices > 1 && (
                    <Button
                      neutral
                      padding='0'
                      className={styles.cameraControl}
                      title='Cambiar de cámara'
                      onClick={() => { void switchCamera() }}
                    >
                      <Icon icon='IconCameraSwitch' size={24} color='currentColor' />
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Barra inferior: indicación en vivo y «otra unidad» tras una lectura. */}
            {scannerStatus === 'ready' && (
              <div className={styles.overlayBottom}>
                <p
                  className={`${styles.guideText} ${hint !== null ? styles['guideText--hint'] : ''}`}
                  role='status'
                  aria-live='polite'
                >
                  {guideText}
                </p>
                {canAddAnother && !hasResult && (
                  <Button
                    neutral
                    padding='0 20px'
                    className={styles.anotherUnit}
                    iconName='IconPlus'
                    iconSize={18}
                    title='Sumar otra unidad del mismo producto'
                    onClick={handleAnotherUnit}
                  >
                    Otra unidad
                  </Button>
                )}
                {hasResult && <div className={styles.resultSlot}>{result}</div>}
              </div>
            )}

            {/* Estados de cámara */}
            {scannerStatus !== 'ready' && (
              <div className={styles.cameraState}>
                {scannerStatus === 'initializing'
                  ? (
                      <div className={styles.cameraMessage}>
                        <span className={styles.loader} />
                        <strong>Activando cámara…</strong>
                        <p>Acepta el permiso cuando el navegador lo pida.</p>
                      </div>
                    )
                  : (
                      <div className={styles.cameraMessage} role='alert'>
                        <span className={styles.fallbackIcon} aria-hidden='true'>
                          <Icon icon={isQrMode ? 'IconQrCode' : 'IconBarcodeScan'} size={24} color='currentColor' />
                        </span>
                        <strong>{cameraBlockedByAddress ? 'Escanea con una foto' : 'Cámara no disponible'}</strong>
                        <p>{scannerError}</p>
                        <div className={styles.errorActions}>
                          <Button
                            primary
                            className={styles.retryAction}
                            iconName='IconImage'
                            disabled={imageProcessing}
                            onClick={() => imageInputRef.current?.click()}
                          >
                            {imageProcessing ? 'Leyendo la foto…' : imagePreview !== null && imagePreview !== '' ? 'Usar otra foto' : 'Tomar foto del código'}
                          </Button>
                          {cameraBlockedByAddress && onOpenSecure !== undefined && (
                            <Button
                              neutral
                              className={styles.secondaryAction}
                              onClick={onOpenSecure}
                            >
                              Abrir cámara en conexión segura
                            </Button>
                          )}
                          {!cameraBlockedByAddress && (
                            <Button
                              neutral
                              className={styles.secondaryAction}
                              iconName='IconReload'
                              onClick={() => {
                                setRetryAttempt((previous) => previous + 1)
                              }}
                            >
                              Reintentar cámara
                            </Button>
                          )}
                        </div>
                        <span className={styles.cameraStateNote}>
                          {cameraBlockedByAddress && onOpenSecure !== undefined
                            ? 'La conexión segura conserva tu sesión. La primera vez el navegador pedirá confirmar el certificado.'
                            : 'La foto se lee en este dispositivo; no se envía a ningún servidor.'}
                        </span>
                      </div>
                    )}
              </div>
            )}
          </div>

          {/* Sin cámara en vivo (foto o código escrito) el resultado va debajo del visor. */}
          {hasResult && scannerStatus !== 'ready' && (
            <div className={`${styles.resultSlot} ${styles['resultSlot--below']}`}>{result}</div>
          )}

          {/* Aviso de la última lectura, pegado al visor y sin tapar los controles. */}
          <div className={styles.toastSlot} aria-live='polite'>
            {toast !== null && (
              <div className={styles.toast} role='status'>
                <AlertInfo message={toast.message} type={toast.type} />
              </div>
            )}
          </div>
        </section>

        {/* OTROS MÉTODOS: escribir el código o leerlo de una foto */}
        <aside className={styles.tools} aria-label='Otros métodos'>
          <form aria-label='Ingresar código manualmente' className={styles.manualForm} onSubmit={handleManualSubmit} noValidate>
            <div className={styles.manualField}>
              <InputHooks
                name={manualInputId}
                title={isQrMode ? 'Contenido del QR' : 'Código del producto'}
                placeholder={isQrMode ? 'Texto o enlace del QR' : 'Ej. 7701234567897'}
                value={manualCode}
                autoComplete='off'
                density='compact'
                error={manualError !== '' ? manualError : false}
                onChange={(event) => {
                  setManualCode(event.target.value)
                  if (manualError !== '') {
                    setManualError('')
                  }
                }}
              />
            </div>
            <Button
              primary
              type='submit'
              className={styles.manualSubmit}
              disabled={manualCode.trim().length === 0}
            >
              Buscar
            </Button>
          </form>

          <input
            ref={imageInputRef}
            className={styles.visuallyHidden}
            type='file'
            accept='image/jpeg,image/jpg,image/png,image/webp'
            capture='environment'
            onChange={(e) => {
              void handleImageSelected(e)
            }}
            aria-hidden='true'
            tabIndex={-1}
          />

          <div className={`${styles.photoTool} ${showImageHint ? styles['photoTool--hint'] : ''}`}>
            {scannerStatus !== 'error' && <Button
              neutral
              className={styles.photoAction}
              iconName='IconImage'
              loading={imageProcessing}
              disabled={imageProcessing}
              onClick={() => imageInputRef.current?.click()}
            >
              {imageProcessing
                ? 'Leyendo la foto…'
                : imagePreview !== null
                  ? 'Usar otra foto'
                  : 'Leer el código de una foto'}
            </Button>}

            {showImageHint && imagePreview === null && (
              <p className={styles.imageHint} aria-live='polite'>
                ¿La cámara no lo lee? Toma una foto nítida de la etiqueta.
              </p>
            )}

            {imagePreview !== null && (
              <div className={styles.imagePreviewWrap}>
                <img
                  className={styles.imagePreview}
                  src={imagePreview}
                  alt='Foto seleccionada'
                />
                <Button
                  neutral
                  className={styles.photoRemove}
                  disabled={imageProcessing}
                  onClick={handleClearImage}
                >
                  Quitar
                </Button>
              </div>
            )}

            {imageError !== '' && (
              <p className={styles.toolError} role='alert'>
                {imageError}
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* HISTORIAL */}
      {scanned.length > 0 && (
        <section className={styles.results} aria-label='Lecturas de esta sesión'>
          <div className={styles.resultsHeader}>
            <div className={styles.resultsHeadText}>
              <h3 className={styles.resultsTitle}>Leídos</h3>
              <span className={styles.resultsCount}>
                {`${totalUniqueCodes} ${totalUniqueCodes === 1 ? 'código' : 'códigos'}`}
              </span>
            </div>
            <Button
              neutral
              className={styles.clearAction}
              onClick={handleClearHistory}
            >
              Limpiar
            </Button>
          </div>

          <ul className={styles.codeList}>
            {scanned.map((item) => (
              <li key={item.code} className={styles.codeItem}>
                <span className={styles.codeValue} title={item.code}>
                  {item.code}
                </span>
                <span className={styles.codeFormat}>
                  {formatBarcodeType(item.format)}
                </span>
                <span
                  className={styles.quantityBadge}
                  aria-label={`${item.count} ${item.count === 1 ? 'lectura' : 'lecturas'}`}
                >
                  ×{item.count}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
