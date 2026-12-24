import React, { useCallback, useEffect, useState } from 'react'
import clsx from 'clsx'
import type { CSSVariables } from '../../../types/cssVariables'
import { BUTTONS_TEXT, MODAL_SIZES } from './helpers'
import { Button, Icon } from '../../atoms'
import styles from './styles.module.css'

const SIZE_WIDTH: Record<string, string> = {
  [MODAL_SIZES.small]: '30%',
  [MODAL_SIZES.medium]: '60%',
  [MODAL_SIZES.large]: '100%'
}

export interface AwesomeModalProps {
  animationBackdropAnimation?: boolean
  backdrop?: string
  backgroundColor?: string
  bgColor?: string
  borderRadius?: string
  iconColor?: string
  btnCancel?: boolean
  btnConfirm?: boolean
  children: React.ReactNode
  customHeight?: string
  disabled?: boolean
  display?: string
  footer?: boolean
  header?: boolean
  height?: string
  hideOnConfirm?: boolean
  iconConfirm?: any
  keyboard?: boolean
  padding?: string
  iconSize?: number
  question?: boolean
  show: boolean
  size?: string
  headerColor?: string
  submit?: boolean
  timeOut?: number
  title?: string
  useScroll?: boolean
  zIndex?: number
  cancel?: boolean
  confirm?: boolean
  justifyButtons?: 'end' | 'center' | 'space-between' | 'start-end' | 'start-center' | 'start-space-between' | 'end-center' | 'end-space-between' | 'center-space-between'
  onCancel?: () => void
  onConfirm?: () => void
  onHide?: () => void
}

export const AwesomeModal: React.FC<AwesomeModalProps> = ({
  title,
  size = MODAL_SIZES.medium,
  show,
  disabled,
  display = 'block',
  zIndex = 100,
  cancel,
  confirm,
  padding = '30px 20px',
  justifyButtons = 'space-between',
  iconSize,
  backdrop = '',
  iconColor = '',
  iconConfirm = null,
  useScroll = false,
  keyboard = true,
  footer = false,
  btnCancel = true,
  btnConfirm = true,
  children,
  hideOnConfirm = true,
  timeOut = 200,
  animationBackdropAnimation = false,
  height = 'auto',
  question = false,
  customHeight = '100%',
  headerColor = 'var(--color-base-white)',
  submit = false,
  header = true,
  borderRadius = '.3rem',
  onHide = () => {

  },
  onCancel = () => {

  },
  onConfirm = () => {

  }
}) => {
  const [state, setState] = useState<boolean>(show)
  const [modal, setModal] = useState<boolean>(false)
  const [animationBackdrop, setAnimationBackdrop] = useState<boolean>(false)

  const hide = useCallback(() => {
    setState(false)
    onCancel()
    setModal(false)
    setTimeout(onHide, timeOut)
  }, [onCancel, onHide, timeOut])

  const onShowQuestion = () => {
    return setModal(!modal)
  }

  const clickCancel = (): void => {
    setState(false)
    onCancel()
    setModal(false)
    setTimeout(onHide, timeOut)
    onCancel()
  }

  useEffect(() => {
    /**
     * Handles the key up event to detect the "Escape" key press.
     *
     * @param {KeyboardEvent} e - The keyboard event object.
     * @returns {void}
     */
    const handleKeyUp = (e: KeyboardEvent): void => {
      if (e.code === 'Escape') {
        setModal(true)
      }
    }

    if (question && backdrop === 'static' && state && show) {
      window.addEventListener('keyup', handleKeyUp)
      return () => {
        if (keyboard) window.removeEventListener('keyup', handleKeyUp)
      }
    }

    if (backdrop !== 'static' && keyboard && show) {
      window.addEventListener('keyup', handleKeyUp)
      return () => {
        window.removeEventListener('keyup', handleKeyUp)
      }
    }

    // Cleanup for other cases
    return () => {}
  }, [keyboard, hide, show, backdrop, question, modal, state])

  /**
   * Handles the backdrop hiding logic based on specific conditions.
   *
   * @param {Event} e - The event object.
   * @returns {void}
   */
  const onBackdropHide = (e: React.MouseEvent<HTMLDivElement>): void => {
    e.preventDefault()
    if (backdrop === 'static') {
      setAnimationBackdrop(true)
    } else {
      hide()
    }
    setTimeout(() => {
      setAnimationBackdrop(false)
    }, 100)
  }

  useEffect(() => {
    if (show && useScroll) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'auto'
    }
  }, [show, useScroll])

  useEffect(() => {
    setState(show)
  }, [show])

  const onClickBackdrop = () => {
    if (animationBackdropAnimation) {
      setAnimationBackdrop(false)
    }
  }

  /** Las variables se heredan: el cuerpo, el encabezado y el pie las leen desde el contenedor. */
  const variables: CSSVariables = {
    '--modal-body-display': display,
    '--modal-body-height': customHeight,
    '--modal-footer-justify': justifyButtons,
    '--modal-header-color': headerColor,
    '--modal-height': height,
    '--modal-padding': padding,
    '--modal-radius': borderRadius,
    '--modal-width': SIZE_WIDTH[size] ?? size,
    '--modal-z-index': zIndex
  }

  return (
    <div
      className={clsx(styles.overlay, !show && !state && styles.overlayHidden, show && state && styles.overlayOpen)}
      onMouseDown={onBackdropHide}
      style={variables}
    >
      <div className={clsx(styles.wrapper, animationBackdrop && styles.wrapperPulse)} onMouseDown={onClickBackdrop}>
        <div
          className={clsx(styles.modal, state && styles.modalOpen)}
          onMouseDown={(e) => {
            return e.stopPropagation()
          }}
        >
          {header && (
            <div className={styles.header}>
              <h4 className={styles.title}>{title}</h4>
              <button
                className={styles.close}
                onClick={() => {
                  return question ? onShowQuestion() : hide()
                }}
              >
               <Icon size={iconSize || 56.92} icon="IconClose" color={iconColor} />
              </button>
            </div>
          )}
          <div className={styles.body}>
            {children}
          </div>
          {footer && (
            <div className={styles.footer}>
              {btnCancel && (
                <Button
                  styles={{ marginRight: '16px' }}
                  disabled={disabled}
                  onClick={clickCancel}
                  type='button'
                  fontSize="25px"
                  width='274px'
                >
                  {cancel ?? BUTTONS_TEXT.cancel}
                </Button>
              )}
              {btnConfirm && (
                <Button
                  primary
                  padding="22px 90px"
                  type={submit ? 'submit' : 'button'}
                  width='274px'
                  fontSize="25px"

                >
                  {confirm ?? BUTTONS_TEXT.confirm}
                  {iconConfirm}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
