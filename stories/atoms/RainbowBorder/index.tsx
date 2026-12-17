import React, { type HTMLAttributes, type ReactNode } from 'react'

import { type RainbowBorderOptions, useRainbowBorder } from './useRainbowBorder'

export { planSparkles, type SparkleIntensity, type SparkleShape, type SparkleSpec } from './sparkles'
export * from './useRainbowBorder'

export interface RainbowBorderComponentProps extends RainbowBorderOptions, Omit<HTMLAttributes<HTMLDivElement>, 'onAnimationEnd'> {
  children: ReactNode
}

/**
 * Wrapper version of useRainbowBorder, for content without its own box. When the host element
 * already exists (a card, a button), prefer the hook: it adds no DOM node.
 */
export function RainbowBorder ({
  children, active, variant, trigger, duration, intensity, thickness, radius = '12px', edge = '0px', onComplete,
  sparkles, sparkleCount, sparkleIntensity, className = '', style, ...rest
}: RainbowBorderComponentProps) {
  const { props } = useRainbowBorder({
    active, variant, trigger, duration, intensity, thickness, radius, edge, onComplete, sparkles, sparkleCount, sparkleIntensity
  })

  return (
    <div
      {...rest}
      {...props}
      className={`${props.className} ${className}`.trim()}
      style={{ borderRadius: radius, ...props.style, ...style }}
    >
      {children}
    </div>
  )
}
