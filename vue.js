import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { bindDigits, initialText } from './binding.js'

export const BlurDigits = defineComponent({
  name: 'BlurDigits',
  props: {
    value: { type: Number, required: true },
    locale: [String, Array],
    format: Object,
    duration: Number,
    blur: Number,
    travel: Number,
    trend: Number
  },
  setup(props) {
    const node = ref(null)
    const fallback = initialText(props)
    let binding
    onMounted(() => {
      binding = bindDigits(node.value)
      binding.update(props)
    })
    watch(props, () => binding?.update(props), { deep: true, flush: "post" })
    onBeforeUnmount(() => binding?.destroy())
    return () => h('span', { ref: node }, fallback)
  }
})

export default BlurDigits
