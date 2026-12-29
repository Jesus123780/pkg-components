import { createContext } from 'react'

/** Height (px) an expanded card gives to its charts; null when they keep their usual height. */
export const TrendRoomContext = createContext<number | null>(null)
