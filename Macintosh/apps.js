function about() {
  win(
    "about",
    "About the Finder",
    104,
    78,
    305,
    182,
    '<div class="center">' +
      icon("finder") +
      "<br>Macintosh<br>Finder • Version 1.0<br><br>128K Memory<hr>1984 &nbsp; Apple Computer, Inc.</div>"
  );
}
function documents(w, file, type, getBody, open) {
  function saveAs(next) {
    dialog("Save document as", file?.name || "Untitled", (name) => {
      const existing = files.find(
        (k) => k.name === name && k.parent === "disk"
      );
      if (existing && existing !== file)
        return notice("That name is already in use.");
      if (!file || file.name !== name) file = createFile(name, type);
      commit(next);
    });
  }
  function commit(next) {
    if (!file) return saveAs(next);
    file.body = getBody();
    w.titleNode.textContent = file.name;
    w.dirty = false;
    refresh();
    next?.();
  }
  w.save = commit;
  return {
    "New|N": () => open(null),
    "Open...|O": () => {
      const a = win(
        uid(),
        "Open",
        114,
        82,
        280,
        180,
        '<div class="center">Write/Paint<hr></div>'
      );
      a.body.style.overflow = "auto";
      files
        .filter((f) => f.type === type && f.parent !== "trash")
        .forEach((f) => {
          const b = document.createElement("button");
          b.textContent = f.name;
          a.body.firstChild.append(b, document.createElement("br"));
          b.onclick = () => {
            closeWin(a);
            open(f);
          };
        });
    },
    "Close|W": () => quit(w),
    "-": 0,
    "Save|S": () => commit(),
    "Save As...": () => saveAs(),
    "Quit|Q": () => quit(w),
  };
}
function write(file) {
  const w = win(
    uid(),
    file?.name || "Untitled",
    17,
    32,
    475,
    299,
    '<div class="editor"><div class="ruler"></div><div class="paper" contenteditable="true" spellcheck="false"></div></div>',
    true
  );
  const p = w.querySelector(".paper");
  p.innerHTML = file?.body || "";
  p.oninput = () => (w.dirty = true);
  p.oncopy = p.oncut = () => (clipboard = getSelection().toString());
  p.onpaste = (e) => {
    e.preventDefault();
    document.execCommand(
      "insertText",
      false,
      e.clipboardData.getData("text/plain")
    );
  };
  p.ondrop = (e) => e.preventDefault();
  const cmd = (key, value) => () => {
    p.focus();
    document.execCommand(key, false, value);
    w.dirty = true;
  };
  for (const [label, key] of Object.entries({
    Left: "justifyLeft",
    Center: "justifyCenter",
    Right: "justifyRight",
    Justify: "justifyFull",
  })) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onpointerdown = (e) => e.preventDefault();
    b.onclick = cmd(key);
    w.querySelector(".ruler").append(b);
  }
  w.actions = {
    File: documents(w, file, "text", () => p.innerHTML, write),
    Edit: {
      "Undo|Z": cmd("undo"),
      "Cut|X": () => {
        clipboard = getSelection().toString();
        cmd("delete")();
      },
      "Copy|C": () => (clipboard = getSelection().toString()),
      "Paste|V": cmdPaste,
      "Select All|A": cmd("selectAll"),
    },
    Font: {
      Chicago: cmd("fontName", "Chicago"),
      Geneva: cmd("fontName", "Arial"),
      "New York": cmd("fontName", "Times New Roman"),
      Monaco: cmd("fontName", "monospace"),
    },
    FontSize: Object.fromEntries(
      ["9", "10", "12", "14", "18", "24", "36"].map((s, i) => [
        s,
        cmd("fontSize", i + 1),
      ])
    ),
    Style: {
      Plain: cmd("removeFormat"),
      "Bold|B": cmd("bold"),
      "Italic|I": cmd("italic"),
      "Underline|U": cmd("underline"),
    },
  };
  function cmdPaste() {
    if (clipboard) cmd("insertText", clipboard)();
  }
  menus();
  p.focus();
}
function mountains(c) {
  const ctx = c.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "black";
  for (let x = 0; x < c.width; x++) {
    const h = Math.floor(
      147 -
        78 * Math.max(0, 1 - Math.abs(x - 91) / 95) -
        103 * Math.max(0, 1 - Math.abs(x - 235) / 97) -
        50 * Math.max(0, 1 - Math.abs(x - 368) / 74) +
        3 * Math.sin(x * 0.31) +
        Math.sin(x)
    );
    for (let y = 12; y < 228; y++) {
      const r = Math.hypot(x - 330, y - 49);
      if (
        (r < 27 && y % 5) ||
        y === h ||
        (y > h &&
          y < 151 &&
          (y > h + 14 + 8 * Math.sin(x / 9)
            ? (x + y) % 2
            : Math.sin(x / 3) > 0.7 && y > h + 4)) ||
        (y > 151 && Math.sin(y * 23 + x / 15) > 0.86 && y % 3 === 0)
      )
        ctx.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < 19; i++) {
    const x = i < 10 ? i * 10 : 420 - (i - 10) * 10,
      h = 30 + Math.cos(i * 9) * 24 + Math.abs(x - 210) * 0.24;
    ctx.fillRect(x, 218 - h, 3, h);
    for (let j = 0; j < h - 8; j++) {
      let a = Math.round(((j % 18) + j * 0.32) * 0.44);
      ctx.fillRect(x - a, 218 - h + j, 2 * a + 2, 1);
    }
  }
}
function paint(file) {
  const w = win(
    uid(),
    file?.name || "Untitled",
    4,
    22,
    504,
    318,
    '<div class="paint"><div class="tools"></div><canvas width="435" height="242"></canvas><div class="swatches"></div></div>'
  );
  const c = w.querySelector("canvas"),
    ctx = c.getContext("2d", { willReadFrequently: true }),
    tools = w.querySelector(".tools");
  let tool = "Pencil",
    ink = "black",
    history = [],
    size = 1;
  function clear() {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
  }
  clear();
  if (file?.body) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = file.body;
  } else if (file) mountains(c);
  const snapshot = () => ctx.getImageData(0, 0, c.width, c.height);
  function remember() {
    history.push(snapshot());
    if (history.length > 15) history.shift();
    w.dirty = true;
  }
  function undo() {
    if (history.length) {
      ctx.putImageData(history.pop(), 0, 0);
      w.dirty = true;
    }
  }
  for (const [name, symbol] of Object.entries({
    Pencil: "✎",
    Brush: "✒",
    Eraser: "▱",
    Fill: "◩",
    Spray: "⁙",
    Text: "A",
    Line: "╱",
    Rectangle: "□",
    Oval: "○",
    "Solid box": "■",
    "Solid oval": "●",
    Undo: "↶",
  })) {
    const b = document.createElement("button");
    b.ariaLabel = name;
    b.textContent = symbol;
    tools.append(b);
    b.onclick = () => {
      if (name === "Undo") return undo();
      tools.querySelector(".pressed")?.classList.remove("pressed");
      b.classList.add("pressed");
      tool = name;
    };
    if (name === tool) b.click();
  }
  const range = document.createElement("input");
  range.type = "range";
  range.min = 1;
  range.max = 12;
  range.value = 1;
  range.ariaLabel = "Line width";
  range.oninput = () => (size = +range.value);
  tools.append(range);
  for (let i = 0; i < 40; i++) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 8;
    const t = tile.getContext("2d");
    t.fillStyle = "white";
    t.fillRect(0, 0, 8, 8);
    t.fillStyle = "black";
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const z =
          [
            i === 0,
            (x + y) % 2,
            x % 2,
            y % 2,
            (x + y) % 4 === 0,
            (x - y) % 4 === 0,
            x % 4 === 0 || y % 4 === 0,
            x % 4 === 0 && y % 4 === 0,
            false,
          ][i] ?? (x * 17 + y * 29 + x * y * (i - 7)) % 37 < i - 8;
        if (z) t.fillRect(x, y, 1, 1);
      }
    const b = document.createElement("button");
    b.style.background = "url(" + tile.toDataURL() + ")";
    w.querySelector(".swatches").append(b);
    b.onclick = () => {
      w.querySelector(".swatches .pressed")?.classList.remove("pressed");
      b.classList.add("pressed");
      ink = ctx.createPattern(tile, "repeat");
    };
    if (!i) b.click();
  }
  function fill(x, y) {
    const frame = snapshot(),
      pixels = frame.data,
      start = x + y * c.width,
      color = pixels[start * 4],
      queue = [start];
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, c.width, c.height);
    const pattern = snapshot().data;
    while (queue.length) {
      const k = queue.pop(),
        i = k * 4;
      if (pixels[i] !== color || pixels[i + 3] === 0) continue;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = pattern[i];
      pixels[i + 3] = 0;
      if (k % c.width) queue.push(k - 1);
      if (k % c.width < c.width - 1) queue.push(k + 1);
      queue.push(k + c.width, k - c.width);
    }
    for (let i = 3; i < pixels.length; i += 4) pixels[i] = 255;
    ctx.putImageData(frame, 0, 0);
  }
  c.onpointerdown = (e) => {
    const r = c.getBoundingClientRect(),
      a = Math.floor((e.clientX - r.left) / scale),
      b = Math.floor((e.clientY - r.top) / scale);
    remember();
    if (tool === "Fill") return fill(a, b);
    if (tool === "Text")
      return dialog("Text", "", (text) => {
        ctx.fillStyle = ink;
        ctx.font = "16px Chicago";
        ctx.fillText(text, a, b);
      });
    let u = a,
      v = b;
    function draw(dx, dy) {
      const x = a + dx,
        y = b + dy;
      ctx.fillStyle = ctx.strokeStyle = tool === "Eraser" ? "white" : ink;
      ctx.lineWidth = size;
      if (["Pencil", "Brush", "Eraser"].includes(tool)) {
        const n = Math.max(1, Math.abs(x - u), Math.abs(y - v)),
          s = tool === "Eraser" ? 12 : tool === "Brush" ? size + 4 : size;
        for (let i = 0; i <= n; i++)
          ctx.fillRect(
            Math.round(u + ((x - u) * i) / n) - Math.floor(s / 2),
            Math.round(v + ((y - v) * i) / n) - Math.floor(s / 2),
            s,
            s
          );
        u = x;
        v = y;
      } else if (tool === "Spray") {
        for (let i = 0; i < 24; i++)
          ctx.fillRect(
            Math.floor(x + Math.random() * 14) - 7,
            Math.floor(y + Math.random() * 14) - 7,
            1,
            1
          );
      } else {
        ctx.putImageData(history.at(-1), 0, 0);
        ctx.beginPath();
        if (tool === "Line") {
          ctx.moveTo(a, b);
          ctx.lineTo(x, y);
        } else if (tool.toLowerCase().includes("oval"))
          ctx.ellipse(
            a + dx / 2,
            b + dy / 2,
            Math.abs(dx / 2),
            Math.abs(dy / 2),
            0,
            0,
            Math.PI * 2
          );
        else ctx.rect(a, b, dx, dy);
        tool.startsWith("Solid") ? ctx.fill() : ctx.stroke();
      }
    }
    draw(0, 0);
    start(e, draw);
  };
  w.actions = {
    File: documents(w, file, "drawing", () => c.toDataURL(), paint),
    Edit: {
      "Undo|Z": undo,
      Clear: () => {
        remember();
        clear();
      },
    },
    Goodies: {
      Invert: () => {
        remember();
        ctx.globalCompositeOperation = "difference";
        clear();
        ctx.globalCompositeOperation = "source-over";
      },
      "Flip Horizontal": () => {
        remember();
        ctx.save();
        ctx.translate(c.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(c, 0, 0);
        ctx.restore();
      },
    },
  };
  menus();
}
function calculator() {
  const w = win(
    "calc",
    "Calculator",
    175,
    45,
    163,
    220,
    '<div class="calc"><output>0</output></div>'
  );
  if (w.ready) return;
  w.ready = true;
  const out = w.querySelector("output");
  let a = 0,
    op = "",
    reset = true;
  function key(k) {
    if (k === "C") {
      a = 0;
      op = "";
      reset = true;
      out.value = "0";
      return;
    }
    if (/[0-9.]/.test(k)) {
      if (reset) out.value = "0";
      reset = false;
      if (k === "." && out.value.includes(".")) return;
      if (out.value.length < 11)
        out.value = (out.value === "0" && k !== "." ? "" : out.value) + k;
      return;
    }
    const b = Number(out.value);
    if (k === "±" || k === "%") {
      out.value = String(k === "±" ? -b : b / 100);
      return;
    }
    if (op && !reset)
      a = op === "+" ? a + b : op === "-" ? a - b : op === "×" ? a * b : a / b;
    else a = b;
    if (!isFinite(a)) {
      key("C");
      out.value = "Error";
      return;
    }
    out.value = String(+a.toPrecision(10));
    reset = true;
    op = k === "=" ? "" : k;
  }
  for (const k of "C±%÷789×456-123+0.=") {
    const b = document.createElement("button");
    b.textContent = k;
    if (k === "0") b.style.gridColumn = "span 2";
    b.onclick = () => key(k);
    w.body.firstChild.append(b);
  }
  const listen = (e) => {
    if (front !== w || e.metaKey || e.ctrlKey) return;
    const k = { Enter: "=", Escape: "C", "*": "×", "/": "÷" }[e.key] || e.key;
    if ("0123456789.=+-×÷C%".includes(k)) {
      e.preventDefault();
      key(k);
    }
  };
  document.addEventListener("keydown", listen);
  w.cleanup = () => document.removeEventListener("keydown", listen);
}
function control() {
  const w = win(
    "control",
    "Control Panel",
    119,
    100,
    275,
    117,
    '<div class="center">Desktop Pattern<hr></div>'
  );
  if (w.ready) return;
  w.ready = true;
  for (let i = 0; i < 5; i++) {
    const b = document.createElement("button");
    b.style.cssText =
      "width:40px;height:34px;margin:4px;background:" +
      [
        "repeating-conic-gradient(black 0 25%,white 0 50%) 0 0/2px 2px",
        "repeating-linear-gradient(135deg,black 0 1px,white 1px 3px)",
        "radial-gradient(black .6px,white .7px) 0 0/4px 4px",
        "black",
        "white",
      ][i];
    b.onclick = () => {
      data.pattern = i;
      save();
      fit();
    };
    w.body.firstChild.append(b);
  }
}
function clock() {
  const w = win(
    "clock",
    "Alarm Clock",
    133,
    84,
    245,
    154,
    '<div class="center"><canvas width="72" height="72"></canvas><div></div><span class="alarm"><input inputmode="numeric" maxlength="2" placeholder="--" aria-label="Hours">:<input inputmode="numeric" maxlength="2" placeholder="--" aria-label="Minutes"></span> <button>Clear</button></div>'
  );
  if (w.ready) return;
  w.ready = true;
  const c = w.querySelector("canvas").getContext("2d");
  const fields = [...w.querySelectorAll(".alarm input")];
  function clearAlarm() {
    fields.forEach((field) => (field.value = ""));
  }
  w.body.querySelector("button").onclick = clearAlarm;
  fields.forEach((field, i) => {
    const limit = i ? 60 : 24;
    field.onfocus = () => field.select();
    field.oninput = () => {
      field.value = field.value.replace(/[^0-9]/g, "");
      if (+field.value >= limit) field.value = field.value.slice(-1);
      if (!i && field.value.length === 2) fields[1].focus();
    };
    field.onblur = () => {
      if (field.value) field.value = field.value.padStart(2, "0");
    };
    field.onkeydown = (e) => {
      if (e.key === "Enter") field.blur();
      if (!["ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      field.value = String(
        (+field.value + limit + (e.key === "ArrowUp" ? 1 : -1)) % limit
      ).padStart(2, "0");
      field.select();
    };
  });
  function tick() {
    const d = new Date();
    c.clearRect(0, 0, 72, 72);
    c.beginPath();
    c.arc(36, 36, 34, 0, 2 * Math.PI);
    c.stroke();
    function hand(v, len, start = 0, width = 1) {
      c.save();
      c.translate(36, 36);
      c.rotate(v * 2 * Math.PI);
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(0, -start);
      c.lineTo(0, -len);
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < 12; i++) hand(i / 12, 33, 29, 2);
    hand(d.getHours() / 12 + d.getMinutes() / 720, 18, 0, 3);
    hand(d.getMinutes() / 60, 27, 0, 2);
    hand(d.getSeconds() / 60, 31);
    w.querySelector(".center div").textContent = d.toLocaleString("en-US");
    if (fields.map((f) => f.value).join(":") === d.toTimeString().slice(0, 5)) {
      clearAlarm();
      notice("Alarm Clock — " + d.toLocaleTimeString());
    }
  }
  tick();
  const timer = setInterval(tick, 1000);
  w.cleanup = () => clearInterval(timer);
}
function notes() {
  const w = win(
    "notes",
    "Note Pad",
    125,
    64,
    260,
    195,
    '<textarea class="notes" spellcheck="false"></textarea><div style="text-align:center"><button>◀</button> <span></span> <button>▶</button></div>'
  );
  if (w.ready) return;
  w.ready = true;
  const p = w.querySelector("textarea");
  let page = 0;
  function show() {
    p.value = data.notes[page] || "";
    w.body.querySelector("span").textContent = "Page " + (page + 1);
    p.focus();
  }
  p.oninput = () => {
    data.notes[page] = p.value;
    save();
  };
  w.body.querySelectorAll("button").forEach(
    (b, i) =>
      (b.onclick = () => {
        page = clamp(page + (i ? 1 : -1), 0, 7);
        show();
      })
  );
  show();
}
function scrapbook() {
  const w = win(
    "scrap",
    "Scrapbook",
    83,
    58,
    345,
    234,
    '<div class="center"><canvas width="435" height="242" style="width:315px"></canvas><br>Mountains</div>'
  );
  mountains(w.querySelector("canvas"));
}
fit();
refresh();
folder(byId("disk"));
