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

/** Optional link shown after a description (e.g. where a read-only value is edited). */
export interface SettingsLink {
  href: string
  label: string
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
  /** Select: empty option shown while the value is null/''. */
  placeholder?: string
  maxLength?: number
  descriptionLink?: SettingsLink
  /** Disables the field based on the current values (e.g. dependent settings). */
  disabledWhen?: (values: SettingsValues) => boolean
  /** Hides the field based on the current values. */
  hiddenWhen?: (values: SettingsValues) => boolean
}

export interface SettingsSectionSchema {
  id: string
  title: string
  description?: string
  descriptionLink?: SettingsLink
  icon?: string
  fields: SettingsFieldSchema[]
}
