export interface AlertContentProps {
  err: {
    color?: string
    duration?: number
    message: string
  }
  closed: boolean
}

export interface ContainerToastProps {
  /** Contenido del aviso, color semántico y duración en milisegundos. */
  err?: AlertContentProps['err']
  error?: boolean
  closed?: string | true | undefined
  color?: string
  duration?: number
  message?: string
}
