// Each column runs from its covered cards to the exposed bottom card.
function spiderDeal(suits) {
  const stock = Array.from({ length: 104 }, (_, i) => ({
    rank: (i % 13) + 1,
    suit: Math.floor(i / 13) % suits,
    up: false,
  }))
  for (let i = stock.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[stock[i], stock[j]] = [stock[j], stock[i]]
  }
  const columns = Array.from({ length: 10 }, (_, i) => {
    const pile = stock.splice(0, i < 4 ? 6 : 5)
    pile.at(-1).up = true
    return pile
  })
  return { columns, stock, done: [], suits }
}

function spiderRun(pile, start) {
  if (!pile[start]?.up) return false
  for (let i = start + 1; i < pile.length; i++) {
    if (pile[i].suit !== pile[i - 1].suit || pile[i].rank !== pile[i - 1].rank - 1)
      return false
  }
  return true
}

function spiderFits(columns, from, index, to) {
  const bottom = columns[to].at(-1)
  return from !== to && (!bottom || bottom.rank === columns[from][index].rank + 1)
}

function spiderCollect(game) {
  const runs = []
  for (const [col, pile] of game.columns.entries()) {
    while (pile.length) {
      pile.at(-1).up = true
      if (pile.length < 13 || !spiderRun(pile, pile.length - 13)) break
      game.done.push(pile.at(-1).suit)
      const cards = pile.splice(-13)
      runs.push({ col, cards, index: pile.length })
    }
  }
  return runs
}

function spider() {
  const w = win('spider', 900, 640)
  const symbols = '♠♥♣♦', ranks = ['', 'A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K']
  const levels = { 1: '初级（单花色）', 2: '中级（双花色）', 4: '高级（四花色）' }
  w.body.innerHTML = `<div class="sp-table">
    <div class="sp-columns"></div>
    <div class="sp-bottom"><div class="sp-done"></div><button class="sp-stock"></button></div>
  </div><div class="sp-status" aria-live="polite"></div>`
  const table = w.body.firstChild, board = table.querySelector('.sp-columns')
  const stock = table.querySelector('.sp-stock'), status = w.body.lastChild
  let game, initial, selected, target, gesture, moves, hintIndex
  const history = []
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let collecting

  function face(card) {
    const { rank, suit } = card
    const symbol = symbols[suit], label = ranks[rank] + symbol
    const corner = '<b>' + label + '</b>'
    let center = symbol
    if (rank > 10) center = '♞♛♚'[rank - 11]
    else if (rank > 1) {
      const points = []
      if (rank <= 3) points.push([50, 10], [50, 90])
      else {
        const rows = rank <= 5 ? 2 : rank <= 8 ? 3 : 4
        for (let i = 0; i < rows; i++) {
          const y = 10 + 80 * i / (rows - 1)
          points.push([25, y], [75, y])
        }
      }
      if ([3, 5, 9].includes(rank)) points.push([50, 50])
      if (rank === 7 || rank === 8) points.push([50, 30])
      if (rank === 8) points.push([50, 70])
      if (rank === 10) points.push([50, 24], [50, 76])
      center = points.map(([x, y]) =>
        `<i style="left:${x}%;top:${y}%">${symbol}</i>`
      ).join('')
    }
    return `<div class="sp-card ${suit % 2 ? 'red' : ''}" aria-label="${label}">
      ${corner}<span>${center}</span>${corner}</div>`
  }
  function render(runs = []) {
    collecting = null
    table.querySelector('.sp-win')?.remove()
    // Restore departing cards only in the view, including chained runs in one pile.
    const columns = game.columns.slice()
    for (const { col, cards } of runs.slice().reverse()) columns[col] = columns[col].concat(cards)
    board.innerHTML = columns.map((pile, col) =>
      `<div class="sp-pile" data-col="${col}">${pile.map(card =>
        card.up ? face(card) : '<div class="sp-card back"></div>').join('')}</div>`
    ).join('')
    table.querySelector('.sp-done').innerHTML = game.done.map(suit => face({ rank: 13, suit })).join('')
    stock.disabled = !game.stock.length
    stock.title = '发牌 (D)　剩余 ' + game.stock.length / 10 + ' 次'
    stock.innerHTML = '<div class="sp-card back"></div>'.repeat(game.stock.length / 10)
    status.innerHTML = `<span>${levels[game.suits]}</span><span>得分 ${500 - moves + game.done.length * 100}</span>
      <span>步数 ${moves}</span><span>完成 ${game.done.length}/8</span>`
    layout()
  }
  function layout() {
    for (const pile of board.children) {
      const width = pile.clientWidth
      const available = Math.max(0, pile.clientHeight - width * 1.4)
      const offsets = Array.from(pile.children, card => card.classList.contains('back') ? .15 : .31)
      const total = offsets.slice(0, -1).reduce((a, b) => a + b, 0)
      const step = Math.min(width, available / total)
      let y = 0
      Array.from(pile.children).forEach((card, i) => {
        card.style.top = y + 'px'
        y += offsets[i] * step
      })
    }
  }
  function finishDeal() {
    if (collecting) return
    for (const animation of board.getAnimations({ subtree: true })) animation.finish()
  }

  function animateDeal(opening) {
    if (reducedMotion.matches) return
    const origin = stock.getBoundingClientRect()
    const flights = []
    for (const [col, pile] of Array.from(board.children).entries()) {
      const cards = opening ? Array.from(pile.children) : [pile.lastElementChild]
      cards.forEach((card, row) => {
        const rect = card.getBoundingClientRect()
        const dx = origin.right - rect.right
        const dy = origin.top - rect.top
        flights.push({ card, dx, dy, order: row * 10 + col })
      })
    }
    for (const { card, dx, dy, order } of flights) {
      const angle = card.classList.contains('back') ? 0 : 180
      const flight = card.animate([
        { transform: `translate(${dx}px, ${dy}px) rotateY(${angle}deg)`, zIndex: 3 },
        { transform: `translate(${dx * .22}px, ${dy * .22 - 18}px) rotateY(${angle}deg)`, offset: .55, zIndex: 3 },
        { transform: 'translate(0, 0) rotateY(0deg)', zIndex: 3 },
      ], {
        duration: opening ? 270 : 320,
        delay: order * (opening ? 27 : 60),
        fill: 'backwards',
        easing: 'ease-out',
      })
      flight.onfinish = () => card.classList.remove('dealing')
      card.classList.add('dealing')
    }
  }

  function animateCollection(runs, dealing) {
    const done = table.querySelector('.sp-done')
    const flights = []
    runs.forEach(({ col, index }, group) => {
      const slot = done.children[game.done.length - runs.length + group]
      slot.style.visibility = 'hidden'
      const dest = slot.getBoundingClientRect()
      // Fly the ace first so the king lands face up on top.
      const cards = Array.from(board.children[col].children).slice(index, index + 13).reverse()
      cards.forEach((card, i) => {
        const rect = card.getBoundingClientRect()
        flights.push({ card, dx: dest.left - rect.left, dy: dest.top - rect.top, i, group })
      })
    })
    for (const { card, dx, dy, i, group } of flights) {
      collecting = card.animate([
        { transform: 'none', zIndex: 5 + i },
        { transform: `translate(${dx * .5}px,${dy * .5 - 45}px) rotate(-10deg)`, offset: .5, zIndex: 5 + i },
        { transform: `translate(${dx}px,${dy}px)`, zIndex: 5 + i },
      ], {
        duration: 360, delay: (dealing ? 880 : 80) + group * 180 + i * 40,
        easing: 'ease-in-out', fill: 'forwards',
      })
    }
    collecting.onfinish = e => {
      if (collecting !== e.target) return
      render()
      if (game.done.length === 8) celebrate()
    }
  }

  function celebrate() {
    const page = document.createElement('div')
    page.className = 'sp-win'
    page.innerHTML = `<div aria-hidden="true">♠ <strong>♥</strong> ♣ <strong>♦</strong></div>
      <h2>恭喜，你赢了！</h2><p>${levels[game.suits]} · 已收齐 8 组牌</p>
      <b>得分 ${1300 - moves}　步数 ${moves}</b>
      <div><button class="btn">新游戏</button> <button class="btn">重玩本局</button></div>`
    table.append(page)
    const [next, replay] = page.querySelectorAll('button')
    next.onclick = () => start(game.suits)
    replay.onclick = () => start(game.suits, true)
    if (w.classList.contains('focus')) next.focus({ preventScroll: true })
    if (reducedMotion.matches) return
    // Stagger bursts around the results so the controls stay accessible.
    for (let n = 0; n < 10; n++) {
      const x = (n % 2 ? 84 : 16) + Math.random() * 12 - 6
      const y = 12 + Math.random() * 58
      const color = ['#ffe16a', '#80edff', '#ff8585', '#bcff87', '#f0adff'][n % 5]
      for (let i = 0; i < 24; i++) {
        const spark = document.createElement('i')
        spark.style.cssText = `left:${x}%;top:${y}%;color:${color}`
        page.append(spark)
        const angle = i * Math.PI / 12, radius = i % 2 ? 17 : 11
        const dx = Math.cos(angle) * radius, dy = Math.sin(angle) * radius
        spark.animate([
          { transform: 'scale(1.6)', opacity: 0 },
          { opacity: 1, offset: .05 },
          { transform: `translate(${dx}cqmin,${dy}cqmin)`, opacity: 1, offset: .6 },
          { transform: `translate(${dx * 1.2}cqmin,${dy * 1.2 + 7}cqmin)`, opacity: 0 },
        ], { duration: 1150, delay: n * 360, fill: 'backwards', easing: 'ease-out' })
          .onfinish = () => spark.remove()
      }
    }
  }

  function highlight(source, dest) {
    finishDeal()
    selected = source
    target?.classList.remove('sp-target')
    target = board.children[dest]
    target?.classList.add('sp-target')
    board.querySelectorAll('.picked').forEach(el => el.classList.remove('picked'))
    if (source) Array.from(board.children[source.col].children).slice(source.index)
      .forEach(el => el.classList.add('picked'))
  }
  async function start(suits, replay = false) {
    if (gesture || (moves && game.done.length < 8 && !await question('放弃本局进度并重新开始吗？'))) return
    if (!replay) initial = spiderDeal(suits)
    game = structuredClone(initial)
    moves = hintIndex = history.length = 0
    highlight()
    render()
    animateDeal(true)
  }
  function play(action, dealing = false) {
    history.push(structuredClone(game))
    if (history.length > 200) history.shift()
    action()
    const runs = spiderCollect(game)
    moves++
    hintIndex = 0
    highlight()
    const animate = runs.length && !reducedMotion.matches
    render(animate ? runs : [])
    if (animate) animateCollection(runs, dealing)
    if (dealing) animateDeal(false)
    if (!animate && game.done.length === 8) celebrate()
  }
  function undo() {
    if (gesture || !history.length) return
    game = history.pop()
    moves++
    hintIndex = 0
    highlight()
    render()
  }
  function deal() {
    if (gesture || collecting || !game.stock.length) return
    if (game.columns.some(p => !p.length)) return notice('请先填满所有空列，再发牌。')
    play(() => game.columns.forEach(p => p.push({ ...game.stock.pop(), up: true })), true)
  }
  function move(source, to) {
    if (!source || !spiderFits(game.columns, source.col, source.index, to)) return false
    play(() => game.columns[to].push(...game.columns[source.col].splice(source.index)))
    return true
  }
  function hint() {
    if (gesture || collecting || game.done.length === 8) return
    const choices = []
    game.columns.forEach((pile, col) => {
      for (let index = pile.length - 1; spiderRun(pile, index); index--) {
        game.columns.forEach((dest, to) => {
          if (!spiderFits(game.columns, col, index, to) || (!dest.length && !index)) return
          const priority = dest.at(-1)?.suit === pile[index].suit ? 2 : dest.length ? 1 : 0
          choices.push({ col, index, to, priority })
        })
      }
    })
    choices.sort((a, b) => b.priority - a.priority)
    if (!choices.length) return notice(game.stock.length ? '没有可移动的牌，请发牌。' : '没有可移动的牌，可撤销或重新开局。')
    const choice = choices[hintIndex++ % choices.length]
    highlight(choice, choice.to)
  }
  board.onpointerdown = e => {
    if (gesture || collecting || e.button !== 0) return
    finishDeal()
    const pile = e.target.closest('.sp-pile')
    if (!pile) return
    const col = Number(pile.dataset.col)
    const index = Array.from(pile.children).indexOf(e.target.closest('.sp-card'))
    const source = spiderRun(game.columns[col], index) ? { col, index } : null
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, col, source }
    board.setPointerCapture(e.pointerId)
  }
  function destination(e) {
    const rect = board.getBoundingClientRect()
    if (e.clientY < rect.top || e.clientY > rect.bottom || e.clientX < rect.left || e.clientX >= rect.right) return -1
    return Math.floor((e.clientX - rect.left) * 10 / rect.width)
  }
  board.onpointermove = e => {
    const g = gesture
    if (g?.id !== e.pointerId || !g.source) return
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    if (!g.cards) {
      if (Math.hypot(dx, dy) < 5) return
      highlight(g.source)
      g.cards = board.querySelectorAll('.picked')
    }
    g.cards.forEach(card => card.style.transform = `translate(${dx}px,${dy}px)`)
  }
  board.onlostpointercapture = () => {
    if (gesture) {
      gesture = null
      highlight()
      render()
    }
  }
  board.onpointerup = e => {
    const g = gesture
    if (g?.id !== e.pointerId) return
    gesture = null
    const to = destination(e)
    if (g.cards) {
      g.cards.forEach(card => card.style.transform = '')
      if (to < 0 || !move(g.source, to)) highlight()
    } else if (to === g.col && !move(selected, to)) {
      highlight(selected?.col === to && selected.index === g.source?.index ? null : g.source)
    }
  }
  stock.onclick = deal
  menus(w, {
    '游戏(G)': [
      ['新游戏　F2', () => start(game.suits)],
      ['重新玩本局', () => start(game.suits, true)], null,
      ...Object.entries(levels).map(([n, label]) => [label, () => start(Number(n))]),
      null, ['退出', w.quit],
    ],
    '帮助(H)': [['玩法说明', () => notice('拖动纸牌，或先点选再点目标列。可接在大一点的任意花色牌下，空列可放任意牌。只有同花色连续降序的牌可一起移动。从 K 到 A 集齐同花色后自动移走，收齐 8 组获胜。点击右下角牌堆发牌。提示会选中可移动的牌，并用黄色标出目标列。')]],
  })
  for (const [label, action] of [['撤销(Z)', undo], ['提示(M)', hint], ['发牌(D)', deal]]) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = action
    w.body.firstChild.insertBefore(b, w.body.firstChild.lastChild)
  }
  function keyboard(e) {
    if (!w.classList.contains('focus') || document.querySelector('dialog[open]') || !popup.hidden || gesture) return
    const key = e.key.toLowerCase()
    const action = e.ctrlKey || e.metaKey ? (key === 'z' && undo) :
      { f2: () => start(game.suits), m: hint, d: deal, z: undo, escape: () => highlight() }[key]
    if (action && !e.altKey) {
      e.preventDefault()
      if (!e.repeat) action()
    }
  }
  document.addEventListener('keydown', keyboard)
  const observer = new ResizeObserver(layout)
  observer.observe(board)
  w.cleanup = () => {
    observer.disconnect()
    document.removeEventListener('keydown', keyboard)
  }
  start(1)
}
