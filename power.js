// Reload between shutdown and boot to release media, timers and embedded pages.
const machine = (() => {
  const system = document.currentScript.dataset.system
  const phone = system === 'phone'
  const classic = system === 'classic'
  const xp = system === 'xp'
  const host = phone || classic ? document.querySelector('#screen') : document.body
  const layer = document.createElement('div')
  layer.id = 'machine'
  layer.className = system
  const url = new URL(location.href)
  let state = 'ready', audio
  let paused = []
  // Hover alone may not unlock audio. Retry on the first desktop interaction.
  function enableAudio() {
    if (phone || url.searchParams.get('sound') === 'off' || !window.AudioContext) return false
    try {
      audio ??= new AudioContext()
      if (audio.state !== 'running') {
        if (navigator.userActivation && !navigator.userActivation.isActive) return false
        audio.resume().catch(() => {})
      }
      return true
    } catch { return false }
  }
  if (system === 'leopard') {
    for (const event of ['click', 'keydown']) {
      window.addEventListener(event, enableAudio, { capture: true, once: true })
    }
  }
  function chime(kind) {
    if (!enableAudio()) return
    try {
      if (kind === 'dock' || kind === 'dockClick') {
        const click = kind === 'dockClick'
        const t = audio.currentTime
        const end = t + (click ? .045 : .024)
        const osc = audio.createOscillator(), gain = audio.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(click ? 1050 : 1650, t)
        osc.frequency.exponentialRampToValueAtTime(click ? 280 : 620, t + .009)
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(click ? .095 : .055, t + .001)
        gain.gain.exponentialRampToValueAtTime(.0001, end)
        osc.connect(gain).connect(audio.destination)
        osc.start(t)
        osc.stop(end)
        return
      }
      const tones = kind === 'error' ? [330, 247] :
        kind === 'stop' ? [659, 494, 392, 330] :
        xp ? [392, 523, 659, 784, 587] : classic ? [880] : [175, 262, 349, 440, 523]
      const spacing = kind === 'error' ? .085 : xp ? .145 : .012
      const duration = kind === 'error' || classic ? .28 : 1.05
      tones.forEach((frequency,i) => {
        const osc = audio.createOscillator(), gain = audio.createGain()
        const t = audio.currentTime + i*spacing
        osc.frequency.value = frequency
        gain.gain.setValueAtTime(0,t)
        gain.gain.linearRampToValueAtTime(.033,t+.015)
        gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
        osc.connect(gain).connect(audio.destination)
        osc.start(t)
        osc.stop(t+duration)
      })
    } catch { /* Audio is optional on offline pages. */ }
  }
  const spinner = '<i class="rotor"></i>'
  const logo = '<svg width="78" height="90" viewBox="0 0 20 19" fill="currentColor"><path d="M14 0Q14 4 10 4Q10 1 14 0M10 5.1C7 3.6 3.3 4.1 2.9 9c-.2 3.8 2.7 8.8 4.6 8.8 1.2 0 1.5-.7 2.9-.7s1.9.7 3 .7c1.4 0 3.1-2.5 3.9-4.5-3.7-1.5-4-5.6-.9-7.4-2.2-2.9-5.1-1.2-6.4-.8"/></svg>'
  const happy = `<svg width="32" height="32" viewBox="0 0 32 32" shape-rendering="crispEdges">
    <path d="M6 1h20v1h1v23h-2v5H7v-5H5V2h1z"/>
    <path fill="white" d="M6 2h20v22H6zM8 25h16v4H8z"/>
    <path d="M8 4h16v14H8zM17 21h7v1h-7zM8 21h2v2H8z"/>
    <path fill="white" d="M9 5h14v12H9z"/>
    <path d="M12 7h1v2h-1zM19 7h1v2h-1zM16 7h1v5h-2v-1h1zM12 12h1v1h-1zM19 12h1v1h-1zM13 13h6v1h-6z"/>
  </svg>`
  function show(next, html, phase = '') {
    state = next
    layer.dataset.phase = phase
    layer.innerHTML = html
    if (!layer.isConnected) {
      document.activeElement?.blur()
      paused = [...host.children].filter(el => !el.inert && el.tagName !== 'SCRIPT')
      paused.forEach(el => el.inert = true)
      host.append(layer)
    }
    layer.querySelector('button')?.focus({preventScroll:true})
  }
  function finish() {
    state = 'ready'
    layer.remove()
    paused.forEach(el => el.inert = false)
    paused = []
  }
  function standby() {
    // iPhone already starts on its swipe-to-unlock screen.
    if (phone) return finish()
    let panel
    if (classic) {
      panel = `<div class="greeting">${happy}<div>Macintosh is locked.</div>
        <button>Unlock</button></div>`
    } else if (xp) {
      panel = `<div class="xp-login">
        <div>${pic('windows-off', 54)}<strong>Windows<sup>xp</sup></strong>请单击您的用户名开始</div>
        <button>${pic('user', 54)}Administrator</button>
      </div>`
    } else {
      panel = `<div class="mac-login">${logo}<strong>Mac OS X</strong>
        <button><img src="assets/Users.png" alt="" width="76" height="76">Leopard</button>
        <small>Click to unlock</small></div>`
    }
    show('locked', panel, 'locked')
    layer.querySelector('button').onclick = finish
  }
  function boot() {
    function stage(html, phase, duration, next = standby) {
      show('boot', html, phase)
      setTimeout(next, duration)
    }
    if (!xp) chime('boot')
    if (classic) stage(happy, 'happy', 1450, () =>
      stage('<div class="greeting">Welcome to Macintosh.</div>', 'welcome', 1250))
    else if (xp) stage(`<div class="xp-mark"><img src="${asset('windows-off.png')}"><small>Microsoft<sup>®</sup></small>Windows<sup>xp</sup></div><div class="marquee"><i></i></div><small>Copyright © Microsoft Corporation</small>`, 'splash', 2300, () =>
      { chime('boot'); stage('<em>欢迎使用</em>', 'welcome', 1250) })
    else stage(logo + spinner, 'apple', 2450)
  }
  function shutdown(restart = false) {
    if (state !== 'ready') return
    if (xp) chime('stop')
    if (xp) show('stop', '<em>正在保存设置…</em>', 'welcome')
    else if (classic) show('stop', '<div class="greeting">' + (restart ? 'Restarting…' : 'Shutting down…') + '</div>', 'welcome')
    else show('stop', spinner, 'stop')
    if (xp) setTimeout(() => layer.querySelector('em').textContent = restart ? 'Windows 正在重新启动…' : 'Windows 正在关机…', 800)
    setTimeout(() => {
      // Consume this flag once, without changing the URL or adding a Back entry.
      history.replaceState({ ...history.state, oldosBoot: system }, '')
      location.reload()
    }, xp ? 1900 : 1450)
  }
  window.addEventListener('keydown', e => {
    if (state === 'ready') return
    e.stopImmediatePropagation()
    if (state !== 'locked' && ['Enter', ' '].includes(e.key)) e.preventDefault()
  }, true)
  if (history.state?.oldosBoot === system) {
    const { oldosBoot, ...rest } = history.state
    history.replaceState(rest, '')
    boot()
  }
  return {shutdown, chime, get state() { return state }}
})()
