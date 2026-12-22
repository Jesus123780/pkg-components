import React from 'react'

/** Stroke icons of a device kind; they take the color of the text (`currentColor`). */
const svg = (children: React.ReactNode): React.ReactElement => (
  <svg
    aria-hidden='true'
    fill='none'
    height='24'
    stroke='currentColor'
    strokeLinecap='round'
    strokeLinejoin='round'
    strokeWidth='1.5'
    viewBox='0 0 24 24'
    width='24'
  >
    {children}
  </svg>
)

export const deviceKindIcons = {
  Desktop: svg(<>
    <rect height='12' rx='2' width='18' x='3' y='4' />
    <path d='M2 20h20' />
  </>),
  Mobile: svg(<>
    <rect height='20' rx='3' width='12' x='6' y='2' />
    <path d='M11 18h2' />
  </>),
  Tablet: svg(<>
    <rect height='20' rx='2.5' width='16' x='4' y='2' />
    <path d='M11 18h2' />
  </>),
  Browser: svg(<>
    <circle cx='12' cy='12' r='9' />
    <path d='M3 12h18M12 3c2.5 2.4 3.8 5.4 3.8 9s-1.3 6.6-3.8 9c-2.5-2.4-3.8-5.4-3.8-9S9.5 5.4 12 3Z' />
  </>),
  System: svg(<>
    <rect height='14' rx='2' width='14' x='5' y='5' />
    <path d='M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3' />
  </>),
  Network: svg(<>
    <path d='M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0' />
    <circle cx='12' cy='19.5' fill='currentColor' r='0.8' />
  </>),
  User: svg(<>
    <circle cx='12' cy='8' r='3.5' />
    <path d='M5 20a7 7 0 0 1 14 0' />
  </>),
  Clock: svg(<>
    <circle cx='12' cy='12' r='9' />
    <path d='M12 7v5l3 2' />
  </>),
  Calendar: svg(<>
    <rect height='16' rx='2' width='18' x='3' y='5' />
    <path d='M3 10h18M8 3v4M16 3v4' />
  </>),
  Location: svg(<>
    <path d='M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z' />
    <circle cx='12' cy='9.5' r='2.5' />
  </>),
  Bot: svg(<>
    <rect height='10' rx='2' width='14' x='5' y='9' />
    <path d='M12 5v4M9.5 14h.01M14.5 14h.01' />
  </>)
} as const

export type DeviceKind = 'Desktop' | 'Mobile' | 'Tablet'
