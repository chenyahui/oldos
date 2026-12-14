const $ = (s) => document.querySelector(s),
  desk = $("#windows"),
  menu = $("#menu"),
  nav = $("nav");
let widthDesk,
  heightDesk,
  scale,
  topZ = 2,
  front,
  selected,
  openMenu,
  drag,
  clipboard;
const storeKey = "macintosh.1984";
let data;
try {
  data = JSON.parse(localStorage.getItem(storeKey));
} catch {}
data ??= {
  pattern: 0,
  notes: [""],
  files: [
    {
      id: "disk",
      name: "Write/Paint",
      type: "disk",
      parent: "desktop",
      x: 467,
      y: 34,
    },
    {
      id: "trash",
      name: "Trash",
      type: "trash",
      parent: "desktop",
      x: 468,
      y: 282,
    },
    { id: "write", name: "MacWrite", type: "write", parent: "disk" },
    { id: "paint", name: "MacPaint", type: "paint", parent: "disk" },
    { id: "system", name: "System Folder", type: "system", parent: "disk" },
    { id: "clip", name: "Clipboard File", type: "clip", parent: "disk" },
    {
      id: "letter",
      name: "Welcome",
      type: "text",
      parent: "disk",
      body: '<div style="text-align:center"><font size="5">Hello.</font></div><br>Welcome to Macintosh!<br><br>Use MacWrite to write a letter, or open MacPaint to draw a picture.<br><br>You’ll find the Calculator, Note Pad, and other desk accessories under the Apple menu.',
    },
    { id: "picture", name: "Mountains", type: "drawing", parent: "disk" },
    { id: "finder", name: "Finder", type: "finder", parent: "system" },
  ],
};
const files = data.files,
  byId = (id) => files.find((f) => f.id === id),
  uid = () => Math.random().toString(36).slice(2);
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(data));
  } catch {
    notice("The disk is full or storage is unavailable.");
  }
}
function fit() {
  scale = Math.min(
    innerWidth / 512,
    innerHeight / 342,
    Math.max(1.25, innerHeight / 432)
  );
  widthDesk = Math.ceil(innerWidth / scale);
  heightDesk = Math.ceil(innerHeight / scale);
  Object.assign($("#screen").style, {
    width: widthDesk + "px",
    height: heightDesk + "px",
    transform: "scale(" + scale + ")",
  });
  for (const item of files.filter((f) => f.parent === "desktop")) {
    if (!item.moved && (item.id === "disk" || item.id === "trash")) {
      item.x = widthDesk - 46;
      item.y = item.id === "disk" ? 35 : heightDesk - 60;
    } else {
      item.x = clamp(item.x, 36, widthDesk - 36);
      item.y = clamp(item.y, 20, heightDesk - 49);
    }
  }
  desk
    .querySelectorAll(":scope > .icon")
    .forEach((n) => pos(n, n.file.x, n.file.y));
  desk.querySelectorAll(".window").forEach((w) => {
    w.style.width = Math.min(widthDesk, w.offsetWidth) + "px";
    w.style.height = Math.min(heightDesk - 19, w.offsetHeight) + "px";
    pos(
      w,
      Math.min(w.offsetLeft, widthDesk - w.offsetWidth),
      Math.min(w.offsetTop, heightDesk - w.offsetHeight)
    );
    w.refresh?.();
  });
  const canvas = $("#texture"),
    r = scale * devicePixelRatio;
  canvas.width = Math.round(widthDesk * r);
  canvas.height = Math.round(heightDesk * r);
  const ctx = canvas.getContext("2d"),
    tile = document.createElement("canvas");
  const size = Math.max(1, Math.round(r * 0.76));
  tile.width = tile.height = size * 8;
  const t = tile.getContext("2d");
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      if (
        [(x + y) % 2, x % 4 === y % 4, x % 4 === 0 && y % 4 === 0, 1, 0][
          data.pattern
        ]
      )
        t.fillRect(x * size, y * size, size, size);
  ctx.fillStyle = ctx.createPattern(tile, "repeat");
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}
onresize = fit;
function el(parent, cls, html = "") {
  const n = document.createElement("div");
  n.className = cls;
  n.innerHTML = html;
  parent.append(n);
  return n;
}
function pos(n, x, y) {
  n.style.left = x + "px";
  n.style.top = y + "px";
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function start(e, move, end) {
  drag = { x: e.clientX, y: e.clientY, move, end };
  e.preventDefault();
}
document.onpointermove = (e) => {
  if (drag)
    drag.move(
      Math.round((e.clientX - drag.x) / scale),
      Math.round((e.clientY - drag.y) / scale)
    );
};
document.onpointerup = (e) => {
  let d = drag;
  drag = null;
  d?.end?.(e);
};
document.onpointercancel = document.onpointerup;
function select(f) {
  selected = f;
  document
    .querySelectorAll(".icon")
    .forEach((n) => n.classList.toggle("selected", n.file === f));
}
function activate(w) {
  if (front === w) return;
  front?.classList.remove("active");
  front = w;
  select();
  if (w) {
    w.classList.add("active");
    w.style.zIndex = ++topZ;
  }
  menus();
}
function closeWin(w) {
  if (!w) return;
  w.cleanup?.();
  w.remove();
  if (w === front)
    activate(
      [...desk.querySelectorAll(".window")].sort(
        (a, b) => b.style.zIndex - a.style.zIndex
      )[0]
    );
}
function win(id, title, x, y, width, height, html = "", resize = false) {
  const old = [...desk.querySelectorAll(".window")].find((w) => w.key === id);
  if (old) {
    activate(old);
    return old;
  }
  const w = el(
    desk,
    "window",
    '<header><button aria-label="Close" class="close"></button><span></span></header>'
  );
  w.key = id;
  w.titleNode = w.querySelector("span");
  w.titleNode.textContent = title;
  w.body = el(w, "content", html);
  pos(
    w,
    Math.round(x + (widthDesk - 512) * (id === "disk" ? 0.23 : 0.5)),
    Math.round(y + (heightDesk - 342) * (id === "disk" ? 0.29 : 0.5))
  );
  w.style.width = width + "px";
  w.style.height = height + "px";
  w.addEventListener(
    "pointerdown",
    (e) => {
      activate(w);
      if (!e.target.closest(".icon")) select();
    },
    true
  );
  w.querySelector("header").onpointerdown = (e) => {
    if (e.target.closest("button")) return;
    let x = w.offsetLeft,
      y = w.offsetTop;
    start(e, (a, b) =>
      pos(
        w,
        clamp(x + a, 0, widthDesk - w.offsetWidth),
        clamp(y + b, 19, heightDesk - w.offsetHeight)
      )
    );
  };
  w.querySelector("button").onclick = () => quit(w);
  if (resize)
    el(w, "resize").onpointerdown = (e) => {
      let x = w.offsetWidth,
        y = w.offsetHeight;
      start(e, (a, b) => {
        w.style.width = clamp(x + a, 145, widthDesk - w.offsetLeft) + "px";
        w.style.height = clamp(y + b, 100, heightDesk - w.offsetTop) + "px";
        w.refresh?.();
      });
    };
  activate(w);
  return w;
}
function quit(w) {
  if (!w) return;
  if (w.dirty)
    return dialog(
      "Save changes?",
      null,
      () => w.save(() => closeWin(w)),
      ["Save", "Cancel", "Discard"],
      () => closeWin(w)
    );
  closeWin(w);
}
function dialog(title, value, done, labels = ["OK", "Cancel"], discard) {
  const w = win(
    uid(),
    "Macintosh",
    117,
    114,
    278,
    value == null ? 100 : 121,
    '<div class="dialog"><div></div>' +
      (value == null ? "" : '<input maxlength="31">') +
      "<div>" +
      labels.map((l) => "<button>" + l + "</button>").join("") +
      "</div></div>"
  );
  w.body.querySelector(".dialog > div").textContent = title;
  const input = w.querySelector("input"),
    buttons = w.body.querySelectorAll("button");
  w.style.minHeight = "fit-content";
  if (input) {
    input.value = value;
    input.focus();
    input.select();
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        const name = input?.value.trim();
        if (!i && input && !name) return;
        closeWin(w);
        if (!i) done?.(name);
        if (i === 2) discard();
      })
  );
  w.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      buttons[0].click();
    }
    if (e.key === "Escape") closeWin(w);
  };
}
function notice(s) {
  dialog(s, null, null, ["OK"]);
}
function put(parent, f, x, y) {
  const n = el(parent, "icon", icon(f.type) + "<span></span>");
  n.file = f;
  n.querySelector("span").textContent = f.name;
  pos(n, x, y);
  if (f === selected) n.classList.add("selected");
  n.onpointerdown = (e) => {
    if (parent === desk) activate(null);
    select(f);
    let moved = false,
      ghost;
    const box = n.getBoundingClientRect(),
      base = $("#screen").getBoundingClientRect();
    start(
      e,
      (a, b) => {
        if (!moved && Math.abs(a) + Math.abs(b) < 4) return;
        if (!moved) {
          ghost = n.cloneNode(true);
          $("#screen").append(ghost);
          ghost.style.cssText =
            "position:absolute;pointer-events:none;opacity:.65;z-index:9000";
          moved = true;
        }
        pos(
          ghost,
          (box.left + box.width / 2 - base.left) / scale + a,
          (box.top - base.top) / scale + b
        );
      },
      (ev) => {
        if (!moved) {
          const now = Date.now();
          if (n.last && now - n.last < 450) {
            n.last = 0;
            launch(f);
          } else n.last = now;
          return;
        }
        ghost.remove();
        const target = document.elementFromPoint(ev.clientX, ev.clientY),
          dest = target?.closest(".icon")?.file,
          area = target?.closest(".files");
        let id =
          dest && isFolder(dest) ? dest.id : area?.closest(".window").key;
        if (!id && !target?.closest(".window")) id = "desktop";
        if (
          !id ||
          id === f.id ||
          (["trash", "disk"].includes(f.id) && id !== "desktop")
        )
          return;
        for (let folder = byId(id); folder; folder = byId(folder.parent))
          if (folder === f) return;
        if (id === "trash") {
          if (f.parent !== "trash") trash(f);
          return;
        }
        if (f.parent === "trash") delete f.origin;
        f.parent = id;
        f.moved = true;
        const r = area?.getBoundingClientRect() || base;
        if (!dest || dest === f) {
          f.x = clamp(
            Math.round((ev.clientX - r.left) / scale) + (area?.scrollLeft || 0),
            36,
            (area?.clientWidth || widthDesk) - 36
          );
          f.y = clamp(
            Math.round((ev.clientY - r.top) / scale) -
              16 +
              (area?.scrollTop || 0),
            area ? 0 : 20,
            (area?.clientHeight || heightDesk) - 49
          );
        } else {
          delete f.x;
          delete f.y;
        }
        refresh();
      }
    );
  };
}
function refresh() {
  save();
  desk.querySelectorAll(":scope > .icon").forEach((n) => n.remove());
  files
    .filter((f) => f.parent === "desktop")
    .forEach((f) => put(desk, f, f.x, f.y));
  desk.querySelectorAll(".window").forEach((w) => w.refresh?.());
}
function trash(f) {
  if (!f || ["disk", "trash"].includes(f.id)) return;
  if (f.parent === "trash") {
    f.parent = f.origin || "disk";
    if (f.parent === "desktop") {
      f.x = 50;
      f.y = 260;
    }
  } else {
    f.origin = f.parent;
    f.parent = "trash";
    delete f.x;
    delete f.y;
  }
  select();
  refresh();
}
const isFolder = (f) => ["folder", "disk", "trash", "system"].includes(f.type);
function folder(f) {
  const disk = f.id === "disk";
  const w = win(
    f.id,
    f.name,
    disk ? 31 : 60,
    disk ? 52 : 80,
    disk ? 366 : 320,
    disk ? 201 : 182,
    '<div class="info"></div><div class="files"></div>',
    true
  );
  if (w.refresh) return;
  const area = w.querySelector(".files");
  for (const [dir, a, b, axis] of [
    ["vertical", "▲", "▼", "scrollTop"],
    ["horizontal", "◀", "▶", "scrollLeft"],
  ]) {
    const bar = el(
      w.body,
      "scroll " + dir,
      "<button>" + a + "</button><i></i><button>" + b + "</button>"
    );
    bar.firstChild.onclick = () => (area[axis] -= 42);
    bar.lastChild.onclick = () => (area[axis] += 42);
    bar.querySelector("i").onpointerdown = (e) => {
      const v = area[axis];
      start(e, (x, y) => (area[axis] = v + (axis === "scrollTop" ? y : x) * 3));
    };
  }
  area.onscroll = () => {
    for (const [i, axis] of ["Height", "Width"].entries()) {
      const d = area["scroll" + axis] - area["client" + axis];
      w.querySelectorAll("i")[i].style[i ? "marginLeft" : "marginTop"] =
        (area["client" + axis] - 46) *
          (area[i ? "scrollLeft" : "scrollTop"] / d || 0) -
        1 +
        "px";
    }
  };
  w.refresh = () => {
    w.titleNode.textContent = f.name;
    const items = files.filter((k) => k.parent === f.id),
      columns = Math.max(1, Math.floor(area.clientWidth / 105));
    w.querySelector(".info").innerHTML =
      "<span>" +
      items.length +
      " item" +
      (items.length === 1 ? "" : "s") +
      "</span><span>372K in disk</span><span>28K available</span>";
    area.replaceChildren();
    if (w.list) items.sort((a, b) => a[w.list].localeCompare(b[w.list]));
    area.classList.toggle("list", !!w.list);
    items.forEach((k, i) =>
      put(
        area,
        k,
        k.x ?? Math.round((((i % columns) + 0.5) * area.clientWidth) / columns),
        k.y ?? 15 + Math.floor(i / columns) * 66
      )
    );
    area.onscroll();
  };
  w.refresh();
}
function launch(f) {
  if (!f) return;
  if (f.parent === "trash") return trash(f);
  if (isFolder(f)) return folder(f);
  if (f.type === "finder") return folder(byId("disk"));
  if (f.type === "clip") return notice(clipboard || "The Clipboard is empty.");
  if (["paint", "drawing"].includes(f.type))
    paint(f.type === "drawing" ? f : null);
  else write(f.type === "text" ? f : null);
}
function createFile(name, type, parent = "disk", extra = {}) {
  const f = { name, type, parent, id: uid(), ...extra };
  files.push(f);
  refresh();
  return f;
}
function emptyTrash() {
  const ids = new Set(["trash"]);
  for (let i = 0; i < files.length; i++)
    files.forEach((f) => {
      if (ids.has(f.parent)) ids.add(f.id);
    });
  ids.delete("trash");
  for (let i = files.length - 1; i >= 0; i--)
    if (ids.has(files[i].id)) files.splice(i, 1);
  desk.querySelectorAll(".window").forEach((w) => {
    if (ids.has(w.key)) closeWin(w);
  });
  refresh();
}
let menuPointer;
function hide() {
  menu.hidden = true;
  openMenu = null;
  nav.querySelector(".chosen")?.classList.remove("chosen");
}
// Touch captures the initial button, so hit-test the item under the finger.
document.addEventListener("pointermove", (e) => {
  if (menuPointer !== e.pointerId || !openMenu) return;
  const hit = document.elementFromPoint(e.clientX, e.clientY);
  const button = hit?.closest("nav button");
  if (button && button !== openMenu) button.onpointerenter();
  menu.querySelector(".pressed")?.classList.remove("pressed");
  hit?.closest("#menu .row")?.classList.add("pressed");
});
document.addEventListener("pointerup", (e) => {
  if (menuPointer !== e.pointerId) return;
  menuPointer = null;
  if (!openMenu) return;
  const hit = document.elementFromPoint(e.clientX, e.clientY);
  const row = hit?.closest("#menu .row");
  if (row) row.click();
  else if (!hit?.closest("nav button")) hide();
});
document.addEventListener("pointercancel", (e) => {
  if (menuPointer !== e.pointerId) return;
  menuPointer = null;
  hide();
});
function macPower(restart) {
  const dirty = [...desk.querySelectorAll(".window")].some(w => w.dirty);
  const action = restart ? "Restart" : "Shut Down";
  dialog(dirty ? "Discard unsaved changes?" : action + " Macintosh?", null,
    () => machine.shutdown(restart), [action, "Cancel"]);
}
function menus() {
  hide();
  nav.replaceChildren();
  const w = front,
    f = () => selected;
  const actions = {
    Apple: {
      "About the Finder...": about,
      "-": 0,
      "Alarm Clock": clock,
      Calculator: calculator,
      "Control Panel": control,
      "Note Pad": notes,
      Scrapbook: scrapbook,
    },
    ...(w?.actions || {
      File: {
        "New Folder": () =>
          dialog("Name of new folder", "Empty Folder", (name) =>
            createFile(name, "folder", w?.refresh ? w.key : "disk")
          ),
        "Open|O": () => launch(f()),
        "Close|W": () => quit(w),
        "Get Info|I": () => {
          let k = f() || byId(w?.key);
          if (k) notice(k.name + " — " + k.type + " • Write/Paint");
        },
        "Rename...": () => {
          let k = f();
          if (k)
            dialog("Rename", k.name, (name) => {
              k.name = name;
              refresh();
            });
        },
        "Duplicate|D": () => {
          let k = f();
          if (k && !isFolder(k))
            createFile(
              k.name + " copy",
              k.type,
              k.parent === "desktop" ? "disk" : k.parent,
              { body: k.body }
            );
        },
      },
      Edit: {
        "Cut|X": () => {
          if (f()) clipboard = f().name;
          trash(f());
        },
        "Copy|C": () => {
          if (f()) clipboard = f().name;
        },
        "Paste|V": () => {
          if (clipboard)
            createFile("Clipping", "text", "disk", {
              body: escapeHTML(clipboard),
            });
        },
        Clear: () => trash(f()),
      },
      View: {
        "by Icon": () => view(null),
        "by Name": () => view("name"),
        "by Kind": () => view("type"),
      },
      Special: {
        "Clean Up": () => {
          if (w?.refresh) {
            files
              .filter((k) => k.parent === w.key)
              .forEach((k) => {
                delete k.x;
                delete k.y;
              });
            refresh();
          }
        },
        "Empty Trash": () =>
          dialog("Permanently empty the Trash?", null, emptyTrash),
        Restart: () => macPower(true),
        "Shut Down": () => macPower(false),
      },
    }),
  };
  function view(v) {
    if (w?.refresh) {
      w.list = v;
      w.refresh();
    }
  }
  window.shortcuts = {};
  for (const [title, options] of Object.entries(actions)) {
    const b = document.createElement("button");
    nav.append(b);
    b.innerHTML = title === "Apple" ? apple : title;
    for (const [s, fn] of Object.entries(options))
      if (s.includes("|")) shortcuts[s.split("|")[1].toLowerCase()] = fn;
    function show() {
      hide();
      b.classList.add("chosen");
      openMenu = b;
      menu.replaceChildren();
      menu.hidden = false;
      for (const [s, fn] of Object.entries(options)) {
        if (!fn) {
          menu.append(document.createElement("hr"));
          continue;
        }
        const [label, key] = s.split("|");
        const row = el(
          menu,
          "row",
          label + (key ? "<span>⌘" + key + "</span>" : "")
        );
        row.onclick = () => {
          hide();
          fn();
        };
      }
      menu.style.left =
        Math.min(b.offsetLeft, widthDesk - 2 - menu.offsetWidth) + "px";
    }
    b.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      menuPointer = e.pointerId;
      if (b === openMenu) hide();
      else show();
    };
    b.onpointerenter = () => {
      if (openMenu && b !== openMenu) show();
    };
  }
}
document.addEventListener(
  "pointerdown",
  (e) => {
    if (!e.target.closest("nav,#menu")) hide();
    if (e.target.id === "texture") {
      activate(null);
      select();
    }
    if (e.target.closest("#menu")) e.preventDefault();
  },
  true
);
document.onkeydown = (e) => {
  if (e.key === "Escape") hide();
  if (
    e.target.closest(".paper") &&
    (e.metaKey || e.ctrlKey) &&
    ["c", "v", "x", "a", "z"].includes(e.key.toLowerCase())
  )
    return;
  if (
    (e.metaKey || e.ctrlKey) &&
    shortcuts[e.key.toLowerCase()] &&
    !e.target.matches("textarea,input")
  ) {
    e.preventDefault();
    shortcuts[e.key.toLowerCase()]();
    return;
  }
  if (e.target.closest("textarea,input,[contenteditable]")) return;
  if (e.key === "Enter") launch(selected);
  if (["Backspace", "Delete"].includes(e.key)) trash(selected);
};
function escapeHTML(s) {
  const n = document.createElement("div");
  n.textContent = s;
  return n.innerHTML;
}
