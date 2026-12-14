// Keep one audio element alive across simulated Home and lock transitions.
const media = (() => {
  const audio = new Audio();
  const songs = [];
  function album(slug, name, year, titles) {
    titles.forEach((title, i) => songs.push({
      title, album: name, year, artist: "Chris Zabriskie", cover: slug + ".jpg",
      src: 'https://audio.chriszabriskie.com/' + slug + '/' + slug + '-' + String(i+1).padStart(2, "0") + '.m4a'
    }));
  }
  album("divider", "Divider", 2011, [
    "Heliograph",
    "Candlepower",
    "CGI Snake",
    "Wonder Cycle",
    "Oxygen Garden",
    "Divider"
  ]);
  album("reappear", "Reappear", 2012, [
    "Unfoldment, Revealment, Evolution, Exposition, Integration, Arson",
    "Readers! Do You Read?",
    "Out of the Skies, Under the Earth",
    "Is That You or Are You You?",
    "What True Self? Feels Bogus, Let's Watch Jason X",
    "Chance, Luck, Errors in Nature, Destruction as a Finale",
    "Virtues Inherited, Vices Passed On"
  ]);
  album("stuntisland", "Stunt Island", 2011, [
    "Take Off and Shoot a Zero",
    "Land on the Golden Gate",
    "Fly Inverted Past a Jenny",
    "Pick Up a Convict on Alcatraz"
  ]);
  album("uvp", "Undercover Vampire Policeman", 2012, [
    "The Temperature of the Air on the Bow of the Kaleetan",
    "John Stockton Slow Drag",
    "There's Probably No Time",
    "NirvanaVEVO",
    "The 49th Street Galleria",
    "That Kid in Fourth Grade Who Really Liked the Denver Broncos",
    "Undercover Vampire Policeman"
  ]);
  album("vendaface", "Vendaface", 2010, [
    "The Theatrical Poster for Poltergeist III",
    "Mario Bava Sleeps In a Little Later Than He Expected To",
    "There Are Many Different Kinds of Love",
    "The Life and Death of a Certain K. Zabriskie, Patriarch",
    "Air Hockey Saloon"
  ]);
  ["Easy Lemon","Batty McFaddin","Cipher","Wallpaper","Airport Lounge","Sneaky Snitch","Fluffing a Duck","Itty Bitty 8 Bit","Merry Go"].forEach((title,i)=>{
    songs.push({title, artist:"Kevin MacLeod", album:"Incompetech 精选",year:i<2?2012:i<5?2011:2010,
      src:"https://incompetech.com/music/royalty-free/mp3-royaltyfree/"+encodeURIComponent(title==="Cipher"?"Cipher2":title)+".mp3"});
  });
  const tabs=["播放列表","表演者","歌曲","专辑","更多"];
  const escape = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const art = s => s.cover ? `<img src="${asset(s.cover)}" alt="">` : `<span class="mu-note">♫</span>`;
  const clock = n => Math.floor(n/60)+":"+String(Math.floor(n%60)).padStart(2,"0");
  let tab=2, group, queue=[], current, playing=false, flip=false, shuffle=false, repeat=0;
  let root, scroll=0, order=[], error="";
  const byTitle = list => [...list].sort((a,b)=>a.title.localeCompare(b.title));
  function syncVolume() {
    audio.volume=volume/10;
    audio.muted=silent;
    const slider=root?.querySelector(".mu-volume");
    if (slider) {
      slider.value=volume;
      slider.style.setProperty("--level",volume*10+"%");
    }
  }
  function update() {
    if (!root || !playing) return;
    const d=audio.duration, t=audio.currentTime;
    const seek=$(".mu-seek");
    seek.disabled=!Number.isFinite(d);
    seek.max=d||1;
    seek.value=t;
    $(".mu-start").textContent=clock(t);
    $(".mu-end").textContent=Number.isFinite(d)?"−"+clock(Math.max(0,d-t)):"–:––";
    $(".mu-toggle").textContent=audio.paused?"▶":"❚❚";
    $(".mu-toggle").setAttribute("aria-label",audio.paused?"播放":"暂停");
    $(".mu-error").textContent=error || (!audio.paused && audio.readyState<3?"正在载入…":"");
  }
  function play() {
    if (!current.local && (!navigator.onLine || (read("air",false)&&!read("wifi",false)))) {
      error="请联网后点播放重试";
      return update();
    }
    error="";
    if(audio.error) audio.load();
    audio.play().catch(e=>{
      if(e.name==="AbortError") return;
      error="无法播放，点播放重试";
      update();
    });
  }
  function rearrange() {
    order=queue.slice();
    if (!shuffle) return;
    order.splice(order.indexOf(current),1);
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    order.unshift(current);
  }
  function start(song,list) {
    current=song;
    if(list){queue=list;rearrange()}
    audio.src=song.src;
    playing=true;
    flip=false;
    syncVolume();
    play();
    render();
  }
  function step(delta,auto=false) {
    if(delta<0 && audio.currentTime>3){audio.currentTime=0;return}
    const i=order.indexOf(current)+delta;
    if(auto && repeat===2){audio.currentTime=0;play();return}
    if(auto && i===order.length && !repeat) return update();
    start(order[(i+order.length)%order.length]);
  }
  audio.onended=()=>step(1,true);
  for(const event of ["timeupdate","playing","pause","play","waiting","loadedmetadata","error"])
    audio.addEventListener(event,update);
  function player() {
    root.innerHTML=`<div class="mu-head"><button class="mu-back" aria-label="返回">⬅</button>
      <div><small>${current.artist}</small><b>${escape(current.title)}</b><small>${current.album}</small></div>
      <button class="mu-flip" aria-label="播放队列">${flip?"♫":"☷"}</button></div>
      <div class="mu-stage">
      <button class="mu-cover" aria-label="显示或隐藏进度">${art(current)}</button>
      <div class="mu-overlay" hidden><div><span class="mu-start"></span><input class="mu-seek" type="range" step=".1" aria-label="播放进度"><span class="mu-end"></span></div>
      <div><button class="mu-repeat" aria-label="循环模式"></button>${order.indexOf(current)+1} / ${order.length}<button class="mu-random" aria-label="随机播放">⤨</button></div></div>
      ${flip?`<div class="mu-queue">${order.map((s,i)=>`<button>${s===current?"▶":i+1}　${escape(s.title)}</button>`).join("")}</div>`:""}
      <span class="mu-error"></span></div>
      <div class="mu-controls"><button aria-label="上一首">◀◀</button><button class="mu-toggle"></button><button aria-label="下一首">▶▶</button></div>
      <div class="mu-bottom"><input class="mu-volume" type="range" min="0" max="10" aria-label="音乐音量"></div>`;
    $(".mu-back").onclick=()=>{playing=false;render()};
    $(".mu-flip").onclick=()=>{flip=!flip;player()};
    all(".mu-queue button").forEach((b,i)=>b.onclick=()=>start(order[i]));
    $(".mu-cover").onclick=()=>$(".mu-overlay").hidden=!$(".mu-overlay").hidden;
    $(".mu-seek").oninput=e=>audio.currentTime=+e.target.value;
    $(".mu-volume").oninput=e=>{volume=+e.target.value;syncVolume()};
    $(".mu-toggle").onclick=()=>audio.paused?play():audio.pause();
    $(".mu-controls button").onclick=()=>step(-1);
    $(".mu-controls button:last-child").onclick=()=>step(1);
    function modes(){
      $(".mu-repeat").textContent=repeat===2?"↻¹":"↻";
      $(".mu-repeat").setAttribute("aria-pressed",!!repeat);
      $(".mu-random").setAttribute("aria-pressed",shuffle);
    }
    $(".mu-repeat").onclick=()=>{repeat=(repeat+1)%3;modes()};
    $(".mu-random").onclick=()=>{shuffle=!shuffle;rearrange();player()};
    modes();syncVolume();update();
  }
  function render(){
    if(!root) return;
    root.classList.toggle("mu-black",playing);
    if(playing) return player();
    const icons=[
      "M1 5h17v2H1zm0 5h17v2H1zm0 5h16v2H1zm0 5h12v2H1zM20 2q10 7 7 14-1-6-5-7v12c0 6-11 7-11 2q0-5 9-5z",
      "M5 27q0-4 8-7l1-3q-4-5-3-9c1-8 12-8 13 0q1 5-3 9l1 3q7 3 7 7zM0 14l8-3 1 3-8 2zm4 1h2v12H4z",
      "M13 1q13 8 9 16-1-7-6-8v12c0 7-13 8-13 2q0-6 10-5z",
      "M2 3h22v2H4v19H2zM7 8h21v20H7zm12 2v10c-7-1-8 7-2 6 2 0 4-1 4-4v-8l4 4q0-5-6-8z",
      "M1 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0m10 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0m10 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0"
    ];
    root.innerHTML=`<div class="mu-head"><button>${group?"返回":"导入"}</button>${group?"歌曲":tabs[tab]}
      <button ${current?"":"hidden"}>正在播放</button></div>
      <input type="file" hidden multiple accept="audio/*">
      <div class="mu-list"></div><div class="mu-tabs">${tabs.map((name,i)=>`<button aria-pressed="${i===tab}"><span><svg width="29" height="29" viewBox="0 0 30 30" fill="currentColor" fill-rule="evenodd"><path d="${icons[i]}"/></svg></span>${name}</button>`).join("")}</div>`;
    const picker=$(".music input"), list=$(".mu-list");
    $(".mu-head button").onclick=()=>{if(group){group=null;scroll=0;render()}else picker.click()};
    picker.onchange=()=>{
      if(!picker.files.length || !root) return;
      const local=Array.from(picker.files,f=>({title:f.name.replace(/\.[^.]+$/,""),artist:"未知表演者",album:"本地音乐",local:true,src:URL.createObjectURL(f)}));
      songs.push(...local);
      start(local[0],local);
    };
    $(".mu-head button:last-child").onclick=()=>{scroll=list.scrollTop;playing=true;render()};
    all(".mu-tabs button").forEach((b,i)=>b.onclick=()=>{tab=i;group=null;scroll=0;render()});
    const entries=[];
    const add=(title,sub,tracks,cover,track)=>entries.push({title,sub,tracks,cover,track});
    if(group || tab===2) {
      const tracks=group?.tracks || byTitle(songs);
      for(const s of tracks) add(s.title,s.album+" - "+s.artist,tracks,null,s);
    } else if(tab===0) {
      for(const year of [2012,2011,2010,"本地音乐"]){
        const tracks=songs.filter(s=>year==="本地音乐"?s.local:s.year===year);
        if(tracks.length) add(year+"",tracks.length+" 首歌曲",tracks,tracks[0]);
      }
    } else if(tab===4){
      list.innerHTML=`<div class="mu-credits"><b>音乐来源</b><p><a href="https://chriszabriskie.com/music/" target="_blank" rel="noopener">Chris Zabriskie</a> · 2010–2012<br>Divider、Reappear、Stunt Island、Undercover Vampire Policeman、Vendaface</p>
      <p><a href="https://incompetech.com/music/royalty-free/" target="_blank" rel="noopener">Kevin MacLeod</a> · Incompetech<br>${songs.filter(s=>s.artist==="Kevin MacLeod").map(s=>s.title).join("、")}</p>
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · 音频未经修改</div>`;
    } else {
      const key=tab===1?"artist":"album";
      for(const name of [...new Set(songs.map(s=>s[key]))].sort()){
        const tracks=songs.filter(s=>s[key]===name);
        add(name,tab===1?tracks.length+" 首歌曲":tracks[0].artist,tracks,tracks[0]);
      }
    }
    const indexed=!group && [2,3].includes(tab);
    let last="";
    list.innerHTML+=entries.map(({title,sub,cover,track})=>{
      const letter=title.toUpperCase().match(/^[A-Z]/)?.[0]||"#";
      const heading=indexed && last!==letter?`<div class="mu-letter">${letter}</div>`:"";
      last=letter;
      return heading+`<button class="mu-item">${cover?art(cover):""}<span><b>${track && track===current?"▶ ":""}${escape(title)}</b><small>${sub}</small></span></button>`;
    }).join("");
    all(".mu-item").forEach((b,i)=>b.onclick=()=>{
      const entry=entries[i];
      if(entry.track){scroll=list.scrollTop;start(entry.track,entry.tracks)}
      else {group=entry;scroll=0;render()}
    });
    if(indexed){
      const index=document.createElement("div");
      index.className="mu-index";
      const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ#";
      index.innerHTML=[...letters].join("<br>");
      root.append(index);
      index.onpointerdown=index.onpointermove=e=>{
        if(!e.buttons) return;
        index.setPointerCapture(e.pointerId);
        const rect=index.getBoundingClientRect();
        const i=Math.floor((e.clientY-rect.top)*letters.length/rect.height);
        const target=all(".mu-letter").find(el=>letters.indexOf(el.textContent)>=i);
        list.scrollTop=target?.offsetTop??list.scrollHeight;
      };
    }
    list.scrollTop=scroll;
  }
  function open(){
    app.className="music";
    root=app;
    cleanup=()=>{if(!playing) scroll=$(".mu-list").scrollTop;root=null};
    render();
  }
  open.syncVolume=syncVolume;
  open.stop=()=>{audio.pause();audio.removeAttribute("src");audio.load();current=null;playing=false};
  return open;
})();
