// Home screen gestures, the recent-app tray and Notification Center share
// one dismissal path so lock, Home and alarms can interrupt any gesture.
springboard = (() => {
  const screen = $("#screen"), dock = $("#dock");
  const grids = all("#pages .grid:not(.search)");
  const buttons = all("#desktop .icon");
  const ids = buttons.map(b => +b.dataset.id);
  const containers = [...grids, dock];
  const tools = {name:"工具", apps:[14,13,16,17,10]};
  const layout = loadLayout();

  function loadLayout() {
    const stored = read("iconOrder", null);
    // Older versions stored two fixed pages followed by four Dock entries.
    if (Array.isArray(stored) && stored.length === ids.length && ids.every(id => stored.includes(id)))
      return [stored.slice(0,16), stored.slice(16,22), stored.slice(22)];
    const rows = stored?.pages;
    if (Array.isArray(rows) && rows.length === 3 &&
        rows.every((row,i) => Array.isArray(row) && row.length <= (i === 2 ? 4 : 16))) {
      const items = rows.flat();
      const valid = items.every(item => ids.includes(item) ||
        (typeof item?.name === "string" && Array.isArray(item.apps) &&
         item.apps.length >= 2 && item.apps.length <= 12));
      const apps = items.flatMap(item => item?.apps ?? item);
      if (valid && apps.length === ids.length && ids.every(id => apps.includes(id))) return rows;
    }
    const rest = ids.filter(i => !tools.apps.includes(i));
    return [rest.slice(0,16), [tools,...rest.slice(16,-4)], rest.slice(-4)];
  }

  function folderIcon(folder) {
    const button = document.createElement("button");
    button.className = "icon folder";
    button.setAttribute("aria-label", folder.name + "，文件夹");
    button.innerHTML = '<span class="miniatures"></span><span class="folderLabel"></span>';
    for (const id of folder.apps.slice(0,9))
      button.firstChild.append(buttons[id].querySelector("img").cloneNode());
    button.lastChild.textContent = folder.name;
    return button;
  }
  let opened;
  function arrange() {
    containers.forEach((container,i) => {
      container.replaceChildren(...layout[i].map(item => item.apps ? folderIcon(item) : buttons[item]));
    });
    if (opened) positionIcons();
    tick();
  }
  function commit() {
    arrange();
    save("iconOrder",{pages:layout});
  }
  arrange();

  function positionIcons() {
    const {row,index} = opened;
    const end = 4 * (Math.floor(index/4) + 1);
    if (row !== 2) {
      [...grids[row].children].forEach((button,i) => button.classList.toggle("belowFolder", i>=end));
    }
    containers[row].children[index].classList.add("folderAnchor");
  }
  function closeFolder() {
    if (!opened) return;
    opened.field.blur();
    const overlay = opened.overlay;
    overlay.classList.add("closing");
    overlay.addEventListener("animationend", e => {
      if (e.target === overlay.firstChild) overlay.remove();
    });
    setTimeout(() => overlay.remove(), 500);
    desktop.classList.remove("folderOpen");
    desktop.style.removeProperty("--upperShift");
    desktop.style.removeProperty("--lowerShift");
    desktop.querySelectorAll(".folderAnchor,.belowFolder").forEach(b => b.classList.remove("folderAnchor","belowFolder"));
    opened = null;
    pages.inert = dock.inert = $("#dots").inert = false;
    swiped = false;
  }
  function openFolder(folder) {
    const row = layout.findIndex(items => items.includes(folder));
    const index = layout[row].indexOf(folder);
    const height = 36 + Math.ceil(folder.apps.length/4)*88;
    const above = row === 2;
    // Leave part of the Dock visible when the last row moves up.
    const seam = above ? 391 : 108+88*Math.floor(index/4);
    const top = above ? seam-height : Math.min(seam,412-height);
    desktop.style.setProperty("--upperShift", (top-seam)+"px");
    desktop.style.setProperty("--lowerShift", (top+height-seam)+"px");
    const overlay = document.createElement("div");
    overlay.className = "folderView" + (above ? " above" : "");
    overlay.innerHTML = '<div class="folderPanel"><input aria-label="文件夹名称" maxlength="18"><div class="folderApps"></div></div>';
    const panel = overlay.firstChild, field = panel.firstChild;
    overlay.style.setProperty("--tip", (41.5+79*(index%4))+"px");
    overlay.style.setProperty("--split",top+"px");
    overlay.style.setProperty("--depth",height+"px");
    overlay.style.setProperty("--panelShift", (above ? 0 : top-seam)+"px");
    field.value = folder.name;
    field.readOnly = !editing();
    field.onfocus = () => field.select();
    field.onkeydown = e => { if (e.key==="Enter" && !e.isComposing) field.blur(); };
    field.onblur = () => {
      const name = field.value.trim() || folder.name;
      field.value = name;
      if (name === folder.name) return;
      folder.name = name;
      commit();
    };
    panel.lastChild.append(...folder.apps.map(id => buttons[id]));
    opened = {folder,overlay,field,top,height,row,index};
    positionIcons();
    desktop.classList.add("folderOpen");
    pages.inert = dock.inert = $("#dots").inert = true;
    desktop.append(overlay);
    tick();
  }
  function locate(button) {
    const source = button.closest(".folderApps") ? opened.folder.apps : layout[containers.indexOf(button.parentElement)];
    const from = [...button.parentElement.children].indexOf(button);
    return {source, from, item:source[from]};
  }
  desktop.onclick = e => {
    const b = e.target.closest(".icon");
    if (opened && e.target.closest(".folderView") && !e.target.closest(".folderPanel")) return closeFolder();
    if (!b || (e.detail && swiped && pages.contains(b))) return;
    if (b.classList.contains("folder")) openFolder(locate(b).item);
    else if (!editing()) launch(+b.dataset.id);
  };

  let press, edgeTimer, mergeTimer;
  const editing = () => desktop.classList.contains("editing");
  const scale = () => screen.getBoundingClientRect().width / 320;
  const available = () => lock.hidden && !$("#shutdown,.alarm-alert");
  function clearPress() {
    if (!press) return;
    clearTimeout(press.timer);
    clearTimeout(edgeTimer);
    clearTimeout(mergeTimer);
    press.ghost?.remove();
    press.button.classList.remove("lifted");
    desktop.querySelector(".destination")?.classList.remove("destination","grouping");
    press = null;
  }
  function lift() {
    const p = press;
    if (!p || !available()) return;
    swipe = null;
    swiped = true;
    desktop.classList.add("editing");
    if (opened) opened.field.readOnly = false;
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
    const column = Math.max(0,Math.min(3,Math.floor((left-2)/79)));
    const rowAt = start => Math.max(0,Math.min(3,Math.floor((top-start)/88)));
    if (opened) {
      const {top:y,height,folder} = opened;
      if (top >= y-5 && top <= y+height+5 && left>=0 && left<=320) {
        target(p, folder.apps, Math.min(folder.apps.length-1,rowAt(y+36)*4+column));
        return;
      }
      closeFolder();
    }
    const edge = left < 13 && page === 2 ? 1 : left > 307 && page === 1 ? 2 : 0;
    if (edge !== p.edge) {
      clearTimeout(edgeTimer);
      p.edge = edge;
      if (edge) edgeTimer = setTimeout(() => {
        go(edge);
        moveIcon(x,y);
      }, 480);
    }
    if (left<0 || left>320 || top<20 || top>480 || (!page && top<390))
      return target(p,null);
    const inDock = top >= 390;
    const list = layout[inDock ? 2 : page-1];
    const slot = inDock ? column : rowAt(25)*4+column;
    const centerY = inDock ? 429 : 61+88*Math.floor(slot/4);
    const centered = Math.abs(left-41.5-79*column)<26 && Math.abs(top-centerY)<26;
    target(p,list,Math.min(slot,list.length),centered && slot<list.length);
  }
  function target(p,list,index,centered=false) {
    if (p.list===list && p.index===index && p.centered===centered) return;
    clearTimeout(mergeTimer);
    desktop.querySelector(".destination")?.classList.remove("destination","grouping");
    Object.assign(p,{list,index,centered,merge:false});
    const item = list?.[index];
    if (item == null || item===p.item) return;
    const container = containers[layout.indexOf(list)] || $(".folderApps");
    const button = container.children[index];
    button.classList.add("destination");
    if (!centered || p.item.apps || !layout.includes(list) || item.apps===p.source || item.apps?.length>=12) return;
    mergeTimer = setTimeout(() => {
      p.merge = true;
      button.classList.add("grouping");
    },350);
  }
  desktop.addEventListener("pointerdown", e => {
    const button = e.target.closest(".icon");
    if (!e.isPrimary || e.button || !button || button.closest(".search") || !available()) return;
    clearPress();
    press = {button, id:e.pointerId, x:e.clientX, y:e.clientY, ...locate(button)};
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
    if (press.ghost) {
      if (Math.hypot(e.clientX-press.x,e.clientY-press.y)>5*scale()) press.moved = true;
      moveIcon(e.clientX,e.clientY);
    }
    else if (Math.hypot(e.clientX-press.x,e.clientY-press.y)>7*scale()) clearPress();
  },true);
  function drop(e) {
    if (press?.id !== e.pointerId) return;
    const {source,from,item,list,index,merge,ghost,moved} = press;
    clearPress();
    if (!ghost || e.type!=="pointerup") return;
    if (!moved) {
      if (item.apps) openFolder(item);
      return;
    }
    if (!list || (list===source && index===from)) return;
    const dest = list[index];
    if (list === source && opened) {
      source.splice(from,1);
      source.splice(index,0,item);
      commit();
      $(".folderApps").replaceChildren(...source.map(id => buttons[id]));
      return;
    }
    const parent = layout.find(row => row.some(entry => entry.apps===source));
    let folder;
    if (merge) {
      folder = dest.apps ? dest : {name:"文件夹",apps:[dest]};
      folder.apps.push(item);
      list[index] = folder;
      source.splice(from,1);
    } else if (list!==source && (list.length === (list===layout[2] ? 4 : 16) ||
        (dest!=null && !parent && (source===layout[2] || list===layout[2])))) {
      // A full page has no spare slot. Swap only when that cannot nest folders.
      const slot = Math.min(index,list.length-1);
      if (parent && list[slot].apps) return toast("请拖到空位或应用上");
      [source[from],list[slot]] = [list[slot],item];
    } else {
      source.splice(from,1);
      list.splice(index,0,item);
    }
    if (parent && source.length===1)
      parent[parent.findIndex(entry => entry.apps===source)] = source[0];
    closeFolder();
    commit();
    if (folder) openFolder(folder);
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
    if (opened) { clearPress(); closeFolder(); return true; }
    if (editing()) { clearPress(); desktop.classList.remove("editing"); swiped=false; return true; }
    return false;
  }
  function reset() {
    dismiss();
    closeFolder();
    desktop.classList.remove("editing");
    swiped = false;
    clearPress();
  }
  window.addEventListener("keydown", e => {
    if (!$("#recentTray,#notifications") && !editing() && !opened) return;
    if (e.key==="Escape") dismiss();
    else if (opened) {
      if (["ArrowLeft","ArrowRight"].includes(e.key)) e.stopImmediatePropagation();
      return;
    }
    else if (editing() && ["ArrowLeft","ArrowRight"].includes(e.key)) go(page+(e.key==="ArrowLeft"?-1:1));
    else if (e.key==="Enter" || e.key==="Tab" || e.key===" ") return;
    e.stopImmediatePropagation();
  },true);
  function origin(id) {
    if (buttons[id].isConnected) return buttons[id].getBoundingClientRect();
    for (const [i,row] of layout.entries()) {
      const index = row.findIndex(item => item.apps?.includes(id));
      if (index>=0) return containers[i].children[index].getBoundingClientRect();
    }
  }
  return {record, reset, dismiss, pressHome, origin};
})();
