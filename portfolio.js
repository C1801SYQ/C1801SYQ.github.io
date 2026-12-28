const root = document.documentElement
root.classList.replace('no-js', 'js')
const theme = document.querySelector('#theme')
const motionToggle = document.querySelector('#motion-toggle')
const menuToggle = document.querySelector('#menu-toggle')
const chapterNav = document.querySelector('#chapter-nav')
const dark = matchMedia('(prefers-color-scheme: dark)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

function saved(key) {
  try { return localStorage.getItem(key) } catch { return null }
}
function remember(key, value) {
  try { localStorage.setItem(key, value) } catch { /* The page still works without storage. */ }
}
let preference = saved('portfolio-theme')
if (preference !== 'dark' && preference !== 'light') preference = 'dark'
function showTheme() {
  const name = preference || (dark.matches ? 'dark' : 'light')
  root.dataset.theme = name
  theme?.setAttribute('aria-pressed', String(name === 'dark'))
}
theme?.addEventListener('click', () => {
  preference = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark'
  showTheme()
  remember('portfolio-theme', preference)
})
dark.addEventListener('change', showTheme)
showTheme()

let still = saved('portfolio-static') === 'true'
autoMotion()
function autoMotion() {
  motionToggle?.setAttribute('aria-pressed', String(still))
  motionToggle && (motionToggle.hidden = reduced.matches)
  root.classList.toggle('moving', !still && !reduced.matches)
}
motionToggle?.addEventListener('click', () => {
  still = !still
  autoMotion()
  remember('portfolio-static', String(still))
})
reduced.addEventListener('change', autoMotion)

let menuReturnFocus = null
function closeMenu(restoreFocus = false) {
  if (!chapterNav || !menuToggle) return
  const wasOpen = chapterNav.classList.contains('is-open')
  chapterNav.classList.remove('is-open')
  menuToggle.setAttribute('aria-expanded', 'false')
  menuToggle.setAttribute('aria-label', document.documentElement.lang === 'zh-Hans' ? '打开菜单' : 'Open menu')
  if (restoreFocus && wasOpen && menuReturnFocus && typeof menuReturnFocus.focus === 'function') menuReturnFocus.focus()
}
menuToggle?.addEventListener('click', () => {
  const open = !chapterNav.classList.contains('is-open')
  if (open) {
    menuReturnFocus = menuToggle
    chapterNav.classList.add('is-open')
    menuToggle.setAttribute('aria-expanded', 'true')
    menuToggle.setAttribute('aria-label', document.documentElement.lang === 'zh-Hans' ? '关闭菜单' : 'Close menu')
    chapterNav.querySelector('a')?.focus()
  } else {
    closeMenu(true)
  }
})
chapterNav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu(true)))
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(true) })

const chapters = Array.from(document.querySelectorAll('.chapter-nav a'))
const chapterSections = chapters.map(link => document.querySelector(link.hash)).filter(Boolean)
let activeChapter
function markChapter(id) {
  const next = id || '#about'
  if (activeChapter === next) return
  activeChapter = next
  chapters.forEach(link => {
    if (link.hash === next) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
    if (visible) markChapter(`#${visible.target.id}`)
  }, { rootMargin: '-35% 0px -55% 0px', threshold: [0, .2, .6] })
  chapterSections.forEach(section => observer.observe(section))
} else {
  const update = () => {
    const current = chapterSections.reduce((best, section) => section.getBoundingClientRect().top <= window.innerHeight * .45 ? section : best, chapterSections[0])
    markChapter(current ? `#${current.id}` : '#about')
  }
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  update()
}
markChapter(chapters.some(link => link.hash === location.hash) ? location.hash : '#about')

const viewer = document.querySelector('dialog')
const original = viewer?.querySelector('#original')
const stage = viewer?.querySelector('.stage')
const caption = viewer?.querySelector('#caption')
function plainClick(event) { return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey }
function switchImage(image, src) {
  if (!image || image.src === src) return
  image.parentElement?.querySelector('.previous')?.remove()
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

for (const video of document.querySelectorAll('video')) {
  video.addEventListener('error', () => {
    const fallback = video.closest('.video-frame, .hero-media')?.querySelector('.video-error')
    if (fallback) fallback.hidden = false
  })
}

for (const figure of document.querySelectorAll('.project figure')) {
  const image = figure.querySelector('img')
  const links = figure.querySelectorAll('.enlarge, .zoom')
  const picker = figure.querySelector('.choices')
  const choices = Array.from(figure.querySelectorAll('.choices a'))
  const status = figure.querySelector('[role="status"]')
  function select(choice) {
    choices.forEach(other => other.removeAttribute('aria-current'))
    choice.setAttribute('aria-current', 'true')
    switchImage(image, choice.href)
    image.alt = choice.dataset.alt
    links.forEach(link => { link.href = choice.href })
    if (status) status.textContent = image.alt
    if (viewer?.open) {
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
    const next = choices[(current + (event.key === 'ArrowLeft' ? -1 : 1) + choices.length) % choices.length]
    next.focus({ preventScroll: true })
    select(next)
  }
  choices.forEach(choice => choice.addEventListener('click', event => {
    if (!plainClick(event)) return
    event.preventDefault()
    select(choice)
  }))
  if (picker) figure.addEventListener('keydown', step)
  links.forEach(link => link.addEventListener('click', event => {
    if (!plainClick(event) || !viewer?.showModal) return
    event.preventDefault()
    const preview = new Image()
    preview.alt = image.alt
    preview.src = image.src
    stage.replaceChildren(preview)
    original.href = image.src
    caption.textContent = image.alt
    if (picker) {
      stage.after(picker)
      viewer.addEventListener('keydown', step)
      viewer.addEventListener('close', () => {
        viewer.removeEventListener('keydown', step)
        status?.before(picker)
      }, { once: true })
    }
    viewer.showModal()
  }))
}
viewer?.addEventListener('click', event => { if (event.target === viewer) viewer.close() })
