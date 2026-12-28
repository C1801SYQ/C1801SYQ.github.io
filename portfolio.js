const theme = document.querySelector('#theme')
const systemTheme = matchMedia('(prefers-color-scheme: dark)')
const root = document.documentElement

function syncTheme() {
  const dark = root.style.colorScheme ? root.style.colorScheme === 'dark' : systemTheme.matches
  theme.setAttribute('aria-pressed', String(dark))
}

try {
  const saved = localStorage.getItem('portfolio-theme')
  if (saved === 'light' || saved === 'dark') root.style.colorScheme = saved
} catch {
  // System colors still work when browser storage is disabled.
}
syncTheme()
theme.hidden = false
systemTheme.addEventListener('change', syncTheme)
theme.addEventListener('click', () => {
  root.style.colorScheme = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark'
  syncTheme()
  try {
    localStorage.setItem('portfolio-theme', root.style.colorScheme)
  } catch {
    // Keep the choice for this page only.
  }
})

const arm = document.querySelector('.machine')
const joint = document.querySelector('#joint')
const explode = document.querySelector('#explode')
const initial = 35
let extension = initial
let drag

function pose(value) {
  extension = Math.round(Math.max(0, Math.min(100, value)))
  // Angles in the page plane. The wrist compensates to keep the jaws level.
  arm.style.setProperty('--shoulder', `${-35 + extension * .31}deg`)
  arm.style.setProperty('--arm', `${22 - extension * .2}deg`)
  joint.setAttribute('aria-valuenow', String(extension))
  joint.setAttribute('aria-valuetext', extension + '%')
}

function separate(active) {
  arm.classList.toggle('separated', active)
  explode.setAttribute('aria-pressed', String(active))
}

joint.setAttribute('role', 'slider')
joint.setAttribute('tabindex', '0')
pose(initial)
joint.addEventListener('keydown', event => {
  const values = {
    ArrowRight: extension + 5, ArrowUp: extension + 5,
    ArrowLeft: extension - 5, ArrowDown: extension - 5,
    Home: 0, End: 100
  }
  if (!Object.hasOwn(values, event.key)) return
  event.preventDefault()
  pose(values[event.key])
})

joint.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || drag) return
  joint.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, x: event.clientX, value: extension }
  arm.classList.add('dragging')
})
joint.addEventListener('pointermove', event => {
  if (event.pointerId !== drag?.id) return
  // The wrist travels about 160 units across the 684-unit drawing.
  const travel = arm.getBoundingClientRect().width * 160 / 684
  pose(drag.value + 100 * (event.clientX - drag.x) / travel)
})
joint.addEventListener('lostpointercapture', event => {
  if (event.pointerId !== drag?.id) return
  drag = null
  arm.classList.remove('dragging')
})

explode.addEventListener('click', () => separate(!arm.classList.contains('separated')))
document.querySelector('#reset').addEventListener('click', () => {
  pose(initial)
  separate(false)
})
document.querySelector('.static').hidden = true
document.querySelector('.controls').hidden = false
document.querySelector('#tip').hidden = false
