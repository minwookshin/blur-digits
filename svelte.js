import { bindDigits } from './binding.js'

export function blurDigits(node, input) {
  const binding = bindDigits(node)
  binding.update(input)
  return binding
}
