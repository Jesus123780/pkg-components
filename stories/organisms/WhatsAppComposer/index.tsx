import React, { useEffect, useId, useMemo, useRef, useState } from 'react'

import { Icon } from '../../atoms/Icon'
import { EMOJI_CATEGORIES } from './emojis'
import styles from './styles.module.css'
import {
  applyWhatsAppFormat,
  insertAtSelection,
  parseWhatsAppInline,
  type PreviewNode,
  type TextSelection,
  type WhatsAppFormat
} from './whatsappFormat'

export * from './whatsappFormat'
export { EMOJI_CATEGORIES } from './emojis'

export interface WhatsAppComposerProps {
  id: string
  label?: string
  value: string
  onChange: (value: string) => void
  /** Characters allowed for the current content (WhatsApp captions allow fewer than text). */
  maxLength: number
  placeholder?: string
  required?: boolean
  disabled?: boolean
  /** Attached image; pass `onImageChange` to enable attachments. */
  image?: File | null
  onImageChange?: (file: File | null) => void
  /** Returns the problem with a chosen file, or null if it can be attached. */
  validateImage?: (file: File) => string | null
  accept?: string
  /** Short rule shown under the attachment button (e.g. "JPG, PNG o WebP · máx. 5 MB"). */
  imageHint?: string
  rows?: number
}

const FORMAT_BUTTONS: ReadonlyArray<{ format: WhatsAppFormat, label: string, glyph: string, hint: string }> = [
  { format: 'bold', label: 'Negrita', glyph: 'B', hint: '*texto*' },
  { format: 'italic', label: 'Cursiva', glyph: 'I', hint: '_texto_' },
  { format: 'strike', label: 'Tachado', glyph: 'S', hint: '~texto~' },
  { format: 'monospace', label: 'Monoespaciado', glyph: '{ }', hint: '```texto```' },
  { format: 'code', label: 'Código en línea', glyph: '</>', hint: '`texto`' },
  { format: 'bulleted', label: 'Lista con viñetas', glyph: '•', hint: '- texto' },
  { format: 'numbered', label: 'Lista numerada', glyph: '1.', hint: '1. texto' },
  { format: 'quote', label: 'Cita', glyph: '❝', hint: '> texto' }
]

const renderNodes = (nodes: PreviewNode[], keyPrefix: string): React.ReactNode[] =>
  nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`
    if (node.type === 'text') return <React.Fragment key={key}>{node.text}</React.Fragment>
    const children = renderNodes(node.children, key)
    if (node.type === 'bold') return <strong key={key}>{children}</strong>
    if (node.type === 'italic') return <em key={key}>{children}</em>
    if (node.type === 'strike') return <s key={key}>{children}</s>
    return <code key={key} className={styles.previewCode}>{children}</code>
  })

/** How WhatsApp shows the text: formats, lists and quotes. Never renders HTML from the text. */
export const WhatsAppTextPreview = ({ text }: { text: string }) => (
  <div className={styles.previewBubble} data-testid='whatsapp-preview'>
    {text.split('\n').map((line, index) => {
      const quote = /^> /.test(line)
      const content = renderNodes(parseWhatsAppInline(quote ? line.slice(2) : line), `l${index}`)
      return quote
        ? <blockquote key={index} className={styles.previewQuote}>{content}</blockquote>
        : <div key={index} className={styles.previewLine}>{line ? content : ' '}</div>
    })}
  </div>
)

/**
 * Message editor with WhatsApp formats, emojis, an optional image and a
 * preview. The text is plain WhatsApp markup: what is typed is what is sent.
 */
export const WhatsAppComposer = ({
  id,
  label = 'Mensaje',
  value,
  onChange,
  maxLength,
  placeholder,
  required = false,
  disabled = false,
  image = null,
  onImageChange,
  validateImage,
  accept = 'image/jpeg,image/png,image/webp',
  imageHint,
  rows = 6
}: WhatsAppComposerProps) => {
  const baseId = useId()
  const textarea = useRef<HTMLTextAreaElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const emojiButton = useRef<HTMLButtonElement>(null)
  const emojiPanel = useRef<HTMLDivElement>(null)
  const pendingSelection = useRef<{ start: number, end: number } | null>(null)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [category, setCategory] = useState(EMOJI_CATEGORIES[0]?.id ?? '')
  const [showPreview, setShowPreview] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const counterId = `${baseId}-counter`
  const imageErrorId = `${baseId}-image-error`
  const overLimit = value.length > maxLength

  const imageUrl = useMemo(() => (image && typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(image) : null), [image])
  useEffect(() => () => { if (imageUrl) URL.revokeObjectURL(imageUrl) }, [imageUrl])

  // Restores the caret after a controlled update (format or emoji).
  useEffect(() => {
    const selection = pendingSelection.current
    const element = textarea.current
    if (!selection || !element) return
    pendingSelection.current = null
    element.focus()
    element.setSelectionRange(selection.start, selection.end)
  }, [value])

  useEffect(() => {
    if (!emojiOpen) return
    const close = (event: MouseEvent): void => {
      const target = event.target as Node
      if (!emojiPanel.current?.contains(target) && !emojiButton.current?.contains(target)) setEmojiOpen(false)
    }
    const escape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') { setEmojiOpen(false); emojiButton.current?.focus() }
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [emojiOpen])

  const currentSelection = (): TextSelection => {
    const element = textarea.current
    return { value, start: element?.selectionStart ?? value.length, end: element?.selectionEnd ?? value.length }
  }

  const commit = (next: TextSelection): void => {
    pendingSelection.current = { start: next.start, end: next.end }
    onChange(next.value)
  }

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0] ?? null
    // Allows choosing the same file again after removing it.
    event.target.value = ''
    if (!file || !onImageChange) return
    const problem = validateImage?.(file) ?? null
    setImageError(problem)
    if (!problem) onImageChange(file)
  }

  const removeImage = (): void => {
    setImageError(null)
    onImageChange?.(null)
    fileInput.current?.focus()
  }

  const describedBy = [counterId, imageError ? imageErrorId : null].filter(Boolean).join(' ')
  const activeEmojis = EMOJI_CATEGORIES.find(entry => entry.id === category)?.emojis ?? []

  return (
    <div className={styles.composer}>
      <div className={styles.labelRow}>
        <label htmlFor={id} className={styles.label}>
          {label}{required && <span className={styles.required} aria-hidden='true'>*</span>}
        </label>
        <span id={counterId} className={overLimit ? styles.counterOver : styles.counter} aria-live='polite'>
          {value.length}/{maxLength}{overLimit ? ' · supera el máximo' : ''}
        </span>
      </div>

      <div className={styles.toolbar} role='toolbar' aria-label='Formato del mensaje' aria-controls={id}>
        {FORMAT_BUTTONS.map(button => (
          <button
            key={button.format}
            type='button'
            className={`${styles.toolButton} ${styles[`glyph_${button.format}`] ?? ''}`}
            aria-label={`${button.label} (${button.hint})`}
            title={`${button.label}: ${button.hint}`}
            disabled={disabled}
            // Keeps the textarea selection when clicking.
            onMouseDown={event => { event.preventDefault() }}
            onClick={() => { commit(applyWhatsAppFormat(currentSelection(), button.format)) }}
          >
            <span aria-hidden='true'>{button.glyph}</span>
          </button>
        ))}
        <span className={styles.separator} aria-hidden='true' />
        <button
          ref={emojiButton}
          type='button'
          className={styles.toolButton}
          aria-label='Insertar emoji'
          aria-expanded={emojiOpen}
          aria-haspopup='dialog'
          title='Insertar emoji'
          disabled={disabled}
          onMouseDown={event => { event.preventDefault() }}
          onClick={() => { setEmojiOpen(open => !open) }}
        >
          <span aria-hidden='true'>😊</span>
        </button>
        {onImageChange && (
          <button
            type='button'
            className={styles.toolButton}
            aria-label={image ? 'Cambiar imagen' : 'Adjuntar imagen'}
            title={image ? 'Cambiar imagen' : 'Adjuntar imagen'}
            disabled={disabled}
            onClick={() => { fileInput.current?.click() }}
          >
            <svg aria-hidden='true' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
              <rect x='3' y='3' width='18' height='18' rx='2' /><circle cx='8.5' cy='8.5' r='1.5' /><path d='m21 15-5-5L5 21' />
            </svg>
          </button>
        )}
        <button
          type='button'
          className={`${styles.toolButton} ${styles.previewToggle}`}
          aria-pressed={showPreview}
          disabled={!value && !image}
          onClick={() => { setShowPreview(shown => !shown) }}
        >
          Vista previa
        </button>
      </div>

      {emojiOpen && (
        <div ref={emojiPanel} className={styles.emojiPanel} role='dialog' aria-label='Emojis'>
          <div className={styles.emojiTabs} role='tablist' aria-label='Categorías de emojis'>
            {EMOJI_CATEGORIES.map(entry => (
              <button
                key={entry.id}
                type='button'
                role='tab'
                aria-selected={entry.id === category}
                className={entry.id === category ? styles.emojiTabActive : styles.emojiTab}
                onMouseDown={event => { event.preventDefault() }}
                onClick={() => { setCategory(entry.id) }}
              >
                {entry.label}
              </button>
            ))}
          </div>
          <div className={styles.emojiGrid} role='tabpanel'>
            {activeEmojis.map(emoji => (
              <button
                key={emoji}
                type='button'
                className={styles.emojiButton}
                aria-label={`Insertar ${emoji}`}
                onMouseDown={event => { event.preventDefault() }}
                onClick={() => { commit(insertAtSelection(currentSelection(), emoji)) }}
              >
                {emoji}
              </button>
            ))}
          </div>
          <p className={styles.emojiHint}>Más emojis: Ctrl+Cmd+Espacio (Mac) o Win+. (Windows).</p>
        </div>
      )}

      <textarea
        ref={textarea}
        id={id}
        name={id}
        className={overLimit ? `${styles.textarea} ${styles.textareaOver}` : styles.textarea}
        value={value}
        rows={rows}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-invalid={overLimit || undefined}
        aria-describedby={describedBy}
        onChange={event => { onChange(event.target.value) }}
      />

      {onImageChange && (
        <input
          ref={fileInput}
          type='file'
          accept={accept}
          className={styles.fileInput}
          tabIndex={-1}
          aria-hidden='true'
          data-testid={`${id}-file`}
          onChange={handleFile}
        />
      )}
      {onImageChange && imageHint && !image && <p className={styles.hint}>{imageHint}</p>}
      {imageError && <p id={imageErrorId} className={styles.imageError} role='alert'>{imageError}</p>}

      {image && (
        <div className={styles.attachment}>
          {imageUrl && <img src={imageUrl} alt={`Imagen adjunta: ${image.name}`} className={styles.thumbnail} />}
          <div className={styles.attachmentInfo}>
            <span className={styles.attachmentName}>{image.name}</span>
            <span className={styles.hint}>{(image.size / 1024 / 1024).toFixed(2)} MB · el texto se envía como pie de foto</span>
          </div>
          <button type='button' className={styles.removeButton} aria-label='Quitar imagen' onClick={removeImage} disabled={disabled}>
            <Icon icon='IconClose' size={14} />
          </button>
        </div>
      )}

      {showPreview && (value || image) && (
        <div className={styles.preview}>
          <span className={styles.previewTitle}>Así se verá en WhatsApp</span>
          {imageUrl && <img src={imageUrl} alt='' className={styles.previewImage} />}
          {value && <WhatsAppTextPreview text={value} />}
        </div>
      )}
    </div>
  )
}
