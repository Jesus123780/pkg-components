import type { CSSProperties } from 'react'

/** Estilos en línea que definen variables CSS (`--nombre`) leídas por un CSS Module. */
export type CSSVariables = CSSProperties & Record<`--${string}`, string | number | undefined>
