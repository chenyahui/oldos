const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const app = $("#app"),
  lock = $("#lock"),
  pages = $("#pages"),
  desktop = $("#desktop");
const names =
  "信息 日历 照片 相机 天气 时钟 地图 视频 备忘录 提醒事项 股市 Game_Center 设置 计算器 通讯录 App_Store 指南针 语音备忘录 Passbook iTunes 报刊杂志 FaceTime 电话 邮件 Safari 音乐".split(
    " "
  );
const files =
  "Messages Calendar Photos Camera Weather_Celsius Clock Maps Videos Notes Reminders Stocks Game_Center Settings Calculator Contacts App_Store Compass Voice_Memos Passbook iTunes Newsstand FaceTime Phone Mail Safari Music".split(
    " "
  );
let springboard;
let page = 1,
  active = -1,
  cleanup,
  volume = 6,
  silent = false,
  toastTimer;
function read(key, def) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? def;
  } catch {
    return def;
  }
}
function save(key, v) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    toast("无法保存到本机");
  }
}
function asset(name) {
  return window.embeddedAssets?.[name] || "assets/" + name;
}
function wall(n) {
  document.documentElement.style.setProperty(
    "--wall",
    'url("' + asset(n + ".png") + '")'
  );
  save("wall", n);
}
wall(read("wall", 100));
function resize() {
  document.documentElement.style.setProperty(
    "--scale",
    Math.min((innerWidth - 22) / 382, (innerHeight - 36) / 744, 1.42)
  );
}
window.onresize = resize;
resize();
// Keep the original Clock bezel. Its PNG has fixed hands printed on the dial.
const clockFace = `<svg class="clockFace" viewBox="0 0 118 120" preserveAspectRatio="none" aria-hidden="true">
  <circle cx="59" cy="58" r="47.5" fill="#fafafa"/>
  <path d="M14 43 A47.5 47.5 0 0 1 104 43 Q59 36 14 43" fill="white"/>
  ${Array.from({ length: 12 }, (_, i) => {
    const angle = i * Math.PI / 6;
    return `<text x="${59 + 36 * Math.sin(angle)}" y="${62 - 36 * Math.cos(angle)}" text-anchor="middle">${i || 12}</text>`;
  }).join("")}
  <path class="hourHand" d="M59 58V32" stroke="black" stroke-width="4"/>
  <path class="minuteHand" d="M59 58V24" stroke="black" stroke-width="3"/>
  <circle cx="59" cy="58" r="5" fill="white" stroke="black" stroke-width="2"/>
  <path class="secondHand" d="M59 59V16" stroke="#ef1919" stroke-width="1.5"/>
  <circle cx="59" cy="58" r="1.6" fill="#ef1919"/>
</svg>`;
const icon = (i) =>
  `<button class="icon" data-id="${i}">${i === 5 ? '<span class="clockIcon">' : ""}<img draggable="false" alt="" src="${asset(
    files[i].replaceAll("_", " ") + ".PNG"
  )}">${i === 5 ? clockFace + "</span>" : ""}${i === 1 ? "<small></small><em></em>" : ""}${names[i].replace(
    "_",
    " "
  )}</button>`;
pages.innerHTML =
  '<div class="grid search"><input type="search" placeholder="搜索 iPhone"><div></div></div>' +
  [0, 16]
    .map(
      (a, j) =>
        '<div class="grid">' +
        files
          .slice(a, j ? 22 : 16)
          .map((_, k) => icon(k + a))
          .join("") +
        "</div>"
    )
    .join("");
$("#dock").innerHTML = files
  .slice(22)
  .map((_, k) => icon(k + 22))
  .join("");
$("#dots").innerHTML = ["搜索", "第一页", "第二页"]
  .map((x, i) => `<button aria-label="${x}" onclick="go(${i})"></button>`)
  .join("");
$(".search input").oninput = (e) =>
  ($(".search div").innerHTML = names
    .map((n, i) =>
      e.target.value &&
      (n + files[i]).toLowerCase().includes(e.target.value.toLowerCase())
        ? icon(i)
        : ""
    )
    .join(""));
function go(i) {
  const previous = page;
  page = Math.min(2, Math.max(desktop.classList.contains("editing") ? 1 : 0, i));
  if (page !== previous) clickSound("page");
  pages.style.transform = "translateX(" + -320 * page + "px)";
  all("#dots button").forEach((b, k) =>
    b.classList.toggle("selected", page === k)
  );
  if (page) document.activeElement.blur();
}
go(1);
let swipe, swiped;
pages.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || swipe) return;
  swiped = false;
  if (e.target.closest("input")) return;
  swipe = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    scale: desktop.getBoundingClientRect().width / 320,
    time: e.timeStamp,
  };
  e.target.setPointerCapture(e.pointerId);
};
pages.onpointermove = (e) => {
  if (swipe?.id !== e.pointerId) return;
  let dx = (e.clientX - swipe.x) / swipe.scale;
  if (!swiped) {
    if (Math.abs(dx) < 6 || Math.abs(e.clientY - swipe.y) > Math.abs(e.clientX - swipe.x)) return;
    swiped = true;
    pages.style.transition = "none";
  }
  if ((page === 0 && dx > 0) || (page === 2 && dx < 0)) dx *= 0.28;
  pages.style.transform = "translateX(" + (dx - 320 * page) + "px)";
};
pages.onpointerup = pages.onpointercancel = pages.onlostpointercapture = (e) => {
  if (swipe?.id !== e.pointerId) return;
  const dx = (e.clientX - swipe.x) / swipe.scale;
  const flick = Math.abs(dx) > 20 && Math.abs(dx) > (e.timeStamp - swipe.time) * 0.35;
  swipe = null;
  if (!swiped) return;
  pages.style.transition = "";
  const turn = e.type === "pointerup" && (Math.abs(dx) >= 100 || flick);
  go(turn ? page - Math.sign(dx) : page);
};
desktop.onclick = (e) => {
  let b = e.target.closest(".icon");
  if (b && !desktop.classList.contains("editing") && (!e.detail || !swiped || !pages.contains(b))) launch(+b.dataset.id);
};
const pad = (n) => String(n).padStart(2, "0"),
  showTime = (h,m,lockScreen=false) => (read("h24",true)?pad(h):(lockScreen?"":h<12?"上午":"下午")+(h%12||12))+":"+pad(m),
  time = (d,locked=false) => showTime(d.getHours(),d.getMinutes(),locked),
  week = (d) => "星期" + "日一二三四五六"[d.getDay()];
function tick() {
  let d = new Date();
  const minutes = d.getMinutes() + d.getSeconds() / 60;
  $("#screen").style.setProperty("--hour-angle", ((d.getHours() % 12) * 30 + minutes / 2) + "deg");
  $("#screen").style.setProperty("--minute-angle", minutes * 6 + "deg");
  $("#screen").style.setProperty("--second-angle", d.getSeconds() * 6 + "deg");
  $("#bar strong").textContent = lock.hidden ? time(d) : "";
  all(".icon small").forEach(el => el.textContent = week(d));
  all(".icon em").forEach(el => el.textContent = d.getDate());
  $("#lock header").innerHTML =
    "<div>" +
    time(d,true) +
    "</div>" +
    (d.getMonth() + 1) +
    "月" +
    d.getDate() +
    "日 " +
    week(d);
}
tick();
setInterval(tick, 1000);
document.addEventListener("visibilitychange", tick);
function toast(t) {
  let a = $("aside");
  a.textContent = t;
  a.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (a.hidden = true), 1550);
}
const powerButton = $("#power");
powerButton.ariaLabel = "锁定屏幕，长按关机";
powerButton.title = "短按锁屏，长按关机";
let holdTimer, held;
powerButton.onpointerdown = e => {
  if (e.button !== 0 || !e.isPrimary) return;
  held = false;
  powerButton.setPointerCapture(e.pointerId);
  holdTimer = setTimeout(() => {
    held = true;
    showPowerSlider();
  }, 900);
};
powerButton.onpointerup = powerButton.onlostpointercapture =
  powerButton.onpointercancel = () => clearTimeout(holdTimer);
powerButton.oncontextmenu = e => e.preventDefault();
powerButton.onclick = e => {
  if (e.detail && held) return;
  if ($("#shutdown")) return cancelPower();
  if (!e.detail && e.shiftKey) return showPowerSlider();
  if (!wakeDisplay()) lockScreen();
};
const displayScreen = $("#screen");
function wakeDisplay() {
  if (!displayScreen.classList.contains("asleep")) return false;
  displayScreen.classList.remove("asleep");
  displayScreen.inert = false;
  tick();
  return true;
}
function lockScreen() {
  if (machine.state !== "ready") return;
  springboard?.reset();
  clickSound("lock");
  displayScreen.inert = true;
  displayScreen.classList.add("asleep");
  document.activeElement.blur();
  clearTimeout(unlockTimer);
  lock.classList.remove("unlocking");
  resetSlide();
  desktop.inert = app.inert = true;
  if (active === 3 || active === 7 || active === 16) closeApp();
  lock.hidden = false;
  tick();
}
$("#mute").onclick = () => {
  silent = !silent;
  syncVolume();
  toast(silent ? "静音" : "响铃");
};
all(".volume").forEach(
  (b, i) =>
    (b.onclick = () => {
      volume = Math.max(0, Math.min(10, volume + (i ? -1 : 1)));
      syncVolume();
      toast("音量 " + "▮".repeat(volume) + "▯".repeat(10 - volume));
    })
);
let unlockTimer;
const resetSlide = bindSlider($("#track"), $("#slide"), unlock);
function unlock() {
  if (lock.hidden || lock.classList.contains("unlocking")) return;
  $("#track").classList.remove("dragging");
  clickSound("unlock");
  lock.classList.add("unlocking");
  if (active < 0 && page) flyInIcons();
  unlockTimer = setTimeout(
    () => {
      lock.hidden = true;
      lock.classList.remove("unlocking");
      resetSlide();
      desktop.inert = app.inert = false;
      tick();
    },
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 320
  );
}
function bindSlider(track, slide, complete) {
  let drag;
  function resetSlide() {
    drag = null;
    track.classList.remove("dragging");
    track.style.removeProperty("--offset");
    track.style.removeProperty("--hint");
  }
  function moveSlide(e) {
    const x = Math.max(
      0,
      Math.min(drag.limit, (e.clientX - drag.start) / drag.scale)
    );
    track.style.setProperty("--offset", x + "px");
    track.style.setProperty("--hint", Math.max(0, 1 - x / 64));
    return x / drag.limit;
  }
  slide.onpointerdown = (e) => {
    if (drag || e.button !== 0 || lock.classList.contains("unlocking")) return;
    const rect = track.getBoundingClientRect();
    const scale = rect.width / track.offsetWidth;
    // Allow grabbing the thumb again while it is sliding back.
    const offset =
      slide.getBoundingClientRect().left - rect.left - slide.offsetLeft * scale;
    drag = {
      id: e.pointerId,
      start: e.clientX - offset,
      scale,
      limit: track.clientWidth - slide.offsetWidth - 2 * slide.offsetLeft,
    };
    slide.setPointerCapture(e.pointerId);
    track.classList.add("dragging");
    moveSlide(e);
  };
  slide.onpointermove = (e) => {
    if (drag?.id === e.pointerId) moveSlide(e);
  };
  slide.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    if (moveSlide(e) >= 0.9) { drag = null; complete(); }
    else resetSlide();
  };
  slide.onpointercancel = slide.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) resetSlide();
  };
  slide.onclick = (e) => {
    if (!e.detail) complete();
  };
  return resetSlide;
}
function cancelPower() {
  $("#shutdown")?.remove();
  lock.inert = false;
  app.inert = desktop.inert = !lock.hidden;
}
function showPowerSlider() {
  wakeDisplay();
  if (machine.state !== "ready") return;
  if ($("#shutdown") || lock.classList.contains("unlocking")) return;
  springboard?.reset();
  document.activeElement.blur();
  resetSlide();
  lock.inert = app.inert = desktop.inert = true;
  const panel = document.createElement("div");
  panel.id = "shutdown";
  panel.innerHTML = '<div class="power-strip"><div id="offTrack"><span>滑动来关机</span><button id="offSlide" aria-label="滑动来关机">' +
    $("#slide").innerHTML + '</button></div></div><div class="power-strip"><button id="cancelOff">取消</button></div>';
  $("#screen").append(panel);
  $("#cancelOff").onclick = cancelPower;
  bindSlider($("#offTrack"), $("#offSlide"), () => {
    cancelPower();
    machine.shutdown();
    closeApp();
  });
  $("#offSlide").focus();
}
function closeApp() {
  cleanup?.();
  cleanup = null;
  app.hidden = true;
  app.innerHTML = "";
  active = -1;
}
function home() {
  if (wakeDisplay()) return;
  if (machine.state !== "ready") return;
  if ($("#shutdown")) return cancelPower();
  if (springboard?.dismiss()) return;
  swipe = null;
  pages.style.transition = "";
  swiped = false;
  if (!lock.hidden) return;
  if (active < 0) return go(1);
  closeApp();
  // Keep the wallpaper opaque over the black screen throughout the zoom.
  desktop.animate([{ transform: "scale(1.35)" }, { transform: "scale(1)" }], {
    duration: 230,
  });
}
$("#home").onclick = () => {
  if (wakeDisplay()) return;
  clickSound("home");
  springboard.pressHome();
};
function launch(i, initialNumber = "") {
  clickSound("open");
  springboard?.record(i);
  cleanup?.();
  cleanup = null;
  active = i;
  app.className = "";
  app.hidden = false;
  let b = $('#desktop [data-id="' + i + '"]'),
    r = b.getBoundingClientRect(),
    s = app.getBoundingClientRect();
  app.style.transformOrigin =
    Math.min(90,Math.max(10,((r.left + r.width / 2 - s.left) / s.width) * 100)) +
    "% " +
    ((r.top + r.height / 2 - s.top) / s.height) * 100 +
    "%";
  app.animate([{ transform: "scale(.13)", opacity: 0.45 }, {}], {
    duration: 255,
    easing: "ease-out",
  });
  const fn = {
    0: messages,
    7: videos,
    25: media,
    1: calendar,
    2: photos,
    3: camera,
    4: weather,
    5: clock,
    8: notes,
    9: reminders,
    10: stocks,
    12: settings,
    13: calculator,
    14: contacts,
    16: compass,
    22: () => phone(initialNumber),
    24: safari,
  }[i];
  if (fn) fn();
  else preview(i);
}
const nav = (title, l = "", r = "") =>
  `<nav><div>${l}</div>${title}<div>${r}</div></nav>`;
function calculator() {
  app.className = "calc";
  let v = "0",
    a = null,
    op = "",
    fresh = true,
    m = 0,
    last = "",
    rhs,
    clear = true;
  const keys = "mc m+ m− mr AC ± ÷ × 7 8 9 − 4 5 6 + 1 2 3 = 0 .".split(" ");
  app.innerHTML =
    '<output></output><div class="keys">' +
    keys
      .map(
        (k, i) =>
          `<button class="k${i} ${
            i < 4 ? "mem" : i < 8 || [11, 15].includes(i) ? "op" : ""
          }">${k}</button>`
      )
      .join("") +
    "</div>";
  const fmt = (n) =>
    !Number.isFinite(n) ? "错误" : String(+n.toPrecision(10));
  function run(x, y, o) {
    return o === "+" ? x + y : o === "−" ? x - y : o === "×" ? x * y : x / y;
  }
  function paint() {
    $("output").textContent = v;
    $("output").style.fontSize = Math.min(64, 490 / v.length) + "px";
    $(".k4").textContent = clear ? "AC" : "C";
    $(".k3").classList.toggle("on", !!m);
    all(".op").forEach((b) =>
      b.classList.toggle("on", fresh && op === b.textContent)
    );
  }
  function press(k) {
    clickSound("key");
    if (v === "错误") {
      a = null;
      op = last = "";
      v = "0";
      fresh = true;
    }
    if (/^[0-9.]$/.test(k)) {
      if (fresh) v = "0";
      fresh = false;
      clear = false;
      if (!op) last = "";
      if (k === ".") {
        if (!v.includes(".")) v += ".";
      } else if (v.replace(/[-.]/g, "").length < 9) v = v === "0" ? k : v + k;
    } else if (k === "AC" || k === "C") {
      if (clear || k === "AC") {
        op = "";
        a = null;
      }
      last = "";
      v = "0";
      fresh = clear = true;
    } else if (k === "±") {
      v = fmt(-Number(v));
      fresh = false;
    } else if (k.startsWith("m")) {
      if (k === "mc") m = 0;
      else if (k === "mr") v = fmt(m);
      else m += Number(v) * (k === "m+" ? 1 : -1);
      fresh = true;
      clear = false;
    } else if (k === "=") {
      if (op) {
        last = op;
        rhs = Number(v);
        v = fmt(run(a, rhs, op));
      } else if (last) v = fmt(run(Number(v), rhs, last));
      op = "";
      a = null;
      fresh = true;
      clear = true;
    } else {
      if (op && !fresh) v = fmt(run(a, Number(v), op));
      a = Number(v);
      op = k;
      fresh = true;
      last = "";
    }
    paint();
  }
  all(".keys button").forEach((b) => (b.onclick = () => press(b.textContent)));

  const keyboard = (e) => {
    if (!lock.hidden) return;
    let k =
      {
        "*": "×",
        "/": "÷",
        "-": "−",
        Enter: "=",
        Backspace: "C",
        Delete: "AC",
      }[e.key] || e.key;
    if (keys.includes(k) || k === "C") {
      e.preventDefault();
      press(k);
    }
  };
  window.addEventListener("keydown", keyboard);
  cleanup = () => window.removeEventListener("keydown", keyboard);
  paint();
}
function notes() {
  app.className = "notes";
  let list = read("notes", []);
  function index() {
    app.innerHTML =
      nav("备忘录 (" + list.length + ")", "", "<button>＋</button>") +
      '<div class="paper"></div>';
    $("nav button").onclick = () => edit(-1);
    list.forEach((n, i) => {
      let b = document.createElement("button");
      b.textContent = n.text.split("\n")[0];
      b.onclick = () => edit(i);
      $(".paper").append(b);
    });
  }
  function edit(i) {
    let n = list[i] || { text: "", date: Date.now() };
    app.innerHTML =
      nav("备忘录", "<button>‹ 备忘录</button>", "<button>完成</button>") +
      '<div class="paper"><time></time><textarea placeholder="新建备忘录" spellcheck="false"></textarea></div><div class="tools"><button>删除</button><button>＋</button></div>';
    const t = $("textarea");
    t.value = n.text;
    $("time").textContent = new Date(n.date).toLocaleString("zh-CN");
    t.oninput = () => {
      n.text = t.value;
      n.date = Date.now();
      list = list.filter((x) => x !== n);
      if (n.text.trim()) list.unshift(n);
      save("notes", list);
    };
    all("nav button").forEach((b) => (b.onclick = index));
    $(".tools button").onclick = () => {
      list = list.filter((x) => x !== n);
      save("notes", list);
      index();
    };
    $(".tools button:last-child").onclick = () => edit(-1);
    t.focus();
  }
  list.length ? index() : edit(-1);
}
function reminders() {
  app.className = "list";
  let items = read("tasks", []);
  app.innerHTML =
    nav("提醒事项") +
    '<article><form><input placeholder="新提醒事项" required maxlength="80"><button>＋</button></form><div></div></article>';
  function draw() {
    save("tasks", items);
    $("article div").replaceChildren();
    items.forEach((x, i) => {
      let b = document.createElement("div");
      b.className = "row";
      b.innerHTML = '<input type="checkbox"><span></span><button>删除</button>';
      b.children[0].checked = x.done;
      b.children[0].onchange = () => {
        x.done = !x.done;
        draw();
      };
      b.children[1].textContent = x.text;
      b.children[2].onclick = () => {
        items.splice(i, 1);
        draw();
      };
      $("article div").append(b);
    });
  }
  $("form").onsubmit = (e) => {
    e.preventDefault();
    let t = $("form input");
    if (t.value.trim()) items.push({ text: t.value });
    t.value = "";
    draw();
  };
  draw();
}
function calendar() {
  let date = new Date();
  function draw() {
    let y = date.getFullYear(),
      m = date.getMonth(),
      first = new Date(y, m, 1).getDay(),
      count = new Date(y, m + 1, 0).getDate();
    app.innerHTML =
      nav("日历", "<button>今天</button>") +
      `<div class="calendar"><div class="month"><button>◀</button>${y}年${
        m + 1
      }月<button>▶</button></div><div class="days">${[..."日一二三四五六"]
        .map((x) => "<b>" + x + "</b>")
        .join("")}${"<span></span>".repeat(first)}${Array.from(
        { length: count },
        (_, i) =>
          '<button class="' +
          (date.getDate() === i + 1
            ? "current"
            : new Date(y, m, i + 1).toDateString() === new Date().toDateString()
            ? "today"
            : "") +
          '">' +
          (i + 1) +
          "</button>"
      ).join("")}</div><p>${m + 1}月${date.getDate()}日　${week(
        date
      )}</p><p>无日程</p></div>`;
    $("nav button").onclick = () => {
      date = new Date();
      draw();
    };
    all(".month button").forEach(
      (b, i) =>
        (b.onclick = () => {
          date = new Date(y, m + (i ? 1 : -1), 1);
          draw();
        })
    );
    all(".days button").forEach(
      (b) =>
        (b.onclick = () => {
          date.setDate(+b.textContent);
          draw();
        })
    );
  }
  draw();
}
const alarms = read("alarms", []);
const tones = ["马林巴琴", "木琴", "声纳", "钟声", "无"];
const alarmIcon = '<path d="M6 8Q1 7 6 3Q10 0 12 3M20 3Q23 0 27 3Q31 7 26 8" fill="currentColor"/><circle cx="16" cy="18" r="12"/><path d="M16 9v9H9"/>';
const tabIcons = [
  '<circle cx="16" cy="16" r="13"/><ellipse cx="16" cy="16" rx="6" ry="13"/><path d="M3 16H29M5 9Q16 12 27 9M5 23Q16 20 27 23M16 3V29"/>',
  alarmIcon,
  '<circle cx="16" cy="18" r="12"/><path d="M16 1V6M13 1H19M24 9L28 5M25 4L29 8M16 9V20"/>',
  '<circle cx="16" cy="16" r="13"/><path d="M16 3v4M3 16h4M16 29v-4M29 16h-4M16 16L8 8" stroke-width="2.5"/>',
];
function clockSymbol(icon) {
  return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2">${icon}</svg>`;
}
$("#bar span").insertAdjacentHTML("beforebegin", '<div id="alarm-status">' + clockSymbol(alarmIcon) + '</div>');
function updateAlarmStatus() {
  $("#alarm-status").hidden = !alarms.some(a => a.enabled || a.snoozed);
}
function saveAlarms() {
  updateAlarmStatus();
  save("alarms", alarms);
}
updateAlarmStatus();
function enableSound() {
  if (!window.AudioContext) return;
  audioContext ??= new AudioContext();
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
}
function playTone(index) {
  if (!audioContext || !volume || index === tones.length - 1) return;
  const notes = [[659, 880, 988, 880], [880, 880, 880], [1175, 587], [784, 659]][index];
  notes.forEach((freq, i) => {
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    const t = audioContext.currentTime + i * .19;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(.008 * volume, t);
    gain.gain.exponentialRampToValueAtTime(.0001, t + .4);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(t);
    osc.stop(t + .41);
  });
}
function ring(label, tone, alarm) {
  wakeDisplay();
  springboard?.reset();
  const overlay = document.createElement("div");
  overlay.className = "alarm-alert";
  overlay.innerHTML = '<div role="alertdialog"><strong></strong><div></div></div>';
  overlay.querySelector("strong").textContent = label;
  $("#screen").append(overlay);
  playTone(tone);
  const sound = setInterval(() => playTone(tone), 1700);
  const stop = snooze => {
    clearInterval(sound);
    overlay.remove();
    if (snooze) {
      alarm.snoozed = Date.now() + 9 * 60000;
      saveAlarms();
      if ($("#alarm-list")) alarmList($("#alarm-list").classList.contains("editing"));
    }
  };
  for (const title of alarm?.snooze ? ["稍后提醒", "好"] : ["好"]) {
    const button = document.createElement("button");
    button.textContent = title;
    button.onclick = () => stop(title === "稍后提醒");
    overlay.querySelector("strong + div").append(button);
  }
}
function alarmTick() {
  const d = new Date(), minute = Math.floor(+d / 60000);
  for (const a of alarms) {
    const due = a.enabled && minute > a.last && a.h === d.getHours() && a.m === d.getMinutes()
      && (!a.days.length || a.days.includes(d.getDay()));
    if (!due && !(a.snoozed && a.snoozed <= +d)) continue;
    a.last = minute;
    a.snoozed = 0;
    if (!a.days.length) a.enabled = false;
    saveAlarms();
    ring(a.label, a.tone, a);
    if ($("#alarm-list")) alarmList($("#alarm-list").classList.contains("editing"));
  }
}
setInterval(alarmTick, 1000);
document.addEventListener("visibilitychange", alarmTick);
document.addEventListener("pointerdown", () => {
  if (alarms.some(a => a.enabled || a.snoozed)) enableSound();
}, {once:true});

// Five visible rows, with the selected value centered under the glass.
function timePicker(container, h, m, duration = false) {
  const half = !duration && !read("h24", true);
  const frame = document.createElement("div");
  frame.className = "time-picker";
  container.append(frame);
  function wheel(label, values, start, unit = "") {
    const col = document.createElement("div");
    col.tabIndex = 0;
    col.setAttribute("role", "spinbutton");
    col.setAttribute("aria-label", label);
    col.setAttribute("aria-valuemin", 0);
    col.setAttribute("aria-valuemax", values.length-1);
    col.innerHTML = values.map(v => `<div>${v}</div>`).join("");
    frame.append(col);
    if (unit) col.dataset.unit = unit;
    const current = () => Math.max(0, Math.min(values.length-1, Math.round(col.scrollTop / 40)));
    const set = n => {
      col.scrollTop = n * 40;
      col.onscroll();
    };
    let selected;
    col.onscroll = () => {
      const next = current();
      if (next === selected) return;
      if (selected !== undefined) clickSound("tick");
      selected = next;
      col.setAttribute("aria-valuenow", next);
      col.setAttribute("aria-valuetext", values[next]);
    };
    col.onkeydown = e => {
      if (!["ArrowUp","ArrowDown","Home","End"].includes(e.key)) return;
      e.preventDefault();
      set(e.key === "Home" ? 0 : e.key === "End" ? values.length-1 : current() + (e.key === "ArrowUp" ? -1 : 1));
    };
    col.onpointerdown = e => {
      if (e.pointerType !== "mouse") return;
      const origin = col.scrollTop, y = e.clientY, item = [...col.children].indexOf(e.target);
      const scale = col.getBoundingClientRect().height / col.offsetHeight;
      col.setPointerCapture(e.pointerId);
      col.style.scrollSnapType = "none";
      col.onpointermove = ev => col.scrollTop = origin + (y-ev.clientY)/scale;
      col.onlostpointercapture = ev => {
        col.onpointermove = null;
        const n = Math.abs(ev.clientY-y) < 4 && item >= 0 ? item : current();
        col.style.scrollSnapType = "";
        set(n);
      };
    };
    col.onclick = e => {
      if (e.pointerType === "mouse") return;
      const i = [...col.children].indexOf(e.target);
      if (i >= 0) set(i);
    };
    set(start);
    return current;
  }
  const ampm = half && wheel("上午或下午", ["上午","下午"], +(h >= 12));
  const hour = wheel("小时", Array.from({length: half ? 12 : 24}, (_, i) => half ? i+1 : i),
    half ? (h+11)%12 : h, duration ? "小时" : "");
  const minute = wheel("分钟", Array.from({length:60}, (_, i) => duration ? i : pad(i)), m, duration ? "分钟" : "");
  return () => [half ? (hour()+1)%12 + ampm()*12 : hour(), minute()];
}
const weekdays = [..."日一二三四五六"].map(d => "星期" + d);
function repeatText(days) {
  if (!days.length) return "永不";
  if (days.length === 7) return "每天";
  if (days.join() === "1,2,3,4,5") return "工作日";
  if (days.join() === "0,6") return "周末";
  return days.map(d => weekdays[d].replace("星期","周")).join(" ");
}
function removeControl(row, remove) {
  const minus = document.createElement("button"), confirm = document.createElement("button");
  minus.className = "minus";
  minus.setAttribute("aria-label", "删除");
  confirm.textContent = "删除";
  confirm.className = "confirm-delete";
  confirm.hidden = true;
  minus.onclick = () => {
    confirm.hidden = !confirm.hidden;
    minus.classList.toggle("turned", !confirm.hidden);
  };
  confirm.onclick = remove;
  row.prepend(minus);
  row.append(confirm);
}
function alarmList(editing = false) {
  const list = $("#clock");
  list.innerHTML = nav("闹钟", `<button ${alarms.length ? "" : "disabled"}>${editing ? "完成" : "编辑"}</button>`,
    '<button class="clock-add" aria-label="添加闹钟">+</button>') +
    `<div class="clock-list ${editing ? "editing" : ""}" id="alarm-list"></div>`;
  const [edit, add] = all("#clock nav button");
  edit.onclick = () => alarmList(!editing);
  add.onclick = () => alarmEditor();
  const rows = $("#alarm-list");
  if (!alarms.length) rows.textContent = "无闹钟";
  for (const a of alarms) {
    const row = document.createElement("div");
    row.className = "alarm-row";
    row.innerHTML = `<button><strong>${showTime(a.h,a.m)}</strong>${a.days.length ? repeatText(a.days) : ""}<small></small></button>`;
    row.querySelector("small").textContent = a.label;
    row.firstChild.onclick = () => alarmEditor(a);
    if (editing) {
      removeControl(row, () => {
        alarms.splice(alarms.indexOf(a), 1);
        saveAlarms();
        alarmList(!!alarms.length);
      });
    } else {
      const toggle = document.createElement("label");
      toggle.className = "row";
      toggle.innerHTML = '<input type="checkbox" aria-label="启用闹钟">';
      const input = toggle.firstChild;
      input.checked = !!(a.enabled || a.snoozed);
      input.onchange = () => {
        enableSound();
        a.enabled = input.checked;
        a.snoozed = 0;
        a.last = Math.floor(Date.now()/60000);
        saveAlarms();
      };
      row.append(toggle);
    }
    rows.append(row);
  }
}
function alarmEditor(original) {
  const now = new Date();
  const a = original ? {...original, days: [...original.days]} :
    {h:now.getHours(), m:now.getMinutes(), days:[], label:"闹钟", tone:0, snooze:true};
  const close = () => clock(1);
  app.className = "clock-app list prefs";
  function draw() {
    app.innerHTML = nav(original ? "编辑闹钟" : "添加闹钟", "<button>取消</button>", '<button class="blue">存储</button>') +
      `<article class="alarm-form"><section>
      <button>重复<span>${repeatText(a.days)}</span></button>
      <button>铃声<span>${tones[a.tone]}</span></button>
      <label>稍后提醒<input type="checkbox" ${a.snooze ? "checked" : ""}></label>
      <button>标签<span></span></button></section></article><div class="picker-base"></div>`;
    const getTime = timePicker($(".picker-base"), a.h, a.m);
    const [cancel, saveButton, repeat, sound, label] = all("#app button");
    label.firstElementChild.textContent = a.label;
    cancel.onclick = close;
    saveButton.onclick = () => {
      enableSound();
      [a.h,a.m] = getTime();
      Object.assign(a, {enabled:true, last:Math.floor(Date.now()/60000), snoozed:0});
      if (original) alarms.splice(alarms.indexOf(original),1);
      alarms.push(a);
      alarms.sort((x,y) => x.h-y.h || x.m-y.m);
      saveAlarms();
      close();
    };
    $(".alarm-form input").onchange = e => a.snooze = e.target.checked;
    function sub(title) {
      [a.h,a.m] = getTime();
      app.innerHTML = nav(title, '<button class="iosBack">闹钟</button>') + "<article><section></section></article>";
      $("#app nav button").onclick = draw;
      return $("#app section");
    }
    repeat.onclick = () => {
      const group = sub("重复");
      for (const i of [1,2,3,4,5,6,0]) {
        const b = document.createElement("button");
        b.textContent = "每" + weekdays[i];
        b.setAttribute("aria-pressed", a.days.includes(i));
        b.onclick = () => {
          a.days = a.days.includes(i) ? a.days.filter(d => d !== i) : [...a.days,i].sort();
          b.setAttribute("aria-pressed", a.days.includes(i));
        };
        group.append(b);
      }
    };
    sound.onclick = () => chooseTone(sub("铃声"), a.tone, i => a.tone = i);
    label.onclick = () => {
      const group = sub("标签");
      group.innerHTML = '<input aria-label="标签" maxlength="40">';
      const input = group.firstChild;
      input.value = a.label;
      input.select();
      $("#app nav button").onclick = () => {
        a.label = input.value.trim() || "闹钟";
        draw();
      };
      input.onkeydown = e => { if (e.key === "Enter") $("#app nav button").click(); };
    };
  }
  draw();
}
function chooseTone(group, selected, change) {
  tones.forEach((tone,i) => {
    const b = document.createElement("button");
    b.textContent = tone;
    b.setAttribute("aria-pressed", selected === i);
    b.onclick = () => {
      enableSound();
      playTone(i);
      for (const item of group.children) item.setAttribute("aria-pressed", item === b);
      change(i);
    };
    group.append(b);
  });
}
const zones = {
  上海:"Asia/Shanghai", 北京:"Asia/Shanghai", 香港:"Asia/Hong_Kong", 台北:"Asia/Taipei",
  东京:"Asia/Tokyo", 首尔:"Asia/Seoul", 新加坡:"Asia/Singapore", 迪拜:"Asia/Dubai",
  伦敦:"Europe/London", 巴黎:"Europe/Paris", 柏林:"Europe/Berlin", 莫斯科:"Europe/Moscow",
  纽约:"America/New_York", 洛杉矶:"America/Los_Angeles", 旧金山:"America/Los_Angeles",
  芝加哥:"America/Chicago", 多伦多:"America/Toronto", 悉尼:"Australia/Sydney", 奥克兰:"Pacific/Auckland",
};
const cities = read("clockCities", ["上海","东京","伦敦","纽约"]);
function worldClocks(edit = false) {
  const area = $("#clock");
  area.innerHTML = nav("世界时钟", `<button>${edit ? "完成" : "编辑"}</button>`,
    '<button class="clock-add" aria-label="添加城市">+</button>') + '<div class="clock-list"></div>';
  const [toggle,add] = all("#clock nav button");
  toggle.onclick = () => worldClocks(!edit);
  add.onclick = () => {
    app.innerHTML = nav("选取城市","<button>取消</button>") +
      '<div class="clock-cities"><input type="search" placeholder="搜索"><div></div></div>';
    $("#app nav button").onclick = () => clock();
    const search = $(".clock-cities input");
    const draw = () => {
      const results = $(".clock-cities div");
      results.replaceChildren();
      for (const name of Object.keys(zones)) {
        if (cities.includes(name) || !name.includes(search.value.trim())) continue;
        const b = document.createElement("button");
        b.textContent = name;
        b.onclick = () => {
          cities.push(name);
          save("clockCities", cities);
          clock();
        };
        results.append(b);
      }
    };
    search.oninput = draw;
    draw();
  };
  cities.forEach((name,i) => {
    const row = document.createElement("div");
    row.className = read("h24",true) ? "city" : "city half-day";
    row.innerHTML = `<span>${name}</span><div class="city-face">${clockFace}</div><div><strong></strong><small></small></div>`;
    if (edit) {
      removeControl(row, () => {
        cities.splice(i,1);
        save("clockCities", cities);
        worldClocks(!!cities.length);
      });
      const move = document.createElement("button");
      move.textContent = "☰";
      move.setAttribute("aria-label","拖动排序");
      move.onpointerdown = e => move.setPointerCapture(e.pointerId);
      move.onpointerup = e => {
        const list = $(".clock-list");
        const to = Math.floor((e.clientY-list.getBoundingClientRect().top)/row.getBoundingClientRect().height + list.scrollTop/92);
        cities.splice(Math.max(0,to),0,...cities.splice(i,1));
        save("clockCities", cities);
        worldClocks(true);
      };
      row.append(move);
    }
    $(".clock-list").append(row);
  });
  updateWorld();
}
function updateWorld() {
  const d = new Date(), local = d.toLocaleDateString("sv-SE");
  all("#clock .city").forEach((row,i) => {
    const zone = zones[cities[i]];
    const date = d.toLocaleDateString("sv-SE",{timeZone:zone});
    const [h,m,s] = d.toLocaleTimeString("en-GB",{timeZone:zone}).split(":").map(Number);
    row.classList.toggle("dark", h < 6 || h >= 18);
    row.style.setProperty("--hour-angle", (30*h+m/2)+"deg");
    row.style.setProperty("--minute-angle", (6*m+s/10)+"deg");
    row.style.setProperty("--second-angle", (6*s)+"deg");
    row.querySelector("strong").textContent = showTime(h,m);
    row.querySelector("small").textContent = date === local ? "今天" : date > local ? "明天" : "昨天";
  });
}
let elapsed = 0, began = 0, laps = [];
function stopwatch(area) {
  area.innerHTML = '<div class="stopwatch"><small></small><strong></strong><button></button><button></button></div><div class="lap-list"></div>';
  const [run, reset] = all(".stopwatch button");
  const total = () => elapsed + (began ? Date.now()-began : 0);
  const format = ms => pad(Math.floor(ms/60000)) + ":" + pad(Math.floor(ms/1000)%60) + "." + Math.floor(ms/100)%10;
  function update() {
    const n = total();
    $(".stopwatch strong").textContent = format(n);
    $(".stopwatch small").textContent = format(n - (laps.at(-1) || 0));
  }
  function draw() {
    run.textContent = began ? "停止" : "启动";
    run.className = began ? "red" : "green";
    reset.textContent = began ? "计次" : "复位";
    reset.disabled = !began && !elapsed && !laps.length;
    $(".lap-list").innerHTML = laps.map((n,i) =>
      `<div>计次 ${i+1}<b>${format(n-(laps[i-1] || 0))}</b></div>`).reverse().join("");
    update();
  }
  run.onclick = () => {
    if (began) { elapsed = total(); began = 0; }
    else began = Date.now();
    draw();
  };
  reset.onclick = () => {
    if (began) laps.push(total());
    else { elapsed = 0; laps = []; }
    draw();
  };
  draw();
  return setInterval(update, 65);
}
let endTime = 0, pausedTime = 0, timerDuration = [0,1], timerTone = 0;
function countdown(area) {
  area.innerHTML = '<div class="countdown"><div></div><button class="timer-tone">计时结束时启用<span></span> 〉</button><section></section></div>';
  const display = $(".countdown > div"), actions = $(".countdown section");
  let getTime;
  $(".timer-tone span").textContent = tones[timerTone];
  $(".timer-tone").onclick = () => {
    if (!endTime && !pausedTime) timerDuration = getTime();
    cleanup();
    app.className = "clock-app list prefs";
    app.innerHTML = nav("计时结束时启用","<button>取消</button>",'<button class="blue">设定</button>') + "<article><section></section></article>";
    let selected = timerTone;
    chooseTone($("#app section"), selected, i => selected = i);
    const [cancel,ok] = all("#app nav button");
    cancel.onclick = () => clock(3);
    ok.onclick = () => { timerTone = selected; clock(3); };
  };
  function draw() {
    display.replaceChildren();
    if (!endTime && !pausedTime) {
      getTime = timePicker(display, ...timerDuration, true);
      actions.innerHTML = '<button class="green">开始计时</button>';
      actions.firstChild.onclick = () => {
        enableSound();
        timerDuration = getTime();
        const minutes = timerDuration[0]*60+timerDuration[1];
        if (!minutes) return;
        endTime = Date.now() + minutes*60000;
        draw();
      };
    } else {
      actions.innerHTML = `<button class="red">取消</button><button>${pausedTime ? "继续" : "暂停"}</button>`;
      actions.firstChild.onclick = () => { endTime = pausedTime = 0; draw(); };
      actions.lastChild.onclick = () => {
        if (pausedTime) { endTime = Date.now()+pausedTime; pausedTime = 0; }
        else { pausedTime = Math.max(0,endTime-Date.now()); endTime = 0; }
        draw();
      };
      update();
    }
  }
  function update() {
    if (!endTime && !pausedTime) {
      if (!display.firstElementChild) draw();
      return;
    }
    const t = Math.max(0,Math.ceil((pausedTime || endTime-Date.now())/1000));
    display.textContent = [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(pad).join(":");
  }
  draw();
  return setInterval(update, 200);
}
setInterval(() => {
  if (endTime && Date.now() >= endTime) {
    endTime = 0;
    ring("计时结束",timerTone);
  }
}, 200);
function clock(i = 0) {
  cleanup?.();
  app.className = "clock-app";
  const titles = ["世界时钟","闹钟","秒表","计时器"];
  app.innerHTML = '<div id="clock"></div><div class="tabs">' +
    titles.map((title,j) => `<button class="${i === j ? "on" : ""}">${clockSymbol(tabIcons[j])}${title}</button>`).join("") + "</div>";
  all(".tabs button").forEach((button,j) => button.onclick = () => clock(j));
  let timer;
  cleanup = () => clearInterval(timer);
  if (i === 0) {
    worldClocks();
    timer = setInterval(updateWorld,1000);
  } else if (i === 1) alarmList();
  else if (i === 2) timer = stopwatch($("#clock"));
  else timer = countdown($("#clock"));
}
const captures = [];
const cameraRoll = () => [
  ...captures,
  ...[100, 116, 117, 107, 115].map(id => ({ id, src: asset(id + ".png") })),
];
function photos(fromCamera = false, selected = null) {
  const items = cameraRoll();
  const back = fromCamera ? "<button>‹ 相机</button>" : "";
  app.innerHTML = nav("相机胶卷", back) + '<div class="gallery">' +
    items.map(item => '<button><img src="' + (item.poster || item.src) + '">' +
      (item.poster ? '<small>录像</small>' : '') + '</button>').join("") + "</div>";
  if (fromCamera) $("#app nav button").onclick = camera;
  function show(i) {
    const item = items[i];
    app.innerHTML = nav("第 " + (i + 1) + " 张，共 " + items.length + " 张", "<button>‹ 照片</button>", back) +
      (item.poster ? '<video controls playsinline class="photo"></video>' : '<div class="photoViewport"><img draggable="false" class="photo"></div>') +
      '<div class="tools"><button>' + (item.id ? "设为墙纸" : "下载到本机") + '</button></div>';
    $(".photo").src = item.src;
    if (!item.poster) photoGestures($(".photo"), i, items, show);
    $("#app nav button").onclick = () => photos(fromCamera);
    if (fromCamera) all("#app nav button")[1].onclick = camera;
    $(".tools button").onclick = () => {
      if (item.id) {
        wall(item.id);
        toast("墙纸已更换");
      } else {
        const link = document.createElement("a");
        link.href = item.src;
        link.download = item.name;
        link.click();
      }
    };
  }
  all(".gallery button").forEach((b, i) => b.onclick = () => show(i));
  if (selected !== null) show(selected);
}
function applyPrefs() {
  const air = read("air", false);
  $("#bar i").nextSibling.nodeValue = air ? "✈ " : "中国移动 ";
  $("#bar i").style.display = air ? "none" : "";
  $("#bar svg").style.display = read("wifi", !air) ? "" : "none";
  $("#bar span").textContent =
    (read("quiet", false) ? "☾  " : "") +
    (read("bt", false) ? "ᛒ  " : "") +
    (read("percent", true) ? "100%" : "");
  $("#screen").style.filter =
    "brightness(" + read("brightness", 100) + "%) invert(" + Number(read("invert", false)) + ")";
  tick();
}
applyPrefs();
function settings() {
  app.className = "list prefs";
  const toggle = (label, key, def = false) =>
    `<label>${label}<input aria-label="${label}" type="checkbox" data-key="${key}" ${
      read(key, def) ? "checked" : ""
    }></label>`;
  const link = (title, value = "") =>
    `<button data-page="${title}">${title}<span>${value}</span></button>`;
  const group = (...rows) => "<section>" + rows.join("") + "</section>";
  const icon = (name, content, row) =>
    row.replace(/^(<[^>]+>)/, '$1<i class="' + name + '">' + content + "</i>");
  const on = (key) => (read(key, false) ? "打开" : "关闭");
  const screens = {
    设置: () =>
      group(
        icon("plane", "✈", toggle("飞行模式", "air")),
        icon(
          "wifi",
          $("#bar svg").outerHTML.replace(/ style="[^"]*"/, ""),
          link("无线局域网", read("wifi", !read("air", false)) ? "Wi-Fi" : "关闭")
        ),
        icon(
          "bluetooth",
          '<svg width="18" height="24" viewBox="0 0 18 24"><path fill="none" stroke="white" stroke-width="2" d="M2 6L14 17L8 22V2L14 7L2 18"/></svg>',
          link("蓝牙", on("bt"))
        )
      ) +
      group(
        icon(
          "moon",
          '<svg width="22" height="22" viewBox="0 0 22 22"><path fill="white" d="M8 2 A10 10 0 1 0 20 15 A10 10 0 0 1 8 2"/></svg>',
          toggle("勿扰模式", "quiet")
        ),
        icon("alerts", "", link("通知"))
      ) +
      group(
        icon("gear", "", link("通用")),
        icon(
          "sound",
          '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="white" d="M3 10H6L11 5V19L6 14H3Z"/><path fill="none" stroke="white" stroke-width="1.6" d="M13 9Q16 12 13 15M15 6Q21 12 15 18M17 3Q26 12 17 21"/></svg>',
          link("声音")
        ),
        icon("walls", "", link("亮度与墙纸"))
      ),
    无线局域网: () => group(toggle("无线局域网", "wifi", !read("air", false))),
    蓝牙: () => group(toggle("蓝牙", "bt")),
    通知: () => group(link("勿扰模式")),
    勿扰模式: () => group(toggle("重复来电", "repeat", true)),
    通用: () =>
      group(link("关于本机")) +
      group(link("用量")) +
      group(link("日期与时间")) +
      group(link("辅助功能")),
    关于本机: () =>
      group(
        "<div>名称<span>iPhone</span></div>",
        "<div>版本<span>6.1.3 (10B329)</span></div>",
        "<div>型号<span>iPhone 4</span></div>"
      ),
    用量: () => "<h3>电池用量</h3>" + group(toggle("电池百分比", "percent", true)),
    日期与时间: () => group(toggle("24 小时制", "h24", true)),
    辅助功能: () => "<h3>视觉</h3>" + group(toggle("反转颜色", "invert")),
    声音: () => group(
      toggle("锁定声", "lockSound", true),
      toggle("按键音", "keySound", true),
      toggle("交互音效", "uiSound", true)
    ),
    亮度与墙纸: () =>
      "<h3>亮度</h3>" +
      group(
        '<div class="light">☀<input type="range" aria-label="亮度" min="25" max="100" value="' +
          read("brightness", 100) +
          '"><b>☀</b></div>'
      ) +
      "<h3>墙纸</h3>" +
      group('<button data-page="墙纸"><i></i><i></i><span></span></button>'),
    墙纸: () =>
      '<div class="papers">' +
      [100, 116, 117, 107, 115]
        .map((n) => '<button data-wall="' + n + '"><img src="' + asset(n + ".png") + '"></button>')
        .join("") +
      "</div>",
  };
  const stack = ["设置"];
  function show() {
    const title = stack.at(-1);
    app.innerHTML =
      nav(title, stack.length > 1 ? '<button class="iosBack">' + stack.at(-2) + "</button>" : "") +
      "<article>" +
      screens[title]() +
      "</article>";
    if (stack.length > 1)
      $("nav button").onclick = () => {
        stack.pop();
        show();
      };
    all(".prefs [data-page]").forEach(
      (b) =>
        (b.onclick = () => {
          stack.push(b.dataset.page);
          show();
        })
    );
    all(".prefs [data-wall]").forEach(
      (b) =>
        (b.onclick = () => {
          wall(+b.dataset.wall);
          stack.pop();
          show();
        })
    );
    all(".prefs input").forEach(
      (input) =>
        (input.oninput = () => {
          const key = input.dataset.key;
          if (key === "air") {
            save("wifi", !input.checked);
            if (input.checked) save("bt", false);
          }
          if (key) save(key, input.checked);
          else save("brightness", +input.value);
          applyPrefs();
          if (input.type === "checkbox") clickSound("tick");
          if (key === "air") show();
        })
    );
  }
  show();
}
let audioContext;
const effectsEnabled = new URLSearchParams(location.search).get("sound") !== "off";
// Setting, start and end frequencies (Hz), duration (seconds), peak gain per volume step.
const effects = {
  lock:   ["lockSound", 730, 145, .083, .021],
  unlock: ["lockSound", 390, 930, .082, .016],
  key:    ["keySound", 1150, 340, .036, .014],
  open:   ["uiSound",  630, 980, .054, .010],
  home:   ["uiSound",  800, 220, .052, .016],
  page:   ["uiSound",  540, 270, .065, .009],
  tick:   ["uiSound", 1550, 550, .023, .009],
};
function clickSound(kind) {
  if (!effectsEnabled || silent || !volume || !window.AudioContext) return;
  const [setting, from, to, duration, peak] = effects[kind];
  if (!read(setting, true)) return;
  try {
    enableSound();
    if (kind === "lock") return latchSound(audioContext, volume);
    const osc = audioContext.createOscillator(), gain = audioContext.createGain();
    const t = audioContext.currentTime;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration * .45);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak * volume, t + .001);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(t);
    osc.stop(t + duration);
  } catch { /* Keep controls usable if the browser blocks audio. */ }
}
app.addEventListener("click", e => {
  if (e.target.closest(".call-actions [aria-label=删除]")) clickSound("key");
}, true);
document.addEventListener("input", (e) => {
  if (e.target.matches("#screen input:not([type]),#screen textarea,#screen input[type=search]"))
    clickSound("key");
});
const tabs = [{ urls: ["about:blank"], index: 0 }];
let selectedTab = 0;
function safari() {
  app.className = "safari";
  const paths = [
    "M20 3L4 12l16 9Z",
    "M4 3l16 9-16 9Z",
    "M2 7h9v2H4v11h15v-6h2v8H2ZM7 16Q7 5 15 5V1l9 6-9 6V9Q10 9 7 16",
    "M1 5Q6 2 12 5Q18 2 23 5V21Q17 18 12 21Q7 18 1 21ZM3 7V18Q7 16 11 18V7Q7 5 3 7M13 7V18Q18 16 21 18V7Q18 5 13 7",
    "M0 2H17V7H24V22H7V17H0ZM2 4V15H7V7H15V4ZM9 9V20H22V9Z",
  ];
  app.innerHTML =
    '<header><div></div><input placeholder="输入网址" aria-label="地址"><button aria-label="重新载入">↻</button><input placeholder="搜索"></header><div class="web"><div></div></div><div class="tools">' +
    paths
      .map(
        (path, i) =>
          '<button aria-label="' +
          ["后退", "前进", "分享", "书签", "页面"][i] +
          '"><svg viewBox="0 0 24 24" width="23" height="23"><path fill="currentColor" fill-rule="evenodd" d="' +
          path +
          '"/></svg></button>'
      )
      .join("") +
    "</div><section hidden><a>在新标签页打开</a><div></div><button>取消</button></section>";
  const [address, search] = all(".safari input"),
    [back, forward, share, marks, pagesButton] = all(".safari .tools button");
  const sheet = $(".safari section"),
    external = $(".safari a"),
    reload = $(".safari header button");
  const offline =
    read("air", false) && !read("wifi", false)
      ? "Safari 无法打开网页，因为您的 iPhone 尚未接入互联网。"
      : "";
  const view = webView({
    host: $(".web"),
    address,
    back,
    forward,
    reload,
    external,
    home: "about:blank",
    state: tabs[selectedTab],
    search: "https://www.google.com/search?q=",
    update(url, busy) {
      $(".safari header div").textContent =
        url === "about:blank" ? "空白页" : new URL(url).hostname;
      reload.textContent = busy ? "×" : "↻";
    },
    offline,
  });
  const refresh = reload.onclick;
  reload.onclick = () => (reload.textContent === "×" ? view.stop() : refresh());
  search.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) {
      search.blur();
      view.visit(search.value, true);
    }
  };
  const saved = read("bookmarks", [
    "https://www.apple.com/",
    "https://www.wikipedia.org/",
    "https://example.com/",
  ]);
  function menu(items, allowExternal = false) {
    sheet.hidden = false;
    external.hidden = !allowExternal || view.current() === "about:blank";
    const box = $(".safari section div");
    box.replaceChildren();
    for (const [name, action] of items) {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = () => {
        sheet.hidden = true;
        action();
      };
      box.append(b);
    }
  }
  $(".safari section>button").onclick = external.onclick = () => (sheet.hidden = true);
  share.onclick = () =>
    menu(
      [
        [
          "添加书签",
          () => {
            if (saved.includes(view.current()) || view.current() === "about:blank") return;
            saved.push(view.current());
            save("bookmarks", saved);
            toast("已添加书签");
          },
        ],
      ],
      true
    );
  marks.onclick = () => menu(saved.map((url) => [new URL(url).hostname, () => view.visit(url)]));
  pagesButton.onclick = () => {
    const items = tabs.map((tab, i) => [
      (i === selectedTab ? "✓ " : "") +
        (tab.urls[tab.index] === "about:blank" ? "空白页" : new URL(tab.urls[tab.index]).hostname),
      () => {
        selectedTab = i;
        safari();
      },
    ]);
    if (tabs.length < 8)
      items.push([
        "新建页面",
        () => {
          selectedTab = tabs.push({ urls: ["about:blank"], index: 0 }) - 1;
          safari();
        },
      ]);
    if (tabs.length > 1)
      items.push([
        "关闭此页",
        () => {
          tabs.splice(selectedTab, 1);
          selectedTab = Math.max(0, selectedTab - 1);
          safari();
        },
      ]);
    menu(items);
  };
}
const recentCalls = [];
let phoneGain;
function phoneSoundLevel() {
  return effectsEnabled && !silent ? volume / 10 : 0;
}
function phoneTone(frequencies, duration, { fade = true } = {}) {
  if (!phoneSoundLevel()) return;
  try {
    enableSound();
    if (!audioContext) return;
    if (!phoneGain) {
      phoneGain = audioContext.createGain();
      phoneGain.connect(audioContext.destination);
    }
    phoneGain.gain.value = phoneSoundLevel();
    const t = audioContext.currentTime;
    const envelope = audioContext.createGain();
    const level = .12 / frequencies.length;
    if (fade) {
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(level, t + .01);
      envelope.gain.setValueAtTime(level, t + duration - .025);
      envelope.gain.linearRampToValueAtTime(0, t + duration);
    } else {
      envelope.gain.value = level;
    }
    envelope.connect(phoneGain);
    const oscillators = frequencies.map(frequency => {
      const oscillator = audioContext.createOscillator();
      oscillator.frequency.value = frequency;
      oscillator.connect(envelope);
      oscillator.start(t);
      oscillator.stop(t + duration);
      return oscillator;
    });
    oscillators[0].onended = () => envelope.disconnect();
    return () => envelope.disconnect();
  } catch { /* Audio availability should never prevent a simulated call. */ }
}
// iOS 6 UISounds dtmf files use equal-level sine pairs, with a different
// number of 44.1 kHz frames per key in keypad order (123456789*0#).
const keyFrames = [4049, 3731, 5254, 5326, 4523, 5613, 5071, 4918, 4658, 6092, 4687, 4359];
let stopKeyTone;
function phoneKeyTone(digit) {
  if (!read("keySound", true)) return;
  const index = "123456789*0#".indexOf(digit);
  const low = [697, 770, 852, 941][Math.floor(index / 3)];
  const high = [1209, 1336, 1477][index % 3];
  stopKeyTone?.();
  stopKeyTone = phoneTone([low, high], keyFrames[index] / 44100, { fade: false });
}
const personPath = "M1 30v-4q0-2 9-5 4-2 1-6C5 0 27 0 21 15q-3 4 1 6 9 3 9 5v4Z";
function phoneIcon(path) {
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="${path}"/></svg>`;
}
function phoneContacts() {
  return [...read("people", []), ...sampleContacts];
}
function phoneTabs(selected) {
  const tabs = document.createElement("div");
  tabs.className = "phone-tabs";
  const labels = ["个人收藏", "最近通话", "通讯录", "拨号键盘", "语音留言"];
  const paths = [
    "M16 1l4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1Z",
    "M16 1a15 15 0 1 1 0 30 15 15 0 1 1 0-30M16 4a12 12 0 1 0 0 24 12 12 0 1 0 0-24M14 6h3v9h7v3H14Z",
    personPath,
    Array.from({length:9}, (_, i) => `M${2+i%3*10} ${2+Math.floor(i/3)*10}h7v7h-7Z`).join(""),
    "M8 24a8 8 0 1 1 6-3h4a8 8 0 1 1 6 3ZM8 21a5 5 0 1 0 0-10 5 5 0 1 0 0 10M24 21a5 5 0 1 0 0-10 5 5 0 1 0 0 10",
  ];
  labels.forEach((label, i) => {
    const b = document.createElement("button");
    b.innerHTML = phoneIcon(paths[i]) + label;
    b.setAttribute("aria-pressed", i === selected);
    b.onclick = () => {
      if (i === 3) return phone();
      if (i === 2) return contacts();
      app.className = "list";
      app.innerHTML = nav(label) + "<article></article>";
      const list = $("article");
      if (i === 1 && recentCalls.length) {
        for (const number of recentCalls) {
          const row = document.createElement("button");
          row.className = "row";
          row.textContent = phoneContacts().find(([, n]) => n === number)?.[0] || number;
          row.onclick = () => phone(number);
          list.append(row);
        }
      } else list.textContent = ["无个人收藏", "无最近通话", "", "", "无语音留言"][i];
      phoneTabs(i);
    };
    tabs.append(b);
  });
  app.append(tabs);
}
let resumeCall;
const callBar = $("#callBar");
callBar.onclick = () => {
  springboard.reset();
  launch(22);
};
function phone(initial = "") {
  if (resumeCall) return resumeCall();
  app.className = "dialer";
  const letters = ["", "ABC", "DEF", "GHI", "JKL", "MNO", "PQRS", "TUV", "WXYZ", "", "+", ""];
  const keys = [..."123456789*0#"].map((k, i) =>
    `<button data-digit="${k}">${k === "*" ? "∗" : k}<small>${letters[i] || "&nbsp;"}</small></button>`
  ).join("");
  const receiver = '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M4 3Q7 1 9 3l4 7q1 2-3 5 2 4 7 7 3-4 5-3l7 4q2 2 0 5C23 37-5 9 4 3"/></svg>';
  app.innerHTML = `<output></output><div class="callkeys">${keys}</div>
    <div class="call-actions">
      <button aria-label="添加联系人">${phoneIcon(personPath)}<b>+</b></button>
      <button>${receiver}呼叫</button>
      <button aria-label="删除">${phoneIcon("M1 16l11-10h17q2 0 2 2v16q0 2-2 2H12ZM13 12l4 4-4 4 2 2 4-4 4 4 2-2-4-4 4-4-2-2-4 4-4-4Z")}</button>
    </div>`;
  phoneTabs(3);
  const output = $(".dialer output");
  const [add, dial, erase] = all(".call-actions button");
  function display(value) {
    output.textContent = value;
    output.style.fontSize = Math.min(36, 490 / value.length) + "px";
    add.disabled = erase.disabled = !value;
  }
  display(initial);
  add.onclick = () => {
    contacts();
    $(".contacts .add").click();
    $('#new-person input[type="tel"]').value = output.textContent;
  };
  erase.onclick = () => display(output.textContent.slice(0, -1));
  all(".callkeys [data-digit]").forEach(b => b.onclick = () => {
    if (output.textContent.length >= 15) return;
    phoneKeyTone(b.dataset.digit);
    display(output.textContent + b.dataset.digit);
  });
  dial.onclick = () => {
    const number = output.textContent;
    if (!number) return display(recentCalls[0] || "");
    recentCalls.unshift(number);
    recentCalls.splice(50);
    const contact = phoneContacts().find(([, n]) => n === number);
    const dialer = [...app.children];
    app.className = "calling";
    app.innerHTML = `<div class="caller"><strong></strong><span></span><div role="status"></div></div>
      <div class="call-options">
        <button aria-pressed="false"><svg viewBox="0 0 32 32"><rect x="12" y="2" width="8" height="18" rx="4" fill="white"/><path d="M2 2L30 30M7 12v4a9 9 0 0 0 18 0v-4M16 25v5m-6 0h12"/></svg>静音</button>
        <button><svg viewBox="0 0 32 32">${Array.from({length:9}, (_, i) =>
          `<circle cx="${7+i%3*9}" cy="${7+Math.floor(i/3)*9}" r="2" fill="white"/>`).join("")}</svg>键盘</button>
        <button aria-pressed="false"><svg viewBox="0 0 32 32"><path fill="white" d="M3 12h6l8-7v22l-8-7H3Z"/><path d="M21 10q6 6 0 12m4-16q10 10 0 20"/></svg>免提</button>
        <button>${phoneIcon("M13 4h6v9h9v6h-9v9h-6v-9H4v-6h9Z")}添加通话</button>
        <button>${phoneIcon("M1 9q0-3 3-3h13q3 0 3 3v14q0 3-3 3H4q-3 0-3-3ZM22 13l9-7v20l-9-7Z")}FaceTime</button>
        <button>${phoneIcon(personPath)}通讯录</button>
      </div>
      <div class="callkeys" hidden>${keys}</div>
      <div class="hangup"><button>${receiver}结束通话</button><button hidden>隐藏键盘</button></div>`;
    const title = $(".caller strong"), subtitle = $(".caller span");
    const status = $(".caller [role=status]"), options = $(".call-options");
    const keypad = $(".calling .callkeys");
    const [mute, show, speaker, another, video, people] = all(".call-options button");
    const [end, hide] = all(".hangup button");
    title.textContent = contact?.[0] || number;
    title.style.fontSize = title.textContent.length > 13 ? "25px" : "34px";
    another.onclick = () => toast("模拟通话不支持多方通话");
    video.onclick = () => toast("FaceTime 不可用");
    people.onclick = () => {
      const list = document.createElement("div");
      list.className = "call-directory";
      list.innerHTML = nav("通讯录", "", "<button>完成</button>") + "<article></article>";
      list.querySelector("button").onclick = () => list.remove();
      for (const [name, number] of phoneContacts()) {
        const row = document.createElement("div");
        row.className = "row";
        row.textContent = name + "　" + number;
        list.querySelector("article").append(row);
      }
      app.append(list);
    };
    let digits = "";
    function toggleKeys(open) {
      options.hidden = open;
      keypad.hidden = hide.hidden = !open;
      subtitle.textContent = open ? digits : "";
    }
    show.onclick = () => toggleKeys(true);
    hide.onclick = () => toggleKeys(false);
    all(".calling [data-digit]").forEach(b => b.onclick = () => {
      phoneKeyTone(b.dataset.digit);
      digits = (digits + b.dataset.digit).slice(-18);
      subtitle.textContent = digits;
    });
    const connected = Date.now() + 2200;
    stopKeyTone?.();
    // China ringback is 1 s on, 4 s off. The simulated answer precedes ring two.
    const stopRing = phoneTone([450], 1);
    function update() {
      const seconds = Math.floor((Date.now() - connected) / 1000);
      status.textContent = seconds < 0 ? "正在呼叫…" :
        pad(Math.floor(seconds / 60)) + ":" + pad(seconds % 60);
    }
    for (const button of [mute, speaker]) {
      button.onclick = () => {
        button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true");
        update();
      };
    }
    update();
    const timer = setInterval(() => {
      update();
      if (!callBar.hidden) callBar.textContent = "轻点回到通话　" + status.textContent;
    }, 250);
    // Keep the live controls and the original connection time across app switches.
    const callView = document.createDocumentFragment();
    function backgroundCall() {
      callView.append(...app.childNodes);
      callBar.textContent = "轻点回到通话　" + status.textContent;
      callBar.hidden = false;
    }
    resumeCall = () => {
      callBar.hidden = true;
      app.className = "calling";
      app.replaceChildren(callView);
      cleanup = backgroundCall;
    };
    cleanup = backgroundCall;
    end.onclick = () => {
      clearInterval(timer);
      stopRing?.();
      stopKeyTone?.();
      phoneTone([425], .17);
      resumeCall = null;
      status.textContent = "通话结束";
      options.inert = keypad.inert = end.parentElement.inert = true;
      const back = setTimeout(() => {
        app.className = "dialer";
        display("");
        app.replaceChildren(...dialer);
        cleanup = null;
      }, 700);
      cleanup = () => clearTimeout(back);
    };
  };
}
// Fictional numbers for the simulated dialer. Keep user entries separate.
const sampleContacts = [
  ["Steve Jobs", "4085550101"],
  ["Jony Ive", "4155550102"],
  ["Pony Ma", "00000010001"],
];
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ#";
const pinyin = new Intl.Collator("zh-CN-u-co-pinyin");
function contactInitial(name) {
  const first = [...name.trim()][0] || "";
  if (/^[a-z]$/i.test(first)) return first.toUpperCase();
  if (!/\p{Script=Han}/u.test(first)) return "#";
  // ICU places these index markers before each group in pinyin order.
  for (const letter of "ZYXWTSRQPONMLKJHGFEDCBA")
    if (pinyin.compare(first, "\uFDD0" + letter) >= 0) return letter;
  return "#";
}
function contacts(group = 0) {
  const list = read("people", []);
  const savedNames = new Set(list.map(([name]) => name.trim()));
  const samples = sampleContacts.filter(([name]) => !savedNames.has(name));
  const groups = ["所有联系人", "本机联系人", "示例联系人"];
  const entries = [[...samples, ...list], list, samples][group]
    .map(([name, number]) => ({ name, number, initial: contactInitial(name) }))
    .sort((a, b) => alphabet.indexOf(a.initial) - alphabet.indexOf(b.initial)
      || pinyin.compare(a.name, b.name));

  app.className = "contacts";
  app.innerHTML =
    nav(groups[group], '<button>群组</button>', '<button class="add" aria-label="新建联系人">+</button>') +
    '<div class="directory"><div class="people-scroll">' +
    '<label class="people-search"><input type="search" placeholder="搜索" aria-label="搜索联系人"></label>' +
    '<div class="people-results"></div></div><div class="people-index"></div></div>';
  if (active === 22) phoneTabs(2);
  const scroll = $(".people-scroll"), results = $(".people-results");
  const search = $(".people-search input"), index = $(".people-index");
  function draw() {
    const query = search.value.trim().toLowerCase();
    results.replaceChildren();
    index.hidden = !!query;
    let section, container = results, count = 0;
    for (const { name, number, initial } of entries) {
      if (!name.toLowerCase().includes(query) && !number.includes(query)) continue;
      if (!query && section !== initial) {
        section = initial;
        const header = document.createElement("h3");
        header.textContent = initial;
        container = document.createElement("div");
        container.append(header);
        results.append(container);
      }
      const row = document.createElement("button");
      row.textContent = name;
      row.onclick = () => {
        const position = scroll.scrollTop;
        const directory = [...app.children];
        app.className = "list contact-info";
        app.innerHTML = nav("信息", "<button>通讯录</button>") +
          '<article><h2></h2><button class="row"><strong>手机</strong><span></span></button></article>';
        $("nav button").onclick = () => {
          app.className = "contacts";
          app.replaceChildren(...directory);
          scroll.scrollTop = position;
        };
        $(".contact-info h2").textContent = name;
        $(".contact-info span").textContent = number;
        $(".contact-info .row").onclick = () => {
          if (active === 22) phone(number);
          else launch(22, number);
        };
      };
      container.append(row);
      count++;
    }
    const total = document.createElement("p");
    total.textContent = query && !count ? "无结果" : count + " 位联系人";
    results.append(total);
    scroll.scrollTop = 0;
  }
  search.oninput = draw;
  draw();

  function jump(letter) {
    const heading = [...results.querySelectorAll("h3")].find(
      (h) => alphabet.indexOf(h.textContent) >= alphabet.indexOf(letter)
    );
    scroll.scrollTop = letter === "⌕" ? 0 : heading?.offsetTop ?? scroll.scrollHeight;
  }
  for (const letter of "⌕" + alphabet) {
    const key = document.createElement("button");
    key.textContent = letter;
    key.onclick = () => jump(letter);
    index.append(key);
  }
  function trackLetter(e) {
    const rect = index.getBoundingClientRect();
    const fraction = (e.clientY - rect.top) / rect.height;
    const last = index.children.length - 1;
    jump(index.children[Math.max(0, Math.min(last, Math.floor(fraction * (last + 1))))].textContent);
  }
  index.onpointerdown = (e) => {
    index.setPointerCapture(e.pointerId);
    trackLetter(e);
  };
  index.onpointermove = (e) => {
    if (index.hasPointerCapture(e.pointerId)) trackLetter(e);
  };

  $("nav button").onclick = () => {
    app.className = "list";
    app.innerHTML = nav("群组", "", "<button>完成</button>") + "<article></article>";
    $("nav button").onclick = () => contacts(group);
    groups.forEach((title, i) => {
      const row = document.createElement("button");
      row.className = "row";
      row.textContent = (group === i ? "✓  " : "") + title;
      row.onclick = () => contacts(i);
      $("article").append(row);
    });
  };
  $(".add").onclick = () => {
    app.className = "list contact-info";
    app.innerHTML =
      nav("新建联系人", "<button>取消</button>", '<button form="new-person">完成</button>') +
      '<article><form id="new-person"><input placeholder="姓名" required pattern=".*\\S.*"><input type="tel" placeholder="电话号码" required pattern=".*\\S.*"></form></article>';
    $("nav button").onclick = () => contacts(group);
    $("#new-person").onsubmit = (e) => {
      e.preventDefault();
      list.push(all("#new-person input").map((t) => t.value.trim()));
      save("people", list);
      contacts(group === 2 ? 0 : group);
    };
  };
}
function camera() {
  app.className = "camera";
  const lens = '<path fill-rule="evenodd" d="M3 4h4l2-2h6l2 2h4q2 0 2 2v11q0 2-2 2H3q-2 0-2-2V6q0-2 2-2M12 6a5.5 5.5 0 1 0 .01 0M12 8a3.5 3.5 0 1 1-.01 0"/>';
  const icon = '<svg viewBox="0 0 24 21">' + lens + '</svg>';
  app.innerHTML = `
    <div class="cam-view">
      <div class="cam-status" role="status"></div>
      <video muted autoplay playsinline hidden></video>
      <div class="cam-grid" hidden></div>
      <svg class="cam-focus" viewBox="0 0 68 68" hidden><path d="M2 2H66V66H2ZM34 2v6M34 66v-6M2 34h6M66 34h-6"/></svg>
      <div class="cam-top">
        <button class="cam-flash" aria-label="闪光灯"><svg viewBox="0 0 16 22"><path d="M14 0 1 12h6L3 22 16 9H9Z"/></svg><span>关闭</span></button>
        <button class="cam-options">选项</button>
        <button class="cam-flip" aria-label="切换镜头"><svg viewBox="0 0 40 26">
          <g transform="translate(10 0) scale(.83)">${lens}</g>
          <path d="M8 8C-3 10-3 19 11 21v4l7-5-7-6v4C2 16 2 12 8 10ZM32 8C43 10 43 19 29 21H21V18H29C37 17 37 13 32 11L31 15 27 8 34 5Z"/>
        </svg></button>
      </div>
      <div class="cam-choices" hidden><button>自动</button><button>打开</button><button>关闭</button></div>
      <div class="cam-panel" hidden>
        <button role="switch">网格<span></span></button>
        <button role="switch">HDR<span></span></button>
      </div>
      <div class="cam-info"></div>
      <button class="cam-source">开启摄像头</button>
      <div class="cam-iris">${Array.from({length: 8}, (_, i) => '<i style="--blade:'+i+'"></i>').join("")}</div>
    </div>
    <div class="cam-bar">
      <button class="cam-roll" aria-label="相机胶卷"><img draggable="false"></button>
      <button class="cam-shutter" aria-label="拍照">${icon}<i></i></button>
      <button class="cam-mode" role="switch" aria-checked="false" aria-label="录像模式">
        ${icon}<svg viewBox="0 0 24 21"><path d="M3 4h11q2 0 2 2v10q0 2-2 2H3q-2 0-2-2V6q0-2 2-2M17 11l6-7v14Z"/></svg><span></span>
      </button>
    </div>`;
  const view = $(".cam-view"), status = $(".cam-status"), video = $(".cam-view video"),
    focus = $(".cam-focus"), panel = $(".cam-panel"), options = $(".cam-options"),
    flash = $(".cam-flash"), choices = $(".cam-choices"), flip = $(".cam-flip"),
    mode = $(".cam-mode"), shutter = $(".cam-shutter"), source = $(".cam-source"),
    roll = $(".cam-roll"), info = $(".cam-info");
  let front = false, movie = false, hdr = false, grid = read("camGrid", false);
  let recorder, timer, request = 0, focusTimer;
  let connecting = false;
  function refresh() {
    const last = cameraRoll()[0];
    roll.firstChild.src = last.poster || last.src;
    $(".cam-grid").hidden = !grid || movie;
    panel.children[0].setAttribute("aria-checked", grid);
    panel.children[1].setAttribute("aria-checked", hdr);
    options.hidden = movie;
    flash.hidden = front;
    mode.setAttribute("aria-checked", movie);
    shutter.ariaLabel = movie ? "开始录像" : "拍照";
    info.textContent = movie ? "00:00:00" : hdr ? "HDR 已打开" : "";
    const live = !!video.srcObject;
    source.textContent = live ? "关闭摄像头" : "开启摄像头";
    source.hidden = connecting;
    video.hidden = !live;
    shutter.disabled = !live;
    flip.hidden = !live;
    view.classList.toggle("offline", !live);
    video.style.transform = front ? "scaleX(-1)" : "";
  }
  function dismiss() {
    panel.hidden = choices.hidden = true;
    options.textContent = "选项";
  }
  function iris(capture = false) {
    const iris = $(".cam-iris");
    iris.getAnimations({subtree:true}).forEach(animation => animation.cancel());
    if (reducedMotion.matches) {
      if (capture) iris.animate([{background:"white"}, {background:"transparent"}], 100);
      return;
    }
    // Adjacent blades meet on the sides of a regular octagonal aperture.
    const blade = r => {
      const y = r * Math.tan(Math.PI / 8);
      return {clipPath:`polygon(${r}px ${300-y}px, 300px ${300-y}px, 300px ${601-r+y}px, ${r}px ${301+y}px)`};
    };
    const open = blade(290), shut = blade(-1);
    for (const leaf of iris.children) {
      leaf.animate(capture ? [open, {...shut,offset:.37}, {...shut,offset:.5}, open] : [shut,open],
        {duration: capture ? 390 : 470, easing:"ease-in-out"});
    }
  }
  refresh();
  iris();
  options.onclick = () => {
    choices.hidden = true;
    panel.hidden = !panel.hidden;
    options.textContent = panel.hidden ? "选项" : "完成";
  };
  panel.children[0].onclick = () => { save("camGrid", grid = !grid); refresh(); };
  panel.children[1].onclick = () => { hdr = !hdr; refresh(); };
  flash.onclick = () => {
    dismiss();
    choices.hidden = false;
    for (const b of choices.children) b.classList.toggle("selected", b.textContent === flash.textContent);
  };
  for (const b of choices.children) b.onclick = () => {
    flash.lastElementChild.textContent = b.textContent;
    dismiss();
  };
  view.onclick = e => {
    if (e.target.closest("button")) return;
    if (!panel.hidden || !choices.hidden) return dismiss();
    if (!video.srcObject) return;
    const r = view.getBoundingClientRect();
    focus.style.left = (e.clientX - r.left) / r.width * 100 + "%";
    focus.style.top = (e.clientY - r.top) / r.height * 100 + "%";
    focus.removeAttribute("hidden");
    focus.animate([{transform:"scale(1.65)"},{transform:"scale(1)"}], 210);
    clearTimeout(focusTimer);
    focusTimer = setTimeout(() => focus.setAttribute("hidden", ""), 1550);
  };
  function disconnect() {
    request++;
    if (recorder?.state === "recording") recorder.stop();
    clearInterval(timer);
    video.srcObject?.getTracks().forEach(t => t.stop());
    video.srcObject = null;
  }
  cleanup = () => { disconnect(); clearTimeout(focusTimer); };
  async function connect(switching = false) {
    dismiss();
    disconnect();
    const id = request;
    connecting = true;
    status.textContent = "正在打开摄像头…请允许浏览器访问";
    refresh();
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        status.textContent = window.isSecureContext
          ? "当前浏览器不支持摄像头，请换用 Safari 或 Chrome"
          : "请通过 HTTPS 或 localhost 打开页面以使用摄像头";
        return;
      }
      const facingMode = front ? "user" : "environment";
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: switching ? {exact: facingMode} : facingMode }, audio: false
      });
      if (id !== request) return stream.getTracks().forEach(t => t.stop());
      const track = stream.getVideoTracks()[0];
      const facing = track.getSettings().facingMode;
      if (facing) front = facing === "user";
      track.onended = () => {
        if (id !== request) return;
        disconnect();
        connecting = false;
        status.textContent = "摄像头已断开，请重新开启";
        refresh();
      };
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      if (id === request) status.textContent = "";
    } catch (error) {
      if (id !== request) return;
      video.srcObject?.getTracks().forEach(t => t.stop());
      video.srcObject = null;
      if (switching && ["OverconstrainedError", "NotFoundError"].includes(error.name)) {
        front = !front;
        toast("没有其他可用镜头");
        return connect();
      }
      status.textContent = ({
        NotAllowedError: "请在浏览器和系统设置中允许摄像头访问，然后重新开启",
        NotFoundError: "未检测到摄像头，请连接设备后重试",
        NotReadableError: "摄像头可能被占用，请关闭其他使用它的应用后重试"
      })[error.name] || "摄像头启动失败，请重新开启";
    } finally {
      if (id === request) {
        connecting = false;
        refresh();
      }
    }
  }
  source.onclick = () => {
    if (!video.srcObject) return connect();
    disconnect();
    status.textContent = "摄像头已关闭";
    refresh();
  };
  flip.onclick = () => {
    front = !front;
    view.animate([{transform:"scaleX(1)"},{transform:"scaleX(0)"},{transform:"scaleX(1)"}], 400);
    connect(true);
  };
  connect();
  let dragStart;
  mode.onpointerdown = e => {
    dragStart = e.clientX;
    mode.setPointerCapture(e.pointerId);
  };
  mode.onclick = e => {
    if (e.detail && Math.abs(e.clientX - dragStart) > 6 && (e.clientX > dragStart) === movie) return;
    dismiss();
    movie = !movie;
    iris(true);
    refresh();
  };
  roll.onclick = () => {
    cleanup();
    cleanup = null;
    app.className = "";
    photos(true, 0);
  };
  function snapshot() {
    const w = video.videoWidth, h = video.videoHeight;
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 854;
    const scale = Math.max(canvas.width / w, canvas.height / h);
    const ctx = canvas.getContext("2d");
    if (front) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    if (hdr && !movie) ctx.filter = "contrast(1.13) saturate(1.15)";
    ctx.drawImage(video, (640-w*scale)/2, (854-h*scale)/2, w*scale, h*scale);
    return canvas.toDataURL("image/jpeg", .92);
  }
  function record(poster) {
    const rec = recorder = new MediaRecorder(video.srcObject);
    const chunks = [], start = Date.now();
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      clearInterval(timer);
      if (chunks.length) {
        const src = URL.createObjectURL(new Blob(chunks, {type:rec.mimeType}));
        captures.unshift({src, poster, name: "VID_" + start + (rec.mimeType.includes("mp4") ? ".mp4" : ".webm")});
      }
      if (!view.isConnected) return;
      app.classList.remove("recording");
      for (const b of [mode, source, flip, roll, flash]) b.disabled = false;
      refresh();
    };
    rec.start();
    app.classList.add("recording");
    for (const b of [mode, source, flip, roll, flash]) b.disabled = true;
    shutter.ariaLabel = "停止录像";
    timer = setInterval(() => info.textContent = new Date(Date.now()-start).toISOString().slice(11,19), 250);
  }
  shutter.onclick = () => {
    dismiss();
    if (recorder?.state === "recording") return recorder.stop();
    if (!video.srcObject || video.readyState < 2) return;
    try {
      const src = snapshot();
      if (movie) return record(src);
      captures.unshift({src, name: "IMG_" + Date.now() + ".jpg"});
      focus.setAttribute("hidden", "");
      if (!front && flash.textContent === "打开") view.animate([{opacity:0},{opacity:1}], 250);
      iris(true);
      refresh();
      roll.animate([{transform:"translate(132px,-211px) scale(5)", opacity:0},{opacity:1,offset:.25},{transform:"none"}], 460);
    } catch {
      toast(movie ? "浏览器不支持录像" : "无法保存照片");
    }
  };
}
const weatherCities = [
    ["上海", 23, [26,18], [25,17], [21,15], [20,14], [23,16], [25,17]],
    ["北京", 19, [23,12], [21,13], [20,12], [19,10], [21,11], [24,13]],
    ["广州", 28, [31,23], [30,24], [28,23], [29,22], [30,24], [31,24]],
  ];
const forecastCache = new Map();
const weatherNames = ["本地天气", ...weatherCities.map(c => c[0])];
const weatherPoints = [null, [31.23,121.47], [39.90,116.41], [23.13,113.26]];
function condition(code) {
  if (code === 0) return "晴";
  if (code <= 2) return "多云";
  if (code === 3) return "阴";
  if (code <= 48) return "雾";
  if (code >= 95) return "雷雨";
  if ((code >= 71 && code <= 77) || code >= 85) return "雪";
  return code >= 80 ? "阵雨" : "雨";
}
function weatherIcon(type, moon = false) {
  const sun = ["晴","多云"].includes(type);
  const extra = {雪:"❄", 雷雨:"ϟ", 雾:"≋"}[type];
  return `<span class="sky-icon${moon ? " moon" : ""}" role="img" aria-label="${type}">
    ${sun ? '<i class="sun"></i>' : ""}
    ${type !== "晴" ? '<i class="cloud"></i>' : ""}
    ${extra ? `<i class="phenomenon">${extra}</i>` : type.includes("雨") ? '<i class="rain"></i>' : ""}
  </span>`;
}
function demoForecast(index) {
  const now = new Date(), hour = now.getHours();
  const [,current,...days] = weatherCities[index-1];
  const [hi,lo] = days[0];
  return {current,days, type:"晴", night:hour<6 || hour>=18, weekday:now.getDay(),
    types:["晴","多云","雨","雨","多云","晴"],
    hours:Array.from({length:12},(_,i)=>{
      const h = (hour+i+1)%24;
      return [h,Math.round(lo+(hi-lo)*(1+Math.cos((h-14)*Math.PI/12))/2),i<3?"晴":"多云",h<6||h>=18];
    })};
}
// Resolve only the rounded browser location. A slow lookup must not delay weather.
async function localWeatherName([latitude, longitude], signal) {
  const params = new URLSearchParams({latitude, longitude, localityLanguage:"zh-Hans"});
  const url = "https://api.bigdatacloud.net/data/reverse-geocode-client?";
  const response = await fetch(url+params, {signal, referrerPolicy:"no-referrer"});
  if (!response.ok) throw Error();
  const {city, locality, principalSubdivision, localityInfo} = await response.json();
  const areas = (localityInfo?.administrative || []).map(a=>a.name).filter(Boolean);
  const district = areas.find(n=>/[区區县縣旗]$/.test(n) && !/(自治|行政)[区區]$/.test(n));
  const town = areas.find(n=>/市$/.test(n)) || city || principalSubdivision || locality;
  const detail = district || locality;
  if (!town) throw Error();
  const title = town.replace(/^(.{2,})市$/, "$1");
  const full = detail && !town.includes(detail) && detail!==principalSubdivision ? town+" · "+detail : town;
  return {title, full};
}
async function loadForecast(point, signal) {
  const fields = "temperature_2m,weather_code,is_day";
  const params = new URLSearchParams({latitude:point[0],longitude:point[1],timezone:"auto",
    current:fields,hourly:fields,daily:"weather_code,temperature_2m_max,temperature_2m_min",forecast_days:6});
  const r = await fetch("https://api.open-meteo.com/v1/forecast?"+params,{signal});
  if (!r.ok) throw Error();
  const {current:c,daily:d,hourly:h} = await r.json();
  const degree = n => { if (!Number.isFinite(n)) throw Error(); return Math.round(n); };
  const start = h.time.findIndex(t => t > c.time);
  if (start<0 || d.time.length!==6) throw Error();
  return {current:degree(c.temperature_2m),type:condition(degree(c.weather_code)),night:!c.is_day,
    weekday:new Date(d.time[0]+"T12:00:00").getDay(), updated:Date.now(), stamp:c.time.slice(11,16),
    days:d.time.map((_,i)=>[degree(d.temperature_2m_max[i]),degree(d.temperature_2m_min[i])]),
    types:d.weather_code.map(n=>condition(degree(n))),
    hours:h.time.slice(start,start+12).map((t,i)=>[+t.slice(11,13),degree(h.temperature_2m[start+i]),condition(degree(h.weather_code[start+i])),!h.is_day[start+i]])};
}
function weather() {
  let city=0, hourly=false, fahrenheit=read("fahrenheit",false), editing=false;
  let pending, status="", point, closed=false, locationNotice;
  const temp = n => (fahrenheit ? Math.round(n*1.8+32) : n)+"°";
  cleanup = () => {
    closed=true;
    pending?.abort();
    if (locationNotice && $("aside").textContent===locationNotice) $("aside").hidden=true;
  };
  async function select(index, force=false) {
    pending?.abort();
    const request = pending = new AbortController();
    const signal = request.signal;
    city=index;
    save("forecastIndex", city);
    hourly=editing=false;
    status="";
    const cached = forecastCache.get(city);
    if (!force && cached && (index || cached.cityName) && Date.now()-cached.updated<600000) return render();
    let locating = !city && !point;
    status = locating ? "正在定位…" : "正在更新…";
    render();
    let timer;
    try {
      if (!navigator.onLine || (read("air",false) && !read("wifi",false))) throw Error("offline");
      if (locating) {
        const {coords} = await new Promise((resolve,reject) => navigator.geolocation.getCurrentPosition(resolve,reject,{timeout:9000,maximumAge:300000}));
        if (signal.aborted) return;
        point = [coords.latitude,coords.longitude].map(n=>+n.toFixed(2));
        locating=false;
        status="正在更新…";
        render();
      }
      timer=setTimeout(()=>request.abort(),12000);
      const coords=weatherPoints[index] || point;
      const fallback=coords.map(n=>n.toFixed(2)+"°").join(", ");
      const place = index===0 ? localWeatherName(coords,signal).catch(()=>null) : null;
      const data=await loadForecast(coords,signal);
      if (signal.aborted) return;
      if (place) {
        data.place=fallback;
        place.then(name=>{
          if (!name || signal.aborted || forecastCache.get(0)!==data) return;
          data.place=name.full;
          data.cityName=name.title;
          if (!city) showPlace();
          if (read("forecastIndex",1)===0 && $(".nc-place")) $(".nc-place").textContent=name.title;
        });
      }
      forecastCache.set(index,data);
      if(pending!==request) return;
      status="";
    } catch(e) {
      if (closed || pending!==request) return;
      status = e.message==="offline" ? "网络不可用" : locating ? (e.code===1?"未获定位权限":"无法定位") : "更新失败";
      if (!index && !cached) {
        const reason=status;
        select(1);
        if (reason!=="网络不可用") {
          locationNotice=reason+"\n已切换至上海";
          toast(locationNotice);
        }
        return;
      }
    } finally { clearTimeout(timer); }
    if (!closed && pending===request) render();
  }
  function settings() {
    editing=true;
    app.innerHTML = nav("天气", "", "<button>完成</button>") +
      '<div class="weather-settings">' +
      weatherNames.map((name,i) => `<button class="row">${name}${i ? "" : '<span class="weather-place"></span>'}</button>`).join("") +
      `<button aria-pressed="${!fahrenheit}">°C</button><button aria-pressed="${fahrenheit}">°F</button>
      <p>天气数据来自 <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></p>
      <small>地名由 BigDataCloud 根据近似位置提供。<br>定位不可用时可选择内置城市。</small></div>`;
    showPlace();
    $("nav button").onclick = () => { editing=false; render(); };
    all(".weather-settings .row").forEach((b,i)=>b.onclick=()=>select(i,true));
    all(".weather-settings [aria-pressed]").forEach((b,i)=>b.onclick=()=>{
      fahrenheit=i===1;
      save("fahrenheit",fahrenheit);
      settings();
    });
  }
  function showPlace() {
    const local=forecastCache.get(0);
    const name=local?.place;
    if (!name) return;
    for (const el of all(".weather-place")) {
      el.textContent=el.closest(".sky") ? local.cityName || name : name;
      el.classList.toggle("coordinates", !local.cityName);
      el.title=name;
    }
  }
  function render() {
    if (editing || closed) return;
    const live=forecastCache.get(city);
    const data=live || (city && !status.endsWith("…") ? demoForecast(city) : null);
    const label=live ? (status ? status+" · "+live.stamp : "更新于 "+live.stamp)+" · Open-Meteo" : status+(data?" · 示例数据":"");
    app.innerHTML=`<div class="forecast${data?.night?" night":""}">
      <button class="sky" aria-expanded="${hourly}" ${data?"":"disabled"}>
        ${data?weatherIcon(data.type,data.night):""}
        <span class="weather-title">${city ? weatherNames[city] : '<span class="weather-place">本地天气</span>'}<small>${data?(city ? data.type : "本地天气")+" · 每小时 "+(hourly?"▴":"▾"):status}</small></span>
        <strong>${data?temp(data.current):"–°"}</strong>
      </button>
      <div class="forecast-list">${data?data.days.map(([high,low],i)=>{
        const hours=hourly && !i ? data.hours.map(([h,t,type,night])=>
          `<div class="forecast-day hour">${pad(h)}:00${weatherIcon(type,night)}<b>${temp(t)}</b></div>`).join(""):"";
        return `<div class="forecast-day">星期${"日一二三四五六"[(data.weekday+i)%7]}${weatherIcon(data.types[i])}<b>${temp(high)}</b><b>${temp(low)}</b></div>`+hours;
      }).join(""):""}</div>
      <div class="forecast-footer"><b>Y!</b><button class="refresh" aria-label="刷新天气">${label}</button>
      <button aria-label="天气设置">i</button></div></div>
      <div class="weather-pages">${weatherNames.map((n,i)=>`<button aria-label="${n}" aria-pressed="${i===city}"></button>`).join("")}</div>`;
    showPlace();
    $(".sky").onclick=()=>{hourly=!hourly;render()};
    $(".forecast-footer button:last-child").onclick=settings;
    $(".forecast-footer .refresh").onclick=()=>{point=null;select(city,true)};
    all(".weather-pages button").forEach((b,i)=>b.onclick=()=>select(i));
    let start;
    const panel=$(".forecast");
    panel.onpointerdown=e=>{start=e.clientX;e.target.setPointerCapture(e.pointerId)};
    panel.onpointerup=e=>{
      const delta=e.clientX-start;
      if(Math.abs(delta)>35) select(Math.max(0,Math.min(weatherNames.length-1,city-Math.sign(delta))));
    };
  }
  app.className="weather";
  select(0);
}
function preview(i) {
  app.className = "list";
  app.innerHTML =
    nav(names[i].replace("_", " ")) +
    '<article style="text-align:center;padding-top:80px"><img width="72" src="' +
    asset(files[i].replace("_", " ") + ".PNG") +
    '"><h3>' +
    names[i].replace("_", " ") +
    '</h3>此应用仅展示图标<p><button class="row" style="justify-content:center" onclick="home()">返回主屏幕</button></p></article>';
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") home();
  if (active === -1 && lock.hidden && !$("#shutdown") && !e.target.matches("input")) {
    if (e.key === "ArrowLeft") go(page - 1);
    if (e.key === "ArrowRight") go(page + 1);
  }
});
function messages() {
  app.className = "sms";
  const legacy = read("chat", []);
  const threads = read(
    "smsThreads",
    legacy.length ? [{ name: "本机", items: legacy.map((text) => ({ text })) }] : []
  );
  const persist = () => save("smsThreads", threads);
  const title = (t) =>
    [...read("people", []), ...sampleContacts].find(([, number]) => number === t.name)?.[0] ||
    t.name;
  function list(edit = false) {
    app.innerHTML =
      nav(
        "信息",
        "<button>" + (edit ? "完成" : "编辑") + "</button>",
        '<button aria-label="写信息"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M11 4H2V18H16V10" fill="none" stroke="white" stroke-width="2"/><path fill="white" d="M6 14L7 10L16 1L19 4L10 13Z"/></svg></button>'
      ) + '<div class="threads"></div>';
    const [toggle, compose] = all(".sms nav button");
    toggle.onclick = () => list(!edit);
    toggle.disabled = !threads.length;
    compose.onclick = () => conversation();
    for (const t of threads) {
      const b = document.createElement("button"),
        last = t.items.at(-1);
      b.innerHTML = "<time></time><strong></strong><div></div>";
      b.children[0].textContent = edit ? "删除" : last.at ? time(new Date(last.at)) : "";
      b.children[1].textContent = title(t);
      b.lastChild.textContent = last.text || "图像";
      b.onclick = () => {
        if (!edit) return conversation(t);
        threads.splice(threads.indexOf(t), 1);
        persist();
        list(true);
      };
      $(".threads").append(b);
    }
    if (!threads.length) $(".threads").textContent = "无信息";
  }
  function conversation(thread) {
    const fresh = !thread;
    app.innerHTML =
      (fresh
        ? nav("新信息", "", "<button>取消</button>") +
          '<label class="recipient">收件人：<input maxlength="60" list="numbers"><datalist id="numbers"></datalist></label>'
        : nav(
            "<strong></strong>",
            '<button class="iosBack">信息</button>',
            "<button>编辑</button>"
          )) +
      '<div class="chat"></div><form aria-label="仅保存在本机，不会发送真实短信"><button type="button" aria-label="添加照片"><svg viewBox="0 0 20 16" width="17"><path fill="white" fill-rule="evenodd" d="M0 3H5L7 0H13L15 3H20V16H0ZM15 9A5 5 0 1 0 5 9A5 5 0 1 0 15 9M13 9A3 3 0 1 0 7 9A3 3 0 1 0 13 9"/></svg></button><input type="file" accept="image/*" hidden><input placeholder="短信" maxlength="500"><button disabled>发送</button></form>';
    const chat = $(".chat"),
      to = $(".recipient input"),
      [file, input] = all(".sms form input"),
      [camera, send] = all(".sms form button");
    let photo,
      edit = false;
    const validate = () =>
      (send.disabled = edit || !(photo || input.value.trim()) || !!(to && !to.value.trim()));
    $("nav button").onclick = () => list();
    if (fresh) {
      for (const [name, number] of [...read("people", []), ...sampleContacts])
        $("#numbers").append(new Option(name, number));
      to.oninput = validate;
      to.focus();
    } else {
      $(".sms nav strong").textContent = title(thread);
      let prev = 0;
      thread.items.forEach((msg, i) => {
        if (msg.at && (!prev || msg.at - prev > 300000)) {
          const stamp = document.createElement("small"),
            d = new Date(msg.at);
          stamp.textContent =
            (d.toDateString() === new Date().toDateString()
              ? "今天"
              : d.toLocaleDateString("zh-CN")) +
            " " +
            time(d);
          chat.append(stamp);
        }
        prev = msg.at;
        const p = document.createElement("p");
        p.textContent = msg.text;
        if (msg.photo) {
          const img = new Image();
          img.src = msg.photo;
          p.prepend(img);
        }
        p.onclick = () => {
          if (!edit) return;
          thread.items.splice(i, 1);
          if (!thread.items.length) threads.splice(threads.indexOf(thread), 1);
          persist();
          if (thread.items.length) conversation(thread);
          else list();
        };
        chat.append(p);
      });
      const toggle = all(".sms nav button")[1];
      toggle.onclick = () => {
        edit = !edit;
        toggle.textContent = edit ? "完成" : "编辑";
        chat.classList.toggle("editing", edit);
        validate();
      };
      chat.scrollTop = chat.scrollHeight;
    }
    camera.onclick = () => file.click();
    file.onchange = async () => {
      if (!file.files.length) return;
      try {
        const bitmap = await createImageBitmap(file.files[0]);
        const canvas = document.createElement("canvas"),
          scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
        canvas.width = bitmap.width * scale;
        canvas.height = bitmap.height * scale;
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        photo = canvas.toDataURL("image/jpeg", 0.75);
        camera.style.background = "url(" + photo + ") center/cover";
        validate();
      } catch {
        toast("无法读取照片");
      }
    };
    input.oninput = validate;
    $(".sms form").onsubmit = (e) => {
      e.preventDefault();
      if (send.disabled) return;
      if (fresh)
        thread = threads.find((t) => t.name === to.value.trim()) || {
          name: to.value.trim(),
          items: [],
        };
      if (threads.includes(thread)) threads.splice(threads.indexOf(thread), 1);
      threads.unshift(thread);
      thread.items.push({ text: input.value, at: Date.now(), photo });
      persist();
      conversation(thread);
      $(".sms form input[placeholder]").focus();
      if (fresh) toast("仅保存在本机，未发送短信");
    };
  }
  list();
}
function syncVolume() {
  media.syncVolume();
  if (phoneGain) phoneGain.gain.value = phoneSoundLevel();
  const player = $(".movies video");
  if (player) {
    player.volume = volume / 10;
    player.muted = silent;
  }
}
document.addEventListener(
  "invalid",
  (e) => {
    e.preventDefault();
    if (e.target === e.target.form?.querySelector(":invalid")) {
      e.target.focus();
      toast("请输入" + e.target.placeholder);
    }
  },
  true
);

// Keep text editing inside the simulated desktop, including modal fields.
document.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (e.pointerType === "touch" || $(".textLoupe")) return;
  const field = e.target.closest("textarea,input");
  if (!field || field.selectionStart == null || field.disabled) return;
  const list = document.createElement("div");
  list.className = "editMenu";
  list.popover = "manual";
  const controller = new AbortController();
  const options = { signal: controller.signal, capture: true };
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!list.contains(event.target)) list.hidePopover();
    },
    options
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        list.hidePopover();
      }
    },
    options
  );
  field
    .closest("dialog")
    ?.addEventListener("close", () => list.hidePopover(), options);
  const commands = ["cut", "copy", "paste", "selectAll"];
  const labels = ["剪切", "复制", "粘贴", "全选"];
  commands.forEach((command, i) => {
    if (field.readOnly && (i === 0 || i === 2)) return;
    const b = document.createElement("button");
    b.textContent = labels[i];
    b.onmousedown = (event) => event.preventDefault();
    b.onclick = async () => {
      list.hidePopover();
      field.focus();
      if (command === "selectAll") return field.select();
      if (command !== "paste") return document.execCommand(command);
      try {
        const text = await navigator.clipboard.readText();
        if (document.activeElement === field)
          document.execCommand("insertText", false, text);
      } catch {
        toast("请使用键盘粘贴");
      }
    };
    list.append(b);
  });
  list.ontoggle = () => {
    if (!list.matches(":popover-open")) {
      controller.abort();
      list.remove();
    }
  };
  const host = field.closest("dialog") || document.body;
  host.append(list);
  list.showPopover();
  list.style.left =
    Math.max(0, Math.min(e.clientX, innerWidth - list.offsetWidth)) + "px";
  list.style.top =
    Math.max(0, Math.min(e.clientY, innerHeight - list.offsetHeight)) + "px";
});

// Keep saved browser form suggestions out of simulated application fields.
document.addEventListener("focusin", (e) => {
  if (e.target.matches("input, textarea")) e.target.autocomplete = "off";
});
