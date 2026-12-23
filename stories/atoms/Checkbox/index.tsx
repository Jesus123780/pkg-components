'use client'

import React, { useEffect, useRef } from 'react'
import styled, { css, keyframes } from 'styled-components'
import { getGlobalStyle } from '../../../helpers'
import { Icon } from '../Icon'

const checkboxCheck = keyframes`
  0%: {
    width: 0;
    height: 0;
    border-color: #fff;
    transform: translate3d(0, 0, 0) rotate(45deg);
  },
  33%: {
    width: 0.1.5em;
    height: 0;
    transform: translate3d(0, 0, 0) rotate(45deg);
  },
  100%: {
    width: 0.1.5em;
    height: 0.5em;
    border-color: #fff;
    transform: translate3d(0, -0.5em, 0) rotate(45deg);
  }
`

const Span = styled.span`
  align-items: center;
  cursor: pointer;
  display: grid;
  position: relative;
`

const zoomIn = keyframes`
  from {
    transform: scale(0);
  }
  to {
    transform: scale(1);
  }
`

type CheckboxSize = 'sm' | 'md'

/** Box sizes per variant: `sm` is the minimal one for dense forms and long legal labels. */
const BOX: Record<CheckboxSize, { box: string, mark: number, gap: string, top: string, radius: string }> = {
  md: { box: '1.5em', mark: 15, gap: '1em', top: '0.6em', radius: '5px' },
  sm: { box: '16px', mark: 9, gap: '0.625rem', top: '0.2em', radius: '4px' }
}

const CheckboxLabel = styled.label<{ checked: boolean, $hasLabel: boolean, $size: CheckboxSize }>`
  align-items: ${(props) => (props.$size === 'sm' ? 'flex-start' : 'center')};
  color: var(--color-base-black);
  display: flex;
  margin: ${(props) => (props.$size === 'sm' ? '0' : '0.6em 0')};
  position: relative;
  transition: color 250ms cubic-bezier(0.4, 0, 0.23, 1);
  &&::before {
    align-items: center;
    background: transparent;
    border-radius: ${(props) => BOX[props.$size].radius};
    box-shadow: 0 0 0 ${(props) => (props.$size === 'sm' ? '1.5px' : '2px')} var(--checkbox-color, var(--color-feedback-success-light)) inset;
    content: "";
    cursor: pointer;
    display: flex;
    height: ${(props) => BOX[props.$size].box};
    justify-content: center;
    flex-shrink: 0;
    ${(props) => (props.$size === 'sm' ? css`margin-top: ${BOX.sm.top};` : '')}
    /* Only separate the box from its text when there is text: an empty
       margin pushed the box off-center inside table cells. */
    margin-right: ${(props) => (props.$hasLabel ? BOX[props.$size].gap : '0')};
    min-width: ${(props) => BOX[props.$size].box};
    transition: all 250ms cubic-bezier(0.4, 0, 0.23, 1);
    width: ${(props) => BOX[props.$size].box};

    ${(props) =>
    props.checked &&
    css`
        content: "";
        color: #fff;
        cursor: pointer;
        box-shadow: 0 0 0 1em var(--checkbox-color, var(--color-feedback-success-light)) inset;
        animation: ${checkboxCheck} 200ms cubic-bezier(0.4, 0, 0.23, 1);
      `}
  }
`

/**
 * Check mark overlay. Defined at module level: declaring a styled component
 * inside render creates a new component type on every render, remounting the
 * mark and replaying the zoom animation on every checkbox of the screen.
 * Centered over the 1.5em box (label margin 0.6em) and transparent to clicks
 * so clicking the mark toggles the input.
 */
const CheckboxSvg = styled.div<{ $animate: boolean, $size: CheckboxSize }>`
  align-items: center;
  animation: ${({ $animate }) => ($animate ? css`${zoomIn} 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94)` : 'none')};
  display: flex;
  height: ${({ $size }) => BOX[$size].box};
  justify-content: center;
  left: 0;
  pointer-events: none;
  position: absolute;
  top: ${({ $size }) => BOX[$size].top};
  transform-origin: center;
  width: ${({ $size }) => BOX[$size].box};
  z-index: var(--z-index-5);
`

const CheckboxAtom = styled.input<{ $size: CheckboxSize }>`
  opacity: 0;
  position: absolute;
  z-index: var(--z-index-10);
  cursor: pointer;
  ${({ $size }) => ($size === 'sm'
    ? css`
      top: ${BOX.sm.top};
      left: 0;
      width: ${BOX.sm.box};
      height: ${BOX.sm.box};
      margin: 0;
    `
    : css`
      bottom: 5.5px;
      left: -5.5px;
    `)}

  /* A disabled box must not invite a click. */
  &:disabled,
  &:disabled + label,
  &:disabled + label::before {
    cursor: not-allowed;
  }

  /* The input is invisible: show keyboard focus on the visible box. */
  &:focus-visible + label::before {
    outline: 2px solid var(--checkbox-color, var(--color-feedback-success-light));
    outline-offset: 2px;
  }
`

interface CheckboxProps {
  checked: boolean
  className?: string
  disabled?: boolean
  id?: any
  indeterminate?: boolean
  label?: any
  name?: any
  /** `md` (default) keeps the original look; `sm` is a compact, minimal box. */
  size?: CheckboxSize
  onChange: (event: React.ChangeEvent<HTMLInputElement>, id?: any) => void
}

export const CheckboxCubeToMemo: React.FC<CheckboxProps> = ({
  checked,
  className = '',
  disabled = false,
  id,
  indeterminate = false,
  label,
  name,
  onChange = () => { },
  size = 'md',
  ...restProps
}) => {
  const inputEl = useRef<HTMLInputElement>(null)
  // Estado mixto (p. ej. «seleccionar todos» con una parte marcada): solo existe como propiedad del DOM;
  // así el lector de pantalla anuncia «mixto» y la caja muestra un guion en vez de quedar vacía.
  const mixed = indeterminate && !checked
  useEffect(() => {
    if (inputEl.current !== null) inputEl.current.indeterminate = mixed
  }, [mixed])

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    return onChange(event, id)
  }

  // Sin esto la caja deshabilitada conservaba el color activo y parecía seleccionable.
  const disabledStyles = {
    color: getGlobalStyle('--color-neutral-gray-silver'),
    cursor: 'not-allowed',
    '--checkbox-color': getGlobalStyle('--color-neutral-gray-silver')
  } as React.CSSProperties
  return (
    <Span
      className={className ?? ''}
      id={id}
      style={disabled ? disabledStyles : {}}
      {...restProps}
    >
      {mixed && (
        <CheckboxSvg $animate={false} $size={size} data-indeterminate='true'>
          <span style={{ background: getGlobalStyle('--color-icons-white'), borderRadius: 1, height: 2, width: '50%' }} />
        </CheckboxSvg>
      )}
      {checked && (
        <CheckboxSvg $animate={checked} $size={size}>
          <Icon
            color={getGlobalStyle('--color-icons-white')}
            icon='IconMiniCheck'
            size={BOX[size].mark}
          />
        </CheckboxSvg>
      )}
      <CheckboxAtom
        checked={checked}
        disabled={disabled}
        id={`checkbox-${id}`}
        name={name}
        onChange={handleChange}
        ref={inputEl}
        type="checkbox"
        $size={size}
      />
      <CheckboxLabel
        $hasLabel={label !== undefined && label !== null && label !== ''}
        className={className ?? ''}
        checked={checked || mixed}
        $size={size}
        htmlFor={`checkbox-${id}`}
      >
        {label}
      </CheckboxLabel>
    </Span>
  )
}

/**
 * Comparing only `checked` kept a stale `onChange`/`label`/`disabled` from the
 * first render (e.g. a handler closing over old form state). Re-render when any
 * prop that affects output or behavior changes.
 */
export const CheckboxCube = React.memo(CheckboxCubeToMemo, (prevProps, nextProps) => {
  return prevProps.checked === nextProps.checked &&
    prevProps.indeterminate === nextProps.indeterminate &&
    prevProps.disabled === nextProps.disabled &&
    prevProps.label === nextProps.label &&
    prevProps.onChange === nextProps.onChange &&
    prevProps.size === nextProps.size &&
    prevProps.className === nextProps.className
})
