const pinned = [
  'Finder',
  'Dashboard',
  'Mail',
  'Safari',
  'Address',
  'iCal',
  'Preview',
  'iTunes',
  'iPhoto',
  'TextEdit',
  'Calculator',
  'Terminal',
  'Preferences',
]
const home = [
  'Desktop',
  'Documents',
  'Downloads',
  'Library',
  'Movies',
  'Music',
  'Pictures',
  'Public',
  'Sites',
]
const folders = [
  'Home',
  ...home,
  'Computer',
  'Disk',
  'Network',
  'Applications',
  'System',
  'Users',
  'Utilities',
  'Trash',
]
let files = read('files', {}),
  extras = read('extras', {}),
  trash = read('trash', {})
const items = (k) => [
  ...({
    Home: home,
    Computer: ['Disk', 'Network'],
    Disk: ['Applications', 'Library', 'System', 'Users'],
    Users: ['Home'],
    Applications: [...pinned, 'Notes', 'Utilities'].sort(),
    Utilities: ['Terminal', 'Calculator'],
    Pictures: ['Aurora.jpg'],
    Documents: Object.keys(files),
    Trash: Object.keys(trash),
  }[k] || []),
  ...Object.keys(extras).filter((n) => extras[n] === k),
]
const imageKey = (k) =>
  k === 'Aurora.jpg'
    ? 'Preview'
    : Object.hasOwn(files, k) || Object.hasOwn(trash, k)
    ? 'File'
    : Object.hasOwn(extras, k)
    ? 'Folder'
    : k
function openItem(k) {
  if (Object.hasOwn(apps, k)) launch(k)
  else if (Object.hasOwn(files, k)) launch('TextEdit', k)
  else if (Object.hasOwn(trash, k)) {
    files[k] = trash[k]
    delete trash[k]
    sync()
  } else if (k === 'Aurora.jpg') launch('Preview')
  else launch('Finder', k)
}
function sync() {
  desktopItems()
  save('files', files)
  save('extras', extras)
  save('trash', trash)
  $('#dTrash').innerHTML = icon(Object.keys(trash).length ? 'Full' : 'Trash')
  windows.get('Finder')?.refresh()
}
function valid(n) {
  return (
    n &&
    !folders.includes(n) &&
    !Object.hasOwn(apps, n) &&
    !Object.hasOwn(extras, n) &&
    !Object.hasOwn(trash, n) &&
    !['Aurora.jpg', '__proto__', 'constructor', 'toString'].includes(n)
  )
}
async function newFolder() {
  if (!windows.has('Finder')) launch('Finder')
  const w = windows.get('Finder'),
    n = (await ask('New Folder', 'untitled folder', 'Create'))?.trim()
  if (!n) return
  if (!valid(n) || Object.hasOwn(files, n)) return notice('Please choose another name.')
  extras[n] = w.folder
  sync()
}
const arrows =
  '<div class="group"><button aria-label="Back">◀</button><button aria-label="Forward">▶</button></div>'
const viewIcons = [
  '<path d="M2 2h7v6H2zm9 0h7v6h-7zM2 10h7v6H2zm9 0h7v6h-7z"/>',
  '<path d="M1 3h3m2 0h13M1 7h3m2 0h13M1 11h3m2 0h13M1 15h3m2 0h13" stroke="currentColor" stroke-width="2"/>',
  '<path d="M1 2h5v14H1zm7 0h4v14H8zm6 0h5v14h-5z"/>',
  '<path d="M5 2h10v14H5zM0 5l4-2v12l-4-2zm16-2 4 2v8l-4 2z"/>',
]
apps.Finder = (start = 'Home') => {
  const w = make(
    'Finder',
    '',
    740,
    442,
    arrows +
      '<div class="group views">' +
      viewIcons
        .map(
          (p, i) =>
            '<button aria-label="' +
            ['Icons', 'List', 'Columns', 'Cover Flow'][i] +
            '">' +
            svg(p) +
            '</button>'
        )
        .join('') +
      '</div><button class="metal look" aria-label="Quick Look">' +
      svg(
        '<path d="M0 9Q10-4 20 9Q10 22 0 9M5 9a5 5 0 1 0 10 0 5 5 0 1 0-10 0M7 9a3 3 0 1 1 6 0 3 3 0 1 1-6 0" fill-rule="evenodd"/>',
        22
      ) +
      '</button><button class="metal action" aria-label="Action">⚙ ▾</button><input type="search" class="search" placeholder="Search">',
    true
  )
  const area = $('.content', w),
    search = $('input', w)
  area.innerHTML = '<div class="side"></div><div class="browser"></div>'
  const side = $('.side', w),
    browser = $('.browser', w)
  let history = [start],
    index = 0,
    mode = 0,
    selected
  const [back, next] = all('.group:first-child button', w)
  for (const [title, list] of Object.entries({
    Devices: ['Computer', 'Disk'],
    Places: ['Desktop', 'Home', 'Applications', 'Documents', 'Downloads'],
    Search: ['Today', 'Yesterday', 'Past Week', 'All Images', 'All Movies', 'All Documents'],
  })) {
    const group = document.createElement('div')
    group.innerHTML =
      '<button class="heading">▾ &nbsp;' +
      (title === 'Search' ? 'SEARCH FOR' : title.toUpperCase()) +
      '</button><div></div>'
    $('.heading', group).onclick = (e) => {
      const closed = $('div', group).toggleAttribute('hidden')
      e.target.textContent = (closed ? '▸' : '▾') + e.target.textContent.slice(1)
    }
    for (const k of list) {
      let b = document.createElement('button')
      b.dataset.key = k
      b.innerHTML =
        (title === 'Search' ? '<i>⌕</i>' : icon(k, 16)) +
        (k === 'Computer' ? 'Leopard’s Mac' : label(k))
      b.onclick = () => go(k)
      $('div', group).append(b)
    }
    side.append(group)
  }
  function go(k) {
    history.splice(++index, Infinity, k)
    reset()
  }
  function reset() {
    selected = null
    search.value = ''
    draw()
  }
  back.onclick = () => {
    index--
    reset()
  }
  next.onclick = () => {
    index++
    reset()
  }
  search.oninput = () => {
    selected = null
    draw()
  }
  w.view = (i) => {
    mode = i
    draw()
  }
  all('.views button', w).forEach((b, i) => (b.onclick = () => w.view(i)))
  w.openItem = go
  w.refresh = draw
  function draw() {
    const current = (w.folder = history[index]),
      query = search.value.trim().toLowerCase()
    let list = query
      ? [
          ...new Set([
            ...folders,
            ...pinned,
            ...Object.keys(files),
            ...Object.keys(extras),
            'Aurora.jpg',
          ]),
        ].filter((k) => label(k).toLowerCase().includes(query))
      : current === 'All Images'
      ? ['Aurora.jpg']
      : ['All Documents', 'Today', 'Past Week'].includes(current)
      ? Object.keys(files)
      : items(current)
    back.disabled = !index
    next.disabled = index === history.length - 1
    $('.caption', w).innerHTML =
      (folders.includes(current) || Object.hasOwn(extras, current)
        ? icon(imageKey(current), 16)
        : '') + escapeHTML(label(current))
    all('.side button', w).forEach((b) => b.classList.toggle('chosen', b.dataset.key === current))
    all('.views button', w).forEach((b, i) => b.classList.toggle('active', i === mode))
    $('.status', w).textContent =
      (selected ? '1 of ' : '') +
      list.length +
      ' item' +
      (list.length === 1 ? '' : 's') +
      ', 48.32 GB available'
    browser.className = 'browser mode' + mode
    browser.replaceChildren()
    if (mode === 3 && list.length) {
      const flow = document.createElement('div')
      flow.className = 'flow'
      const mid = Math.max(0, list.indexOf(selected))
      list.forEach((k, i) => {
        const diff = i - mid,
          b = document.createElement('button')
        b.innerHTML = icon(imageKey(k), 123)
        b.style.transform =
          'translateX(' +
          (diff * 68 + Math.sign(diff) * 53) +
          'px) rotateY(' +
          -Math.sign(diff) * 55 +
          'deg)'
        b.style.zIndex = 100 - Math.abs(diff)
        b.onclick = () => {
          selected = k
          draw()
        }
        b.ondblclick = () => openItem(k)
        flow.append(b)
      })
      browser.append(flow)
    }
    const box = document.createElement('div')
    box.className = mode ? 'rows' : 'tiles'
    browser.append(box)
    if (mode === 1 || mode === 3)
      box.innerHTML = '<div class="listhead">Name <span>Kind</span></div>'
    list.forEach((k) => {
      const b = document.createElement('button')
      b.className = 'tile' + (selected === k ? ' selected' : '')
      const kind = Object.hasOwn(apps, k)
        ? 'Application'
        : Object.hasOwn(files, k) || Object.hasOwn(trash, k)
        ? 'Text Document'
        : k === 'Aurora.jpg'
        ? 'JPEG image'
        : 'Folder'
      b.innerHTML =
        icon(imageKey(k), mode ? 16 : 64) +
        '<span>' +
        escapeHTML(label(k)) +
        '</span>' +
        (mode ? '<small>' + (mode === 2 ? (kind === 'Folder' ? '▶' : '') : kind) + '</small>' : '')
      b.onclick = () => {
        selected = k
        $('.selected', box)?.classList.remove('selected')
        b.classList.add('selected')
        if (mode === 2) {
          $('.column', browser)?.remove()
          const col = document.createElement('div')
          col.className = 'column'
          browser.append(col)
          for (const sub of items(k)) {
            let row = document.createElement('button')
            row.innerHTML = icon(imageKey(sub), 16) + ' ' + escapeHTML(label(sub))
            row.onclick = () => openItem(sub)
            col.append(row)
          }
          if (!col.children.length) col.innerHTML = icon(imageKey(k), 96)
        }
        if (mode === 3 && $('.flow', browser))
          all('button', $('.flow', browser)).forEach((btn, i) => {
            let diff = i - list.indexOf(k)
            btn.style.transform =
              'translateX(' +
              (diff * 68 + Math.sign(diff) * 53) +
              'px) rotateY(' +
              -Math.sign(diff) * 55 +
              'deg)'
            btn.style.zIndex = 100 - Math.abs(diff)
          })
      }
      b.ondblclick = () => openItem(k)
      b.onkeydown = (e) => {
        if (e.key === 'Enter') openItem(k)
      }
      b.oncontextmenu = (e) => {
        e.preventDefault()
        b.click()
        actions({ left: e.clientX, bottom: e.clientY })
      }
      box.append(b)
    })
  }
  function actions(anchor) {
    const opts = [
      ['New Folder…', newFolder],
      ['New Text Document', () => launch('TextEdit', null)],
    ]
    if (selected) opts.unshift(['Open', () => openItem(selected)])
    if (Object.hasOwn(files, selected))
      opts.push([
        'Move to Trash',
        () => {
          trash[selected] = files[selected]
          delete files[selected]
          selected = null
          sync()
        },
      ])
    if (w.folder === 'Trash')
      opts.push([
        'Empty Trash…',
        async () => {
          if (await question('Permanently erase all items in the Trash?', 'Empty Trash')) {
            trash = {}
            sync()
          }
        },
      ])
    menu(anchor, opts)
  }
  $('.action', w).onclick = (e) => actions(e.currentTarget)
  $('.look', w).onclick = () => {
    const k = selected || items(w.folder)[0]
    if (!k) return
    if (windows.has('QuickLook')) dismiss('QuickLook')
    const html = Object.hasOwn(files, k)
      ? '<pre>' + escapeHTML(files[k]) + '</pre>'
      : k === 'Aurora.jpg'
      ? '<img src="assets/Aurora.jpg" style="width:100%">'
      : '<div style="text-align:center">' +
        icon(imageKey(k), 128) +
        '<h2>' +
        escapeHTML(label(k)) +
        '</h2>' +
        (items(k).length ? items(k).length + ' items' : '') +
        '</div>'
    panel('QuickLook', escapeHTML(label(k)), 520, 370, html)
  }
  draw()
}
function panel(k, title, width, height, html, tools = '') {
  const w = make(k, title, width, height, tools)
  $('.content', w).innerHTML = html
  return w
}
apps.TextEdit = (name) => {
  const w = panel(
    'TextEdit',
    'Untitled',
    583,
    409,
    '<textarea spellcheck="true"></textarea>',
    '<button class="metal">New</button><button class="metal">Save</button><button class="metal fontMenu">Helvetica ▾</button><input type="number" min="8" max="96" value="14" style="width:50px"><div class="group"><button><b>B</b></button><button><em>I</em></button></div>'
  )
  const t = $('textarea', w),
    [fresh, saveBtn, font, bold, italic] = all('.tools button', w)
  let file
  w.openItem = async (n) => {
    if (
      file !== undefined &&
      t.value !== (files[file] || '') &&
      !(await question('Discard unsaved changes?', 'Discard'))
    )
      return
    file = n || null
    t.value = files[n] || ''
    $('.caption', w).textContent = file || 'Untitled'
    t.focus()
  }
  w.save = async () => {
    const n = file || (await ask('Save As:', 'Untitled.txt', 'Save'))?.trim()
    if (!n) return
    if (!valid(n)) return notice('Please choose another name.')
    if (!file && Object.hasOwn(files, n) && !(await question('Replace this document?', 'Replace')))
      return
    file = n
    files[n] = t.value
    sync()
    $('.caption', w).textContent = n
  }
  fresh.onclick = () => w.openItem(null)
  saveBtn.onclick = w.save
  font.onclick = () =>
    menu(
      font,
      ['Helvetica', 'Georgia', 'Courier'].map((name) => [
        name,
        () => {
          font.textContent = name + ' ▾'
          t.style.fontFamily = name
        },
      ])
    )
  $('input', w).oninput = (e) => (t.style.fontSize = e.target.value + 'px')
  bold.onclick = () => (t.style.fontWeight = bold.classList.toggle('active') ? 'bold' : 'normal')
  italic.onclick = () =>
    (t.style.fontStyle = italic.classList.toggle('active') ? 'italic' : 'normal')
  t.oninput = () => ($('.caption', w).textContent = (file || 'Untitled') + ' — Edited')
  w.unsaved = () => t.value !== (files[file] || '')
  w.openItem(name)
}
apps.Calculator = () => {
  const w = panel(
    'Calculator',
    'Calculator',
    275,
    345,
    '<output>0</output><div class="keys"></div>'
  )
  setupCalculator(w)
}
function setupCalculator(w) {
  let a = 0,
    op = '',
    reset = true
  const out = $('output', w)
  function press(v) {
    let n = Number(out.value)
    if (/[0-9.]/.test(v)) {
      if (reset || out.value === 'Error') out.value = '0'
      reset = false
      if (v === '.' && out.value.includes('.')) return
      out.value = out.value === '0' && v !== '.' ? v : out.value + v
      return
    }
    if (v === 'AC') {
      a = n = 0
      op = ''
    } else if (v === '±') n = -n
    else if (v === '%') n /= 100
    else {
      if (op && !reset) n = { '+': a + n, '−': a - n, '×': a * n, '÷': a / n }[op]
      a = n
      op = v === '=' ? '' : v
    }
    out.value = Number.isFinite(n) ? String(+n.toPrecision(12)) : 'Error'
    reset = true
  }
  for (let v of 'AC ± % ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 . ='.split(' ')) {
    const b = document.createElement('button')
    b.textContent = v
    b.onclick = () => press(v)
    $('.keys', w).append(b)
  }
  w.tabIndex = 0
  w.focus()
  w.onkeydown = (e) => {
    if (/^[0-9.+*/%=\-]$/.test(e.key) || e.key === 'Enter') {
      e.preventDefault()
      press({ '/': '÷', '*': '×', '-': '−', Enter: '=' }[e.key] || e.key)
    }
  }
}
apps.Terminal = () => {
  const w = panel(
    'Terminal',
    'Terminal — bash — 80×24',
    593,
    362,
    '<pre></pre><div><span></span><input autocomplete="off" spellcheck="false"></div>'
  )
  let cwd = 'Home'
  const out = $('pre', w),
    input = $('input', w),
    prompt = $('span', w)
  out.textContent = 'Last login: ' + new Date().toString().slice(0, 24) + ' on console\n'
  function update() {
    prompt.textContent = 'leopard-mac:' + (cwd === 'Home' ? '~' : label(cwd)) + ' leopard$ '
    input.focus()
    input.scrollIntoView({ block: 'nearest' })
  }
  input.onkeydown = (e) => {
    if (e.key !== 'Enter') return
    const [cmd, ...args] = input.value.trim().split(/ +/),
      arg = args.join(' ')
    out.textContent += prompt.textContent + input.value + '\n'
    input.value = ''
    let answer = ''
    switch (cmd) {
      case 'help':
        answer = 'ls  cd  pwd  cat  echo  whoami  date  sw_vers  open  clear  exit'
        break
      case 'ls':
        answer = items(arg || cwd).join('  ')
        break
      case 'cd':
        if (!arg || arg === '~' || arg === '..') cwd = 'Home'
        else if (folders.includes(arg)) cwd = arg
        else answer = 'No such directory'
        break
      case 'pwd':
        answer = '/Users/leopard' + (cwd === 'Home' ? '' : '/' + cwd)
        break
      case 'cat':
        answer = files[arg] ?? 'No such file'
        break
      case 'open':
        if (items(cwd).includes(arg) || Object.hasOwn(apps, arg)) openItem(arg)
        else answer = 'File not found'
        break
      case 'whoami':
        answer = 'leopard'
        break
      case 'echo':
        answer = arg
        break
      case 'date':
        answer = new Date().toString()
        break
      case 'sw_vers':
        answer = 'ProductName: Mac OS X\nProductVersion: 10.5.8\nBuildVersion: 9L31a'
        break
      case 'clear':
        out.textContent = ''
        break
      case 'exit':
        return dismiss('Terminal')
      case '':
        break
      default:
        answer = '-bash: ' + cmd + ': command not found'
    }
    if (answer) out.textContent += answer + '\n'
    update()
  }
  $('.content', w).onclick = update
  update()
}
apps.Safari = () => {
  const w = panel(
    'Safari',
    'Safari',
    796,
    498,
    '<div class="bookmarks"><button title="Home"><svg width="14" height="13" viewBox="0 0 14 13"><path stroke="#333" fill="none" d="M1 2Q4 1 7 3Q10 1 13 2V11Q10 10 7 12Q4 10 1 11ZM7 3V12"/></svg></button></div><div class="safariPage"><article><h1>' +
      apple +
      ' Mac OS X Leopard</h1><p>Welcome to Safari.</p><button class="aqua">Explore Applications</button></article></div>',
    arrows +
      '<button class="metal" aria-label="Reload" style="font: bold 16px Arial">↻</button><button class="metal" aria-label="Add bookmark">＋</button><input class="address" aria-label="Address"><input class="search" placeholder="Google">'
  )
  const [back, forward, reload, add] = all('.tools button', w)
  const search = $('.search', w),
    bar = $('.bookmarks', w)
  const external = document.createElement('a')
  external.textContent = 'Open in New Tab'
  bar.append(external)
  const view = webView({
    host: $('.safariPage', w),
    address: $('.address', w),
    back,
    forward,
    reload,
    external,
    home: 'about:leopard',
    search: 'https://www.google.com/search?q=',
    update(url, busy) {
      reload.textContent = busy ? '×' : '↻'
    },
  })
  const refresh = reload.onclick
  reload.onclick = () => (reload.textContent === '×' ? view.stop() : refresh())
  $('article button', w).onclick = () => launch('Finder', 'Applications')
  $('button', bar).onclick = () => view.visit('about:leopard')
  function bookmark(label, url) {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = () => view.visit(url)
    bar.insertBefore(button, external)
  }
  for (const [label, url] of Object.entries({
    Apple: 'www.apple.com',
    'Yahoo!': 'www.yahoo.com',
    'Google Maps': 'maps.google.com',
    YouTube: 'www.youtube.com',
    Wikipedia: 'www.wikipedia.org',
    News: 'news.google.com',
  }))
    bookmark(label, url)
  const saved = read('safariBookmarks', [])
  for (const url of saved) bookmark(new URL(url).hostname, url)
  add.onclick = () => {
    const url = view.current()
    if (url === 'about:leopard' || saved.includes(url)) return
    saved.push(url)
    save('safariBookmarks', saved)
    bookmark(new URL(url).hostname, url)
    bar.scrollLeft = bar.scrollWidth
  }
  search.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) view.visit(search.value, true)
  }
}
apps.Notes = () => {
  const w = panel('Notes', 'Stickies', 310, 234, '<textarea style="background:#fff596"></textarea>')
  const t = $('textarea', w)
  t.value = read('note', '')
  t.oninput = () => save('note', t.value)
  t.focus()
}
apps.iCal = () => {
  const w = panel(
    'iCal',
    'iCal',
    624,
    410,
    '',
    arrows + '<button class="metal">Today</button><b></b>'
  )
  let date = new Date(),
    events = read('events', {})
  function render() {
    const m = date.getMonth(),
      y = date.getFullYear(),
      body = $('.content', w)
    $('.tools b', w).textContent = date.toLocaleString('en-US', { month: 'long', year: 'numeric' })
    body.innerHTML = 'Sun Mon Tue Wed Thu Fri Sat'
      .split(' ')
      .map((s) => '<strong>' + s + '</strong>')
      .join('')
    for (let i = 1 - new Date(y, m, 1).getDay(); i <= new Date(y, m + 1, 0).getDate(); i++) {
      const b = document.createElement('button'),
        key = y + '-' + m + '-' + i
      if (i > 0) {
        b.innerHTML = i + '<br>' + escapeHTML(events[key] || '')
        if (new Date(y, m, i).toDateString() === new Date().toDateString())
          b.style.background = '#bbdbff'
        b.onclick = async () => {
          const v = await ask('Event', events[key] || '')
          if (v !== null) {
            events[key] = v
            save('events', events)
            render()
          }
        }
      }
      body.append(b)
    }
  }
  all('.tools button', w).forEach(
    (b, i) =>
      (b.onclick = () => {
        date = i === 2 ? new Date() : new Date(date.getFullYear(), date.getMonth() + i * 2 - 1, 1)
        render()
      })
  )
  render()
}
for (const k of ['Preview', 'iPhoto'])
  apps[k] = () => {
    const w = panel(
      k,
      k + ' — Aurora.jpg',
      675,
      474,
      '<img src="assets/Aurora.jpg" style="width:100%;display:block">',
      '<div class="group"><button>−</button><button>+</button><button>Actual Size</button></div><label class="aqua fileChoice">Choose File…<input type="file" accept="image/*"></label>'
    )
    let size = 100
    const img = $('.content img', w)
    all('.tools button', w).forEach(
      (b, i) =>
        (b.onclick = () => {
          size = i === 2 ? 0 : Math.max(25, (size || 100) + (i ? 25 : -25))
          img.style.width = size ? size + '%' : 'auto'
        })
    )
    $('input', w).onchange = (e) => {
      const f = e.target.files[0]
      if (f) {
        img.src = URL.createObjectURL(f)
        $('.caption', w).textContent = f.name
      }
    }
  }
apps.iTunes = () => {
  const w = panel(
    'iTunes',
    'iTunes',
    574,
    308,
    '<center>' +
      icon('iTunes', 104) +
      '<h3>Music Library</h3><label class="aqua fileChoice">Choose File…<input type="file" accept="audio/*"></label><p><audio></audio><button class="metal play" aria-label="Play or pause" disabled>▶</button> <input type="range" aria-label="Playback position" value="0" disabled> <output>0:00</output> <input type="range" aria-label="Volume" value="100" style="width:70px"></p></center>'
  )
  const audio = $('audio', w),
    play = $('.play', w)
  const [seek, volume] = all('[type=range]', w)
  let url
  play.onclick = () =>
    audio.paused ? audio.play().catch(() => notice('Cannot play this file.')) : audio.pause()
  audio.onplay = () => (play.textContent = 'Ⅱ')
  audio.onpause = () => (play.textContent = '▶')
  audio.onloadedmetadata = () => {
    play.disabled = seek.disabled = false
    seek.max = audio.duration
  }
  audio.ontimeupdate = () => {
    seek.value = audio.currentTime
    $('output', w).textContent =
      Math.floor(audio.currentTime / 60) +
      ':' +
      String(Math.floor(audio.currentTime % 60)).padStart(2, '0')
  }
  volume.oninput = () => (audio.volume = volume.value / 100)
  seek.oninput = () => (audio.currentTime = seek.value)
  w.cleanup = () => {
    audio.pause()
    if (url) URL.revokeObjectURL(url)
  }
  audio.onerror = () => notice('Cannot play this file.')
  $('input', w).onchange = (e) => {
    let f = e.target.files[0]
    if (f) {
      w.cleanup()
      play.disabled = seek.disabled = true
      url = URL.createObjectURL(f)
      audio.src = url
      $('h3', w).textContent = f.name
    }
  }
}
apps.Mail = () => {
  const w = panel(
    'Mail',
    'Mail — New Message',
    546,
    378,
    '<input placeholder="To:"><input placeholder="Subject:"><textarea placeholder="Message"></textarea>',
    '<button class="metal">Save Draft</button><button class="metal">Open in Mail…</button>'
  )
  const fields = all('.content input,textarea', w),
    draft = read('draft', [])
  fields.forEach((f, i) => (f.value = draft[i] || ''))
  const [saveBtn, send] = all('.tools button', w)
  saveBtn.onclick = () => {
    save(
      'draft',
      fields.map((f) => f.value)
    )
    $('.caption', w).textContent = 'Mail — Draft Saved'
  }
  send.onclick = () => {
    const [to, sub, body] = fields.map((f) => encodeURIComponent(f.value))
    location.href = 'mailto:' + to + '?subject=' + sub + '&body=' + body
  }
}
apps.Address = () => {
  const w = panel(
    'Address',
    'Address Book',
    456,
    338,
    '',
    '<button class="metal">+ Add Card</button><input class="search" placeholder="Search">'
  )
  let cards = read('cards', [])
  const field = $('input', w)
  function render() {
    const body = $('.content', w)
    body.replaceChildren()
    for (let c of cards.filter((c) => c.toLowerCase().includes(field.value.toLowerCase()))) {
      const p = document.createElement('p')
      p.textContent = c
      body.append(p)
    }
  }
  $('.metal', w).onclick = async () => {
    let c = await ask('Name and email or phone number')
    if (c) {
      cards.push(c)
      save('cards', cards)
      render()
    }
  }
  field.oninput = render
  render()
}
apps.Preferences = () => {
  const w = panel(
    'Preferences',
    'System Preferences',
    490,
    280,
    '<h3>Desktop & Screen Saver</h3><button class="aqua">Aurora</button> <label class="aqua fileChoice">Choose File…<input type="file" accept="image/*"></label><h3>Dock</h3><input type="range" min="32" max="86" value="64"> <label><input type="checkbox"> Magnification</label>'
  )
  const [pic, size, check] = all('input', w)
  check.checked = mag
  check.onchange = () => (mag = check.checked)
  size.oninput = () => document.body.style.setProperty('--size', 'min(4.95vw,' + size.value + 'px)')
  pic.onchange = () => {
    if (pic.files[0])
      document.body.style.backgroundImage = 'url(' + URL.createObjectURL(pic.files[0]) + ')'
  }
  $('.aqua', w).onclick = () => (document.body.style.backgroundImage = '')
}
apps.About = (k) =>
  panel(
    'About',
    k ? label(k) : 'About This Mac',
    316,
    312,
    '<center>' +
      (k && [...pinned, 'Notes'].includes(k)
        ? icon(k, 65)
        : apple.replace('width="20" height="18"', 'width="70" height="66"')) +
      '<h1>' +
      (k ? label(k) : 'Mac OS X') +
      '</h1>Version 10.5.8<hr><p><b>Processor</b> &nbsp; 2.4 GHz Intel Core 2 Duo</p><p><b>Memory</b> &nbsp; 2 GB 667 MHz DDR2 SDRAM</p><small>© 1983–2009 Apple Inc.</small></center>'
  )
apps.Help = () =>
  panel(
    'Help',
    'Mac Help',
    412,
    235,
    '<h3>Using your Mac</h3>Double-click a folder or file to open it. Click a Dock icon to launch or restore an application.<p>Use Spotlight to find applications and documents. TextEdit saves plain text in Documents in this browser.</p>Type help in Terminal for available commands.'
  )
init()
