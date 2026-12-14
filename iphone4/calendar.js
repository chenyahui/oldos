// Calendar dates are civil day numbers. Clock values are minutes from midnight.
const calendar = (() => {
  const DAY = 1440;
  const dayOf = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  const dateOf = (day) => {
    const d = new Date(day * 86400000);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  };
  const today = () => dayOf(new Date());
  const minute = () => new Date().getHours() * 60 + new Date().getMinutes();
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const shortDate = (d) => d.getMonth() + 1 + "月" + d.getDate() + "日";
  const weekday = (d) => "周" + "日一二三四五六"[d.getDay()];
  const label = (day) => shortDate(dateOf(day)) + weekday(dateOf(day));
  const clock = (t) => Math.floor((t % DAY) / 60) + ":" + pad(t % 60);
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const repeats = ["永不", "每天", "每周", "每两周", "每月", "每年"];
  const alerts = [
    "无",
    "事件发生时",
    "5 分钟前",
    "15 分钟前",
    "30 分钟前",
    "1 小时前",
    "2 小时前",
    "1 天前",
    "2 天前",
    "1 周前",
  ];
  const offsets = [null, 0, 5, 15, 30, 60, 120, DAY, 2 * DAY, 7 * DAY];
  const zones = [
    "上海",
    "香港",
    "台北",
    "东京",
    "首尔",
    "新加坡",
    "伦敦",
    "巴黎",
    "纽约",
    "洛杉矶",
    "悉尼",
    "UTC",
  ];
  const ids = [
    "Asia/Shanghai",
    "Asia/Hong_Kong",
    "Asia/Taipei",
    "Asia/Tokyo",
    "Asia/Seoul",
    "Asia/Singapore",
    "Europe/London",
    "Europe/Paris",
    "America/New_York",
    "America/Los_Angeles",
    "Australia/Sydney",
    "UTC",
  ];
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!ids.includes(local)) {
    ids.push(local);
    zones.push(local.split("/").pop());
  }
  const formatters = new Map();
  function localTime(t, zone) {
    if (zone === local) return t;
    if (!formatters.has(zone))
      formatters.set(
        zone,
        new Intl.DateTimeFormat("sv-SE", {
          timeZone: zone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        }),
      );
    const fmt = formatters.get(zone);
    let ms = t * 60000;
    for (let i = 0; i < 2; i++) {
      const [y, m, d, h, min] = fmt.format(new Date(ms)).match(/\d+/g).map(Number);
      ms += t * 60000 - Date.UTC(y, m - 1, d, h, min);
    }
    return ms / 60000 - new Date(ms).getTimezoneOffset();
  }
  function occurs(e, day) {
    const first = Math.floor(e.start / DAY),
      diff = day - first;
    if (diff <= 0) return diff === 0;
    if (e.until && day > e.until) return false;
    if (e.repeat < 4) return !!e.repeat && diff % [0, 1, 7, 14][e.repeat] === 0;
    const a = dateOf(first),
      b = dateOf(day);
    return a.getDate() === b.getDate() && (e.repeat === 4 || a.getMonth() === b.getMonth());
  }
  function instances(events, from, to) {
    const result = [];
    for (const e of events) {
      const first = Math.floor(e.start / DAY),
        duration = e.end - e.start;
      const startDay = Math.max(first, from - Math.ceil(duration / DAY) - 1);
      const last = e.repeat ? to + 1 : Math.min(first, to + 1);
      for (let day = startDay; day <= last; day++) {
        if (!occurs(e, day)) continue;
        const shift = (day - first) * DAY;
        const convert = (t) => (e.all ? t + shift : localTime(t + shift, e.zone));
        const start = convert(e.start),
          end = convert(e.end);
        if (start < (to + 1) * DAY && end > from * DAY) result.push({ e, start, end });
      }
    }
    return result.sort((a, b) => a.start - b.start);
  }

  let lastMinute;
  setInterval(() => {
    const now = today() * DAY + minute();
    if (now === lastMinute) return;
    lastMinute = now;
    const events = read("calendarEvents", []).filter((e) => e.alert);
    const due = instances(events, today(), today() + 7).filter(
      ({ e, start }) => start - offsets[e.alert] === now,
    );
    if (due.length) {
      clickSound("tick");
      toast(
        "日历\n" +
          due
            .map(({ e }) => e.title)
            .join("\n")
            .slice(0, 48),
      );
    }
  }, 1000);

  return function calendar() {
    const books = read("calendarBooks", [
      { name: "日历", color: "#91b4e4", visible: true },
      { name: "生日", color: "#c32d19", visible: true, birthday: true },
    ]);
    const events = read("calendarEvents", []);
    const colors = ["#d84545", "#f28a20", "#e8bd2d", "#64b443", "#91b4e4", "#9461bd", "#966b47"];
    let selected = today(),
      view = 2,
      draft,
      original,
      scroll,
      listRange = 365;
    app.className = "calendar";
    const root = document.createElement("section");
    app.replaceChildren(root);
    const button = (text, action, cls = "") =>
      `<button class="${cls}" data-action="${action}">${text}</button>`;
    const ok = () => button("完成", "done", "cal-ok");
    const cancel = () => button("取消", "cancel");
    const dot = (b) =>
      b.birthday
        ? '<svg class="cal-gift" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="M1 5h14v9H1zM1 8h14M8 5v9M8 5C-1 3 5-3 8 5C17 3 11-3 8 5Z"/></svg>'
        : `<i class="cal-dot" style="background:${b.color}"></i>`;
    const group = (html) => '<div class="cal-group">' + html + "</div>";
    const row = (name, value, action) =>
      button(name + "<span>" + value + "</span>", action, "cal-row cal-more");
    function page(header, content, actions) {
      root.innerHTML = header + content;
      root.onclick = (ev) => {
        const target = ev.target.closest("[data-action]");
        if (!target) return;
        const [key, arg] = target.dataset.action.split(":");
        actions[key]?.(+arg, target);
      };
    }
    function form(title, content, actions, left = cancel(), right = ok()) {
      const entering = !!$(".cal-body");
      page(nav(title, left, right), '<div class="cal-form">' + content + "</div>", actions);
      if (entering && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        root.animate([{ transform: "translateY(100%)" }, {}], { duration: 235, easing: "ease-out" });
    }
    function heading(dayMode) {
      const d = dateOf(selected),
        y = d.getFullYear(),
        m = d.getMonth() + 1;
      const title = dayMode ? week(d) + "，" + y + " " + m + " " + d.getDate() : y + "年" + m + "月";
      return `<div class="cal-heading ${dayMode ? "cal-day" : ""}">${button("上一" + (dayMode ? "天" : "月"), "move:-1")}${title}${button("下一" + (dayMode ? "天" : "月"), "move:1")}</div>`;
    }
    function month(items) {
      const d = dateOf(selected),
        first = selected - d.getDate() + 1;
      const start = first - dateOf(first).getDay();
      const last = dayOf(new Date(d.getFullYear(), d.getMonth() + 1, 0));
      const count = Math.ceil((last - start + 1) / 7) * 7;
      return (
        heading(false) +
        '<div class="cal-week">' +
        [..."日一二三四五六"].map((w) => "<span>周" + w + "</span>").join("") +
        '</div><div class="cal-grid">' +
        range(count)
          .map((i) => {
            const day = start + i;
            const classes = [
              day === today() ? "cal-today" : "",
              day === selected ? "cal-selected" : "",
              day < first || day > last ? "cal-muted" : "",
              items.some((it) => onDay(it, day)) ? "cal-busy" : "",
            ];
            return button(dateOf(day).getDate(), "date:" + day, classes.join(" "));
          })
          .join("") +
        "</div>"
      );
    }
    const onDay = ({ start, end }, day) => start < (day + 1) * DAY && end > day * DAY;
    function agenda(items) {
      let prev,
        html = "";
      for (const { e, start, end } of items) {
        const day = Math.floor(start / DAY);
        if (!view && prev !== day)
          html += `<h4 data-day="${day}">${dateOf(day).getFullYear()}年${label(day)}</h4>`;
        prev = day;
        html += button(
          dot(books[e.book]) +
            "<small>" +
            (e.all ? "全天" : clock(start) + "<br>" + clock(end)) +
            "</small><b>" +
            escape(e.title) +
            "<em>" +
            escape(e.location) +
            "</em></b>",
          "event:" + events.indexOf(e),
          "cal-event",
        );
      }
      if (
        !view &&
        events.some((e) => e.repeat && (!e.until || e.until > selected + listRange) && books[e.book].visible)
      )
        html += button("显示更多事件", "more", "cal-row");
      const search = view
        ? ""
        : '<div class="cal-search"><input type="search" placeholder="搜索" aria-label="搜索事件"></div>';
      return '<div class="cal-agenda">' + search + (html || '<div class="cal-empty">无事件</div>') + "</div>";
    }
    function timeline(items) {
      const allDay = items.filter((it) => it.e.all),
        timed = items.filter((it) => !it.e.all);
      const lines = range(25)
        .map((h) => '<div class="cal-hour">' + (h % 24) + ":00</div>")
        .join("");
      // Reuse a column as soon as its previous event ends.
      let ends = [],
        cluster = [];
      for (const it of timed) {
        if (ends.every((end) => end <= it.start)) {
          ends = [];
          cluster = [];
        }
        const free = ends.findIndex((end) => end <= it.start);
        it.column = free < 0 ? ends.length : free;
        ends[it.column] = it.end;
        cluster.push(it);
        for (const item of cluster) item.columns = ends.length;
      }
      const blocks = timed
        .map((it) => {
          const { e, start, end } = it;
          const top = Math.max(0, start - selected * DAY) * 0.75;
          const bottom = Math.min(DAY, end - selected * DAY) * 0.75;
          const width = 264 / it.columns;
          return `<button class="cal-block" data-action="event:${events.indexOf(e)}" style="top:${top + 12}px;height:${Math.max(15, bottom - top)}px;left:${54 + it.column * width}px;width:${width}px;background:${books[e.book].color}">${escape(e.title)} ${escape(e.location)}</button>`;
        })
        .join("");
      const now =
        selected === today() ? `<div class="cal-now" style="top:${minute() * 0.75 + 12}px"></div>` : "";
      return (
        heading(true) +
        (allDay.length ? agenda(allDay) : "") +
        '<div class="cal-hours"><div>' +
        lines +
        blocks +
        now +
        "</div></div>"
      );
    }
    function move(n) {
      const d = dateOf(selected);
      if (view === 2) selected = dayOf(new Date(d.getFullYear(), d.getMonth() + n, 1));
      else selected += n;
      draw();
    }
    function draw() {
      const visible = books.filter((b) => b.visible);
      const title =
        visible.length === books.length
          ? "所有日历"
          : visible.length === 1
            ? escape(visible[0].name)
            : visible.length
              ? "多个日历"
              : "无日历";
      const from =
        view === 2
          ? selected - 42
          : view
            ? selected
            : Math.min(selected, ...events.map((e) => Math.floor(e.start / DAY)));
      const to =
        view === 2
          ? selected + 42
          : view
            ? selected
            : Math.max(selected + listRange, ...events.map((e) => Math.floor(e.start / DAY)));
      const items = instances(
        events.filter((e) => books[e.book].visible),
        from,
        to,
      );
      const content =
        view === 2
          ? month(items) + agenda(items.filter((it) => onDay(it, selected)))
          : view
            ? timeline(items)
            : agenda(items);
      const tabs = ["列表", "日", "月"]
        .map((name, i) => button(name, "view:" + i, i === view ? "active" : ""))
        .join("");
      page(
        nav("<span>" + title + "</span>", button("日历", "books"), button("+", "add", "cal-plus")),
        '<div class="cal-body">' +
          content +
          '</div><div class="cal-toolbar">' +
          button("今天", "today") +
          "<div>" +
          tabs +
          "</div></div>",
        {
          books: () => calendars(),
          add: () => edit(),
          today: () => {
            selected = today();
            scroll = null;
            draw();
          },
          move,
          date: (n) => {
            selected = n;
            draw();
          },
          view: (n) => {
            view = n;
            draw();
          },
          event: (i) => details(events[i]),
          more: () => {
            listRange += 365;
            draw();
          },
        },
      );
      const surface = $(".cal-grid, .cal-hours");
      if (surface)
        surface.onpointerdown = (ev) => {
          const x = ev.clientX,
            y = ev.clientY;
          surface.onpointerup = (end) => {
            surface.onpointerup = null;
            const dx = end.clientX - x,
              dy = end.clientY - y;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 2) move(dx < 0 ? 1 : -1);
          };
        };
      if (view === 1) {
        const hours = $(".cal-hours");
        hours.scrollTop = scroll ?? (Math.floor(minute() / 60) - 2) * 45 + 12;
        hours.onscroll = () => (scroll = hours.scrollTop);
        hours.ondblclick = (ev) => {
          if (ev.target.closest("button")) return;
          const rect = hours.firstChild.getBoundingClientRect();
          edit(
            null,
            Math.max(
              0,
              Math.min(
                1410,
                Math.floor(
                  (((ev.clientY - rect.top) * hours.firstChild.offsetHeight) / rect.height - 12) / 22.5,
                ) * 30,
              ),
            ),
          );
        };
      } else if (!view) {
        const anchor = all(".cal-agenda h4").find((el) => +el.dataset.day >= selected);
        const list = $(".cal-agenda"),
          search = $(".cal-search input");
        list.scrollTop = anchor?.offsetTop ?? 44;
        search.oninput = () => {
          const query = search.value.trim().toLowerCase();
          for (const entry of list.querySelectorAll(".cal-event")) {
            const e = events[+entry.dataset.action.split(":")[1]];
            entry.hidden = ![e.title, e.location, e.notes, e.url].join(" ").toLowerCase().includes(query);
          }
          for (const heading of list.querySelectorAll("h4")) {
            let el = heading.nextElementSibling;
            while (el?.hidden && el.matches(".cal-event")) el = el.nextElementSibling;
            heading.hidden = !el?.matches(".cal-event");
          }
          list.scrollTop = 0;
        };
      }
    }

    function calendars(editing = false) {
      const any = books.some((b) => b.visible);
      const entry = (b, i) =>
        `<div class="cal-entry">${button("<strong>" + (editing ? "" : b.visible ? "✓" : "") + "</strong>" + dot(b) + escape(b.name), "toggle:" + i, "cal-row")}${b.birthday ? "" : button("›", "book:" + i, "cal-info")}</div>`;
      form(
        "日历",
        (editing ? "" : group(button(any ? "隐藏所有日历" : "显示所有日历", "all", "cal-row cal-center"))) +
          "<h3>我的 iPhone 上</h3>" +
          group(
            books.map((b, i) => (b.birthday ? "" : entry(b, i))).join("") +
              (editing ? button("添加日历", "book:-1", "cal-row") : ""),
          ) +
          "<h3>其他</h3>" +
          group(entry(books[1], 1)),
        {
          done: () => {
            save("calendarBooks", books);
            editing ? calendars() : draw();
          },
          edit: () => calendars(true),
          all: () => {
            books.forEach((b) => (b.visible = !any));
            calendars();
          },
          toggle: (i) => {
            if (editing) {
              if (i !== 1) bookForm(i);
              return;
            }
            books[i].visible = !books[i].visible;
            calendars();
          },
          book: bookForm,
        },
        editing ? "" : button("编辑", "edit"),
      );
      function bookForm(i) {
        const book = {
          ...(books[i] || { name: "", visible: true, color: colors[books.length % colors.length] }),
        };
        const back = () => calendars(editing);
        const names = ["红色", "橙色", "黄色", "绿色", "蓝色", "紫色", "棕色"];
        form(
          i < 0 ? "添加日历" : "编辑日历",
          group('<input placeholder="日历名称" maxlength="30">') +
            "<h3>颜色</h3>" +
            group(
              colors
                .map((color, n) =>
                  button(
                    dot({ color }) + names[n] + "<span>" + (book.color === color ? "✓" : "") + "</span>",
                    "color:" + n,
                    "cal-row",
                  ),
                )
                .join(""),
            ) +
            (i > 1 ? button("删除日历", "delete", "cal-delete") : ""),
          {
            cancel: back,
            done: () => {
              if (!book.name.trim()) return toast("请输入日历名称");
              if (i < 0) books.push(book);
              else books[i] = book;
              save("calendarBooks", books);
              back();
            },
            color: (n) => {
              book.color = colors[n];
              all(".cal-row span").forEach((s, j) => (s.textContent = j === n ? "✓" : ""));
            },
            delete: () => {
              if (events.some((e) => e.book === i)) return toast("请先移走日历中的事件");
              books.splice(i, 1);
              events.forEach((e) => {
                if (e.book > i) e.book--;
              });
              save("calendarBooks", books);
              save("calendarEvents", events);
              back();
            },
          },
        );
        const field = $(".cal-form input");
        field.value = book.name;
        field.oninput = () => (book.name = field.value);
      }
    }
    function details(e) {
      const start = Math.floor(e.start / DAY);
      const last = Math.floor((e.end - (e.all ? 1 : 0)) / DAY);
      const endDate = last !== start ? label(last) + " " : "";
      const when =
        dateOf(start).getFullYear() +
        "年" +
        label(start) +
        " " +
        (e.all
          ? (endDate ? " – " + endDate : "") + "全天"
          : clock(e.start) + " – " + endDate + clock(e.end) + " " + zones[ids.indexOf(e.zone)]);
      const line = (key, value) =>
        value ? group('<div class="cal-row">' + key + "<span>" + escape(value) + "</span></div>") : "";
      form(
        "事件详细信息",
        '<div class="cal-summary"><b>' +
          escape(e.title) +
          "</b>" +
          escape(e.location) +
          "<p>" +
          when +
          "</p></div>" +
          line("重复", e.repeat ? repeats[e.repeat] : "") +
          line("提醒", e.alert ? alerts[e.alert] : "") +
          line("日历", books[e.book].name) +
          line("URL", e.url) +
          line("备注", e.notes),
        {
          back: draw,
          edit: () => edit(e),
        },
        button(["列表", "日", "月"][view], "back", "iosBack"),
        button("编辑", "edit"),
      );
    }
    function edit(e, at) {
      original = e;
      const start = selected * DAY + (at ?? (Math.floor(minute() / 60) + 1) * 60);
      draft = e
        ? { ...e }
        : {
            title: "",
            location: "",
            notes: "",
            url: "",
            book: Math.max(
              0,
              books.findIndex((b) => b.visible && !b.birthday),
            ),
            start,
            end: start + 60,
            zone: local,
            all: false,
            repeat: 0,
            alert: 0,
          };
      editor();
      if (!e) $(".cal-form input").focus();
    }
    function when(e, key, long = false) {
      const t = e[key] - (e.all && key === "end" ? DAY : 0),
        day = Math.floor(t / DAY);
      const date =
        key === "start" || day !== Math.floor(e.start / DAY) || e.all
          ? (long ? dateOf(day).getFullYear() + "年" : "") + label(day)
          : "";
      return date + (e.all ? "" : "  " + clock(t));
    }
    function editor() {
      const e = draft;
      const timing = (name, value) => "<div>" + name + "<span>" + value + "</span></div>";
      const zone = zones[ids.indexOf(e.zone)];
      const fields =
        group('<input placeholder="标题" name="title"><input placeholder="位置" name="location">') +
        group(
          button(
            timing("开始", when(e, "start")) +
              timing("结束", when(e, "end")) +
              (e.all ? "" : timing("时区", zone)),
            "time",
            "cal-timing cal-more",
          ),
        ) +
        group(
          row("重复", repeats[e.repeat], "repeat") +
            (e.repeat ? row("结束重复", e.until ? label(e.until) : "永不", "until") : ""),
        ) +
        group(row("提醒", alerts[e.alert], "alert")) +
        (books.length > 2 ? group(row("日历", escape(books[e.book].name), "book")) : "") +
        group('<input name="url" placeholder="URL">') +
        group('<textarea name="notes" placeholder="备注"></textarea>') +
        (original ? button("删除事件", "delete", "cal-delete") : "");
      form(original ? "编辑事件" : "添加事件", fields, {
        cancel: () => (original ? details(original) : draw()),
        done: () => {
          if (!e.title.trim()) return;
          if (original) Object.assign(original, e);
          else events.push(e);
          books[e.book].visible = true;
          save("calendarBooks", books);
          save("calendarEvents", events);
          selected = Math.floor((e.all ? e.start : localTime(e.start, e.zone)) / DAY);
          scroll = e.all ? null : ((localTime(e.start, e.zone) % DAY) - 60) * 0.75;
          draw();
        },
        delete: (_, target) => {
          target.textContent = e.repeat ? "确认删除所有重复事件" : "确认删除事件";
          target.dataset.action = "confirm";
        },
        confirm: () => {
          events.splice(events.indexOf(original), 1);
          save("calendarEvents", events);
          draw();
        },
        time: () => timeForm(),
        alert: () =>
          choose(
            "提醒",
            alerts,
            e.alert,
            (n) => {
              e.alert = n;
              editor();
            },
            editor,
          ),
        repeat: () =>
          choose(
            "重复",
            repeats,
            e.repeat,
            (n) => {
              e.repeat = n;
              if (!n) e.until = null;
              editor();
            },
            editor,
          ),
        until: () => timeForm(true),
        book: () =>
          choose(
            "日历",
            books.map((b) => (b.birthday ? null : b.name)),
            e.book,
            (n) => {
              e.book = n;
              editor();
            },
            editor,
          ),
      });
      const validate = () => ($(".calendar .cal-ok").disabled = !e.title.trim());
      all(".cal-form [name]").forEach((field) => {
        field.value = e[field.name];
        field.oninput = () => {
          e[field.name] = field.value;
          validate();
        };
      });
      validate();
    }
    function choose(title, options, value, select, back) {
      form(
        title,
        group(
          options
            .map((name, i) =>
              name === null
                ? ""
                : button(
                    escape(name) + "<span>" + (i === value ? "✓" : "") + "</span>",
                    "pick:" + i,
                    "cal-row",
                  ),
            )
            .join(""),
        ),
        {
          pick: select,
          cancel: back,
        },
        cancel(),
        "",
      );
    }
    function timeForm(until = false) {
      const e = { ...draft };
      const first = Math.floor(e.start / DAY);
      let key = until ? "until" : "start";
      let timed = [e.start % DAY, e.end % DAY];
      function render() {
        const line = (k, title) =>
          button(title + "<span></span>", k, "cal-row" + (key === k ? " cal-highlight" : ""));
        const rows = until
          ? button("永不", "never", "cal-row" + (!e.until ? " cal-highlight" : "")) + line("until", "日期")
          : line("start", "开始") +
            line("end", "结束") +
            button('全天<i class="cal-switch ' + (e.all ? "on" : "") + '"></i>', "all", "cal-row") +
            (e.all ? "" : button("时区<span>" + zones[ids.indexOf(e.zone)] + "</span>", "zone", "cal-row"));
        form(until ? "结束重复" : "开始与结束", group(rows) + '<div class="picker-base"></div>', {
          cancel: editor,
          done: () => {
            draft = e;
            editor();
          },
          start: () => {
            key = "start";
            render();
          },
          end: () => {
            key = "end";
            render();
          },
          never: () => {
            e.until = null;
            draft = e;
            editor();
          },
          until: () => {
            e.until ??= first + 30;
            render();
          },
          zone: () =>
            choose(
              "时区",
              zones,
              ids.indexOf(e.zone),
              (n) => {
                e.zone = ids[n];
                render();
              },
              render,
            ),
          all: () => {
            if (!e.all) {
              timed = [e.start % DAY, e.end % DAY];
              e.start -= timed[0];
              e.end = Math.ceil(e.end / DAY) * DAY;
            } else {
              e.start += timed[0];
              e.end += timed[1] - DAY;
              if (e.end <= e.start) e.end += DAY;
            }
            e.all = !e.all;
            render();
          },
        });
        const update = () => {
          if (until) {
            $('[data-action="until"] span').textContent = e.until
              ? dateOf(e.until).getFullYear() + "年" + label(e.until)
              : "";
            return;
          }
          for (const k of ["start", "end"])
            $('[data-action="' + k + '"] span').textContent = when(e, k, true);
        };
        update();
        const t = until ? (e.until ?? first + 30) * DAY : e[key] - (e.all && key === "end" ? DAY : 0);
        const day = Math.floor(t / DAY),
          base = until ? first : day - 366;
        const wheel = pickerWheels($(".cal-form .picker-base"), () => {
          const next = base + date();
          if (until) {
            e.until = next;
            $('[data-action="never"]').classList.remove("cal-highlight");
          } else {
            const value = next * DAY + (e.all ? (key === "end" ? DAY : 0) : hour() * 60 + minutes[min()]);
            if (key === "start") {
              e.end += value - e.start;
              e.start = value;
              if (e.until && e.until < next) e.until = next;
            } else e.end = Math.max(e.start + (e.all ? DAY : 5), value);
          }
          update();
        });
        const date = wheel(
          "日期",
          range(until ? Math.max(1830, day - first + 366) : 733).map((i) => {
            const d = dateOf(base + i);
            return (
              (until || e.all ? d.getFullYear() + "年" : "") +
              shortDate(d) +
              " <small>" +
              weekday(d) +
              "</small>"
            );
          }),
          day - base,
        );
        if (until || e.all) return;
        // Include neighboring turns so 00 sits between 55 and 05.
        function cyclic(name, values, index) {
          const readIndex = wheel(name, Array(9).fill(values).flat(), values.length * 4 + index);
          return () => readIndex() % values.length;
        }
        const hour = cyclic("小时", range(24), Math.floor((t % DAY) / 60));
        const minutes = range(12).map((n) => n * 5);
        if (!minutes.includes(t % 60)) minutes.push(t % 60);
        minutes.sort((a, b) => a - b);
        const min = cyclic("分钟", minutes.map(pad), minutes.indexOf(t % 60));
      }
      render();
    }
    let previous = today();
    const refresh = setInterval(() => {
      if (!$(".cal-body")) return;
      if (previous !== today()) {
        if (selected === previous) selected = today();
        previous = today();
        draw();
      } else if ($(".cal-now")) $(".cal-now").style.top = minute() * 0.75 + 12 + "px";
    }, 10000);
    cleanup = () => clearInterval(refresh);
    draw();
  };
})();
