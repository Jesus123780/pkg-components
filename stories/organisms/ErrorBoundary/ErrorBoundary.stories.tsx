import React from 'react'

import { AppErrorFallback, ErrorBoundary } from './index'

export default {
  title: 'organisms/ErrorBoundary',
  component: ErrorBoundary
}

const Broken = (): React.ReactElement => {
  throw new Error('Amount outside safe public numeric range')
}

export const CapturesRenderError = (): React.ReactElement => (
  <ErrorBoundary>
    <Broken />
  </ErrorBoundary>
)

export const Fallback = (): React.ReactElement => (
  <AppErrorFallback error={new Error('Detalle del error')} reset={() => {}} />
)
