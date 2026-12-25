import { blurDigits } from './blur-digits.js'

export function initialText({ value, locale = 'en-US', format }) {
  return new Intl.NumberFormat(locale, format).format(value)
}

// Keep the wheels alive when a framework passes a fresh options object.
export function bindDigits(node) {
  let setter, key, last
  return {
    update(input) {
      const { value, locale = 'en-US', format = {}, duration, blur, travel, trend } =
        typeof input === 'number' ? { value: input } : input
      const next = JSON.stringify([locale, Object.entries(format).sort(([a], [b]) => a.localeCompare(b))])
      if (key !== next) {
        setter = blurDigits(node, { locale, format })
        key = next
        last = undefined
      }
      if (!Object.is(last, value)) {
        setter(value, { duration, blur, travel, trend })
        last = value
      }
    },
    destroy() {
      // The animation loop exits when its visual node is detached.
      node.replaceChildren()
    }
  }
}
