const find = (selector) => document.querySelector(selector);
const panel = find("main"),
  task = find('[data-action="task"]'),
  menu = find("#menu"),
  dialog = find("dialog");
const links = [...document.querySelectorAll(".systems a")];
const data = links.map((link) => [
  link.querySelector("strong").textContent,
  link.getAttribute("href"),
]);
function updateSystemLinks() {
  const options = new URLSearchParams();
  if (find("[data-action=sound]").ariaPressed === "false") options.set("sound", "off");
  links.forEach((link, i) => {
    link.href = data[i][1] + (options.toString() ? "?" + options : "");
  });
}
window.addEventListener("pageshow", updateSystemLinks);
const menus = {
  start: [["系统收藏馆", "open"], ...data, ["关于 OldOS", "about"]],
  file: [...data, ["关闭", "close"]],
  view: [
    ["大图标", "icons"],
    ["详细信息", "list"],
    ["窗口居中", "center"],
  ],
  help: [
    ["使用说明", "instructions"],
    ["关于 OldOS", "about"],
  ],
};
const messages = {
  about: [
    "关于 OldOS",
    "OldOS 收录了四个可以操作的网页模拟系统，从 1984 年的 Macintosh 到 2010 年的 iPhone 4。\n\nOldOS 使用 GPT 6.3 Astra 制作，主页采用 Windows 98 风格。\n\n各系统均为非官方模拟，图标、壁纸及商标归各自权利人所有。",
  ],
  instructions: [
    "使用说明",
    "单击系统图标即可进入，用浏览器的后退按钮返回。\n\n选择「查看」里的「详细信息」可以了解各系统的玩法。关闭窗口后，单击「我的电脑」即可重新打开。",
  ],
  bin: ["回收站", "回收站是空的。"],
};
function updateClock() {
  find("time").textContent = new Date().toTimeString().slice(0, 5);
}
updateClock();
setInterval(updateClock, 10000);
function display(state) {
  panel.hidden = state !== "open";
  task.hidden = state === "close";
  task.classList.toggle("active", !panel.hidden);
}
display("open");
function toggleMenu(button) {
  const kind = button.dataset.menu;
  menu.replaceChildren();
  for (const [label, action] of menus[kind]) {
    const item = document.createElement(
      action.endsWith(".html") ? "a" : "button"
    );
    item.textContent = label;
    if (item.tagName === "A") item.href = links[data.findIndex(([, path]) => path === action)].href;
    else item.dataset.action = action;
    menu.append(item);
  }
  menu.hidden = false;
  button.setAttribute("aria-expanded", "true");
  const bounds = button.getBoundingClientRect();
  menu.style.left = Math.min(bounds.left, innerWidth - menu.offsetWidth) + "px";
  menu.style.top =
    (kind === "start" ? bounds.top - menu.offsetHeight : bounds.bottom) + "px";
}
function dismiss() {
  find("[aria-expanded=true]")?.removeAttribute("aria-expanded");
  menu.hidden = true;
}
let audio;
function chime() {
  if (
    find("[data-action=sound]").ariaPressed !== "true" ||
    !window.AudioContext
  )
    return;
  audio ??= new AudioContext();
  const tone = audio.createOscillator(),
    gain = audio.createGain();
  tone.frequency.value = 660;
  gain.gain.value = 0.05;
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.22);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.23);
}
function zoom() {
  const full = panel.classList.toggle("zoom");
  find("[data-action=zoom]").ariaLabel = full ? "还原" : "最大化";
}
function center() {
  panel.style.left = panel.style.top = "";
}
window.addEventListener("resize", () => {
  center();
  dismiss();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden) {
    find("[aria-expanded=true]").focus();
    dismiss();
  }
});
document.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  const expanded = button?.getAttribute("aria-expanded");
  dismiss();
  if (!button || expanded) return;
  if (button.dataset.menu) return toggleMenu(button);
  const action = button.dataset.action;
  if (messages[action]) {
    const [title, body] = messages[action];
    find("dialog span").textContent = title;
    find("#dialog-message").textContent = body;
    find("#about-repository").hidden = action !== "about";
    dialog.showModal();
    chime();
    return;
  }
  switch (action) {
    case "task":
      display(panel.hidden ? "open" : "min");
      break;
    case "zoom":
      zoom();
      break;
    case "ok":
      dialog.close();
      break;
    case "center":
      center();
      break;
    case "icons":
    case "list":
      find(".systems").classList.toggle("list", action === "list");
      break;
    case "sound": {
      const enabled = button.ariaPressed !== "true";
      button.ariaPressed = String(enabled);
      updateSystemLinks();
      button.ariaLabel = enabled ? "关闭提示音" : "开启提示音";
      chime();
      break;
    }
    default:
      display(action);
  }
});
links.forEach((link) => {
  for (const type of ["pointerenter", "focus"])
    link.addEventListener(
      type,
      () => (find("#tip").textContent = link.dataset.tip)
    );
  for (const type of ["pointerleave", "blur"])
    link.addEventListener(type, () => (find("#tip").textContent = "就绪"));
});
const titlebar = find("main header");
titlebar.ondblclick = (e) => {
  if (!e.target.closest("button")) zoom();
};
titlebar.onpointerdown = (e) => {
  if (
    e.target.closest("button") ||
    panel.classList.contains("zoom") ||
    e.button !== 0
  )
    return;
  const bounds = panel.getBoundingClientRect();
  const left = parseFloat(panel.style.left) || 0,
    top = parseFloat(panel.style.top) || 0;
  titlebar.setPointerCapture(e.pointerId);
  titlebar.onpointermove = (move) => {
    panel.style.left =
      left +
      Math.max(
        -bounds.left,
        Math.min(innerWidth - bounds.right, move.clientX - e.clientX)
      ) +
      "px";
    panel.style.top =
      top +
      Math.max(
        -bounds.top,
        Math.min(innerHeight - 42 - bounds.bottom, move.clientY - e.clientY)
      ) +
      "px";
  };
  titlebar.onlostpointercapture = () => (titlebar.onpointermove = null);
};

document.addEventListener("contextmenu", event => {
  event.preventDefault();
  if (dialog.open) return;
  dismiss();
  const link = event.target.closest(".systems a");
  const anchor = find(panel.hidden ? '[data-menu=start]' : '[data-menu=view]');
  toggleMenu(anchor);
  if (link) {
    const open = document.createElement("a");
    open.href = link.href;
    open.textContent = "打开 " + link.querySelector("strong").textContent;
    menu.prepend(open);
  }
  menu.style.left = Math.max(0, Math.min(event.clientX, innerWidth - menu.offsetWidth)) + "px";
  menu.style.top = Math.max(0, Math.min(event.clientY, innerHeight - menu.offsetHeight)) + "px";
});
