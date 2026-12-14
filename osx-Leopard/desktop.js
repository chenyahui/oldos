const $ = (s, p = document) => p.querySelector(s),
  all = (s, p = document) => [...p.querySelectorAll(s)]
const main = $('main'),
  dock = $('#dock'),
  popup = $('#popup')
const apps = {},
  windows = new Map()
const names = {
  Preferences: 'System Preferences',
  Notes: 'Stickies',
  Address: 'Address Book',
  Disk: 'Macintosh HD',
  Home: 'leopard',
}
const label = (k) => names[k] || k
const escapeHTML = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const icon = (k, size = '') =>
  `<img draggable="false" src="assets/${k}.png" alt="" ${
    size ? 'width="' + size + '" height="' + size + '"' : ''
  }>`
const svg = (path, w = 18, h = 16) =>
  `<svg width="${w}" height="${h}" viewBox="0 0 20 18" fill="currentColor" aria-hidden="true">${path}</svg>`
const apple = svg(
  '<path d="M14 0Q14 4 10 4Q10 1 14 0M10 5.1C7 3.6 3.3 4.1 2.9 9c-.2 3.8 2.7 8.8 4.6 8.8 1.2 0 1.5-.7 2.9-.7s1.9.7 3 .7c1.4 0 3.1-2.5 3.9-4.5-3.7-1.5-4-5.6-.9-7.4-2.2-2.9-5.1-1.2-6.4-.8"/>',
  20,
  18
)
const magnify = svg(
  '<circle cx="8" cy="7" r="5.6" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M12 11l6 6" stroke="currentColor" stroke-width="3"/>'
)
let active = 'Finder',
  z = 1,
  mag = true,
  currentMenu = ''
function save(k, v) {
  try {
    localStorage.setItem('leo.' + k, JSON.stringify(v))
  } catch {
    notice('Unable to save changes in this browser.')
  }
}
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem('leo.' + k)) ?? f
  } catch {
    return f
  }
}
// Bend horizontal slices of the window towards its Dock icon. The real
// window stays mounted so edits, scroll positions and browser history survive.
function genie(w, restoring) {
  w.stopGenie?.()
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const target = $('#d' + w.dataset.app) || $('#dock i')
  const rect = w.getBoundingClientRect()
  const { width, height } = rect
  if (!target || !width || !height) return

  const layer = document.createElement('div')
  layer.className = 'genie'
  layer.inert = true
  layer.style.zIndex = w.style.zIndex
  const template = w.cloneNode(true)
  template.classList.remove('front')
  // Never reload an embedded site for each slice.
  all('iframe, audio, video', template).forEach(el => el.replaceWith(document.createElement('div')))
  all('[id]', template).forEach(el => el.removeAttribute('id'))
  Object.assign(template.style, { left: '0', width: width + 'px', height: height + 'px' })
  const originals = all('*', w)
  const scrolled = originals.filter(el => el.scrollTop || el.scrollLeft)
  const count = Math.min(32, Math.ceil(height / 16))
  const step = height / count
  const strips = Array.from({ length: count }, (_, i) => {
    const strip = document.createElement('div')
    strip.style.width = width + 'px'
    strip.style.height = step + 1 + 'px'
    const copy = template.cloneNode(true)
    copy.style.top = -i * step + 'px'
    strip.append(copy)
    layer.append(strip)
    return strip
  })
  document.body.append(layer)
  if (scrolled.length) {
    const indices = scrolled.map(el => originals.indexOf(el))
    for (const strip of strips) {
      const nodes = all('*', strip.firstChild)
      indices.forEach((index, i) => {
        nodes[index]?.scrollTo(scrolled[i].scrollLeft, scrolled[i].scrollTop)
      })
    }
  }
  w.style.visibility = 'hidden'
  let frame, start
  w.stopGenie = () => {
    cancelAnimationFrame(frame)
    layer.remove()
    w.style.visibility = ''
    delete w.stopGenie
  }
  function smooth(t) {
    t = Math.max(0, Math.min(1, t))
    return t * t * (3 - 2 * t)
  }
  function draw(now) {
    start ??= now
    const progress = Math.min(1, (now - start) / 580)
    const t = restoring ? 1 - progress : progress
    const icon = target.getBoundingClientRect()
    const x = icon.left + icon.width / 2
    const y = icon.top + icon.height * 0.75
    const top = rect.top + (y - rect.top) * smooth((t - 0.22) / 0.78)
    const bottom = rect.bottom + (y - rect.bottom) * smooth(t / 0.68)
    const dy = (bottom - top) / count
    // Project each rectangle onto a trapezoid sharing edges with its neighbours.
    let left = rect.left, scale = 1
    for (let i = 0; i <= count; i++) {
      const bend = smooth((t - 0.46 * (1 - i / count)) / 0.54)
      const nextLeft = rect.left + (x - 6 - rect.left) * bend
      const nextScale = 1 + (12 / width - 1) * bend
      if (i) {
        const ratio = scale / nextScale
        const shear = (nextLeft - left) * ratio / step
        strips[i - 1].style.transform = `translate(${left}px,${top + (i - 1) * dy}px)
          matrix3d(${scale},0,0,0, ${shear},${dy * ratio / step},0,${(ratio - 1) / step}, 0,0,1,0, 0,0,0,1)`
      }
      left = nextLeft
      scale = nextScale
    }
    if (progress < 1) frame = requestAnimationFrame(draw)
    else w.stopGenie()
  }
  draw(performance.now())
}
function focusApp(k) {
  $('.front')?.classList.remove('front')
  const w = windows.get(k)
  if (w) {
    const restoring = w.hidden
    w.hidden = false
    w.style.zIndex = ++z
    w.classList.add('front')
    if (restoring) genie(w, true)
  }
  active = k || 'Finder'
  $('nav button:nth-child(2)').textContent = label(active)
}
async function dismiss(k, minimize = false) {
  if (
    !minimize &&
    k === 'TextEdit' &&
    windows.get(k)?.unsaved() &&
    !(await question('Close without saving?', 'Don’t Save'))
  )
    return
  const w = windows.get(k)
  if (!w) return
  if (minimize) {
    if (w.hidden) return
    genie(w, false)
    w.hidden = true
  } else {
    w.stopGenie?.()
    w.cleanup?.()
    w.remove()
    windows.delete(k)
    if (k !== 'Finder') $('#d' + k)?.classList.remove('running')
  }
  focusApp(
    [...windows]
      .filter(([, v]) => !v.hidden)
      .sort((a, b) => b[1].style.zIndex - a[1].style.zIndex)[0]?.[0]
  )
}
function zoom(w) {
  if (w.restore) {
    Object.assign(w.style, w.restore)
    w.restore = null
    return
  }
  w.restore = Object.fromEntries(['top', 'left', 'width', 'height'].map((k) => [k, w.style[k]]))
  Object.assign(w.style, {
    top: 0,
    left: 0,
    width: '100%',
    height: 'calc(100% - var(--size) * 1.32)',
  })
}
function make(k, title, width, height, tools = '', status = false) {
  const w = document.createElement('section')
  w.className = 'win'
  w.dataset.app = k
  const W = Math.min(innerWidth, width),
    H = Math.min(innerHeight - 95, height)
  Object.assign(w.style, {
    width: W + 'px',
    height: H + 'px',
    left: Math.min(innerWidth - W, (innerWidth - W) * 0.46 + (windows.size % 5) * 23) + 'px',
    top: Math.max(0, (innerHeight - H - 100) * 0.43 + (windows.size % 5) * 18) + 'px',
  })
  w.innerHTML = `<div class="chrome"><div class="bar"><div class="lights"><button class="close" aria-label="Close">×</button><button class="min" aria-label="Minimize">−</button><button class="zoom" aria-label="Zoom">+</button></div><div class="caption">${title}</div>${
    tools ? '<button class="pill" aria-label="Toggle Toolbar"></button>' : ''
  }</div><div class="tools">${tools}</div></div><div class="content"></div>${
    status ? '<div class="status"></div>' : ''
  }`
  main.append(w)
  windows.set(k, w)
  focusApp(k)
  w.onpointerdown = () => focusApp(k)
  $('.close', w).onclick = () => dismiss(k)
  $('.min', w).onclick = () => dismiss(k, true)
  $('.zoom', w).onclick = () => zoom(w)
  if (tools) $('.pill', w).onclick = () => $('.tools', w).toggleAttribute('hidden')
  const bar = $('.bar', w)
  bar.ondblclick = (e) => {
    if (!e.target.closest('button')) dismiss(k, true)
  }
  bar.onpointerdown = (e) => {
    if (e.target.closest('button') || w.restore) return
    bar.setPointerCapture(e.pointerId)
    const dx = e.clientX - w.offsetLeft,
      dy = e.clientY - w.offsetTop
    bar.onpointermove = (e) => {
      w.style.left = Math.max(80 - w.offsetWidth, Math.min(innerWidth - 80, e.clientX - dx)) + 'px'
      w.style.top = Math.max(0, Math.min(innerHeight - 48, e.clientY - dy)) + 'px'
    }
    bar.onlostpointercapture = () => (bar.onpointermove = null)
  }
  return w
}
function launch(k, arg) {
  hideMenu()
  if (windows.has(k)) {
    focusApp(k)
    if (arg !== undefined) windows.get(k).openItem?.(arg)
  } else apps[k](arg)
  $('#d' + k)?.classList.add('running')
}
function hideMenu() {
  popup.hidden = true
  $('.on')?.classList.remove('on')
  currentMenu = ''
}
function menu(anchor, items, key = '') {
  hideMenu()
  currentMenu = key
  anchor.classList?.add('on')
  const r = anchor.getBoundingClientRect?.() || anchor
  popup.replaceChildren()
  for (const item of items) {
    if (!item) {
      popup.append(document.createElement('hr'))
      continue
    }
    const b = document.createElement('button')
    b.textContent = item[0]
    b.onclick = () => {
      hideMenu()
      item[1]()
    }
    popup.append(b)
  }
  popup.hidden = false
  popup.style.left = Math.max(0, Math.min(innerWidth - popup.offsetWidth, r.left)) + 'px'
  popup.style.top = Math.max(0, Math.min(innerHeight - popup.offsetHeight, r.bottom)) + 'px'
}
function spotlight(b) {
  menu(b, [], 'Spotlight')
  popup.innerHTML = '<input class="search" placeholder="Spotlight"><div></div>'
  popup.style.left = Math.max(0, innerWidth - 265) + 'px'
  const input = $('input', popup)
  input.focus()
  input.oninput = () => {
    const results = $('div', popup)
    results.replaceChildren()
    for (const k of [...Object.keys(apps), ...Object.keys(files), ...folders]
      .filter((k) => label(k).toLowerCase().includes(input.value.toLowerCase()))
      .slice(0, 12)) {
      const row = document.createElement('button')
      row.textContent = label(k)
      row.onclick = () => openItem(k)
      results.append(row)
    }
  }
  input.onkeydown = (e) => {
    if (e.key === 'Enter') $('button', popup)?.click()
  }
}
async function macPower(restart) {
  const action = restart ? 'Restart' : 'Shut Down'
  const prompt = 'Are you sure you want to ' + action.toLowerCase() +
    ' your computer? Unsaved changes will be lost.'
  if (await question(prompt, action)) machine.shutdown(restart)
}
function showMenu(b, key) {
  if (currentMenu === key) return hideMenu()
  if (key === 'Spotlight') return spotlight(b)
  const w = windows.get(active),
    find = (k) => launch('Finder', k)
  const go = [
    'Home',
    'Computer',
    'Applications',
    'Desktop',
    'Documents',
    'Downloads',
    'Utilities',
  ].map((k) => [label(k), () => find(k)])
  const menus = {
    Apple: [
      ['About This Mac', () => launch('About')],
      null,
      ['System Preferences…', () => launch('Preferences')],
      ['Dock Magnification ' + (mag ? 'Off' : 'On'), () => (mag = !mag)],
      null,
      ['Dashboard', () => launch('Dashboard')],
      ['Sleep', sleepDesktop],
      ['Restart…', () => macPower(true)],
      ['Shut Down…', () => macPower(false)],
    ],
    App: [
      ['About ' + label(active), () => launch('About', active)],
      ['Preferences…', () => launch('Preferences')],
      null,
      ['Hide ' + label(active), () => dismiss(active, true)],
      ['Show All', () => windows.forEach((v, k) => focusApp(k))],
      ['Close Window', () => dismiss(active)],
    ],
    File: [
      ['New Finder Window', () => find('Home')],
      ['New Folder…', newFolder],
      ['New Text Document', () => launch('TextEdit', null)],
      ...(active === 'TextEdit' ? [['Save…', () => w.save()]] : []),
      null,
      ['Close Window', () => dismiss(active)],
    ],
    Edit: ['Undo', 'Redo', 'Cut', 'Copy', 'Select All'].map((s) => [
      s,
      () => document.execCommand(s.replace(' ', '')),
    ]),
    View: ['as Icons', 'as List', 'as Columns', 'as Cover Flow'].map((s, i) => [
      s,
      () => {
        launch('Finder')
        windows.get('Finder').view(i)
      },
    ]),
    Go: go,
    Window: [
      ['Minimize', () => dismiss(active, true)],
      ['Zoom', () => w && zoom(w)],
      null,
      ...[...windows.keys()].map((k) => [label(k), () => focusApp(k)]),
    ],
    Help: [['Mac Help', () => launch('Help')]],
    Clock: [
      [new Date().toLocaleDateString('en-US', { dateStyle: 'full' }), () => launch('iCal')],
      ['Open iCal', () => launch('iCal')],
    ],
    AirPort: [
      ['AirPort: ' + (navigator.onLine ? 'On' : 'Off'), () => launch('Preferences')],
      ['Open Safari', () => launch('Safari')],
    ],
    Sound: [['Sound Preferences…', () => launch('Preferences')]],
    Battery: [['Power Source: Power Adapter', () => launch('Preferences')]],
    Time: [['Show Time Machine in Finder', () => find('Computer')]],
  }
  menu(b, menus[key], key)
}
function sleepDesktop() {
  let shade = document.createElement('div')
  shade.style = 'position:fixed;inset:0;background:black;z-index:6000'
  document.body.append(shade)
  shade.onclick = () => shade.remove()
  window.addEventListener('keydown', () => shade.remove(), { once: true })
}
function desktopItems() {
  all('.desktop.extra').forEach((b) => b.remove())
  items('Desktop').forEach((k, i) => {
    let b = document.createElement('button')
    b.className = 'desktop extra'
    b.style.top = 104 + i * 92 + 'px'
    b.innerHTML = icon('Folder') + '<span>' + escapeHTML(k) + '</span>'
    b.ondblclick = () => launch('Finder', k)
    main.append(b)
  })
}
function init() {
  const symbols = {
    Apple: apple,
    App: 'Finder',
    Time: svg(
      '<path fill="none" stroke="currentColor" stroke-width="1.8" d="M3 9a7 7 0 1 1 2 5M10 4v5l-3 2"/><path d="M0 7h7l-4 5z"/>'
    ),
    AirPort: svg(
      '<path d="M0 5Q10-3 20 5L10 17Z"/><path d="M2 9Q10 2 18 9M5 12Q10 8 15 12" stroke="#ddd" stroke-width="1.6" fill="none"/>',
      21,
      17
    ),
    Sound: svg(
      '<path d="M1 6h4l5-4v14l-5-4H1z"/><path d="M12 6q3 3 0 6M14 4q5 5 0 10M16 2q7 7 0 14" stroke="currentColor" fill="none" stroke-width="1.4"/>'
    ),
    Battery: svg(
      '<rect x="0" y="4" width="18" height="10" rx="1"/><path d="M19 7v4" stroke="currentColor" stroke-width="2"/><path d="M6 9l5-5-1 4h3l-6 6 2-5" fill="#eee"/>',
      25,
      19
    ),
    Spotlight: magnify,
  }
  for (const key of [
    'Apple',
    'App',
    'File',
    'Edit',
    'View',
    'Go',
    'Window',
    'Help',
    'Time',
    'AirPort',
    'Sound',
    'Battery',
    'Clock',
    'Spotlight',
  ]) {
    const b = document.createElement('button')
    b.innerHTML = symbols[key] || key
    b.ariaLabel = key
    $(
      ['Time', 'AirPort', 'Sound', 'Battery', 'Clock', 'Spotlight'].includes(key) ? '.sys' : 'nav'
    ).append(b)
    b.onmousedown = (e) => e.preventDefault()
    b.onclick = () => showMenu(b, key)
    b.onmouseenter = () => {
      if (currentMenu && currentMenu !== key) showMenu(b, key)
    }
  }
  const tick = () =>
    ($('[aria-label=Clock]').textContent = new Date()
      .toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })
      .replace(',', ''))
  tick()
  setInterval(tick, 10000)
  main.innerHTML = '<button class="desktop">' + icon('Disk') + '<span>Macintosh HD</span></button>'
  $('.desktop').ondblclick = () => launch('Finder', 'Disk')
  main.onpointerdown = (e) => {
    if (!e.target.closest('.win')) focusApp(null)
  }
  main.oncontextmenu = (e) => {
    if (e.target.closest('.win')) return
    e.preventDefault()
    menu({ left: e.clientX, bottom: e.clientY }, [
      [
        'New Folder',
        () => {
          launch('Finder', 'Desktop')
          newFolder()
        },
      ],
      ['Change Desktop Background…', () => launch('Preferences')],
      ['Show View Options', () => launch('Finder', 'Desktop')],
    ])
  }
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#popup,header')) hideMenu()
  })
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('dialog')) return
    if (e.key === 'Escape') hideMenu()
    if ((e.metaKey || e.ctrlKey) && e.key === 's' && active === 'TextEdit') {
      e.preventDefault()
      windows.get(active).save()
    }
  })
  for (const k of [...pinned, '|', 'Documents', 'Downloads', 'Trash']) {
    if (k === '|') {
      dock.append(document.createElement('i'))
      continue
    }
    let b = document.createElement('button')
    b.id = 'd' + k
    b.ariaLabel = label(k)
    b.innerHTML = icon(k)
    if (k === 'iCal') {
      const now = new Date()
      b.innerHTML =
        icon('iCal-empty') +
        '<div><small>' +
        now.toLocaleString('en-US', { month: 'short' }).toUpperCase() +
        '</small>' +
        now.getDate() +
        '</div>'
    }
    b.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') machine.chime('dock')
    }
    b.onclick = () => {
      machine.chime('dockClick')
      if (['Documents', 'Downloads'].includes(k) && items(k).length) showStack(k, b)
      else openItem(k)
      b.animate(
        [
          { transform: 'translateY(0)' },
          { transform: 'translateY(-23px)' },
          { transform: 'translateY(0)' },
        ],
        340
      )
    }
    dock.append(b)
  }
  const buttons = all('button', dock)
  let pitch
  function measureDock() {
    pitch = parseFloat(getComputedStyle(dock).fontSize) * 1.1
  }
  dock.onmouseenter = measureDock
  window.addEventListener('resize', measureDock)
  dock.onmousemove = (e) => {
    if (!mag) return
    const last = buttons.length - 1
    const pos = Math.max(0, Math.min(last, (e.clientX - innerWidth / 2) / pitch + last / 2))
    buttons.forEach((b, i) => {
      const scale = 1 + 0.55 * Math.exp(-((i - pos) ** 2) / 2)
      b.style.width = scale * 1.1 + 'em'
      b.style.height = scale + 'em'
    })
  }
  dock.onmouseleave = () => buttons.forEach((b) => b.removeAttribute('style'))
  desktopItems()
  launch('Finder', 'Home')
}
function showStack(k, anchor) {
  const prev = $('#stack')
  prev?.remove()
  if (prev?.dataset.key === k) return
  const box = document.createElement('div')
  box.id = 'stack'
  box.dataset.key = k
  box.innerHTML = '<b>' + k + '</b><section></section>'
  document.body.append(box)
  for (const n of [...items(k), null]) {
    const b = document.createElement('button')
    b.innerHTML = icon(n ? imageKey(n) : 'Finder', 54) + escapeHTML(n ? label(n) : 'Open in Finder')
    b.onclick = () => {
      box.remove()
      openItem(n || k)
    }
    $('section', box).append(b)
  }
  const r = anchor.getBoundingClientRect(),
    x = r.left + r.width / 2
  const left = Math.min(innerWidth - box.offsetWidth - 8, x - box.offsetWidth / 2)
  box.style.left = left + 'px'
  box.style.setProperty('--tip', x - left - 8 + 'px')
}
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#stack,#dDocuments,#dDownloads')) $('#stack')?.remove()
})
document.addEventListener('keydown', (e) => {
  if (e.target.closest('dialog')) return
  if (e.key === 'Escape') $('#stack')?.remove()
  if (e.target.matches('input,textarea,select')) return
  if (active === 'QuickLook' && ['Escape', ' '].includes(e.key)) {
    e.preventDefault()
    dismiss(active)
  } else if (
    active === 'Finder' &&
    e.key === ' ' &&
    windows.get('Finder')?.classList.contains('front')
  ) {
    e.preventDefault()
    $('.look', windows.get('Finder')).click()
  }
})

function aquaDialog(message, kind, value = '', action = 'OK') {
  const d = document.createElement('dialog')
  d.className = 'message'
  d.setAttribute('aria-label', message)
  d.innerHTML = `${icon(active, 58)}
    <form method="dialog">
      <label>${escapeHTML(message)}${kind === 'input' ? '<input>' : ''}</label>
      <footer><button class="aqua" value="ok">${escapeHTML(action)}</button>
      ${kind === 'notice' ? '' : '<button class="aqua">Cancel</button>'}</footer>
    </form>`
  const field = d.querySelector('input')
  if (field) field.value = value
  document.body.append(d)
  d.showModal()
  const target = field || d.querySelector('button')
  target.focus()
  field?.select()
  return new Promise((resolve) => {
    d.onclose = () => {
      d.remove()
      resolve(d.returnValue === 'ok' ? field?.value ?? true : null)
    }
  })
}
function notice(message) {
  return aquaDialog(message, 'notice')
}
function question(message, action) {
  return aquaDialog(message, 'question', '', action)
}
function ask(message, value, action) {
  return aquaDialog(message, 'input', value, action)
}

// Keep text editing inside the simulated desktop, including modal fields.
document.addEventListener('contextmenu', (e) => {
  e.preventDefault()
  const field = e.target.closest('textarea,input')
  if (!field || field.selectionStart == null || field.disabled) return
  const list = document.createElement('div')
  list.className = 'editMenu'
  list.popover = 'manual'
  const controller = new AbortController()
  const options = { signal: controller.signal, capture: true }
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!list.contains(event.target)) list.hidePopover()
    },
    options
  )
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        list.hidePopover()
      }
    },
    options
  )
  field.closest('dialog')?.addEventListener('close', () => list.hidePopover(), options)
  const commands = ['cut', 'copy', 'paste', 'selectAll']
  const labels = ['Cut', 'Copy', 'Paste', 'Select All']
  commands.forEach((command, i) => {
    if (field.readOnly && (i === 0 || i === 2)) return
    const b = document.createElement('button')
    b.textContent = labels[i]
    b.onmousedown = (event) => event.preventDefault()
    b.onclick = async () => {
      list.hidePopover()
      field.focus()
      if (command === 'selectAll') return field.select()
      if (command !== 'paste') return document.execCommand(command)
      try {
        const text = await navigator.clipboard.readText()
        if (document.activeElement === field) document.execCommand('insertText', false, text)
      } catch {
        notice('Use the keyboard shortcut to paste.')
      }
    }
    list.append(b)
  })
  list.ontoggle = () => {
    if (!list.matches(':popover-open')) {
      controller.abort()
      list.remove()
    }
  }
  const host = field.closest('dialog') || document.body
  host.append(list)
  list.showPopover()
  list.style.left = Math.max(0, Math.min(e.clientX, innerWidth - list.offsetWidth)) + 'px'
  list.style.top = Math.max(0, Math.min(e.clientY, innerHeight - list.offsetHeight)) + 'px'
})

const toolTip = document.createElement('div')
toolTip.className = 'toolTip'
toolTip.hidden = true
document.body.append(toolTip)
let tipTimer
function hideTip() {
  clearTimeout(tipTimer)
  toolTip.hidden = true
}
document.addEventListener('pointerover', (e) => {
  hideTip()
  const target = e.target.closest('.win button[aria-label]')
  if (!target || e.buttons) return
  tipTimer = setTimeout(() => {
    if (!target.matches(':hover')) return
    toolTip.textContent = target.ariaLabel
    toolTip.hidden = false
    toolTip.style.left = Math.max(0, Math.min(e.clientX, innerWidth - toolTip.offsetWidth)) + 'px'
    toolTip.style.top = (e.clientY + 38 > innerHeight ? e.clientY - 25 : e.clientY + 17) + 'px'
  }, 550)
})
document.addEventListener('pointerout', hideTip)
document.addEventListener('pointerdown', hideTip)
document.addEventListener('keydown', hideTip)

// Keep saved browser form suggestions out of simulated application fields.
document.addEventListener('focusin', (e) => {
  if (e.target.matches('input, textarea')) e.target.autocomplete = 'off'
})
