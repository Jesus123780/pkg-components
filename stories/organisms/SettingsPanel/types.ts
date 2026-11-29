export type SettingsFieldType =
  | 'toggle'
  | 'select'
  | 'segmented'
  | 'number'
  | 'text'
  | 'textarea'
  | 'color'
  | 'time'

export type SettingsValue = string | number | boolean | null

export type SettingsValues = Record<string, SettingsValue | undefined>

export type SettingsFieldStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface SettingsOption {
  label: string
  value: string
}

export interface SettingsFieldSchema {
  key: string
  label: string
  type: SettingsFieldType
  description?: string
  options?: SettingsOption[]
  min?: number
  max?: number
  step?: number
  suffix?: string
  placeholder?: string
  maxLength?: number
  /** Disables the field based on the current values (e.g. dependent settings). */
  disabledWhen?: (values: SettingsValues) => boolean
  /** Hides the field based on the current values. */
  hiddenWhen?: (values: SettingsValues) => boolean
}

export interface SettingsSectionSchema {
  id: string
  title: string
  description?: string
  icon?: string
  fields: SettingsFieldSchema[]
}
