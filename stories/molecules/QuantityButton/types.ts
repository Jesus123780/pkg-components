export interface QuantityButtonProps {
  border?: string
  classNameQuantity?: string
  disabled?: boolean
  label?: string
  margin?: any
  padding?: any
  quantity: number
  showNegativeButton?: boolean
  showPositiveButton?: boolean
  validationOne?: boolean
  validationZero?: boolean
  width?: string
  handleDecrement?: () => void
  handleIncrement?: () => void
  /** Muestra un input para escribir la cantidad directamente. */
  editable?: boolean
  /** Valor mínimo aceptado al escribir (por defecto 0). */
  min?: number
  /** Valor máximo aceptado al escribir. */
  max?: number
  /** Recibe la cantidad escrita ya normalizada (entero dentro de min/max). */
  onChangeQuantity?: (quantity: number) => void
  /** Etiqueta accesible del input editable. */
  inputAriaLabel?: string
}
