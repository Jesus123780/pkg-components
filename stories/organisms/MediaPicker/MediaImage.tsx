import React, { useEffect, useRef, useState } from 'react'

import styles from './styles.module.css'

interface MediaImageProps {
  src: string | null
  alt: string
  eager?: boolean
  fit?: 'cover' | 'contain'
  onFail?: () => void
}

/** Keeps the space of its box while loading, so the grid never moves; a failure shows a neutral mark. */
export const MediaImage: React.FC<MediaImageProps> = ({ src, alt, eager = false, fit = 'cover', onFail }) => {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    // Cached images finish before React attaches `onLoad`.
    setStatus(src === null ? 'failed' : ref.current?.complete === true && ref.current.naturalWidth > 0 ? 'ready' : 'loading')
  }, [src])

  return (
    <span className={styles.media} data-fit={fit} data-status={status}>
      {src !== null && status !== 'failed' && (
        <img
          alt={alt}
          decoding='async'
          draggable={false}
          loading={eager ? 'eager' : 'lazy'}
          onError={() => { setStatus('failed'); onFail?.() }}
          onLoad={() => { setStatus('ready') }}
          ref={ref}
          referrerPolicy='no-referrer'
          src={src}
        />
      )}
      {status === 'failed' && (
        <svg aria-hidden='true' className={styles.broken} fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='1.75' viewBox='0 0 24 24'>
          <rect height='16' rx='3' width='18' x='3' y='4' /><path d='m3 16 5-5 4 4 3-3 6 5' /><circle cx='15.5' cy='8.5' r='1.25' />
        </svg>
      )}
    </span>
  )
}
