// Fictional, fixed quotes for the offline simulator.
const stockCatalog = [
  ["AAPL","苹果","Apple Inc.",189.42,1.23,"2.94T","52.3M",29.4],
  ["0700.HK","腾讯控股","Tencent",381.60,-4.20,"3.58T","19.7M",22.6],
  ["GOOG","谷歌","Alphabet",142.56,.47,"1.79T","21.2M",24.1],
  ["MSFT","微软","Microsoft",412.32,-2.63,"3.06T","22.8M",35.3],
  ["AMZN","亚马逊","Amazon",178.15,2.34,"1.85T","44.1M",48.2],
  ["9988.HK","阿里巴巴","Alibaba",78.50,.85,"1.49T","45.3M",13.6],
  ["1810.HK","小米集团","Xiaomi",17.28,-.36,"431B","93.4M",21.5],
  ["TSLA","特斯拉","Tesla",176.88,3.94,"564B","87.6M",49.8]
].map(([id,name,en,price,change,cap,volume,pe],seed) => ({
  id,name,en,price,change,cap,volume,pe,seed,
  market:id.endsWith(".HK") ? "香港 · 港元" : "纳斯达克 · 美元"
}));

function stockList() {
  const ids = read("stockSymbols",["AAPL","0700.HK"]);
  return ids.map(id => stockCatalog.find(q => q.id === id)).filter(Boolean);
}
function stockValue(q,mode) {
  const sign = q.change > 0 ? "+" : "";
  if (mode === 2) return q.cap;
  if (mode === 1) return sign + (100*q.change/(q.price-q.change)).toFixed(2)+"%";
  return sign + q.change.toFixed(2);
}

function stocks() {
  const list = stockList();
  let selected = list.find(q => q.id === read("stockSelected","")) || list[0];
  let mode = read("stockMode",0), page = read("stockPage",1), period = read("stockPeriod",4);
  const modes = ["涨跌额","涨跌幅","市值"];
  const periods = ["1日","1周","1月","3月","6月","1年","2年"];
  const persist = () => save("stockSymbols",list.map(q => q.id));
  app.className = "stocks";
  function render() {
    app.innerHTML = `<div class="quotes"></div><div class="stock-card">
      <div class="stock-detail"></div>
      <div class="stock-foot"><button aria-label="Yahoo 财经"><i>Y</i><span>!</span></button>
      <div>模拟行情 · 仅供演示<br>${["摘要","走势","新闻"].map((label,i) =>
        `<button aria-label="${label}" aria-pressed="${i===page}"></button>`).join("")}</div>
      <button aria-label="编辑股市">i</button></div></div>`;
    $(".stock-foot > button:last-child").onclick = edit;
    $(".stock-foot > button:first-child").onclick = () => {
      if (!selected) return edit();
      const url = "https://finance.yahoo.com/quote/"+selected.id+"/";
      tabs.push({urls:[url],index:0});
      selectedTab = tabs.length-1;
      launch(24);
    };
    all(".stock-foot div button").forEach((b,i) => b.onclick = () => turn(i));
    rows();
    detail();
    $(".quotes [aria-pressed=true]")?.scrollIntoView({block:"nearest"});
  }
  function rows() {
    const box = $(".quotes");
    const offset = box.scrollTop;
    box.innerHTML = list.map(q => `<div class="quote">
      <button aria-pressed="${selected===q}" aria-label="${q.name} ${q.id}"><span>${q.id}</span>${q.price.toFixed(2)}</button>
      <button class="${q.change<0?"loss":""}" aria-label="${modes[mode]} ${stockValue(q,mode)}">${stockValue(q,mode)}</button></div>`).join("") ||
      '<button class="stock-empty">＋ 添加股票</button>';
    box.scrollTop = offset;
    if (!list.length) return box.firstChild.onclick = edit;
    all(".quote").forEach((row,i) => {
      row.firstElementChild.onclick = () => {
        selected = list[i];
        save("stockSelected",selected.id);
        rows();
        detail();
      };
      row.lastElementChild.onclick = () => {
        mode = (mode+1)%3;
        save("stockMode",mode);
        rows();
      };
    });
  }
  function turn(i) {
    if (i<0 || i>2 || i===page) return;
    const dir = Math.sign(i-page);
    page=i;
    save("stockPage",page);
    all(".stock-foot div button").forEach((b,j) => b.setAttribute("aria-pressed",j===page));
    detail();
    $(".stock-detail").animate([{transform:"translateX("+dir*100+"%)"},{}],{duration:210});
  }
  function detail() {
    const box = $(".stock-detail"), q = selected;
    if (!q) { box.innerHTML=""; return; }
    const prev = q.price-q.change;
    if (page===0) {
      const data = [["开盘",prev.toFixed(2)],["成交量",q.volume],["最高",(Math.max(prev,q.price)*1.008).toFixed(2)],["市盈率",q.pe],["最低",(Math.min(prev,q.price)*.994).toFixed(2)],["市值",q.cap],["昨收",prev.toFixed(2)],["涨跌幅",stockValue(q,1)]];
      box.innerHTML = `<div class="stock-title">${q.name} · ${q.market}</div><div class="stock-stats">${data.map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join("")}</div>`;
    } else if (page===1) {
      box.innerHTML = `<div class="stock-ranges">${periods.map((p,i)=>`<button aria-pressed="${i===period}">${p}</button>`).join("")}</div>` + stockChart(q,period);
      all(".stock-ranges button").forEach((b,i) => b.onclick = () => {
        period=i;
        save("stockPeriod",i);
        detail();
      });
    } else {
      box.innerHTML = `<div class="stock-title">${q.name} · 模拟快讯</div>
        <div class="stock-story">${q.name}收报 ${q.price.toFixed(2)}，较上日${q.change>0?"上涨":"下跌"} ${stockValue(q,1).slice(1)}<small>收盘简报</small></div>
        <div class="stock-story">${q.id} 全天成交 ${q.volume} 股，市值 ${q.cap}<small>市场动态</small></div>`;
    }
    let start;
    box.onpointerdown = e => {
      start=e.clientX;
      e.target.setPointerCapture(e.pointerId);
    };
    box.onpointermove = e => {
      if (e.buttons && Math.abs(e.clientX-start)>10) box.setPointerCapture(e.pointerId);
    };
    box.onpointerup = e => {
      const dx=e.clientX-start;
      if (Math.abs(dx)>32) {
        turn(page-Math.sign(dx));
      }
    };
  }

  function edit(remove) {
    app.innerHTML = nav("股市",'<button aria-label="添加股票">＋</button>','<button>完成</button>') +
      `<div class="stock-edit">${list.map(q=>`<div>
        <button aria-label="移除${q.name}" aria-pressed="${remove===q}">−</button>
        <b>${q.id}</b> ${q.name}
        ${remove===q?'<button class="stock-delete">删除</button>':'<button class="stock-grip" aria-label="拖动排序">≡</button>'}</div>`).join("")}</div>
      <div class="stock-modes">${modes.map((m,i)=>`<button aria-pressed="${i===mode}">${m}</button>`).join("")}</div>`;
    $("nav button").onclick = add;
    $("nav div:last-child button").onclick = render;
    all(".stock-modes button").forEach((b,i)=>b.onclick=()=>{
      mode=i;
      save("stockMode",mode);
      edit();
    });
    all(".stock-edit > div").forEach((row,i)=>{
      const q=list[i], handle=row.lastElementChild;
      row.firstElementChild.onclick=()=>edit(remove===q?null:q);
      if(remove===q) {
        handle.onclick=()=>{
          list.splice(i,1);
          if(selected===q) selected=list[0];
          persist();
          edit();
        };
        return;
      }
      handle.onpointerdown=e=>{
        handle.setPointerCapture(e.pointerId);
        const y=e.clientY, h=row.getBoundingClientRect().height;
        row.classList.add("moving");
        handle.onpointermove=ev=>row.style.transform="translateY("+(ev.clientY-y)*44/h+"px)";
        handle.onpointercancel=()=>edit();
        handle.onpointerup=ev=>{
          const to=Math.max(0,Math.min(list.length-1,i+Math.round((ev.clientY-y)/h)));
          list.splice(i,1);
          list.splice(to,0,q);
          persist();
          edit();
        };
      };
    });
  }
  function add() {
    app.innerHTML = nav("添加股票","","<button>取消</button>")+
      '<input type="search" placeholder="股票代码或公司名称"><div class="stock-results"></div>';
    $("nav button").onclick=()=>edit();
    const input=$(".stocks input");
    input.oninput=()=>{
      const key=input.value.trim().toLowerCase();
      const results=stockCatalog.filter(q=>[q.id,q.name,q.en].some(s=>s.toLowerCase().includes(key)));
      $(".stock-results").innerHTML=results.map(q=>`<button ${list.includes(q)?"disabled":""}><b>${q.id}</b> ${q.name} ${list.includes(q)?"✓":""}</button>`).join("") || "未找到匹配的离线股票";
      all(".stock-results button").forEach((b,i)=>b.onclick=()=>{
        list.push(results[i]);
        selected ||= results[i];
        persist();
        edit();
      });
    };
    input.oninput();
    input.focus();
  }
  render();
}

// Repeatable walks anchored at the displayed close. The daily trace also
// matches the open, high and low shown on the summary page.
function stockChart(q,period) {
  let seed=113+q.seed*137+period*29;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  let n=0;
  const walk=Array.from({length:121},()=>n+=rand()-.5);
  const prices=walk.map((v,i)=>q.price*(1+(v-walk[120])*.007*(period+1)));
  if (!period) {
    const open=q.price-q.change;
    const high=Math.max(open,q.price)*1.008, low=Math.min(open,q.price)*.994;
    const delta=open-prices[0];
    prices.forEach((v,i)=>prices[i]=Math.min(high,Math.max(low,v+delta*(1-i/120))));
    prices[0]=open;
    prices[34]=low;
    prices[83]=high;
  }
  const min=Math.min(...prices), max=Math.max(...prices);
  const points=prices.map((p,i)=>[i*2.1,86-84*(p-min)/(max-min)]);
  const path="M"+points.map(([x,y])=>x.toFixed(1)+","+y.toFixed(1)).join(" L");
  const labels=[
    q.id.endsWith(".HK")?"10时 11时 13时 14时 15时":"10时 11时 12时 13时 14时 15时",
    "周一 周二 周三 周四 周五","2日 9日 16日 23日 30日","10月 11月 12月",
    "7月 8月 9月 10月 11月 12月","2月 4月 6月 8月 10月 12月","1月 6月 12月 6月 12月"
  ][period].split(" ");
  return `<svg viewBox="0 0 304 116" role="img" aria-label="${q.name}模拟走势">
    <defs><pattern id="stock-fill" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="2" fill="#abc9ff" opacity=".22"/></pattern></defs>
    <path d="${path} L252 91 H0Z" fill="url(#stock-fill)"/>
    ${labels.map((l,i)=>{
      const x=(i+.5)*252/labels.length;
      return `<path stroke="#fff" opacity=".22" stroke-width="1.5" d="M${x} 0V91"/><text text-anchor="middle" x="${x}" y="109">${l}</text>`;
    }).join("")}
    <path stroke="#ffffff55" d="M0 91H304"/>
    <path d="${path}" fill="none" stroke="white" stroke-width="2.4" stroke-linejoin="round"/>
    ${Array.from({length:4},(_,i)=>`<text text-anchor="end" x="299" y="${14+i*23}">${(max-(max-min)*i/3).toFixed(2)}</text>`).join("")}
  </svg>`;
}
