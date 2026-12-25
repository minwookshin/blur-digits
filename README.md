# Blur Digits

Rolling numbers with directional motion blur for JavaScript, React, Vue and Svelte. The faster the digits roll, the more they blur. Change the value mid-roll and they pick up from there.

[Try the demo](https://www.minwookshin.com/work/blur-digits) · [Examples](https://www.minwookshin.com/work/blur-digits#examples) · [Options](https://www.minwookshin.com/work/blur-digits#options) · [npm](https://www.npmjs.com/package/@minwookshin/blur-digits)

[![Animated prices and counters rolling up and down](https://raw.githubusercontent.com/minwookshin/blur-digits/main/media/preview.gif)](https://www.minwookshin.com/work/blur-digits)

## Install

```sh
npm install @minwookshin/blur-digits
```

TypeScript declarations included. The JavaScript core has no runtime dependencies. Import only the entry point you need.

### React

```jsx
'use client'
import { useState } from 'react'
import { BlurDigits } from '@minwookshin/blur-digits/react'

export default function Likes() {
  const [liked, setLiked] = useState(false)
  return (
    <button aria-pressed={liked} onClick={() => setLiked(!liked)}>
      ♥ <BlurDigits value={liked ? 1000 : 999} />
    </button>
  )
}
```

### JavaScript

```js
import { blurDigits } from '@minwookshin/blur-digits'

const price = document.createElement('span')
document.body.append(price)
const update = blurDigits(price, {
  format: { style: 'currency', currency: 'USD' }
})
update(184.99)
setTimeout(() => update(185.02), 1000)
```

### Vue 3

```vue
<script setup>
import { ref } from 'vue'
import { BlurDigits } from '@minwookshin/blur-digits/vue'
const count = ref(999)
</script>

<template>
  <button @click="count++"><BlurDigits :value="count" /></button>
</template>
```

### Svelte

```svelte
<script>
  import { blurDigits } from '@minwookshin/blur-digits/svelte'
  let count = $state(999)
</script>

<button onclick={() => count++}>
  <span use:blurDigits={count}></span>
</button>
```

The Svelte action also accepts an options object, e.g. `use:blurDigits={{ value: count, duration: 500 }}`.

[Motion, formatting and limitations](https://www.minwookshin.com/work/blur-digits#usage) · [MIT license](LICENSE)
