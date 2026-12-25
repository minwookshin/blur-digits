import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

const dom = new JSDOM('<main></main>', { pretendToBeVisual: true })
for (const key of ['window', 'document', 'SVGElement', 'Element', 'HTMLElement', 'Node', 'requestAnimationFrame']) {
  globalThis[key] = dom.window[key]
}
globalThis.matchMedia = () => ({ matches: false })
globalThis.IS_REACT_ACT_ENVIRONMENT = true
const root = document.querySelector('main')
const usd = value => ({ value, format: { style: 'currency', currency: 'USD' } })
const read = () => root.firstChild.firstChild.textContent

test('React hydrates formatted text and keeps wheels through rerenders', async () => {
  const { createElement: h, act, StrictMode } = await import('react')
  const { renderToString } = await import('react-dom/server')
  const { hydrateRoot } = await import('react-dom/client')
  const { BlurDigits } = await import('@minwookshin/blur-digits/react')
  const view = value => h(StrictMode, null, h(BlurDigits, { ...usd(value), className: 'price' }))
  root.innerHTML = renderToString(view(1234))
  assert.equal(root.textContent, '$1,234.00')
  let app
  await act(() => { app = hydrateRoot(root, view(1234)) })
  const wheel = root.querySelector('.price').children[1]
  await act(() => app.render(view(1237)))
  assert.equal(read(), '$1,237.00')
  assert.ok(wheel && wheel === root.firstChild.children[1])
  await act(() => app.unmount())
  assert.equal(root.childElementCount, 0)
})

test('Vue renders on the server and updates value and locale', async () => {
  const { createSSRApp, ref, h, nextTick } = await import('vue')
  const { renderToString } = await import('vue/server-renderer')
  const { BlurDigits } = await import('@minwookshin/blur-digits/vue')
  const price = ref(3), locale = ref('en-US')
  const app = createSSRApp({ render: () => h(BlurDigits, { ...usd(price.value), locale: locale.value }) })
  root.innerHTML = await renderToString(app)
  assert.equal(root.textContent, '$3.00')
  app.mount(root)
  const visual = root.firstChild.children[1]
  price.value = 7
  await nextTick()
  assert.equal(read(), '$7.00')
  assert.equal(root.firstChild.children[1], visual)
  locale.value = 'de-DE'
  await nextTick()
  assert.equal(read(), new Intl.NumberFormat('de-DE', usd(7).format).format(7))
  app.unmount()
})

test('Svelte action supports plain numbers, formatting and teardown', async () => {
  const { compile } = await import('svelte/compiler')
  compile('<script>import { blurDigits } from "@minwookshin/blur-digits/svelte"; let n = $state(3)</script><span use:blurDigits={n}></span>', {})
  const { blurDigits } = await import('@minwookshin/blur-digits/svelte')
  const node = document.createElement('span')
  root.append(node)
  const action = blurDigits(node, 3)
  action.update(7)
  assert.equal(read(), '7')
  action.update(usd(8))
  assert.equal(read(), '$8.00')
  action.destroy()
  assert.equal(node.childElementCount, 0)
})
