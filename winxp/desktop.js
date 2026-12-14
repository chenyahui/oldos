const $ = (s) => document.querySelector(s),
  desk = $('#desk'),
  popup = $('#popup'),
  start = $('#start'),
  tasks = $('#tasks')
const asset = (name) => window.embedded?.[name] || 'assets/' + name
const pic = (id, size = 16) =>
  `<img width="${size}" height="${size}" src="${asset(
    id === 'spider' ? 'spider.svg' : id + '.' + (['restart', 'all-programs'].includes(id) ? 'ico' : 'png')
  )}" alt="">`
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const apps = {
  docs: ['我的文档', 57],
  pc: ['我的电脑', 676],
  net: ['网上邻居', 309],
  bin: ['回收站', 360],
  ie: ['Internet Explorer', 'ie'],
  media: ['Windows Media Player', 846],
  note: ['记事本', 327],
  paint: ['画图', 680],
  spider: ['蜘蛛纸牌', 'spider'],
  calc: ['计算器', 74],
  cmd: ['命令提示符', 56],
  run: ['运行', 743],
  display: ['显示 属性', 238],
  control: ['控制面板', 358],
  help: ['帮助和支持', 747],
  search: ['搜索', 299],
  pics: ['图片收藏', 551],
  music: ['我的音乐', 288],
  system: ['Windows', 318],
  disk: ['本地磁盘 (C:)', 334],
  cd: ['CD 驱动器 (D:)', 111],
  recent: ['我最近的文档', 301],
  taskmgr: ['Windows 任务管理器', 358],
}
let pid = 1000, topZ = 2,
  selected,
  windows = [],
  bg = localStorage.xpBg || 'Bliss.bmp'
function wallpaper() {
  desk.style.backgroundImage = bg === '无' ? 'none' : `url("${asset(bg)}")`
}
wallpaper()
let programTimer, menuEvents
function hide() {
  clearTimeout(programTimer)
  menuEvents?.abort()
  popup.hidden = true
  start.classList.remove('active')
}
function show(x, y, html, cls = '') {
  clearTimeout(programTimer)
  menuEvents?.abort()
  popup.className = cls
  popup.innerHTML = html
  popup.hidden = false
  popup.style.left = Math.max(0, Math.min(x, innerWidth - popup.offsetWidth)) + 'px'
  popup.style.top = Math.max(0, Math.min(y, desk.clientHeight - popup.offsetHeight)) + 'px'
}
function menu(x, y, items) {
  show(x, y, items.map((i) => (i ? `<button>${esc(i[0])}</button>` : '<hr>')).join(''))
  popup.querySelectorAll('button').forEach(
    (b, i) =>
      (b.onclick = () => {
        hide()
        items.filter(Boolean)[i][1]()
      })
  )
}
function menus(w, groups) {
  let m = document.createElement('div')
  m.className = 'menus'
  for (const [label, items] of Object.entries(groups)) {
    let b = document.createElement('button')
    b.textContent = label
    m.append(b)
    b.onclick = () => {
      let r = b.getBoundingClientRect()
      menu(r.left, r.bottom, items)
    }
  }
  w.body.prepend(m)
}
function drag(e, move, end = () => {}) {
  if (e.button !== 0) return
  let x = e.clientX,
    y = e.clientY
  function update(ev) {
    move(ev.clientX - x, ev.clientY - y)
  }
  function finish() {
    removeEventListener('pointermove', update)
    removeEventListener('pointerup', finish)
    removeEventListener('pointercancel', finish)
    end()
  }
  addEventListener('pointermove', update)
  addEventListener('pointerup', finish)
  addEventListener('pointercancel', finish)
}
function focusWin(w) {
  for (let a of windows) {
    a.classList.toggle('focus', a === w)
    a.task.classList.toggle('active', a === w)
  }
  if (w) {
    const restored = w.hidden
    w.hidden = false
    if (restored) (w.querySelector('textarea, input:not([readonly])') || w).focus()
    w.style.zIndex = ++topZ
  }
}
function front() {
  focusWin(windows.filter((w) => !w.hidden).sort((a, b) => b.style.zIndex - a.style.zIndex)[0])
}
function fit(w) {
  w.style.left = Math.max(0, Math.min(w.offsetLeft, desk.clientWidth - w.offsetWidth)) + 'px'
  w.style.top = Math.max(0, Math.min(w.offsetTop, desk.clientHeight - w.offsetHeight)) + 'px'
}
function win(id, width, height, fixed = false) {
  let w = document.createElement('section'),
    [name, icon] = apps[id]
  w.className = 'window'
  w.dataset.program = id
  pid += 4
  w.pid = pid
  w.style.width = width + 'px'
  w.style.height = height + 'px'
  w.innerHTML = `<div class="caption">${pic(
    icon
  )}<strong></strong><button aria-label="最小化">₋</button>${
    fixed ? '' : '<button aria-label="最大化">□</button>'
  }<button aria-label="关闭" class="close">×</button></div><div class="content"></div>${
    fixed ? '' : '<i class="grip"></i>'
  }`
  desk.append(w)
  w.body = w.children[1]
  let cap = w.firstChild,
    offset = (windows.length % 6) * 22
  w.style.left = (desk.clientWidth - w.offsetWidth) / 2 + offset + 'px'
  w.style.top = (desk.clientHeight - w.offsetHeight) * 0.42 + offset + 'px'
  fit(w)
  w.task = document.createElement('button')
  tasks.append(w.task)
  w.rename = (t) => {
    cap.querySelector('strong').textContent = t
    w.task.innerHTML = pic(icon) + esc(t)
    w.task.ariaLabel = t
  }
  w.rename(name)
  windows.push(w)
  focusWin(w)
  w.onpointerdown = () => focusWin(w)
  w.min = () => {
    w.hidden = true
    front()
  }
  w.quit = () => {
    if (w.guard && !w.guard()) return
    w.cleanup?.()
    w.task.remove()
    w.remove()
    windows = windows.filter((a) => a !== w)
    front()
  }
  w.task.onclick = () => (w.classList.contains('focus') ? w.min() : focusWin(w))
  cap.querySelector('button').onclick = w.min
  cap.lastChild.onclick = w.quit
  if (!fixed) {
    let max = cap.children[3]
    max.onclick = cap.ondblclick = (e) => {
      if (e.type === 'dblclick' && e.target.closest('button')) return
      let big = w.classList.toggle('max')
      max.textContent = big ? '❐' : '□'
      max.ariaLabel = big ? '向下还原' : '最大化'
      fit(w)
    }
    w.lastChild.onpointerdown = (e) => {
      let a = w.offsetWidth,
        b = w.offsetHeight
      drag(e, (x, y) => {
        w.style.width = Math.min(desk.clientWidth - w.offsetLeft, Math.max(235, a + x)) + 'px'
        w.style.height = Math.min(desk.clientHeight - w.offsetTop, Math.max(125, b + y)) + 'px'
      })
    }
  }
  cap.onpointerdown = (e) => {
    if (e.target.closest('button') || w.classList.contains('max')) return
    let a = w.offsetLeft,
      b = w.offsetTop
    drag(e, (x, y) => {
      w.style.left = a + x + 'px'
      w.style.top = b + y + 'px'
      fit(w)
    })
  }
  return w
}
const shortcuts = ['docs', 'pc', 'net', 'bin', 'ie', 'media', 'note', 'paint', 'calc', 'spider']
function choose(b) {
  selected?.classList.remove('selected')
  selected = b
  b?.classList.add('selected')
}
// Mobile Safari can send a MouseEvent for click. Track taps on the pointer
// stream so a drag never opens an icon and a native dblclick cannot open it twice.
let lastTap
function bindIcon(b, open) {
  let down, suppressUntil = 0
  b.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !e.isPrimary) {
      down = lastTap = null
      suppressUntil = 0
      return
    }
    down = e
  })
  b.onpointermove = e => {
    if (down?.pointerId === e.pointerId && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 10)
      down = lastTap = null
  }
  b.onpointercancel = () => { down = lastTap = null }
  b.onpointerup = e => {
    if (down?.pointerId !== e.pointerId) return
    const held = e.timeStamp - down.timeStamp
    down = null
    if (held > 450) return
    suppressUntil = e.timeStamp + 600
    if (lastTap?.icon === b && e.timeStamp - lastTap.time < 500) {
      lastTap = null
      open()
    } else {
      choose(b)
      lastTap = { icon: b, time: e.timeStamp }
    }
  }
  b.ondblclick = e => {
    if (!e || e.timeStamp >= suppressUntil) open()
  }
}
function arrange() {
  desk.querySelectorAll('.shortcut').forEach((b, i) => {
    let rows = Math.max(1, Math.floor((desk.clientHeight - 7) / 78))
    b.style.left = 4 + 84 * Math.floor(i / rows) + 'px'
    b.style.top = 10 + (i % rows) * 78 + 'px'
  })
}
for (let id of shortcuts) {
  let b = document.createElement('div'),
    [title, icon] = apps[id]
  b.className = 'shortcut' + (['media', 'note', 'paint', 'calc', 'spider'].includes(id) ? ' link' : '')
  b.innerHTML = pic(icon, 32) + `<span>${title}</span>`
  b.tabIndex = 0
  desk.append(b)
  b.onpointerdown = (e) => {
    choose(b)
    let a = b.offsetLeft,
      c = b.offsetTop
    if (e.pointerType === 'touch') b.setPointerCapture(e.pointerId)
    drag(e, (x, y) => {
      if (Math.hypot(x, y) > (e.pointerType === 'touch' ? 10 : 4)) {
        b.style.left = a + x + 'px'
        b.style.top = c + y + 'px'
        fit(b)
      }
    })
  }
  bindIcon(b, () => {
    choose(null)
    launch(id)
  })
  b.oncontextmenu = (e) =>
    menu(e.clientX, e.clientY, [
      ['打开(O)', b.ondblclick],
      null,
      ['属性(R)', () => notice(title + '\nWindows XP')],
    ])
}
arrange()
onresize = () => {
  arrange()
  windows.forEach(fit)
  hide()
}
document.addEventListener('pointerdown', (e) => {
  if (!popup.contains(e.target) && !start.contains(e.target)) hide()
  if (!e.target.closest('.shortcut')) choose(null)
  if (e.target === desk || e.target.closest('.shortcut')) focusWin(null)
})

desk.oncontextmenu = (e) => {
  if (e.target === desk)
    menu(e.clientX, e.clientY, [
      ['排列图标(I)', arrange],
      ['刷新(E)', () => desk.animate([{ opacity: 0.8 }, { opacity: 1 }], 160)],
      null,
      ['新建文本文档', () => launch('note')],
      ['新建位图图像', () => launch('paint')],
      null,
      ['属性(R)', () => launch('display')],
    ])
}
function startMenu() {
  if (start.classList.contains('active')) return hide()
  let item = (id, s = 32, extra = '') =>
    `<button data-id="${id}">${pic(apps[id][1], s)}<span>${extra || apps[id][0]}</span></button>`
  let list = (ids, s) => ids.map((i) => item(i, s)).join('')
  show(
    0,
    innerHeight,
    `<header>${pic('user', 44)}Administrator</header><section><article>
 ${item('ie', 32, '<b>Internet</b><small>Internet Explorer</small>')}${item(
      'media',
      32,
      '<b>Windows Media Player</b>'
    )}<hr>
 ${list(['note', 'paint', 'calc', 'spider', 'cmd'], 32)}<div style="flex:1"></div><hr>
 <button data-id="all" aria-expanded="false" style="justify-content:center"><b>所有程序(P)</b>${pic(
   'all-programs',
   22
 )}</button></article>
 <article><b>${list(['docs', 'recent', 'pics', 'music', 'pc'], 24)}</b><hr>${list(
      ['control', 'net', 'display'],
      24
    )}<hr>${list(['help', 'search', 'run'], 24)}</article></section>
 <nav><button data-id="logout">${pic(546, 24)}注销(L)</button><button data-id="off">${pic(
      310,
      24
    )}关闭计算机(U)</button></nav>`,
    'startmenu'
  )
  start.classList.add('active')
  menuEvents = new AbortController()
  const groups = {
    附件: ['note', 'paint', 'calc', 'cmd'],
    游戏: ['spider'],
    系统工具: ['control', 'display', 'taskmgr', 'run', 'search', 'help'],
  }
  const all = popup.querySelector('[data-id="all"]')
  const folders = Object.keys(groups).map(name =>
    `<button data-group="${name}" aria-expanded="false"><i></i>${name}</button>`
  ).join('')
  function closePanel(panel) {
    if (!panel) return
    panel.anchor.setAttribute('aria-expanded', 'false')
    panel.remove()
  }
  function expand(button) {
    clearTimeout(programTimer)
    const group = button.dataset.group
    const root = popup.querySelector('.programs')
    const child = popup.querySelector('.submenu')
    if (child?.anchor === button) return
    closePanel(child)
    if (button !== all && !group) {
      if (!root?.contains(button)) closePanel(root)
      return
    }
    if (button === all && root) return
    const panel = document.createElement('div')
    panel.className = group ? 'programs submenu' : 'programs'
    panel.innerHTML = group ? list(groups[group], 16) : list(['ie', 'media'], 16) + '<hr>' + folders
    panel.anchor = button
    button.setAttribute('aria-expanded', 'true')
    popup.append(panel)
    const rect = button.getBoundingClientRect()
    let x = rect.right - 3
    if (group && x + panel.offsetWidth > innerWidth) x = rect.left - panel.offsetWidth + 3
    const y = group ? rect.top - 3 : rect.bottom - panel.offsetHeight
    panel.style.left = Math.max(0, Math.min(x, innerWidth - panel.offsetWidth)) + 'px'
    panel.style.top = Math.max(0, Math.min(y, desk.clientHeight - panel.offsetHeight)) + 'px'
  }
  popup.addEventListener('pointerover', function hover(e) {
    if (e.pointerType !== 'mouse') return
    clearTimeout(programTimer)
    const button = e.target.closest('button')
    if (!button || button.closest('.submenu')) return
    programTimer = setTimeout(() => expand(button), 250)
  }, { signal: menuEvents.signal })
  popup.addEventListener('click', e => {
    const button = e.target.closest('button')
    if (!button) return
    if (button.hasAttribute('aria-expanded')) return expand(button)
    const id = button.dataset.id
    hide()
    if (['logout', 'off'].includes(id)) power(id)
    else launch(id)
  }, { signal: menuEvents.signal })
}
start.onclick = startMenu
function power(id) {
  let layer = document.createElement('div')
  layer.className = 'power'
  document.body.append(layer)
  if (id === 'logout') {
    layer.style.background = '#5478d7'
    layer.innerHTML = `<button>${pic('user', 48)}　Administrator</button>`
    layer.firstChild.onclick = () => layer.remove()
    return
  }
  layer.innerHTML = `<div>关闭计算机　${pic('windows-off', 32)}<section><button>${pic(
    546,
    32
  )}待机(S)</button><button>${pic(310, 32)}关闭(U)</button><button>${pic(
    'restart',
    32
  )}重新启动(R)</button></section><button class="btn">取消</button></div>`
  layer.querySelectorAll('button').forEach(
    (b, i) =>
      (b.onclick = async () => {
        if (i === 0) {
          layer.innerHTML = ''
          layer.style.background = 'black'
          layer.onclick = () => layer.remove()
        } else {
          layer.remove()
          if (i === 3) return
          if (windows.some(w => w.isDirty?.()) && !(await question('有尚未保存的更改。确定放弃更改并继续吗？'))) return
          machine.shutdown(i === 2)
        }
      })
  )
}
let hiddenWindows = []
function desktop() {
  let visible = windows.filter((w) => !w.hidden)
  if (visible.length) {
    hiddenWindows = visible
    visible.forEach((w) => w.min())
  } else {
    hiddenWindows.filter((w) => w.isConnected).forEach(focusWin)
    hiddenWindows = []
  }
}
function toolsIn(el, items) {
  for (let [icon, title, action] of items) {
    let b = document.createElement('button')
    b.innerHTML = pic(icon)
    b.ariaLabel = title
    b.onclick = action
    $(el).append(b)
  }
}
toolsIn('#quick', [
  [238, '显示桌面', desktop],
  [896, '启动 Internet Explorer', () => launch('ie')],
  [846, 'Windows Media Player', () => launch('media')],
])
let volume = 0.65
toolsIn('#tray', [
  [693, '本地连接', () => launch('net')],
  [
    690,
    '音量',
    () => {
      show(
        innerWidth,
        innerHeight,
        `<div class="pad">音量<br><input type="range" value="${volume * 100}"></div>`
      )
      popup.querySelector('input').oninput = (e) => {
        volume = e.target.value / 100
        document.querySelectorAll('video').forEach((v) => (v.volume = volume))
      }
    },
  ],
])
let clock = document.createElement('time')
$('#tray').append(clock)
function tick() {
  let d = new Date()
  clock.textContent = d.toTimeString().slice(0, 5)
  clock.ariaLabel = d.toLocaleDateString('zh-CN', { dateStyle: 'full' })
}
tick()
setInterval(tick, 1000)
clock.onclick = () =>
  show(innerWidth, innerHeight, '<div class="pad">' + clock.ariaLabel + '</div>')
document.addEventListener('keydown', (e) => {
  if (e.target.closest('dialog') || $('.power')) return
  if (e.ctrlKey && e.shiftKey && e.key === 'Escape') {
    e.preventDefault()
    hide()
    return taskManager()
  }
  if (e.key === 'Escape') hide()
  if (e.ctrlKey && e.key === 'Escape') startMenu()
  if (e.key === 'Enter' && selected && selected === document.activeElement) selected.ondblclick()
  if (e.altKey && e.key === 'F4') $('.focus')?.quit()
})

function xpDialog(message, kind, value = '') {
  const d = document.createElement('dialog')
  d.className = 'dialog message'
  d.setAttribute('aria-label', message)
  d.innerHTML = `<div class="caption"><strong>Windows XP</strong><button class="close" aria-label="关闭">×</button></div>
    <form method="dialog" class="pad">
      <div class="row">${pic(747, 32)}<label>${esc(message)}${
    kind === 'input' ? '<input class="field">' : ''
  }</label></div>
      <div class="actions"><button class="btn" value="ok">确定</button>
      ${kind === 'notice' ? '' : '<button class="btn">取消</button>'}</div>
    </form>`
  d.querySelector('.close').onclick = () => d.close()
  const field = d.querySelector('input')
  if (field) field.value = value
  document.body.append(d)
  d.showModal()
  const target = field || d.querySelector('.btn')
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
  return xpDialog(message, 'notice')
}
function question(message) {
  return xpDialog(message, 'question')
}
function ask(message, value) {
  return xpDialog(message, 'input', value)
}

document.addEventListener(
  'invalid',
  (e) => {
    e.preventDefault()
    if (e.target === e.target.form?.querySelector(':invalid')) {
      e.target.focus()
      notice('请填写此项。')
    }
  },
  true
)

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
  const labels = ['剪切', '复制', '粘贴', '全选']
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
        notice('请使用 Ctrl+V 粘贴')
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
  const target = e.target.closest('[aria-label]:is(button,time,input)')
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
