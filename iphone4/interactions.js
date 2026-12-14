const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function latchSound(context, level) {
  // Two short impacts, each with a metallic transient and a damped body.
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(rate * .21), rate);
  const samples = buffer.getChannelData(0);
  for (const [delay, pitch, strength] of [[0, 920, .54], [.078, 380, 1]]) {
    for (let i = 0; i < rate * .12; i++) {
      const t = i / rate, phase = t * pitch * 2 * Math.PI;
      const click = (Math.random() - .5) * Math.exp(-240 * t);
      const ring = .35 * Math.sin(phase * 2.24) * Math.exp(-130 * t);
      const body = .5 * Math.sin(phase) * Math.exp(-57 * t);
      samples[i + Math.round(delay * rate)] += strength * (click + ring + body) * level / 13;
    }
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
}

function flyInIcons() {
  if (reducedMotion.matches) return;
  const grid = pages.children[page];
  // Keep labels apart while the outer rows and columns travel a little farther.
  // A small amount of follow-through softens the last few pixels of travel.
  function enter(element, dx, dy, delay) {
    const move = fraction => `translate3d(${dx*fraction}px,${dy*fraction}px,0)`;
    element.animate([
      {transform:move(1), easing:"cubic-bezier(.24,.48,.29,1)"},
      {transform:move(-.009), offset:.78, easing:"ease-in-out"},
      {transform:move(0)}
    ], {id:"unlock", delay, duration:480, fill:"backwards"});
  }
  for (const [i, icon] of [...grid.children].entries()) {
    const dx = [-192, -162, 162, 192][i % 4];
    const dy = [-146, -122, 96, 116][Math.floor(i / 4)];
    enter(icon, dx, dy, i < 8 ? 98 : 115);
  }
  enter($("#dock"), 0, 94, 143);
  $("#dots").animate([{opacity:0}, {opacity:1}],
    {id:"unlock", delay:235, duration:245, fill:"backwards"});
}

function photoGestures(image, index, items, show) {
  const viewport = image.parentElement, fingers = new Map();
  const width = viewport.clientWidth, height = viewport.clientHeight;
  const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));
  let x = 0, y = 0, zoom = 1, vx = 0, vy = 0, last, pinch, tap, pinched, turning = false;
  const near = new Map();
  function neighbor(step) {
    const item = items[index + step];
    if (!item || near.has(step)) return;
    const preview = image.cloneNode(false);
    preview.src = item.poster || item.src;
    preview.style.left = step * (width + 10) + "px";
    viewport.append(preview);
    near.set(step, preview);
  }
  function bounds() {
    const w = image.naturalWidth || width, h = image.naturalHeight || height;
    const fit = Math.min(width / w, height / h) * zoom;
    return [Math.max(0, (w * fit - width) / 2), Math.max(0, (h * fit - height) / 2)];
  }
  function paint(duration = 0) {
    const transition = duration && !reducedMotion.matches ?
      "transform " + duration + "ms cubic-bezier(.18,.72,.25,1)" : "";
    image.style.transition = transition;
    image.style.transform = "translate(" + x + "px," + y + "px) scale(" + zoom + ")";
    for (const preview of near.values()) {
      preview.hidden = zoom !== 1;
      preview.style.transition = transition;
      preview.style.transform = "translateX(" + x + "px)";
    }
  }
  function settle(dx = 0, dy = 0) {
    const [a,b] = bounds();
    x = clamp(x + dx,a);
    y = clamp(y + dy,b);
    paint(dx || dy ? 430 : 270);
  }
  function point(e) {
    const r = viewport.getBoundingClientRect();
    return {x:(e.clientX-r.left)*width/r.width-width/2,
      y:(e.clientY-r.top)*height/r.height-height/2, t:e.timeStamp};
  }
  function pair() {
    const [a,b] = fingers.values();
    return {x:(a.x+b.x)/2, y:(a.y+b.y)/2, d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function magnify(value, origin, target = origin) {
    const next = Math.max(1,Math.min(5,value));
    x = target.x + (x-origin.x)*next/zoom;
    y = target.y + (y-origin.y)*next/zoom;
    zoom = next;
  }
  viewport.onwheel = e => {
    e.preventDefault();
    if (turning || fingers.size) return;
    magnify(zoom*Math.exp(-e.deltaY*.003),point(e));
    settle();
  };
  viewport.onpointerdown = e => {
    if (turning || e.button || fingers.size >= 2) return;
    viewport.setPointerCapture(e.pointerId);
    if (!fingers.size) {
      pinched = false;
      const matrix = new DOMMatrix(getComputedStyle(image).transform);
      x = matrix.e; y = matrix.f; zoom = matrix.a;
      neighbor(-1); neighbor(1);
      paint();
    }
    last = point(e);
    fingers.set(e.pointerId,last);
    pinch = fingers.size === 2 ? pair() : null;
    if (pinch) pinched = true;
    tap = pinch ? null : last;
    vx = vy = 0;
  };
  let previousTap;
  viewport.onpointermove = e => {
    if (!fingers.has(e.pointerId)) return;
    const p = point(e);
    fingers.set(e.pointerId,p);
    if (pinch) {
      const next = pair();
      magnify(zoom*next.d/pinch.d,pinch,next);
      pinch = next;
    } else {
      const dx = p.x-last.x, dy = p.y-last.y, dt = Math.max(8,p.t-last.t);
      if (tap && Math.hypot(p.x-tap.x,p.y-tap.y)>5) tap = null;
      vx = .35*vx + .65*dx/dt;
      vy = .35*vy + .65*dy/dt;
      const [a,b] = bounds();
      const canTurn = zoom === 1 && near.has(-Math.sign(x+dx));
      x += dx * (canTurn || Math.abs(x+dx)<=a ? 1 : .28);
      y += dy * (Math.abs(y+dy)<=b ? 1 : .28);
    }
    last = p;
    paint();
  };
  viewport.onpointerup = viewport.onpointercancel = viewport.onlostpointercapture = e => {
    if (!fingers.delete(e.pointerId)) return;
    pinch = null;
    if (fingers.size) {
      last = fingers.values().next().value;
      vx = vy = 0;
      return;
    }
    if (e.type !== "pointerup") return settle();
    if (e.timeStamp-last.t > 100) vx = vy = 0;
    if (tap && e.timeStamp-tap.t < 300) {
      if (previousTap && tap.t-previousTap.t<340 && Math.hypot(tap.x-previousTap.x,tap.y-previousTap.y)<30) {
        magnify(zoom>1 ? 1 : 2.5,tap);
        previousTap = null;
      } else previousTap = tap;
      return settle();
    }
    const step = -Math.sign(x);
    if (!pinched && zoom === 1 && near.has(step) && Math.abs(x)>16 && Math.abs(x+vx*120)>83) {
      turning = true;
      x = -step*(width+10);
      y = 0;
      paint(230);
      setTimeout(() => { if (image.isConnected) show(index+step); },reducedMotion.matches ? 0 : 235);
    } else settle(vx*155,vy*155);
  };
  paint();
}

// Mirror the field's layout so the lens follows wrapped lines and scroll offsets.
displayScreen.addEventListener("pointerdown", e => {
  const field = e.target;
  if (!e.isPrimary || e.button || !field.matches("input, textarea") ||
      field.selectionStart == null || field.type === "password" || field.disabled) return;
  const controller = new AbortController();
  const options = {capture:true, signal:controller.signal};
  let lens, draw;
  const timer = setTimeout(() => {
    if (!field.isConnected || displayScreen.inert) return stop();
    field.focus({preventScroll:true});
    field.setPointerCapture(e.pointerId);
    lens = document.createElement("div");
    lens.className = "textLoupe";
    lens.ariaHidden = "true";
    const mirror = document.createElement("div");
    const caret = document.createElement("i");
    const text = document.createTextNode(field.value + "\u200b");
    mirror.append(text,caret);
    lens.append(mirror);
    displayScreen.append(lens);
    const style = getComputedStyle(field);
    const multiline = field.tagName === "TEXTAREA";
    for (const prop of ["font","letterSpacing","wordSpacing","textAlign","color","padding","lineHeight","wordBreak","textIndent"])
      mirror.style[prop] = style[prop];
    mirror.style.width = field.clientWidth + "px";
    mirror.style.whiteSpace = multiline ? "pre-wrap" : "pre";
    if (!multiline) mirror.style.lineHeight =
      (field.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom))+"px";
    if (field.closest(".paper")) lens.classList.add("yellow");
    const range = document.createRange();
    // Work in unscaled field coordinates, then position the magnified copy.
    draw = event => {
      const screenRect = displayScreen.getBoundingClientRect(), scale = screenRect.width/320;
      const rect = field.getBoundingClientRect();
      const x = (event.clientX-rect.left)/scale - field.clientLeft + field.scrollLeft;
      const y = (event.clientY-rect.top)/scale - field.clientTop + field.scrollTop;
      const origin = mirror.getBoundingClientRect(), magnification = scale*1.65;
      function glyph(i) {
        range.setStart(text,i);
        range.setEnd(text,i+1);
        const box = range.getBoundingClientRect();
        return {x:(box.left-origin.left)/magnification, y:(box.top-origin.top)/magnification,
          w:box.width/magnification,h:box.height/magnification};
      }
      let low = 0, high = text.length-1;
      while (low < high) {
        const mid = (low+high)>>1, box = glyph(mid);
        if (y >= box.y+box.h || (y >= box.y && x > box.x+box.w/2 && text.data[mid] !== "\n")) low = mid+1;
        else high = mid;
      }
      const box = glyph(low);
      field.setSelectionRange(low,low);
      caret.style.cssText = "left:"+box.x+"px;top:"+box.y+"px;height:"+box.h+"px";
      mirror.style.transform = "scale(1.65) translate("+(-box.x)+"px,"+(-box.y-box.h/2)+"px)";
      lens.style.left = Math.min(276,Math.max(44,(event.clientX-screenRect.left)/scale))+"px";
      const top = (event.clientY-screenRect.top)/scale;
      lens.style.top = (top < 103 ? top+64 : top-64)+"px";
    };
    draw(e);
  },460);
  function stop() {
    clearTimeout(timer);
    lens?.remove();
    controller.abort();
  }
  // Reserve dragging for the lens only after the hold. A quick swipe still scrolls.
  field.addEventListener("touchmove", event => {
    if (lens && event.cancelable) event.preventDefault();
  }, {passive:false, signal:controller.signal});
  document.addEventListener("pointermove", event => {
    if (event.pointerId !== e.pointerId) return;
    if (draw) {
      event.preventDefault();
      draw(event);
    } else if (Math.hypot(event.clientX-e.clientX,event.clientY-e.clientY)>8) stop();
  },options);
  for (const type of ["pointerup","pointercancel","lostpointercapture"])
    document.addEventListener(type, event => { if (event.pointerId === e.pointerId) stop(); },options);
  document.addEventListener("pointerdown",stop,options);
  field.addEventListener("blur",stop,options);
  window.addEventListener("blur",stop,options);
});
