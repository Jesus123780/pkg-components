'use client'

import React from 'react'
import styled, { css } from 'styled-components'

export * from './PositionTooltip'

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right'

interface TooltipProps {
  text: string
  position?: TooltipPosition
  bottom?: string
  left?: string
  showArrow?: boolean
  /** Show on hover and keyboard focus. False keeps the tooltip visible. */
  hover?: boolean
  arrowOffset?: TooltipPosition
  rotate?: string
  borderRadius?: string
  children: React.ReactElement<{ 'aria-describedby'?: string }>
}

interface TooltipTextProps {
  $position: TooltipPosition
  $bottom?: string
  $left?: string
  $showArrow: boolean
  $hover: boolean
  $arrowOffset?: TooltipPosition
  $rotate?: string
  $borderRadius?: string
}

const TooltipContainer = styled.span<{ $hover: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  vertical-align: middle;

  ${({ $hover }) => $hover && css`
    &:hover > [role='tooltip'],
    &:focus-within > [role='tooltip'] {
      opacity: 1;
      visibility: visible;
    }
  `}
`

const TooltipText = styled.span<TooltipTextProps>`
  position: absolute;
  z-index: 1000;
  display: block;
  width: max-content;
  max-width: 220px;
  padding: 6px 9px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: ${({ $borderRadius }) => $borderRadius ?? '6px'};
  background: #262626;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  color: #fff;
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  text-align: center;
  white-space: normal;
  pointer-events: none;
  opacity: ${({ $hover }) => ($hover ? 0 : 1)};
  visibility: ${({ $hover }) => ($hover ? 'hidden' : 'visible')};
  transition: opacity 140ms ease, transform 140ms ease, visibility 140ms ease;

  ${({ $position, $bottom, $left }) => {
    if ($position === 'bottom') {
      return css`
        top: calc(100% + 8px);
        left: ${$left ?? '50%'};
        transform: translateX(-50%) translateY(-4px);
      `
    }
    if ($position === 'left') {
      return css`
        top: 50%;
        right: calc(100% + 8px);
        transform: translateY(-50%);
      `
    }
    if ($position === 'right') {
      return css`
        top: 50%;
        left: calc(100% + 8px);
        transform: translateY(-50%);
      `
    }
    return css`
      bottom: ${$bottom ?? 'calc(100% + 8px)'};
      left: ${$left ?? '50%'};
      transform: translateX(-50%) translateY(4px);
    `
  }}

  ${({ $showArrow, $position }) => $showArrow && css`
    &::after {
      content: '';
      position: absolute;
      width: 7px;
      height: 7px;
      background: #262626;
      transform: rotate(45deg);
    }

    ${$position === 'top' && css`
      &::after {
        bottom: -4px;
        left: calc(50% - 4px);
        border-right: 1px solid rgba(255, 255, 255, 0.12);
        border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      }
    `}

    ${$position === 'bottom' && css`
      &::after {
        top: -4px;
        left: calc(50% - 4px);
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        border-left: 1px solid rgba(255, 255, 255, 0.12);
      }
    `}

    ${$position === 'left' && css`
      &::after {
        top: calc(50% - 4px);
        right: -4px;
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        border-right: 1px solid rgba(255, 255, 255, 0.12);
      }
    `}

    ${$position === 'right' && css`
      &::after {
        top: calc(50% - 4px);
        left: -4px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.12);
        border-left: 1px solid rgba(255, 255, 255, 0.12);
      }
    `}
  `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

export const Tooltip: React.FC<TooltipProps> = ({
  text,
  position = 'top',
  bottom,
  left,
  showArrow = true,
  hover = true,
  arrowOffset: _arrowOffset,
  rotate: _rotate,
  borderRadius,
  children
}) => {
  const tooltipId = React.useId()
  const describedBy = children.props['aria-describedby']
  const trigger = React.cloneElement(children, {
    'aria-describedby': [describedBy, tooltipId].filter(Boolean).join(' ')
  })

  return (
    <TooltipContainer $hover={hover}>
      {trigger}
      <TooltipText
        $arrowOffset={_arrowOffset}
        $borderRadius={borderRadius}
        $bottom={bottom}
        $hover={hover}
        $left={left}
        $position={position}
        $rotate={_rotate}
        $showArrow={showArrow}
        id={tooltipId}
        role='tooltip'
      >
        {text}
      </TooltipText>
    </TooltipContainer>
  )
}
