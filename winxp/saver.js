// Both the monitor in Display Properties and the full desktop use the same renderer.
function animateSaver(canvas, mode, text) {
  const ctx = canvas.getContext('2d')
  const logo = new Image()
  logo.src = asset('windows-off.png')
  let width, height, start, last, frame, pipe, count, previous = -1
  const stars = Array.from({length: 370}, () => [Math.random()-.5, Math.random()-.5, Math.random()])
  function clear() {
    ctx.fillStyle = 'black'
    ctx.fillRect(0,0,width,height)
  }
  function joint(x,y,r,hue) {
    const g = ctx.createRadialGradient(x-r*.35,y-r*.4,0,x,y,r)
    g.addColorStop(0,'white')
    g.addColorStop(.45,`hsl(${hue} 96% 53%)`)
    g.addColorStop(1,`hsl(${hue} 95% 13%)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  // An oblique projection gives pipes three axes, including depth.
  function pipes(t) {
    const r = Math.min(width,height)/57
    const directions = [[1,0],[0,1],[-.64,-.49]]
    if (!pipe || pipe.step >= 36) {
      if (count > 240) { clear(); count = 0 }
      pipe = {x:width*(.2+Math.random()*.6), y:height*(.2+Math.random()*.6),
        hue: Math.random()*360, axis:-1, step:0, next:t}
    }
    if (t<pipe.next) return
    const p = pipe
    if (!p.length) {
      const choices = directions.flatMap(([x,y],axis) => [1,-1].map(sign =>
        ({axis,dx:x*sign*r*5,dy:y*sign*r*5}))).filter(({axis,dx,dy}) =>
          axis!==p.axis && p.x+dx>r && p.x+dx<width-r && p.y+dy>r && p.y+dy<height-r)
      if (!choices.length) { pipe = null; return }
      Object.assign(p,choices[Math.floor(Math.random()*choices.length)])
      p.length = 1+Math.floor(Math.random()*4)
      p.fromX = p.x
      p.fromY = p.y
    }
    const x = p.x+p.dx, y = p.y+p.dy
    if (x<r || y<r || x>width-r || y>height-r) { p.length=0; return }
    const k = r/Math.hypot(p.dx,p.dy), a=p.dy*k, b=-p.dx*k
    const g=ctx.createLinearGradient(p.x-a,p.y-b,p.x+a,p.y+b)
    for (const [stop,light] of [[0,14],[.26,53],[.36,92],[.53,51],[.9,16],[1,45]])
      g.addColorStop(stop,`hsl(${p.hue} 95% ${light}%)`)
    ctx.strokeStyle=g
    ctx.lineWidth=2*r
    ctx.beginPath()
    ctx.moveTo(p.fromX,p.fromY)
    ctx.lineTo(x,y)
    ctx.stroke()
    joint(p.fromX,p.fromY,r*1.14,p.hue)
    joint(x,y,r*1.08,p.hue)
    p.x=x; p.y=y; p.step++; p.length--; count++
    p.next=t+.075
  }
  function draw(now) {
    frame=requestAnimationFrame(draw)
    if (!canvas.clientWidth || now-last<32) return
    last=now
    if (width!==canvas.clientWidth || height!==canvas.clientHeight) {
      width=canvas.width=canvas.clientWidth
      height=canvas.height=canvas.clientHeight
      start=now; previous=-1; pipe=null; count=0
      clear()
    }
    const t=(now-start)/1000
    if (mode==='pipes') return pipes(t)
    if (mode==='logo') {
      if (Math.floor(t/3)===previous || !logo.naturalWidth) return
      previous=Math.floor(t/3)
      clear()
      const size=Math.min(width/6,height/3.5)
      const x=(width-size*3.6)*Math.random(), y=(height-size)*Math.random()
      ctx.drawImage(logo,x,y,size,size)
      ctx.font='bold '+size*.45+'px Arial'
      ctx.fillStyle='white'
      ctx.fillText('Windows',x+size*1.04,y+size*.74)
      ctx.fillStyle='#ee6727'
      ctx.font='bold '+size*.28+'px Arial'
      ctx.fillText('xp',x+size*3.03,y+size*.53)
      return
    }
    clear()
    if (mode==='stars') {
      for (const [x,y,offset] of stars) {
        const z=1-(offset+t*.27)%1, tail=z+.014
        ctx.strokeStyle=`rgba(219,234,255,${1-z*z})`
        ctx.lineWidth=Math.max(.65,(1-z)*height/350)
        ctx.beginPath()
        ctx.moveTo(width*(.5+x/tail),height*(.5+y/tail))
        ctx.lineTo(width*(.5+x/z),height*(.5+y/z))
        ctx.stroke()
      }
    } else if (mode==='text') {
      ctx.save()
      ctx.translate(width*(.5+.08*Math.sin(t)),height*(.5+.24*Math.sin(t*.7)))
      ctx.rotate(.25*Math.sin(t*.8))
      ctx.scale(.66+.34*Math.cos(t*1.8),1)
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      ctx.font='bold '+Math.min(width*.16,height*.26)+'px Arial'
      for (let i=15;i>=0;i--) {
        ctx.fillStyle=`hsl(${(t*28+203)%360} 90% ${i?36-i*1.5:72}%)`
        ctx.fillText(text,i*height*.004*Math.sin(t*1.8),i*height*.002,width*.78)
      }
      ctx.restore()
    }
  }
  frame=requestAnimationFrame(draw)
  return () => cancelAnimationFrame(frame)
}

const screenSaver = (() => {
  const modes = {none:'(无)', pipes:'三维管道', stars:'星空', text:'三维文字', logo:'Windows XP'}
  let mode = localStorage.xpSaver || 'logo'
  if (!Object.hasOwn(modes,mode)) mode='none'
  let delay = Number(localStorage.xpWait) || 10
  let text = localStorage.xpText || 'Windows XP'
  let idleSince = Date.now(), running
  function show(which, message) {
    if (running || which==='none' || machine.state!=='ready') return
    hide()
    const d = document.createElement('dialog')
    d.id='saver'
    d.ariaLabel='屏幕保护程序，移动鼠标或按键退出'
    d.innerHTML='<canvas></canvas>'
    document.body.append(d)
    d.showModal()
    const stop=animateSaver(d.firstChild,which,message)
    d.oncancel = e => { e.preventDefault(); running?.() }
    running = () => { stop(); d.close(); d.remove(); running=null }
  }
  function input(e) {
    idleSince=Date.now()
    if (!running) return
    e.preventDefault()
    e.stopImmediatePropagation()
    running()
  }
  for (const type of ['pointermove','pointerdown','keydown','wheel'])
    window.addEventListener(type,input,{capture:true,passive:false})
  document.addEventListener('visibilitychange', () => { idleSince=Date.now() })
  setInterval(() => {
    if (mode==='none' || running || document.hidden || Date.now()-idleSince<delay*60000) return
    if ($('dialog[open],.power') || document.activeElement?.matches('iframe') ||
        [...document.querySelectorAll('audio,video')].some(el => !el.paused)) return
    show(mode,text)
  },1000)
  function bind(w) {
    const find = s => w.body.querySelector(s)
    const tabs = find('.tmTabs').children
    const pane = find('.saverSettings')
    pane.innerHTML = `<fieldset><legend>屏幕保护程序</legend>
      <select class="field" aria-label="屏幕保护程序">${Object.entries(modes).map(([k,v]) =>
        '<option value="'+k+'">'+v+'</option>').join('')}</select>
      <button class="btn">预览(V)</button>
      <label>文字(T)：<input class="field" maxlength="24"></label>
      <label>等待(W)：<input class="field" type="number" min="1" max="9999"> 分钟</label></fieldset>`
    const select = find('select'), [message,minutes] = pane.querySelectorAll('input')
    select.value=mode; message.value=text; minutes.value=delay
    const title = () => message.value.trim() || 'Windows XP'
    let stop
    const canvas=find('canvas')
    function preview() {
      stop?.()
      const on = !pane.hidden && select.value!=='none'
      canvas.hidden=!on
      message.parentNode.hidden=select.value!=='text'
      minutes.disabled=find('.saverSettings button').disabled=!on
      if (on) stop=animateSaver(canvas,select.value,title())
    }
    Array.from(tabs).forEach((button,i) => button.onclick=() => {
      for (const b of tabs) b.classList.toggle('current',b===button)
      pane.hidden=!i
      find('.wallSettings').hidden=!!i
      preview()
    })
    select.onchange=message.oninput=preview
    find('.saverSettings button').onclick=() => show(select.value,title())
    w.cleanup=() => stop?.()
    return () => {
      localStorage.xpSaver=mode=select.value
      localStorage.xpText=text=title()
      localStorage.xpWait=minutes.value=delay=Math.max(1,Math.min(9999,Math.round(Number(minutes.value)||1)))
      idleSince=Date.now()
    }
  }
  return {bind}
})()
