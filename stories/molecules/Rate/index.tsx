'use client'

import React, { useState } from 'react'
import { IconRate } from '../../../assets/icons'
import styles from './styles.module.css'

interface RateProps {
  count?: number
  rating?: number
  color?: {
    filled: string
    unfilled: string
  }
  size?: string | number
  noHover?: boolean
  onRating?: (rating: number) => void
}

const defaultColor = {
  filled: '#ffbc00',
  unfilled: '#DCDCDC'
}

export const Rate: React.FC<RateProps> = ({
  count = 5,
  rating = 0,
  color = defaultColor,
  size = 24,
  noHover = false,
  onRating
}) => {
  const [hoverRating, setHoverRating] = useState(0)
  const activeRating = noHover ? rating : hoverRating || rating

  return (
    <div>
      <div className={styles.icons}>
        {Array.from({ length: count }, (_, i) => {
          const value = i + 1
          return (
            <div
              key={value}
              onClick={() => onRating?.(value)}
              onMouseEnter={() => !noHover && setHoverRating(value)}
              onMouseLeave={() => setHoverRating(0)}
            >
              <IconRate color={value <= activeRating ? color.filled : color.unfilled} size={size} />
            </div>
          )
        })}
      </div>
    </div>
  )
}
