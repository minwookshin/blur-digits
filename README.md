# Blur Digits

A small JavaScript component for rolling numbers with directional motion blur. No runtime dependencies.

![A price rolls through intermediate digits, accelerates on hold and coasts on release](https://raw.githubusercontent.com/minwookshin/blur-digits/v0.1.0/media/preview.gif)

## Install

```sh
npm install github:minwookshin/blur-digits#v0.1.0
```

This installs the tagged source from GitHub. For a plain HTML page, download [blur-digits.js](https://raw.githubusercontent.com/minwookshin/blur-digits/v0.1.0/blur-digits.js) and import it from `./blur-digits.js` in a module script.

To try the [interactive demo](./demo.html), run `python3 -m http.server 8000` in a local clone and open `http://localhost:8000/demo.html`.

## Show a price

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

The first call sets the value immediately. When the price rises three cents, both nines roll up through zero. New updates can interrupt an animation without waiting for it to finish.

## Hold to spin

Add this after the price example. A tap increases the price by a cent. Hold to accelerate and release to coast.

```js
const button = document.createElement('button')
button.textContent = 'Increase'
button.style.touchAction = 'none'
document.body.append(button)

let release
button.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return
  button.setPointerCapture(event.pointerId)
  release = update.hold(1, { step: 0.01 })
}
button.onlostpointercapture = () => release?.()
button.onclick = event => {
  if (event.detail === 0) update.hold(1, { step: 0.01 })()
}
```

Use `-1` for descending motion. For holds, use nonnegative numbers with fixed precision. Set `step` to the last displayed place, such as `1` for counts or `0.0001` for percentages with two decimals. Optional `min`, `max` and `onChange(value)` bound the range and report changes.

## Options

Pass `locale` and `format` to the component for `Intl.NumberFormat`. Set motion defaults when mounting or override them per update.

| Option | Default | Effect |
| --- | --- | --- |
| `duration` | 780 | Roll time in milliseconds. Zero skips motion. |
| `blur` | 26 | Directional blur in pixels. Zero keeps digits sharp. |
| `travel` | 0.88 | Vertical travel in em. |
| `trend` | 0 | Follow the value, or force up (1) or down (-1). |
| `sweep` | false | Use a softer stop for an individual update. |

## Limits

Use finite numbers and mount in the browser on an empty element. Each changed place travels at most nine steps per update. Separators and removed digits change immediately. The display inherits your font and requests tabular figures. Reduced motion skips animation. Screen readers get the formatted value without the spinning digits.

Run `npm test` with Node.js 22 to check direction, rapid updates, hold, release and blur timing.

Inspired by [Max Barvian’s NumberFlow](https://number-flow.barvian.me/).

[MIT](LICENSE) © Minwook Shin
