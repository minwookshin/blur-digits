import type { HTMLAttributes, ReactElement } from 'react'
import type { Options } from './blur-digits.js'

export type BlurDigitsProps = Options & { value: number } &
  Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'dangerouslySetInnerHTML'>
export declare function BlurDigits(props: BlurDigitsProps): ReactElement
export default BlurDigits
