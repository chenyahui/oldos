function videos() {
  const online = [
    { id: "oldos", bvid: "BV1AMyNzEEBH", title: "OldOS 项目介绍", cover: "OldOS", info: "作者介绍", length: "00:59" },
    { id: "keynote", bvid: "BV1Ws411o7mn", title: "初代 iPhone 发布会", cover: "<i></i>iPhone", info: "2007 · 中文字幕", length: "1:19:18" },
  ];
  const stamp = seconds => {
    const n = Math.max(0, Math.floor(seconds));
    return (n >= 3600 ? Math.floor(n / 3600) + ":" : "") +
      pad(Math.floor(n / 60) % 60) + ":" + pad(n % 60);
  };
  let file, url, position = 0, duration, poster;
  app.className = "movies";
  cleanup = () => {
    $(".movies video")?.pause();
    if (url) URL.revokeObjectURL(url);
  };

  function library() {
    app.classList.remove("watching");
    app.innerHTML = nav("视频", "", '<button aria-label="选择本地视频">选取</button>') + `
      <input hidden type="file" accept="video/*">
      ${online.map(item => `
        <button class="movie-row movie-${item.id}">
          <span class="movie-cover" aria-hidden="true">${item.cover}</span>
          <span><b>${item.title}</b><small>${item.info} · 哔哩哔哩</small><small>${item.length}</small></span>
        </button>`).join("")}
      <button class="movie-row movie-local">
        <span class="movie-film"><img src="${asset("Videos.PNG")}" alt=""></span>
        <span><b>选择本地视频</b><small>从本机打开</small></span>
      </button>`;
    const picker = $(".movies input");
    $(".movies nav button").onclick = () => picker.click();
    for (const { id, title, bvid } of online) {
      $(".movie-" + id).onclick = () => {
        if (!navigator.onLine || (read("air", false) && !read("wifi", false)))
          return toast("请先接入互联网");
        openPlayer(`<iframe title="${title}" allow="autoplay; fullscreen; picture-in-picture"
          allowfullscreen src="https://player.bilibili.com/player.html?bvid=${bvid}&p=1&autoplay=1&muted=${Number(silent || !volume)}&danmaku=0"></iframe>`);
        $(".movie-heading").textContent = title;
      };
    }
    const local = $(".movie-local");
    if (file) {
      local.querySelector("b").textContent = file.name;
      local.querySelector("small").textContent = "本地视频" + (duration ? " · " + stamp(duration) : "");
      if (poster) local.firstElementChild.replaceChildren(poster);
    }
    local.onclick = () => file ? playLocal() : picker.click();
    picker.onchange = () => {
      if (!picker.files.length) return;
      if (url) URL.revokeObjectURL(url);
      file = picker.files[0];
      url = URL.createObjectURL(file);
      position = 0;
      duration = poster = null;
      playLocal();
    };
  }

  function openPlayer(content) {
    app.classList.add("watching");
    app.innerHTML = `<div class="movie-stage">${content}
      <div class="movie-bar"><button class="movie-done">完成</button><b class="movie-heading"></b></div>
    </div>`;
    $(".movie-done").onclick = library;
  }

  function playLocal() {
    openPlayer(`<video playsinline></video>
      <div class="movie-console">
        <div><button aria-label="快退 10 秒">◀◀</button><button class="movie-toggle" aria-label="播放">▶</button><button aria-label="快进 10 秒">▶▶</button></div>
        <div><output>00:00</output><input aria-label="播放进度" type="range" min="0" step=".1" value="0" disabled><output>−00:00</output></div>
      </div>`);
    const video = $(".movies video"), stage = $(".movie-stage");
    const [back, toggle, next] = all(".movie-console button");
    const [elapsed, left] = all(".movie-console output");
    const seek = $(".movie-console input");
    $(".movie-heading").textContent = file.name;
    const fit = document.createElement("button");
    fit.className = "movie-fit";
    fit.setAttribute("aria-label", "填满屏幕");
    fit.setAttribute("aria-pressed", "false");
    fit.innerHTML = `<svg width="22" height="18" viewBox="0 0 22 18" fill="none"
      stroke="currentColor" stroke-width="2"><path d="M2 8V2H8M14 16H20V10M2 2L9 9M20 16L13 9"/></svg>`;
    fit.onclick = () => fit.setAttribute("aria-pressed", stage.classList.toggle("fill"));
    $(".movie-bar").append(fit);
    $(".movie-done").onclick = () => {
      video.pause();
      position = video.ended ? 0 : video.currentTime;
      library();
    };
    video.onclick = () => stage.classList.toggle("minimal");
    video.onloadedmetadata = () => {
      if (!Number.isFinite(video.duration)) return;
      duration = video.duration;
      seek.max = duration;
      seek.disabled = false;
      if (position) video.currentTime = position;
    };
    video.onloadeddata = () => {
      if (poster || !video.isConnected) return;
      poster = document.createElement("canvas");
      poster.width = 184;
      poster.height = 116;
      const scale = Math.max(184/video.videoWidth, 116/video.videoHeight);
      const w = video.videoWidth*scale, h = video.videoHeight*scale;
      poster.getContext("2d").drawImage(video, (184-w)/2, (116-h)/2, w, h);
    };
    video.ontimeupdate = () => {
      if (!duration) return;
      seek.value = video.currentTime;
      elapsed.value = stamp(video.currentTime);
      left.value = "−" + stamp(duration - video.currentTime);
      seek.style.setProperty("--played", 100 * video.currentTime / duration + "%");
    };
    video.onplay = video.onpause = () => {
      toggle.textContent = video.paused ? "▶" : "Ⅱ";
      toggle.setAttribute("aria-label", video.paused ? "播放" : "暂停");
      if (video.paused) stage.classList.remove("minimal");
    };
    const play = () => video.play().catch(error => {
      if (video.isConnected && error.name !== "AbortError")
        toast(error.name === "NotAllowedError" ? "请轻点播放" : "无法播放此视频");
    });
    toggle.onclick = () => video.paused ? play() : video.pause();
    back.onclick = () => video.currentTime = Math.max(0, video.currentTime - 10);
    next.onclick = () => video.currentTime += 10;
    seek.oninput = () => video.currentTime = seek.valueAsNumber;
    syncVolume();
    video.src = url;
    play();
  }
  library();
}
