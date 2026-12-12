/** Frequent emojis by category (no dependency: the OS picker covers the rest). */
export const EMOJI_CATEGORIES: ReadonlyArray<{ id: string, label: string, emojis: readonly string[] }> = [
  { id: 'smileys', label: 'Caras', emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😋', '😎', '🤩', '🥳', '🤗', '🤔', '😮', '😢', '😭', '😡', '🙏'] },
  { id: 'gestures', label: 'Gestos', emojis: ['👋', '👍', '👎', '👌', '✌️', '🤞', '👏', '🙌', '💪', '🤝', '👉', '👇', '☝️', '✋', '🫶', '👀'] },
  { id: 'hearts', label: 'Corazones', emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💖', '💕', '💯', '✨', '⭐', '🌟', '🔥', '🎉'] },
  { id: 'food', label: 'Comida', emojis: ['🍕', '🍔', '🌭', '🍟', '🌮', '🌯', '🥗', '🍣', '🍜', '🍝', '🍗', '🥩', '🍰', '🎂', '🍩', '🍦', '☕', '🥤', '🍺', '🍷'] },
  { id: 'commerce', label: 'Comercio', emojis: ['🛒', '🛍️', '🏷️', '💰', '💵', '💳', '🧾', '📦', '🚚', '🛵', '🏪', '⏰', '📅', '📍', '📞', '📲', '✅', '❌', '⚠️', '🎁'] }
]
