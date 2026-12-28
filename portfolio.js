const root = document.documentElement
const theme = document.querySelector('#theme')
const motion = document.querySelector('#motion')
const dark = matchMedia('(prefers-color-scheme: dark)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

function saved(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function remember(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // The current page still works when storage is disabled.
  }
}

function showTheme() {
  const name = preference || (dark.matches ? 'dark' : 'light')
  root.dataset.theme = name
  theme.setAttribute('aria-pressed', String(name === 'dark'))
}

let preference = saved('portfolio-theme')
if (preference !== 'dark' && preference !== 'light') preference = null
theme.addEventListener('click', () => {
  preference = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark'
  showTheme()
  remember('portfolio-theme', preference)
})
dark.addEventListener('change', showTheme)
showTheme()
theme.hidden = false

let still = saved('portfolio-static') === 'true'
function showMotion() {
  motion.hidden = reduced.matches
  motion.setAttribute('aria-pressed', String(still))
  root.classList.toggle('moving', !still && !reduced.matches)
}
motion.addEventListener('click', () => {
  still = !still
  showMotion()
  remember('portfolio-static', String(still))
})
reduced.addEventListener('change', showMotion)
showMotion()

const chapters = document.querySelectorAll('nav a')
const projects = document.querySelector('#work')
let activeChapter
function markChapter() {
  const halfway = projects.getBoundingClientRect().top <= window.innerHeight / 2
  const next = halfway ? '#work' : '#about'
  if (activeChapter === next) return
  activeChapter = next
  for (const link of chapters) {
    if (link.hash === next) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', markChapter, { passive: true })
window.addEventListener('resize', markChapter)
markChapter()

const viewer = document.querySelector('dialog')
const original = viewer.querySelector('#original')
const stage = viewer.querySelector('.stage')
const caption = viewer.querySelector('#caption')

// Keep ordinary links for new tabs and browsers without a modal viewer.
function plainClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

// Fade the previous capture only once the new one has loaded.
function switchImage(image, src) {
  if (image.src === src) return
  image.parentElement.querySelector('.previous')?.remove()
  const previous = image.cloneNode()
  previous.className = 'previous'
  previous.alt = ''
  previous.loading = 'eager'
  image.onload = () => {
    if (!root.classList.contains('moving') || !image.isConnected) return
    image.after(previous)
    const fade = previous.animate({ opacity: [1, 0] }, { duration: 280, easing: 'ease-out' })
    fade.onfinish = () => previous.remove()
  }
  image.src = src
}

for (const figure of document.querySelectorAll('.project figure')) {
  const image = figure.querySelector('img')
  const links = figure.querySelectorAll('.enlarge, .zoom')
  const picker = figure.querySelector('.choices')
  const choices = Array.from(figure.querySelectorAll('.choices a'))
  const status = figure.querySelector('[role="status"]')

  function select(choice) {
    for (const other of choices) other.removeAttribute('aria-current')
    choice.setAttribute('aria-current', 'true')
    switchImage(image, choice.href)
    image.alt = choice.dataset.alt
    for (const link of links) link.href = choice.href
    status.textContent = image.alt
    if (viewer.open) {
      switchImage(stage.firstElementChild, choice.href)
      original.href = choice.href
      caption.textContent = image.alt
    }
  }

  function step(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const current = choices.findIndex(link => link.hasAttribute('aria-current'))
    const direction = event.key === 'ArrowLeft' ? -1 : 1
    const next = choices[(current + direction + choices.length) % choices.length]
    next.focus({ preventScroll: true })
    select(next)
  }

  for (const choice of choices) {
    choice.addEventListener('click', event => {
      if (!plainClick(event)) return
      event.preventDefault()
      select(choice)
    })
  }
  if (picker) figure.addEventListener('keydown', step)

  for (const link of links) {
    link.addEventListener('click', event => {
      if (!plainClick(event) || !viewer.showModal) return
      event.preventDefault()
      const preview = new Image()
      preview.alt = ''
      preview.src = image.src
      stage.replaceChildren(preview)
      original.href = image.src
      caption.textContent = image.alt
      // Reuse the same controls so the selected view survives closing the dialog.
      if (picker) {
        stage.after(picker)
        viewer.addEventListener('keydown', step)
        viewer.addEventListener('close', () => {
          viewer.removeEventListener('keydown', step)
          status.before(picker)
        }, { once: true })
      }
      viewer.showModal()
    })
  }
}

viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close()
})
