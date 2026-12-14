// Home screen gestures, the recent-app tray and Notification Center share
// one dismissal path so lock, Home and alarms can interrupt any gesture.
springboard = (() => {
  const screen = $("#screen"), dock = $("#dock");
  const grids = all("#pages .grid:not(.search)");
  const buttons = all("#desktop .icon");
  const ids = buttons.map(b => +b.dataset.id);
  let order = read("iconOrder", ids);
  if (!Array.isArray(order) || order.length !== ids.length || !ids.every(i => order.includes(i))) order = ids;
  function arrange() {
    order.forEach((id, i) => (i < 16 ? grids[0] : i < 22 ? grids[1] : dock).append(buttons[id]));
  }
  arrange();

  let press, edgeTimer;
  const editing = () => desktop.classList.contains("editing");
  const scale = () => screen.getBoundingClientRect().width / 320;
  const available = () => lock.hidden && !$("#shutdown,.alarm-alert");
  function clearPress() {
    if (!press) return;
    clearTimeout(press.timer);
    clearTimeout(edgeTimer);
    press.ghost?.remove();
    press.button.classList.remove("lifted");
    desktop.querySelector(".destination")?.classList.remove("destination");
    press = null;
  }
  function lift() {
    const p = press;
    if (!p || !available()) return;
    swipe = null;
    swiped = true;
    desktop.classList.add("editing");
    const r = p.button.getBoundingClientRect();
    p.dx = (r.left - p.x) / scale();
    p.dy = (r.top - p.y) / scale();
    p.ghost = p.button.cloneNode(true);
    p.ghost.classList.add("floatingIcon");
    p.ghost.inert = true;
    p.ghost.style.width = r.width / scale() + "px";
    screen.append(p.ghost);
    p.button.classList.add("lifted");
    desktop.setPointerCapture(p.id);
    moveIcon(p.x,p.y);
  }
  function moveIcon(x,y) {
    const p = press, rect = screen.getBoundingClientRect();
    const left = (x-rect.left)/scale(), top = (y-rect.top)/scale();
    p.ghost.style.left = left+p.dx+"px";
    p.ghost.style.top = top+p.dy+"px";
    const edge = left < 13 && page === 2 ? 1 : left > 307 && page === 1 ? 2 : 0;
    if (edge !== p.edge) {
      clearTimeout(edgeTimer);
      p.edge = edge;
      if (edge) edgeTimer = setTimeout(() => {
        go(edge);
        moveIcon(x,y);
      }, 480);
    }
    const column = Math.max(0,Math.min(3,Math.floor(left/80)));
    const row = Math.max(0,Math.min(3,Math.floor((top-24)/88)));
    p.to = top >= 390 ? 22+column : Math.min(21,(page-1)*16+row*4+column);
    if (left<0 || left>320 || top<20 || top>480) p.to = p.from;
    desktop.querySelector(".destination")?.classList.remove("destination");
    if (p.from!==p.to) buttons[order[p.to]].classList.add("destination");
  }
  desktop.addEventListener("pointerdown", e => {
    const button = e.target.closest(".icon");
    if (!e.isPrimary || e.button || !button || button.closest(".search") || !available()) return;
    clearPress();
    press = {button, id:e.pointerId, x:e.clientX, y:e.clientY, from:order.indexOf(+button.dataset.id)};
    if (editing()) {
      lift();
      e.stopPropagation();
    } else {
      press.timer = setTimeout(lift, 560);
      button.setPointerCapture(e.pointerId);
    }
  },true);
  desktop.addEventListener("pointermove",e => {
    if (press?.id !== e.pointerId) return;
    if (press.ghost) moveIcon(e.clientX,e.clientY);
    else if (Math.hypot(e.clientX-press.x,e.clientY-press.y)>7*scale()) clearPress();
  },true);
  function drop(e) {
    if (press?.id !== e.pointerId) return;
    const {from,to,ghost} = press;
    clearPress();
    if (!ghost || e.type!=="pointerup" || from===to) return;
    order = order.slice();
    if ((from>=22)!==(to>=22)) [order[from],order[to]]=[order[to],order[from]];
    else order.splice(to,0,order.splice(from,1)[0]);
    arrange();
    save("iconOrder",order);
  }
  desktop.addEventListener("pointerup",drop,true);
  desktop.addEventListener("pointercancel",drop,true);
  desktop.addEventListener("contextmenu",e => { if(e.target.closest(".icon")) e.preventDefault(); });
  window.addEventListener("blur",clearPress);

  let recent = [], homeTimer, removeTimer;
  function record(i) {
    reset();
    recent = [i,...recent.filter(id => id!==i)];
  }
  function closeTray() {
    clearTimeout(removeTimer);
    $("#recentTray")?.remove();
    screen.classList.remove("switching");
    desktop.inert = app.inert = !lock.hidden;
  }
  function showTray() {
    const tray = document.createElement("div");
    tray.id = "recentTray";
    tray.innerHTML = '<button aria-label="关闭多任务栏"></button><div class="recentStrip"></div>';
    screen.append(tray);
    screen.classList.add("switching");
    desktop.inert = app.inert = true;
    tray.firstChild.onclick = closeTray;
    const strip = tray.lastChild;
    function draw() {
      const items = recent.filter(id => id!==active);
      strip.innerHTML = items.map(icon).join("") || "<span>没有最近使用的应用程序</span>";
      tick();
    }
    draw();
    let pointer, suppressClick;
    strip.onpointerdown = e => {
      if (!e.isPrimary || e.button) return;
      suppressClick = false;
      pointer = {id:e.pointerId, x:e.clientX, offset:strip.scrollLeft};
      if (e.target.closest(".icon") && !strip.classList.contains("removing")) {
        removeTimer = setTimeout(() => {
          strip.classList.add("removing");
          suppressClick = true;
        },520);
      }
    };
    strip.onpointermove = e => {
      if (pointer?.id !== e.pointerId) return;
      const distance = (e.clientX-pointer.x)/scale();
      if (Math.abs(distance)<6 && !suppressClick) return;
      clearTimeout(removeTimer);
      suppressClick = true;
      if (e.pointerType !== "mouse") return; // Touch uses native momentum scrolling.
      strip.setPointerCapture(e.pointerId);
      strip.style.scrollSnapType = "none";
      strip.scrollLeft = pointer.offset-distance;
    };
    strip.onpointerup = strip.onpointercancel = strip.onpointerleave = () => {
      pointer = null;
      clearTimeout(removeTimer);
      strip.style.scrollSnapType = "";
    };
    strip.oncontextmenu = e => e.preventDefault();
    strip.onclick = e => {
      if (suppressClick && e.detail) return;
      const b = e.target.closest(".icon");
      if (!b) return strip.classList.remove("removing");
      const id = +b.dataset.id;
      if (strip.classList.contains("removing")) {
        if (e.clientX-b.getBoundingClientRect().left < 30*scale() && e.clientY-b.getBoundingClientRect().top < 25*scale()) {
          if (id === 25) media.stop();
          recent = recent.filter(n => n!==id);
          draw();
        }
      } else launch(id);
    };
  }
  function pressHome() {
    if (!available() || editing() || $("#recentTray,#notifications")) return home();
    if (homeTimer) {
      clearTimeout(homeTimer);
      homeTimer = null;
      clearPress();
      showTray();
    } else homeTimer = setTimeout(() => { homeTimer=null; home(); },270);
  }

  let pull;
  // Keep dismissal state in this session without copying message bodies into storage.
  const dismissed = new Map();
  function closeCenter() {
    pull = null;
    $("#notifications")?.remove();
    desktop.inert = app.inert = !lock.hidden;
  }
  function notificationCenter() {
    const panel = document.createElement("div");
    panel.id = "notifications";
    const index = read("forecastIndex",1);
    const live = forecastCache.get(index);
    const city = weatherNames[live ? index : index || 1];
    const {current,days:[[hi,lo]],type,night} = live || demoForecast(index || 1);
    const temp = n => (read("fahrenheit",false) ? Math.round(n*1.8+32) : n)+"°";
    const today = new Date();
    panel.innerHTML = `<div class="notices">
      <button class="ncSky">${weatherIcon(type,night)}
        <span><span class="nc-place"></span><small>${live ? type : "示例"}　最高 ${temp(hi)}　最低 ${temp(lo)}</small></span><b>${temp(current)}</b></button>
      <button class="ticker"><small>模拟</small><div>${stockList().map(q =>
        `${q.id} <b class="${q.change<0?"loss":""}">${stockValue(q,read("stockMode",0))}</b>`).join("　 ") || "添加股票"}</div></button>
      </div><button class="gripCenter" aria-label="收起通知中心"></button>`;
    panel.querySelector(".nc-place").textContent=live?.cityName || live?.place || city;
    screen.append(panel);
    desktop.inert = app.inert = true;
    const list = panel.firstChild;
    const open = id => {
      closeCenter();
      if (active!==id) launch(id);
    };
    $(".ncSky").onclick = () => open(4);
    $(".ticker").onclick = () => open(10);
    function group(id,lines,clearable=true) {
      if (!lines.length) return;
      const signature = JSON.stringify(lines);
      if (clearable && dismissed.get(id)===signature) return;
      const section = document.createElement("div");
      section.className = "noticeGroup";
      section.innerHTML = `<div><img src="${asset(files[id]+".PNG")}">${names[id]}
        ${clearable ? '<button aria-label="清除'+names[id]+'通知">×</button>' : ""}</div>`;
      if (clearable) {
        const clear = section.querySelector("button");
        clear.onclick = () => {
          if (clear.textContent==="×") { clear.textContent="清除"; return; }
          dismissed.set(id,signature);
          section.remove();
        };
      }
      for (const line of lines.slice(0,5)) {
        const b = document.createElement("button");
        b.textContent = line;
        b.onclick = () => {
          open(id);
          if (id===5) clock(1);
        };
        section.append(b);
      }
      list.append(section);
    }
    group(1,[`${today.getMonth()+1}月${today.getDate()}日   ${week(today)}`],false);
    group(9,read("tasks",[]).filter(t => !t.done).map(t => t.text));
    group(5,alarms.filter(a => a.enabled || a.snoozed).map(a => showTime(a.h,a.m)+"　"+a.label));
    group(0,read("smsThreads",[]).filter(t=>t.items.length).map(t =>
      t.name+"　"+(t.items.at(-1).text || "图像")));
    const handle = panel.lastChild;
    handle.onclick = e => { if (!e.detail) closeCenter(); };
    handle.onpointerdown = e => startPull(e,true);
    return panel;
  }
  function startPull(e,up=false) {
    if (!available() || editing() || $("#recentTray") || e.button || !e.isPrimary || pull) return;
    if (!up && $("#notifications")) return;
    const panel = up ? $("#notifications") : notificationCenter();
    document.activeElement.blur();
    pull = {id:e.pointerId,y:e.clientY,time:e.timeStamp,up,panel};
    e.currentTarget.setPointerCapture(e.pointerId);
    panel.style.transition="none";
    panel.style.transform=up ? "translateY(0)" : "translateY(-100%)";
  }
  function finishPull(e) {
    if (pull?.id!==e.pointerId) return;
    const {up,panel,y,time} = pull;
    const distance=(e.clientY-y)/scale()*(up?-1:1);
    const moved = e.type==="pointerup" && (distance>135 || (distance>26 && distance>(e.timeStamp-time)*.32));
    pull=null;
    if (up===moved || (up && e.type==="pointerup" && Math.abs(distance)<6)) return closeCenter();
    panel.style.transition="";
    panel.style.transform="translateY(0)";
  }
  $("#bar").onpointerdown=e=>startPull(e);
  screen.addEventListener("pointermove",e=>{
    if (pull?.id!==e.pointerId) return;
    const dy=(e.clientY-pull.y)/scale()-(pull.up?0:460);
    pull.panel.style.transform="translateY("+Math.min(0,Math.max(-460,dy))+"px)";
  });
  for (const event of ["pointerup","pointercancel","lostpointercapture"]) screen.addEventListener(event,finishPull);
  function dismiss() {
    clearTimeout(homeTimer);
    homeTimer=null;
    if ($("#notifications")) { closeCenter(); return true; }
    if ($("#recentTray")) { closeTray(); return true; }
    if (editing()) { clearPress(); desktop.classList.remove("editing"); swiped=false; return true; }
    return false;
  }
  function reset() {
    dismiss();
    clearPress();
  }
  window.addEventListener("keydown", e => {
    if (!$("#recentTray,#notifications") && !editing()) return;
    if (e.key==="Escape") dismiss();
    else if (editing() && ["ArrowLeft","ArrowRight"].includes(e.key)) go(page+(e.key==="ArrowLeft"?-1:1));
    else if (e.key==="Enter" || e.key==="Tab" || e.key===" ") return;
    e.stopImmediatePropagation();
  },true);
  return {record, reset, dismiss, pressHome};
})();
