'use client'

import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { bindDigits, initialText } from './binding.js'

const useCommit = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function BlurDigits({ value, locale, format, duration, blur, travel, trend,
  children, dangerouslySetInnerHTML, ...attributes }) {
  const node = useRef(null)
  const binding = useRef(null)
  // Keep React's text child stable after hydration. The binding owns subsequent updates.
  const [fallback] = useState(() => initialText({ value, locale, format }))
  useCommit(() => {
    const instance = bindDigits(node.current)
    binding.current = instance
    return instance.destroy
  }, [])
  useCommit(() => {
    binding.current.update({ value, locale, format, duration, blur, travel, trend })
  }, [value, locale, format, duration, blur, travel, trend])
  return createElement('span', { ...attributes, ref: node }, fallback)
}

export default BlurDigits
