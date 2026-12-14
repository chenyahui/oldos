// The card turns under a fixed index. Keep the brass cap and glass stationary.
function compassCard() {
  const repeat = (count, draw) => Array.from({length: count}, (_, i) =>
    `<g transform="rotate(${360*i/count})">${draw(i)}</g>`).join("");
  const points = (count, length, width, dark, light) => repeat(count, () =>
    `<path d="M0 -${length}L-${width} 0H0Z" fill="${dark}"/>
     <path d="M0 -${length}L${width} 0H0Z" fill="${light}"/>`);
  return `<svg viewBox="-140 -140 280 280" aria-hidden="true" class="compass-card">
    <g fill="none" stroke="#533921">
      <circle r="134"/><circle r="119" stroke-width=".6"/>
      <circle r="101"/><circle r="98" stroke-width=".5"/>
      <circle r="58" stroke-width=".5"/><circle r="55" stroke-dasharray="1 2"/>
      ${repeat(360, i => `<path d="M0 -134V-${i%10===0?119:i%5===0?123:129}" stroke-width="${i%5 ? .55 : 1.4}"/>`)}
    </g>
    <g fill="#281b10" text-anchor="middle" font-family="Times New Roman, serif">
      ${repeat(12, i => `<text y="-105" font-size="13" font-weight="bold">${i*30}</text>`)}
      ${repeat(8, i => `<text y="${i%2?-73:-68}" font-size="${i%2?15:26}" font-weight="bold"
        fill="${i?'#281b10':'#ac1009'}">${["N","NE","E","SE","S","SW","W","NW"][i]}</text>`)}
    </g>
    ${points(16,51,6,"#99734e","#eaca9b")}
    ${points(8,67,9,"#422617","#b78555")}
    ${points(4,65,12,"#160f0c","#edce9f")}
    <path fill="#bd0c04" d="M0 -66L-12 0H0Z"/><path fill="#f54324" d="M0 -66L12 0H0Z"/>
    <path fill="#c20c04" d="M0 -98L-6 -91L0 -93L6 -91Z"/>
  </svg>`;
}

function compass() {
  app.className = "compass";
  app.innerHTML = `<svg class="compass-wood" width="320" height="460" aria-hidden="true">
    <filter id="woodgrain"><feTurbulence type="fractalNoise" baseFrequency=".16 .006" numOctaves="4"/>
    <feColorMatrix values="0 0 0 0 0.19  0 0 0 0 .055  0 0 0 0 0  3 0 0 0 -1"/></filter>
    <rect width="100%" height="100%" filter="url(#woodgrain)"/></svg>
    <div class="compass-rim" role="slider" tabindex="0" aria-label="方向" aria-valuemin="0" aria-valuemax="359">
      <div class="compass-face">${compassCard()}<i></i></div>
    </div>
    <div class="compass-reading"><strong></strong><small></small></div>
    <div class="compass-tools">
      <button aria-label="获取当前位置"><svg width="23" height="23" viewBox="0 0 24 24"><path d="M1 11L22 2L13 23L11 13Z" fill="white"/></svg></button>
      <span>轻点左侧箭头定位</span>
      <button aria-label="指南针设置">i</button>
    </div>
    <section hidden>${nav("指南针","","<button>完成</button>")}
      <h3>方向来源</h3>
      <div><button>手动旋转</button><button>设备指南针</button></div>
      <p></p>
      <h3>北向</h3>
      <div><button>磁北</button><button>真北</button></div>
      <label>磁偏角 <input type="number" min="-180" max="180" step="0.1" value="0"> °</label>
      <p>真北按输入的磁偏角修正，东偏为正，西偏为负。设备读数若已基于真北，请设为 0°。</p>
    </section>`;
  const reading = $(".compass-reading");
  const rim = $(".compass-rim"), card = $(".compass-card"), settings = $(".compass section");
  const [manual, device, magnetic, geographic] = all(".compass section > div button");
  const offset = $(".compass input"), hint = $(".compass p");
  const [locate, info] = all(".compass-tools button");
  const normalize = angle => (angle%360+360)%360;
  let heading = 32, rotation = 0, drag, watch, timer, disposed = false;
  let trueNorth = read("compassTrue",false), live = false, pending = false;
  offset.value = read("compassOffset",0);

  function render() {
    const bearing = normalize(heading + (trueNorth ? Number(offset.value) : 0));
    const degree = Math.round(bearing)%360;
    const direction = ["北","东北","东","东南","南","西南","西","西北"][Math.round(degree/45)%8];
    // Always cross north along the short arc.
    rotation += normalize(-bearing-rotation+180)-180;
    card.style.transform = `rotate(${rotation}deg)`;
    const title = degree+"° "+direction;
    rim.setAttribute("aria-valuenow",degree);
    rim.setAttribute("aria-valuetext",title);
    reading.querySelector("strong").textContent = title;
    reading.querySelector("small").textContent = (live?"设备":"模拟")+" · "+(trueNorth?"真北":"磁北");
  }
  function controls(message) {
    [manual,device,magnetic,geographic].forEach((button,i) =>
      button.setAttribute("aria-pressed",[!live,live,!trueNorth,trueNorth][i]));
    hint.textContent = message || (live ? "请平放设备。拖动表盘可切回手动模式。" : "拖动表盘或按左右方向键旋转，双击指北。");
    render();
  }
  function stop(message) {
    clearTimeout(timer);
    window.removeEventListener("deviceorientationabsolute",orient);
    window.removeEventListener("deviceorientation",orient);
    pending = live = false;
    controls(message);
  }
  function orient(e) {
    if (e.webkitCompassAccuracy < 0) return;
    if (Number.isFinite(e.webkitCompassHeading) && e.webkitCompassHeading >= 0)
      heading = e.webkitCompassHeading;
    else if (e.absolute && Number.isFinite(e.alpha)) heading = -e.alpha;
    else return;
    heading += window.screen.orientation?.angle ?? window.orientation ?? 0;
    if (live) return render();
    clearTimeout(timer);
    live = true;
    pending = false;
    controls();
  }
  async function startDevice() {
    if (live || pending) return;
    pending = true;
    hint.textContent = "正在获取方向，请平放设备…";
    try {
      const event = window.DeviceOrientationEvent;
      const granted = !event?.requestPermission || await event.requestPermission(true) === "granted";
      if (disposed || !pending) return;
      if (!granted)
        return stop("未获方向权限，已切回手动模式。");
      window.addEventListener("deviceorientationabsolute",orient);
      window.addEventListener("deviceorientation",orient);
      timer = setTimeout(() => stop("未收到绝对方向，请检查设备和浏览器权限。"),3500);
    } catch {
      if (!disposed && pending) stop("无法使用设备指南针，请检查浏览器权限。");
    }
  }
  device.onclick = startDevice;
  manual.onclick = () => stop();
  magnetic.onclick = geographic.onclick = e => {
    trueNorth = e.currentTarget === geographic;
    save("compassTrue",trueNorth);
    controls();
  };
  offset.onchange = () => {
    offset.value = Math.max(-180,Math.min(180,Number(offset.value)));
    save("compassOffset",Number(offset.value));
    render();
  };
  info.onclick = () => { settings.hidden = false; rim.inert = true; };
  $(".compass nav button").onclick = () => { settings.hidden = true; rim.inert = false; };

  function angle(e) {
    const rect = rim.getBoundingClientRect();
    return Math.atan2(e.clientY-rect.top-rect.height/2,e.clientX-rect.left-rect.width/2)*180/Math.PI;
  }
  rim.onpointerdown = e => {
    if (e.button || !e.isPrimary) return;
    rim.setPointerCapture(e.pointerId);
    drag = {angle:angle(e),heading};
  };
  rim.onpointermove = e => {
    if (!drag || !e.isPrimary) return;
    const delta = drag.angle-angle(e);
    if (live || pending) {
      if (Math.abs(delta) < 2) return;
      stop();
    }
    heading = drag.heading + delta;
    render();
  };
  rim.onlostpointercapture = () => { drag = null; };
  rim.ondblclick = () => { heading = trueNorth ? -Number(offset.value) : 0; stop(); };
  function key(e) {
    if (!settings.hidden || app.inert || $("#notifications,#recentTray") || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    heading += (e.key==="ArrowRight"?1:-1)*(e.shiftKey?15:1);
    stop();
  }
  window.addEventListener("keydown",key);
  const coords = $(".compass-tools span");
  function dms(value,positive,negative) {
    const seconds = Math.round(Math.abs(value)*3600);
    return Math.floor(seconds/3600)+"°"+Math.floor(seconds/60)%60+"′"+seconds%60+"″"+(value<0?negative:positive);
  }
  function endLocation(message) {
    if (watch !== undefined) navigator.geolocation.clearWatch(watch);
    watch = undefined;
    locate.setAttribute("aria-pressed",false);
    coords.textContent = message;
  }
  function toggleLocation() {
    if (watch !== undefined) return endLocation("轻点左侧箭头定位");
    if (!navigator.geolocation) return endLocation("当前浏览器不支持定位");
    coords.textContent = "正在定位…";
    locate.setAttribute("aria-pressed",true);
    watch = navigator.geolocation.watchPosition(({coords:c}) => {
      coords.textContent = dms(c.latitude,"N","S")+"  "+dms(c.longitude,"E","W");
    },e => endLocation(e.code===1?"未获定位权限":"定位失败，轻点箭头重试"),{timeout:10000});
  }
  locate.onclick = toggleLocation;
  controls();
  if (navigator.maxTouchPoints > 0) {
    startDevice();
    toggleLocation();
  }
  cleanup = () => {
    disposed = true;
    stop();
    endLocation("");
    window.removeEventListener("keydown",key);
  };
}
