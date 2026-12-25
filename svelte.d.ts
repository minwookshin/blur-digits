import type { Options } from './blur-digits.js'

export type BlurDigitsInput = number | (Options & { value: number })
export declare function blurDigits(node: HTMLElement, input: BlurDigitsInput): {
  update(input: BlurDigitsInput): void
  destroy(): void
}
