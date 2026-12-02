/** The message-volume calculator on the public pricing section. */
export const MESSAGE_ESTIMATE = {
  min: 100,
  max: 5000,
  step: 100,
  initial: 500,
  /** Typed volumes may go past the slider. */
  inputMax: 100000,
} as const

/* First code point of the Arabic-Indic and the Urdu (Persian) digits. */
const DIGIT_ZEROES = [0x0660, 0x06f0]

function toWesternDigit(character: string): string {
  const code = character.charCodeAt(0)
  const zero = DIGIT_ZEROES.find((start) => code >= start && code <= start + 9)
  return zero === undefined ? character : String(code - zero)
}

/**
 * What a visitor typed, as Western digits only and capped at `inputMax`. An
 * Arabic or Urdu keyboard types its own digits, so those count too.
 */
export function sanitizeMessageCount(raw: string): string {
  const digits = Array.from(raw, toWesternDigit).join('').replace(/\D/g, '')
  if (!digits) return ''
  return String(Math.min(Number(digits), MESSAGE_ESTIMATE.inputMax))
}

export function clampToSlider(count: number): number {
  return Math.min(MESSAGE_ESTIMATE.max, Math.max(MESSAGE_ESTIMATE.min, count))
}
