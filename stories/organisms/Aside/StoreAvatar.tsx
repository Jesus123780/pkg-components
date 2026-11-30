import React, { useEffect, useState } from 'react'

import styles from './styles.module.css'

interface StoreAvatarProps {
  name: string
  /** Store logo URL; initials are shown when missing or when it fails to load. */
  src?: string | null
}

const initialsOf = (name: string): string =>
  name.trim().split(/\s+/).slice(0, 2).map(word => word[0] ?? '').join('').toUpperCase() || '?'

/** Circular store logo shown above the store name in the aside header. */
export const StoreAvatar: React.FC<StoreAvatarProps> = ({ name, src }) => {
  const [failed, setFailed] = useState(false)
  useEffect(() => { setFailed(false) }, [src])
  const showImage = Boolean(src) && !failed

  return (
    <span className={styles.storeAvatar} aria-hidden='true'>
      {showImage
        ? <img src={String(src)} alt='' loading='lazy' decoding='async' onError={() => setFailed(true)} />
        : <span className={styles.storeAvatarInitials}>{initialsOf(name)}</span>}
    </span>
  )
}
