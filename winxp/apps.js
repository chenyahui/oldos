let files = JSON.parse(localStorage.xpFiles || '[]')
function commit(next) {
  try {
    localStorage.xpFiles = JSON.stringify(next)
  } catch {
    notice('浏览器存储空间不足，请导出文件。')
    return false
  }
  files = next
  windows.forEach((w) => w.refresh?.())
  return true
}
function download(name, url) {
  let a = document.createElement('a')
  a.download = name
  a.href = url
  a.click()
}
function launch(id, file) {
  if (
    [
      'docs',
      'pc',
      'disk',
      'system',
      'bin',
      'net',
      'control',
      'recent',
      'pics',
      'music',
      'search',
    ].includes(id)
  )
    return explorer(id)
  if (id === 'cd') return notice('请将磁盘插入驱动器 D:。')
  return {
    taskmgr: taskManager,
    note: notepad,
    spider: spider,
    calc: calculator,
    paint: paint,
    display: display,
    run: run,
    cmd: terminal,
    media: player,
    ie: internet,
    help: help,
  }[id]?.(file)
}
function explorer(initial) {
  let w = win(initial, 724, 475),
    back = [],
    next = [],
    id = initial
  w.body.innerHTML = `<div class="bar"><button>${pic('back', 24)}后退</button><button>${pic(
    'forward',
    24
  )}</button><button>${pic('up', 24)}</button>│<button>${pic(299, 23)}搜索</button><button>${pic(
    318,
    24
  )}文件夹</button>│<button>${pic(358, 23)} ▾</button></div>
 <form class="bar"> 地址(D) <input><button>${pic(
   'forward'
 )}转到</button></form><div class="explorer"><aside></aside><article></article></div><div class="status"></div>`
  let area = w.body.querySelector('article'),
    side = w.body.querySelector('aside'),
    address = w.body.querySelector('input')
  function go(k) {
    if (!k) return
    if (k !== id) {
      back.push(id)
      next = []
      id = k
    }
    render()
  }
  let actions = [
    () => {
      if (back.length) {
        next.push(id)
        id = back.pop()
        render()
      }
    },
    () => {
      if (next.length) {
        back.push(id)
        id = next.pop()
        render()
      }
    },
    () => go(id === 'system' ? 'disk' : ['pics', 'music'].includes(id) ? 'docs' : 'pc'),
    () => go('search'),
    () => (side.hidden = !side.hidden),
    () => area.classList.toggle('small'),
  ]
  w.body.querySelectorAll('div.bar button').forEach((b, i) => (b.onclick = actions[i]))
  address.form.onsubmit = (e) => {
    e.preventDefault()
    let k = Object.keys(apps).find((k) => apps[k][0] === address.value)
    if (/^c:[\\/]windows[\\/]?$/i.test(address.value)) go('system')
    else if (/^c:/i.test(address.value)) go('disk')
    else if (k) launch(k)
    else notice('找不到指定的路径。')
  }
  let newFile = [
    ['新建文本文档', () => launch('note')],
    ['新建图片', () => launch('paint')],
  ]
  menus(w, {
    '文件(F)': [...newFile, null, ['关闭', w.quit]],
    '编辑(E)': [
      ['全选', () => area.querySelectorAll('.entry').forEach((b) => b.classList.add('selected'))],
    ],
    '查看(V)': [
      ['刷新', () => render()],
      ['切换视图', actions[5]],
    ],
    '收藏(A)': [['我的文档', () => go('docs')]],
    '工具(T)': [['控制面板', () => go('control')]],
    '帮助(H)': [['帮助和支持', help]],
  })
  function render() {
    let title = apps[id][0]
    w.rename(title)
    address.value = id === 'disk' ? 'C:\\' : title
    side.innerHTML = ''
    area.innerHTML = ''
    function group(label, entries) {
      let block = document.createElement('div')
      block.innerHTML = `<b>${pic('pullup')}${label}</b>`
      side.append(block)
      entries.forEach(([icon, text, fn]) => {
        let b = document.createElement('button')
        b.innerHTML = pic(icon) + text
        b.onclick = fn
        block.append(b)
      })
    }
    let destinations = (ids) => ids.map((k) => [apps[k][1], apps[k][0], () => go(k)])
    group(
      id === 'bin' ? '回收站任务' : '系统任务',
      id === 'bin'
        ? [
            [
              360,
              '清空回收站',
              async () => {
                if (await question('永久删除回收站中的所有文件吗？'))
                  commit(files.filter((f) => !f.trash))
              },
            ],
            [318, '还原所有项目', () => commit(files.map((f) => ({ ...f, trash: false })))],
          ]
        : [
            [676, '查看系统信息', help],
            [358, '控制面板', () => go('control')],
            [238, '更改一个设置', display],
          ]
    )
    group('其它位置', destinations(['pc', 'net', 'docs', 'pics', 'bin'].filter((k) => k !== id)))
    group('详细信息', [[apps[id][1], title, () => render()]])
    function heading(text) {
      area.insertAdjacentHTML('beforeend', '<h4>' + text + '</h4>')
    }
    function entry(icon, text, fn, items = []) {
      let b = document.createElement('button')
      b.className = 'entry'
      b.innerHTML = pic(icon, 40) + '<span>' + esc(text) + '</span>'
      area.append(b)
      b.onclick = () => choose(b)
      bindIcon(b, fn)
      b.oncontextmenu = (e) => {
        e.stopPropagation()
        menu(e.clientX, e.clientY, [['打开', fn], ...items])
      }
    }
    function links(...ids) {
      for (let k of ids)
        entry(apps[k][1], apps[k][0], () =>
          ['pc', 'disk', 'system', 'docs', 'music', 'pics', 'control'].includes(k)
            ? go(k)
            : launch(k)
        )
    }
    if (id === 'pc') {
      heading('文件存储在这台计算机上')
      links('docs')
      heading('硬盘')
      links('disk')
      heading('有可移动存储的设备')
      links('cd')
    }
    if (id === 'system') links('note', 'calc', 'paint', 'cmd', 'media', 'ie')
    if (id === 'disk') {
      links('docs', 'control')
      links('system')
    }
    if (id === 'docs') links('pics', 'music')
    if (id === 'music') links('media')
    if (id === 'control') links('display', 'net', 'help')
    if (id === 'net') {
      heading('网络连接')
      entry(693, '本地连接', () => notice(navigator.onLine ? '状态：已连接' : '状态：已断开'))
    }
    if (id === 'pics')
      for (let name of wallpapers.slice(0, -1)) entry(551, name, () => display(name))
    if (id === 'search') {
      let q = document.createElement('input')
      q.className = 'field'
      q.placeholder = '输入文件名'
      area.append(q, document.createElement('br'))
      q.oninput = () =>
        area
          .querySelectorAll('button')
          .forEach((b) => (b.hidden = !b.textContent.includes(q.value)))
    }
    if (['docs', 'pics', 'recent', 'bin', 'search'].includes(id))
      for (let f of files) {
        if (!!f.trash !== (id === 'bin') || (id === 'pics' && f.type !== 'paint')) continue
        let restore = () => commit(files.map((x) => (x === f ? { ...x, trash: false } : x)))
        entry(
          apps[f.type][1],
          f.name,
          () => (f.trash ? restore() : launch(f.type, f)),
          f.trash
            ? [
                ['还原', restore],
                [
                  '永久删除',
                  async () => {
                    if (await question('永久删除？')) commit(files.filter((x) => x !== f))
                  },
                ],
              ]
            : [
                [
                  '重命名',
                  async () => {
                    let n = (await ask('重命名', f.name))?.trim()
                    if (n && !files.some((x) => x.name === n))
                      commit(files.map((x) => (x === f ? { ...x, name: n } : x)))
                  },
                ],
                ['删除', () => commit(files.map((x) => (x === f ? { ...x, trash: true } : x)))],
              ]
        )
      }
    w.body.querySelector('.status').textContent = area.querySelectorAll('button').length + ' 个对象'
    area.oncontextmenu = (e) =>
      !e.target.matches('input') && menu(e.clientX, e.clientY, [...newFile, ['刷新', render]])
  }
  w.refresh = render
  render()
}
function notepad(file) {
  let w = win('note', 610, 415),
    name = file?.name,
    dirty = false
  let a = document.createElement('textarea')
  a.className = 'paper'
  a.spellcheck = false
  a.wrap = 'off'
  a.value = file?.data || ''
  w.body.append(a)
  let title = () => w.rename((name || '无标题') + ' - 记事本')
  title()
  a.oninput = () => (dirty = true)
  const store = editorSave(
    w,
    'note',
    () => name,
    () => a.value,
    (n) => {
      name = n
      dirty = false
      title()
    },
    () => dirty
  )
  function edit(op) {
    a.focus()
    document.execCommand(op)
  }
  async function find() {
    let q = await ask('查找内容')
    if (q) {
      let i = a.value.indexOf(q, a.selectionEnd)
      if (i < 0) i = a.value.indexOf(q)
      if (i < 0) return notice('找不到 ' + q)
      a.focus()
      a.setSelectionRange(i, i + q.length)
    }
  }
  menus(w, {
    '文件(F)': [
      ['新建　Ctrl+N', () => notepad()],
      ['打开...', () => explorer('docs')],
      ['保存　Ctrl+S', () => store()],
      ['另存为...', () => store(true)],
      [
        '导出到本机',
        () =>
          download(
            name || '无标题.txt',
            'data:text/plain;charset=utf-8,' + encodeURIComponent(a.value)
          ),
      ],
      null,
      ['退出', w.quit],
    ],
    '编辑(E)': [
      ['撤销', () => edit('undo')],
      ['剪切', () => edit('cut')],
      ['复制', () => edit('copy')],
      [
        '粘贴',
        async () => {
          try {
            editText(await navigator.clipboard.readText())
          } catch {
            notice('请使用 Ctrl+V 粘贴')
          }
        },
      ],
      ['查找...', find],
      ['全选', () => a.select()],
      ['时间/日期', () => editText(new Date().toLocaleString())],
    ],
    '格式(O)': [
      ['自动换行', () => (a.wrap = a.wrap === 'off' ? 'soft' : 'off')],
      [
        '字体大小...',
        async () => {
          const size = await ask('字号', parseInt(a.style.fontSize) || 16)
          if (+size > 0) a.style.fontSize = Math.min(96, Math.max(8, +size)) + 'px'
        },
      ],
    ],
    '查看(V)': [['状态栏', () => (status.hidden = !status.hidden)]],
    '帮助(H)': [['关于记事本', help]],
  })
  function editText(text) {
    a.setRangeText(text, a.selectionStart, a.selectionEnd, 'end')
    dirty = true
    a.focus()
  }
  let status = document.createElement('div')
  w.body.append(status)
  status.className = 'status'
  status.hidden = true
  a.onkeyup = a.onclick = () => {
    let l = a.value.slice(0, a.selectionStart).split('\n')
    status.textContent = `第 ${l.length} 行，第 ${l.at(-1).length + 1} 列`
  }
  a.onclick()
  a.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey) {
      let fn = {
        s: () => store(e.shiftKey),
        f: find,
        n: () => notepad(),
        o: () => explorer('docs'),
      }[e.key.toLowerCase()]
      if (fn) {
        e.preventDefault()
        fn()
      }
    } else if (e.key === 'Tab') {
      e.preventDefault()
      editText('\t')
    }
  }
  a.focus()
}
function calculator() {
  let w = win('calc', 274, 271, true),
    v = '0',
    lhs = 0,
    op = '',
    fresh = true,
    mem = 0
  w.body.innerHTML = '<div class="calc"><input readonly value="0"><div></div></div>'
  let input = w.body.querySelector('input'),
    grid = input.nextSibling
  function press(k) {
    let x = Number(v),
      fmt = (n) => (Number.isFinite(n) ? String(+n.toPrecision(13)) : '错误')
    if (/^[0-9.]$/.test(k)) {
      if (fresh || !Number.isFinite(x)) {
        v = '0'
        fresh = false
      }
      if (k === '.' && !v.includes('.')) v += '.'
      else if (k !== '.' && v.length < 15) v = v === '0' ? k : v + k
    } else if (['+', '-', '*', '/', '='].includes(k)) {
      if (op && !fresh) {
        v = fmt({ '+': lhs + x, '-': lhs - x, '*': lhs * x, '/': lhs / x }[op])
      }
      lhs = Number(v)
      op = k === '=' ? '' : k
      fresh = true
    } else if (k === 'Backspace') {
      if (!fresh) v = v.slice(0, -1).replace(/^-$|^$/, '0')
    } else if (k === 'C' || k === 'CE') {
      v = '0'
      fresh = true
      if (k === 'C') op = ''
    } else if (k === 'MC') mem = 0
    else if (k === 'MS') mem = x
    else if (k === 'M+') mem += x
    else {
      v = fmt({ sqrt: Math.sqrt(x), '1/x': 1 / x, '+/-': -x, '%': (lhs * x) / 100, MR: mem }[k])
      fresh = k === 'MR' ? false : fresh
    }
    input.value = v
    grid.firstChild.textContent = mem ? 'M' : ''
  }
  grid.innerHTML = '<span></span>'
  for (let key of 'Backspace CE C MC 7 8 9 / sqrt MR 4 5 6 * % MS 1 2 3 - 1/x M+ 0 +/- . + ='.split(
    ' '
  )) {
    let b = document.createElement('button')
    b.className = 'btn'
    b.textContent = key
    b.onclick = () => press(key)
    grid.append(b)
  }
  menus(w, {
    '编辑(E)': [
      [
        '复制',
        () => {
          input.select()
          document.execCommand('copy')
        },
      ],
    ],
    '查看(V)': [['✓ 标准型', () => press('C')]],
    '帮助(H)': [['关于计算器', help]],
  })
  w.tabIndex = -1
  w.focus()
  w.onkeydown = (e) => {
    let k = { Enter: '=', Escape: 'C', Delete: 'CE' }[e.key] || e.key
    if (/^[0-9.+*/%=-]$/.test(k) || ['C', 'CE', 'Backspace'].includes(k)) {
      e.preventDefault()
      press(k)
    }
  }
}

function pick(accept, fn) {
  let input = document.createElement('input')
  input.type = 'file'
  input.accept = accept
  input.onchange = () => {
    if (input.files[0]) fn(input.files[0])
  }
  input.click()
}
function paint(file) {
  let w = win('paint', 770, 550),
    name = file?.name,
    undo = [],
    tool = 0,
    color = 'black',
    dirty = false
  let title = () => w.rename((name || '无标题') + ' - 画图')
  title()
  w.body.innerHTML = `<div class="studio"><aside></aside><article><canvas width="640" height="360"></canvas></article></div><div class="palette"></div><div class="status">要获得帮助，请在“帮助”菜单中单击“帮助主题”。</div>`
  let canvas = w.body.querySelector('canvas'),
    ctx = canvas.getContext('2d', { willReadFrequently: true }),
    side = w.body.querySelector('aside'),
    palette = w.body.querySelector('.palette')
  function clear() {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 640, 360)
  }
  clear()
  function load(url) {
    let img = new Image()
    img.onload = () => {
      let s = Math.min(640 / img.width, 360 / img.height, 1)
      clear()
      ctx.drawImage(img, 0, 0, img.width * s, img.height * s)
    }
    img.src = url
  }
  if (file) load(file.data)
  function snapshot() {
    undo.push(ctx.getImageData(0, 0, 640, 360))
    if (undo.length > 18) undo.shift()
    dirty = true
  }
  function revert() {
    if (undo.length) ctx.putImageData(undo.pop(), 0, 0)
  }
  const store = editorSave(
    w,
    'paint',
    () => name,
    () => canvas.toDataURL(),
    (n) => {
      name = n
      dirty = false
      title()
    },
    () => dirty
  )
  menus(w, {
    '文件(F)': [
      ['新建', () => paint()],
      ['打开...', () => explorer('pics')],
      [
        '导入图片...',
        () =>
          pick('image/*', (f) => {
            let r = new FileReader()
            r.onload = () => {
              snapshot()
              load(r.result)
            }
            r.readAsDataURL(f)
          }),
      ],
      ['保存', () => store()],
      ['另存为...', () => store(true)],
      ['导出 PNG', () => download(name || '无标题.png', canvas.toDataURL())],
      null,
      ['退出', w.quit],
    ],
    '编辑(E)': [['撤销', revert]],
    '查看(V)': [
      ['工具箱', () => (side.hidden = !side.hidden)],
      ['颜料盒', () => (palette.hidden = !palette.hidden)],
    ],
    '图像(I)': [
      [
        '清除图像',
        () => {
          snapshot()
          clear()
        },
      ],
    ],
    '帮助(H)': [['帮助主题', help]],
  })
  ;['铅笔', '橡皮', '刷子', '文字', '直线', '矩形', '椭圆', '实心矩形', '实心椭圆', '取色'].forEach(
    (t, i) => {
      let b = document.createElement('button')
      b.ariaLabel = t
      b.textContent = '✎▱✐A╱□○■●⌖'[i]
      side.append(b)
      b.onclick = () => {
        side.children[tool].className = ''
        tool = i
        b.className = 'chosen'
      }
    }
  )
  side.firstChild.click()
  let size = document.createElement('input')
  size.type = 'range'
  size.min = 1
  size.max = 25
  size.value = 2
  size.ariaLabel = '线宽'
  side.append(size)
  for (let hex of '000000 808080 800000 808000 008000 008080 000080 800080 808040 004040 0080ff 004080 4000ff 804000 ffffff c0c0c0 ff0000 ffff00 00ff00 00ffff 0000ff ff00ff ffff80 00ff80 80ffff 8080ff ff0080 ff8040'.split(
    ' '
  )) {
    let b = document.createElement('button')
    b.style.background = '#' + hex
    palette.append(b)
    b.onclick = () => {
      palette.querySelector('.chosen')?.classList.remove('chosen')
      color = '#' + hex
      b.className = 'chosen'
    }
  }
  palette.firstChild.click()
  canvas.onpointerdown = async (e) => {
    if (e.button !== 0) return
    let x = e.offsetX,
      y = e.offsetY
    if (tool === 9) {
      let rgb = ctx.getImageData(x, y, 1, 1).data
      color = 'rgb(' + rgb.slice(0, 3).join(',') + ')'
      side.firstChild.click()
      return
    }
    const text = tool === 3 ? await ask('输入文字') : null
    if (tool === 3 && !text) return
    snapshot()
    ctx.fillStyle = ctx.strokeStyle = tool === 1 ? 'white' : color
    ctx.lineWidth = +size.value * (tool === 1 ? 6 : tool === 2 ? 3 : 1)
    ctx.lineCap = 'round'
    if (tool === 3) {
      ctx.font = '20px sans-serif'
      ctx.fillText(text, x, y)
      return
    }
    let lastX = x,
      lastY = y
    function draw(dx, dy) {
      let a = x + dx,
        b = y + dy
      ctx.beginPath()
      if (tool >= 4) ctx.putImageData(undo.at(-1), 0, 0)
      if (tool <= 4) {
        ctx.moveTo(tool === 4 ? x : lastX, tool === 4 ? y : lastY)
        ctx.lineTo(a, b)
        lastX = a
        lastY = b
      } else if (tool === 5 || tool === 7) ctx.rect(x, y, dx, dy)
      else
        ctx.ellipse(x + dx / 2, y + dy / 2, Math.abs(dx / 2), Math.abs(dy / 2), 0, 0, Math.PI * 2)
      if (tool >= 7) ctx.fill()
      else ctx.stroke()
    }
    draw(0, 0)
    drag(e, draw)
  }
  w.tabIndex = -1
  w.focus()
  w.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey) {
      if (e.key === 'z') {
        e.preventDefault()
        revert()
      }
      if (e.key === 's') {
        e.preventDefault()
        store()
      }
    }
  }
}
const wallpapers = ['Bliss.bmp', 'Ascent.jpg', 'Autumn.jpg', 'Azul.jpg', '无']
function display(value) {
  let w = win('display', 405, 477, true)
  w.body.innerHTML = `<div class="pad displayPrefs"><div class="tmTabs"><button class="current">桌面</button><button>屏幕保护程序</button></div><section><div class="monitor" style="width:196px;height:148px;border:12px ridge #dad8d2;border-radius:8px;margin:15px auto;background:#004e98 center/100% 100%"><canvas hidden></canvas></div><div class="wallSettings">背景(K)：<br><form class="field backgrounds" role="radiogroup" aria-label="背景">${wallpapers
    .map(
      (n, i) =>
        `<label><input type="radio" name="wallpaper" value="${n}"><span>${
          ['蓝天白云', '攀登', '秋天', '阿苏尔', '(无)'][i]
        }</span></label>`
    )
    .join(
      ''
    )}</form></div><div class="saverSettings" hidden></div></section><p align="right"><button class="btn">确定</button> <button class="btn">取消</button> <button class="btn">应用(A)</button></p></div>`
  const applySaver = screenSaver.bind(w)
  let chosen = value || bg
  function preview() {
    w.body.querySelector('.monitor').style.backgroundImage =
      chosen === '无' ? 'none' : 'url("' + asset(chosen) + '")'
  }
  for (const radio of w.body.querySelectorAll('.backgrounds input')) {
    radio.checked = radio.value === chosen
    radio.onchange = () => {
      chosen = radio.value
      preview()
    }
  }
  preview()
  w.body.querySelectorAll('p button').forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i !== 1) {
          localStorage.xpBg = bg = chosen
          applySaver()
          wallpaper()
        }
        if (i !== 2) w.quit()
      })
  )
}
function command(s) {
  let key =
    {
      'spider.exe': 'spider',
      notepad: 'note',
      mspaint: 'paint',
      iexplore: 'ie',
      explorer: 'pc',
      wmplayer: 'media',
      'desk.cpl': 'display',
    }[s] || s
  if (!Object.hasOwn(apps, key)) return false
  launch(key)
  return true
}
function run() {
  let w = win('run', 405, 178, true)
  w.body.innerHTML = `<form class="pad">${pic(
    743,
    32
  )}　请输入程序或文件夹的名称，Windows 将为您打开它。<p class="row">打开(O)：<input class="field" required></p><div align="right"><button class="btn">确定</button> <button class="btn" type="button">取消</button></div></form>`
  let a = w.body.querySelector('input')
  a.focus()
  a.form.onsubmit = (e) => {
    e.preventDefault()
    if (
      command(
        a.value
          .trim()
          .toLowerCase()
          .replace(/\.exe$/, '')
      )
    )
      w.quit()
    else classicError(a.value.trim())
  }
  a.form.querySelector('[type=button]').onclick = w.quit
}
function terminal() {
  let w = win('cmd', 660, 370),
    path = 'C:\\Documents and Settings\\Administrator'
  w.body.style.cssText =
    'background:black;color:#ccc;font:14px monospace;white-space:pre-wrap;overflow-wrap:anywhere'
  w.body.innerHTML =
    '<div>Microsoft Windows XP [版本 5.1.2600]\n(C) 版权所有 1985-2001 Microsoft Corp.\n\n</div><form class="row"><span></span><input style="background:none;border:none;outline:0;flex:1;min-width:0" autocomplete="off" spellcheck="false"></form>'
  let a = w.body.querySelector('input'),
    out = w.body.firstChild,
    label = a.previousSibling
  function update() {
    label.textContent = path + '>'
    a.value = ''
    a.focus()
    w.body.scrollTop = w.body.scrollHeight
  }
  update()
  w.body.onclick = () => a.focus()
  a.form.onsubmit = (e) => {
    e.preventDefault()
    let raw = a.value.trim(),
      s = raw.toLowerCase()
    out.textContent += label.textContent + raw + '\n'
    if (s === 'exit') return w.quit()
    if (s === 'cls') out.textContent = ''
    else if (s === 'cd..' || s === 'cd ..') path = path.slice(0, path.lastIndexOf('\\')) || 'C:'
    else if (s === 'cd\\' || s === 'cd \\') path = 'C:'
    else if (s.startsWith('cd ')) path += '\\' + raw.slice(3)
    else if (s.startsWith('echo ')) out.textContent += raw.slice(5) + '\n'
    else if (s === 'dir')
      out.textContent +=
        '我的文档\n' +
        files
          .filter((f) => !f.trash)
          .map((f) => f.name)
          .join('\n') +
        '\n'
    else if (s === 'help')
      out.textContent += 'CD  CLS  DIR  ECHO  EXIT  VER  NOTEPAD  MSPAINT  CALC  EXPLORER\n'
    else if (s === 'ver') out.textContent += 'Microsoft Windows XP [版本 5.1.2600]\n'
    else if (s && !command(s.replace(/\.exe$/, '')))
      out.textContent += '"' + raw + '" 不是内部或外部命令。\n'
    update()
  }
}
function help() {
  let w = win('help', 465, 332)
  w.body.innerHTML = `<div style="background:linear-gradient(#0754be,#198bea);padding:20px;font:26px Arial;color:white">${pic(
    'windows-off',
    48
  )} Microsoft <b>Windows</b><sup style="color:orange">xp</sup></div><div class="pad"><b>Windows XP Professional　中文版</b><p>双击桌面图标打开程序。右键单击桌面，选择“属性”可更换背景。</p><p>记事本和画图的文件保存在当前浏览器的“我的文档”。右键单击文件可以重命名或删除。请使用“文件”菜单导出重要内容。</p>此 HTML 模拟环境仅支持内置程序。<button class="btn" style="float:right">确定</button></div>`
  w.body.querySelector('button').onclick = w.quit
}

function internet() {
  const w = win('ie', 790, 534)
  w.body.classList.add('ie6')
  w.body.innerHTML = `<div class="bar">
    <button>${pic('back', 24)}后退 ▾</button><button title="前进">${pic('forward', 24)} ▾</button>
    <button title="停止">${pic('stop', 22)}</button><button title="刷新">${pic(
    'refresh',
    22
  )}</button>
    <button title="主页">${pic('home', 22)}</button>│<button>${pic(299, 22)}搜索</button>
    <button>${pic(744, 22)}收藏夹</button><button title="历史记录">${pic('history', 22)}</button>
  </div>
  <div class="bar">地址(D) ${pic('ie')}<input aria-label="地址"><button>${pic(
    'forward'
  )}转到</button></div>
  <div class="iePane"><div hidden></div><div class="iePage"><center>
    <h1>${pic('ie', 56)} Internet Explorer</h1>
    <form><input class="field" required> <button class="btn">网页搜索</button></form>
    <p><button>example.com</button>　<button>www.wikipedia.org</button></p>
  </center></div></div>
  <div class="status">${pic('earth')} <span></span><a>在新标签页打开</a>　│　Internet</div>`
  const [back, forward, stop, reload, home, search, favorites, recent, go] =
    w.body.querySelectorAll('.bar button')
  const [address, q] = w.body.querySelectorAll('input')
  const list = w.body.querySelector('.iePane > div')
  const view = webView({
    host: w.body.querySelector('.iePage'),
    address,
    back,
    forward,
    reload,
    external: w.body.querySelector('a'),
    home: 'about:home',
    search: 'https://www.bing.com/search?q=',
    update(url, busy) {
      w.rename(
        (url === 'about:home' ? '主页' : new URL(url).hostname) + ' - Microsoft Internet Explorer'
      )
      w.body.querySelector('.status span').textContent = busy ? '正在打开网页…' : '完成'
      stop.disabled = !busy
    },
  })
  function show(title, urls) {
    list.hidden = false
    list.innerHTML = '<button style="float:right">×</button><b></b><hr>'
    list.firstChild.onclick = () => (list.hidden = true)
    list.querySelector('b').textContent = title
    for (const url of urls) {
      const b = document.createElement('button')
      b.textContent = url
      b.onclick = () => view.visit(url)
      list.append(b, document.createElement('br'))
    }
  }
  const saved = () => JSON.parse(localStorage.xpFav || '[]')
  function add() {
    localStorage.xpFav = JSON.stringify([...new Set([...saved(), view.current()])])
    favorites.onclick()
  }
  favorites.onclick = () => show('收藏夹', saved())
  recent.onclick = () => show('历史记录', view.urls.slice().reverse())
  stop.onclick = view.stop
  home.onclick = () => view.visit('about:home')
  search.onclick = () => {
    home.onclick()
    q.focus()
  }
  go.onclick = () => view.visit(address.value)
  q.form.onsubmit = (e) => {
    e.preventDefault()
    view.visit(q.value)
  }
  for (const b of w.body.querySelectorAll('center p button'))
    b.onclick = () => view.visit(b.textContent)
  menus(w, {
    '文件(F)': [
      ['新建窗口', internet],
      ['关闭', w.quit],
    ],
    '编辑(E)': [
      [
        '全选地址',
        () => {
          address.focus()
          address.select()
        },
      ],
    ],
    '查看(V)': [
      ['主页', home.onclick],
      ['刷新', reload.onclick],
      ['历史记录', recent.onclick],
    ],
    '收藏(A)': [
      ['添加到收藏夹', add],
      ['收藏夹', favorites.onclick],
    ],
    '工具(T)': [['搜索', search.onclick]],
    '帮助(H)': [['关于', help]],
  })
}
function player() {
  let w = win('media', 620, 452),
    url
  w.body.innerHTML = `<div style="background:linear-gradient(#3f649e,#132e59);padding:10px;color:white;font:bold italic 16px Arial">${pic(
    846,
    24
  )} Windows Media Player</div><video playsinline style="background:#080e18;flex:1;min-height:0;width:100%"></video><div class="transport">
    <button class="btn">打开媒体文件...</button>
    <button class="play" aria-label="播放或暂停">▶</button>
    <input type="range" aria-label="播放进度" disabled value="0">
    <output>0:00</output>
    <input type="range" aria-label="播放音量" style="width:74px">
    <button class="btn" aria-label="全屏">全屏</button>
  </div><div class="status"><span>就绪</span></div>`
  let v = w.body.querySelector('video'),
    label = w.body.querySelector('span')
  v.volume = volume
  w.cleanup = () => {
    v.pause()
    if (url) URL.revokeObjectURL(url)
  }
  v.onerror = () => (label.textContent = '浏览器不支持此媒体格式')
  let open = () =>
    pick('audio/*,video/*', (f) => {
      w.cleanup()
      label.textContent = f.name
      v.src = url = URL.createObjectURL(f)
      v.play().catch(() => {})
    })
  const [browse, play, full] = w.body.querySelectorAll('button')
  const [seek, level] = w.body.querySelectorAll('input')
  browse.onclick = open
  play.onclick = () => (v.src ? (v.paused ? v.play().catch(() => {}) : v.pause()) : open())
  v.onplay = () => (play.textContent = 'Ⅱ')
  v.onpause = () => (play.textContent = '▶')
  level.value = volume * 100
  level.oninput = () => (v.volume = level.value / 100)
  v.onvolumechange = () => (level.value = v.volume * 100)
  v.onloadedmetadata = () => {
    seek.disabled = false
    seek.max = v.duration
  }
  v.ontimeupdate = () => {
    seek.value = v.currentTime
    w.body.querySelector('output').textContent =
      Math.floor(v.currentTime / 60) + ':' + String(Math.floor(v.currentTime % 60)).padStart(2, '0')
  }
  seek.oninput = () => (v.currentTime = seek.value)
  full.onclick = () => w.body.classList.toggle('theater')
  w.onkeydown = (e) => {
    if (e.key === 'Escape') w.body.classList.remove('theater')
  }
  menus(w, {
    '文件(F)': [
      ['打开...', open],
      ['退出', w.quit],
    ],
    '播放(P)': [
      ['播放/暂停', play.onclick],
      [
        '停止',
        () => {
          v.pause()
          v.currentTime = 0
        },
      ],
    ],
    '帮助(H)': [['关于', help]],
  })
}

function editorSave(w, type, getName, data, saved, isDirty) {
  const text = type === 'note',
    ext = text ? '.txt' : '.png'
  function store(as = false, closing = false) {
    let name = getName()
    async function write(n) {
      n = n.trim()
      if (!n) return false
      if (!n.endsWith(ext)) n += ext
      if (
        files.some((f) => f.name === n) &&
        (n !== name || as) &&
        !(await question('文件已存在。要替换它吗？'))
      )
        return false
      if (!commit([{ name: n, type, data: data() }, ...files.filter((f) => f.name !== n)]))
        return false
      saved(n)
      if (closing) w.quit()
      return true
    }
    if (name && !as) return write(name)
    let d = document.createElement('dialog')
    d.className = 'dialog'
    d.innerHTML = `<div class="caption">${pic(
      apps[type][1]
    )}<strong>另存为</strong><button class="close">×</button></div>
 <form class="pad"><div class="row">保存到(I)：<div class="field">${pic(57)} 我的文档</div></div>
 <article class="field" style="height:150px;overflow:auto;margin:10px 0"></article>
 <div class="row">文件名(N)：<input class="field" required>　<button class="btn">保存(S)</button></div>
 <div class="row" style="margin-top:6px">保存类型： <div class="field">${
   text ? '文本文档 (*.txt)' : 'PNG (*.png)'
 }</div>　<button type="button" class="btn">取消</button></div></form>`
    let a = d.querySelector('input')
    a.value = name || (text ? '新建文本文档.txt' : '新建位图图像.png')
    for (let f of files.filter((f) => !f.trash && f.type === type)) {
      let b = document.createElement('button')
      b.type = 'button'
      b.className = 'entry'
      b.innerHTML = pic(apps[type][1]) + esc(f.name)
      b.onclick = () => {
        a.value = f.name
        a.focus()
      }
      d.querySelector('article').append(b)
    }
    d.querySelectorAll('.close,form > .row [type=button]').forEach(
      (b) => (b.onclick = () => d.close())
    )
    a.form.onsubmit = async (e) => {
      e.preventDefault()
      if (await write(a.value)) d.close()
    }
    d.onclose = () => d.remove()
    document.body.append(d)
    d.showModal()
    a.focus()
    a.select()
  }
  w.isDirty = isDirty
  w.guard = () => {
    if (!isDirty()) return true
    let d = document.createElement('dialog')
    d.className = 'dialog'
    d.innerHTML = `<div class="caption"><strong>${
      apps[type][0]
    }</strong><button class="close">×</button></div><div class="pad">${pic(
      747,
      32
    )}　是否保存对“${esc(
      getName() || '无标题'
    )}”的更改？<p align="center"><button class="btn">是(Y)</button> <button class="btn">否(N)</button> <button class="btn">取消</button></p></div>`
    d.querySelectorAll('button').forEach(
      (b, i) =>
        (b.onclick = () => {
          d.close()
          if (i === 1) store(false, true)
          if (i === 2) {
            w.guard = null
            w.quit()
          }
        })
    )
    d.onclose = () => d.remove()
    document.body.append(d)
    d.showModal()
    d.querySelector('.btn').focus()
    return false
  }
  return store
}

$('footer').oncontextmenu = e => menu(e.clientX, e.clientY, [
  ['任务管理器(K)', taskManager],
  ['显示桌面(D)', desktop],
  null,
  ['经典错误弹窗（演示）', () => classicError('OldOS.exe')],
])

function classicError(program) {
  machine.chime('error')
  const d = document.createElement('dialog')
  d.className = 'dialog errorBox'
  d.setAttribute('aria-label', 'Windows 错误')
  d.innerHTML = `<div class="caption"><strong>${esc(program)}</strong><button class="close" aria-label="关闭">×</button></div>
    <div class="pad"><div class="row"><b>×</b><label>Windows 找不到文件“${esc(program)}”。请确定文件名是否正确后，再试一次。要搜索文件，请单击「开始」按钮，然后单击「搜索」。</label></div>
    <button class="btn">确定</button></div>`
  document.body.append(d)
  d.showModal()
  d.querySelector('.btn').focus()
  d.querySelectorAll('button').forEach(b => b.onclick = () => d.close())
  const ghosts = []
  d.onclose = () => {
    ghosts.forEach(g => g.remove())
    d.remove()
  }
  d.firstChild.onpointerdown = e => {
    if (e.target.closest('button')) return
    const {left, top, width, height} = d.getBoundingClientRect()
    // Modal dialogs center in the top layer. Anchor copies to the same viewport coordinates.
    d.style.margin = '0'
    d.style.left = left + 'px'
    d.style.top = top + 'px'
    let prevX = 0, prevY = 0
    drag(e, (x, y) => {
      if (!d.open) return
      if (Math.hypot(x-prevX, y-prevY) > 12 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const copy = d.cloneNode(true)
        copy.inert = true
        copy.setAttribute('aria-hidden', 'true')
        copy.style.zIndex = 100000
        document.body.append(copy)
        ghosts.push(copy)
        if (ghosts.length > 16) ghosts.shift().remove()
        prevX = x
        prevY = y
      }
      d.style.left = Math.max(0, Math.min(innerWidth-width, left+x)) + 'px'
      d.style.top = Math.max(0, Math.min(innerHeight-height, top+y)) + 'px'
    }, () => {
      for (const g of ghosts.splice(0)) {
        g.animate([{opacity:1},{opacity:0}], 380).onfinish = () => g.remove()
      }
    })
  }
}

function taskManager() {
  const existing = windows.find(w => w.dataset.program === 'taskmgr')
  if (existing) return focusWin(existing)
  const w = win('taskmgr', 470, 438)
  const names = {note:'notepad',calc:'calc',paint:'mspaint',spider:'spider',cmd:'cmd',media:'wmplayer',ie:'iexplore',taskmgr:'taskmgr'}
  const find = s => w.querySelector(s)
  w.body.innerHTML = `<div class="tm"><div class="tmTabs"><button>应用程序</button><button>进程</button><button>性能</button></div>
    <section><div class="tmList"></div><div class="tmActions"><button class="btn">结束任务(E)</button> <button class="btn">切换至(S)</button> <button class="btn">新任务(N)…</button></div>
    <div class="tmCharts" hidden><fieldset><legend>CPU 使用记录</legend><canvas width="400" height="94"></canvas></fieldset>
    <fieldset><legend>内存使用记录</legend><canvas width="400" height="94"></canvas></fieldset><p></p></div></section>
    <div class="tmStatus"></div></div>`
  const list = find('.tmList'), actions = find('.tmActions'), charts = find('.tmCharts')
  const [end,activate,create] = actions.children
  let tab = 0, selected, cpu = 0, memory = 0, signature
  function switchTo() {
    if (!selected?.isConnected) return
    w.min()
    focusWin(selected)
  }
  function render() {
    const rows = windows.filter(a => tab === 1 || a !== w)
    if (!rows.includes(selected)) selected = rows[0]
    end.disabled = activate.disabled = !selected
    const key = JSON.stringify([tab, rows.map(a => [a.pid,a.task.ariaLabel,a.hidden]),selected?.pid])
    if (signature === key) return
    signature = key
    list.innerHTML = tab === 0 ? '<div><span>任务</span><span>状态</span></div>' :
      '<div><span>映像名称</span><span>PID</span><span>用户名</span></div>'
    for (const a of rows) {
      const b = document.createElement('button')
      b.innerHTML = tab === 0 ?
        '<span>' + a.task.innerHTML + '</span><span>正在运行</span>' :
        `<span>${names[a.dataset.program] || 'explorer'}.exe</span><span>${a.pid}</span><span>Administrator</span>`
      b.classList.toggle('picked', a === selected)
      b.onclick = () => {
        selected = a
        list.querySelector('.picked')?.classList.remove('picked')
        b.classList.add('picked')
      }
      b.ondblclick = switchTo
      list.append(b)
    }
  }
  end.onclick = () => {
    if (selected?.isConnected) selected.quit()
    if (w.isConnected) render()
  }
  activate.onclick = switchTo
  create.onclick = () => run()
  const tabs = [...find('.tmTabs').children]
  tabs.forEach((b,i) => b.onclick = () => {
    tab = i
    tabs.forEach(t => t.classList.toggle('current', t === b))
    list.hidden = actions.hidden = i === 2
    charts.hidden = i !== 2
    end.textContent = i === 1 ? '结束进程(E)' : '结束任务(E)'
    render()
  })
  const history = [[], []]
  function sample() {
    cpu = Math.min(100, Math.floor(windows.filter(a => !a.hidden).length*3 + Math.random()*13))
    memory = Math.min(512, 93 + windows.length*13 + Math.floor(Math.random()*4))
    find('.tmStatus').textContent = `进程数: ${windows.length}　　 CPU 使用: ${cpu}%　　 内存: ${memory} / 512 MB（模拟）`
    find('.tmCharts p').textContent = `物理内存 (KB)　　 总数 524288　　 可用 ${(512-memory)*1024}`
    charts.querySelectorAll('canvas').forEach((canvas,i) => {
      const ctx = canvas.getContext('2d'), values = history[i]
      values.push(i ? memory/512 : cpu/100)
      if (values.length > 101) values.shift()
      ctx.clearRect(0,0,400,94)
      ctx.strokeStyle = '#20ff30'
      ctx.beginPath()
      values.forEach((v,j) => ctx.lineTo(400-(values.length-1-j)*4, 93-v*92))
      ctx.stroke()
    })
  }
  tabs[0].click()
  sample()
  const timer = setInterval(sample, 1000)
  const observer = new MutationObserver(render)
  observer.observe(tasks, {childList:true, subtree:true})
  w.cleanup = () => { clearInterval(timer); observer.disconnect() }
}
