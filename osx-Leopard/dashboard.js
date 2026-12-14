// The modal keeps Finder shortcuts and desktop clicks out of the widget layer.
apps.Dashboard = () => {
  const board = document.createElement('dialog')
  board.id = 'dashboard'
  board.ariaLabel = 'Dashboard'
  board.innerHTML = `<div class="widgets">
    <section class="world"><div class="dial"><i></i><i></i><i></i></div><strong>Local Time</strong></section>
    <section class="forecast"><button aria-label="Next city"></button><div><span>☀</span><b></b></div><small>Offline forecast</small><button aria-label="Change temperature unit">°C</button></section>
    <section class="tearoff"><div><button aria-label="Previous month">‹</button><b></b><button aria-label="Next month">›</button></div><div class="dates"></div></section>
    <section class="sticky"><strong>Stickies</strong><textarea aria-label="Sticky note" placeholder="Type a note…"></textarea></section>
    <section class="widgetCalc" data-app="Calculator"><div>Calculator</div><output>0</output><div class="keys"></div></section>
  </div><button class="exitBoard" aria-label="Close Dashboard">×</button>`
  document.body.append(board)
  board.showModal()
  const find = selector => $(selector,board)
  const holder = find('.widgets')
  const layout = read('widgetPositions', {})
  let z = 1
  const compact = matchMedia('(max-width: 820px), (max-height: 580px)')
  function position(widget, x, y) {
    const left = Math.min(holder.clientWidth-widget.offsetWidth, Math.max(0,x))
    const top = Math.min(holder.clientHeight-widget.offsetHeight, Math.max(0,y))
    widget.style.left = left + 'px'
    widget.style.top = top + 'px'
  }
  function resizeWidgets() {
    for (const w of holder.children) {
      const coords = layout[w.className]
      if (coords && !compact.matches) position(w,...coords)
    }
  }
  resizeWidgets()
  window.addEventListener('resize',resizeWidgets)
  for (const w of holder.children) {
    w.onpointerdown = e => {
      w.style.zIndex = ++z
      if (compact.matches || e.button || e.target.closest('textarea,button,output')) return
      const x = w.offsetLeft-e.clientX, y = w.offsetTop-e.clientY
      w.setPointerCapture(e.pointerId)
      w.onpointermove = ev => position(w,x+ev.clientX,y+ev.clientY)
      w.onlostpointercapture = () => {
        w.onpointermove = null
        layout[w.className] = [w.offsetLeft,w.offsetTop]
        save('widgetPositions',layout)
      }
    }
  }
  const dial = find('.dial')
  for (let n=1; n<=12; n++) {
    const mark = document.createElement('span')
    mark.textContent = n
    mark.style.left = 50 + 39*Math.sin(n*Math.PI/6) + '%'
    mark.style.top = 50 - 39*Math.cos(n*Math.PI/6) + '%'
    dial.append(mark)
  }
  const today = new Date()
  const month = new Date(today.getFullYear(), today.getMonth(), 1)
  function calendar(delta) {
    month.setMonth(month.getMonth()+delta)
    find('.tearoff b').textContent = month.toLocaleDateString('en-US',{month:'long',year:'numeric'})
    const days = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate()
    const dates = find('.dates')
    dates.innerHTML = [...'SMTWTFS'].map(n => '<b>'+n+'</b>').join('') + '<span></span>'.repeat(month.getDay())
    for (let i=1; i<=days; i++) {
      const day = document.createElement('span')
      day.textContent = i
      if (new Date(month.getFullYear(),month.getMonth(),i).toDateString() === today.toDateString()) day.className = 'today'
      dates.append(day)
    }
  }
  calendar(0)
  find('.tearoff button').onclick = () => calendar(-1)
  find('.tearoff button:last-child').onclick = () => calendar(1)
  const tick = () => {
    const d = new Date()
    const angles = [d.getHours()*30+d.getMinutes()/2, d.getMinutes()*6,d.getSeconds()*6]
    all('i',dial).forEach((hand,i) => hand.style.transform = 'rotate('+angles[i]+'deg)')
  }
  tick()
  const timer = setInterval(tick,1000)
  const cities = [['Cupertino',23,'☀'],['Shanghai',18,'☁'],['London',12,'☂'],['Tokyo',21,'☀']]
  let city = read('widgetCity',0), fahrenheit = read('widgetF',false)
  function forecast() {
    const [name,temp,symbol] = cities[city]
    find('.forecast button').textContent = name + '  ›'
    find('.forecast span').textContent = symbol
    find('.forecast b').textContent = (fahrenheit ? Math.round(temp*1.8+32) : temp) + '°'
    find('.forecast button:last-child').textContent = fahrenheit ? '°F' : '°C'
  }
  find('.forecast button').onclick = () => {
    city = (city+1)%cities.length
    save('widgetCity',city)
    forecast()
  }
  find('.forecast button:last-child').onclick = () => {
    fahrenheit = !fahrenheit
    save('widgetF',fahrenheit)
    forecast()
  }
  forecast()
  const note = find('textarea')
  note.value = read('widgetNote','')
  note.oninput = () => save('widgetNote', note.value)
  setupCalculator(find('.widgetCalc'))
  find('.exitBoard').onclick = () => board.close()
  board.onclick = e => {
    if (e.target === board || e.target === holder) board.close()
  }
  board.onclose = () => {
    clearInterval(timer)
    window.removeEventListener('resize',resizeWidgets)
    $('#dDashboard').classList.remove('running')
    board.remove()
  }
}
document.addEventListener('keydown', e => {
  if (e.key !== 'F12' || e.repeat || e.target.closest('dialog:not(#dashboard)')) return
  e.preventDefault()
  if ($('#dashboard')) $('#dashboard').close()
  else launch('Dashboard')
})
