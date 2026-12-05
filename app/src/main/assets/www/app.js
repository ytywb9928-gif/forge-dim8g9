"use strict";
/* ═════════ AppForge Pro — معمارية نظيفة: Store · I18n · UI · Modules · Router ═════════ */
(function () {
  var CFG = {"id":"yjhbbccwe3","name":"CodeGraph","idea":"أريد منك بناء أداة برمجية متكاملة وخفيفة (شبيهة بفكرة Graphify) تقوم بفهرسة أي مشروع برمجي وتحويله إلى رسم بياني معرفي (Knowledge Graph) لتقليل استهلاك التوكنز …","lang":"ar","color":"#1E90FF","modules":["home","items","counter","conv","settings"],"task":true,"money":false};

  /* ───────── I18n ───────── */
  var T = {
    ar: {
      home: "الرئيسية", items: "العناصر", counter: "العدّاد", calc: "الحاسبة", timer: "المؤقّت", conv: "المحوّل", settings: "الإعدادات",
      add: "إضافة", edit: "تعديل", del: "حذف", save: "حفظ", cancel: "إلغاء", search: "بحث…", all: "الكل", fav: "المفضلة",
      done: "المنجز", pending: "المتبقي", ttl: "العنوان", note: "ملاحظات", cat: "التصنيف", amount: "المبلغ", income: "دخل", expense: "مصروف",
      empty: "لا توجد عناصر بعد. اضغط + للإضافة.", noRes: "لا توجد نتائج.", count: "العدد", balance: "الرصيد",
      about: "عن التطبيق", sections: "أقسام التطبيق", quick: "إضافة سريعة", theme: "المظهر", auto: "تلقائي", light: "نهاري", dark: "ليلي",
      lang: "اللغة", color: "اللون الأساسي", data: "إدارة البيانات", exp: "نسخ البيانات", imp: "استيراد", clear: "مسح كل البيانات",
      sure: "اضغط مرة أخرى للتأكيد", copied: "تم النسخ", imported: "تم الاستيراد", bad: "بيانات غير صالحة", cleared: "تم المسح",
      paste: "الصق البيانات هنا", deleted: "تم الحذف", saved: "تم الحفظ", needTtl: "اكتب العنوان أولًا", needAmt: "اكتب مبلغًا صحيحًا",
      target: "الهدف", reset: "تصفير", today: "اليوم", total: "المجموع", start: "ابدأ", stop: "إيقاف", lap: "لفّة", min: "دقائق",
      sw: "ساعة إيقاف", cd: "مؤقّت تنازلي", timeUp: "انتهى الوقت!", from: "من", to: "إلى", val: "القيمة", goal: "اكتمل الهدف 🎉",
      length: "الطول", weight: "الوزن", temp: "الحرارة", dataU: "البيانات", volume: "الحجم", speed: "السرعة", err: "خطأ", ver: "الإصدار",
      yourIdea: "فكرة التطبيق", favs: "المفضلة", ok: "حسنًا", offline: "يعمل بدون إنترنت"
    },
    en: {
      home: "Home", items: "Items", counter: "Counter", calc: "Calculator", timer: "Timer", conv: "Converter", settings: "Settings",
      add: "Add", edit: "Edit", del: "Delete", save: "Save", cancel: "Cancel", search: "Search…", all: "All", fav: "Favorites",
      done: "Done", pending: "Pending", ttl: "Title", note: "Notes", cat: "Category", amount: "Amount", income: "Income", expense: "Expense",
      empty: "Nothing here yet. Tap + to add.", noRes: "No results.", count: "Count", balance: "Balance",
      about: "About", sections: "App sections", quick: "Quick add", theme: "Theme", auto: "Auto", light: "Light", dark: "Dark",
      lang: "Language", color: "Accent color", data: "Data management", exp: "Copy data", imp: "Import", clear: "Erase all data",
      sure: "Tap again to confirm", copied: "Copied", imported: "Imported", bad: "Invalid data", cleared: "Erased",
      paste: "Paste data here", deleted: "Deleted", saved: "Saved", needTtl: "Enter a title first", needAmt: "Enter a valid amount",
      target: "Target", reset: "Reset", today: "Today", total: "Total", start: "Start", stop: "Stop", lap: "Lap", min: "minutes",
      sw: "Stopwatch", cd: "Countdown", timeUp: "Time is up!", from: "From", to: "To", val: "Value", goal: "Goal reached 🎉",
      length: "Length", weight: "Weight", temp: "Temperature", dataU: "Data", volume: "Volume", speed: "Speed", err: "Error", ver: "Version",
      yourIdea: "App idea", favs: "Favorites", ok: "OK", offline: "Works offline"
    }
  };

  /* ───────── Store ───────── */
  var Store = {
    key: "af:" + CFG.id,
    d: null,
    load: function () {
      var raw = null;
      try { raw = JSON.parse(localStorage.getItem(this.key) || "null"); } catch (e) { raw = null; }
      this.d = (raw && typeof raw === "object") ? raw : {};
      this.normalize();
    },
    normalize: function () {
      var d = this.d;
      d.items = Array.isArray(d.items) ? d.items : [];
      d.counter = Object.assign({ value: 0, target: 33, total: 0, days: {} }, d.counter || {});
      d.prefs = Object.assign({ theme: "auto", lang: CFG.lang, color: CFG.color }, d.prefs || {});
      if (!T[d.prefs.lang]) d.prefs.lang = "ar";
    },
    save: function () { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) {} }
  };
  Store.load();
  function t(k) { return (T[Store.d.prefs.lang] || T.ar)[k] || k; }

  /* ───────── UI helpers ───────── */
  function h(tag, a, kids) {
    var e = document.createElement(tag);
    if (a) for (var k in a) {
      var v = a[k];
      if (v === false || v == null) continue;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  }
  function $(s) { return document.querySelector(s); }
  function buzz(ms) { try { if (window.Android && Android.vibrate) Android.vibrate(ms); } catch (e) {} }
  var ac = null;
  function beep(f, d) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f; o.type = "sine"; g.gain.value = 0.08;
      o.connect(g); g.connect(ac.destination); o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.stop(ac.currentTime + d);
    } catch (e) {}
  }
  var toastTimer = null;
  function toast(m) {
    var el = $("#toast"); el.textContent = m; el.classList.remove("hidden");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.add("hidden"); }, 1900);
  }
  function closeSheet() { var s = $("#sheet"); s.classList.add("hidden"); s.textContent = ""; }
  function openSheet(title, body) {
    var s = $("#sheet"); s.textContent = "";
    var box = h("div", { class: "box" }, [h("h3", { text: title }), body]);
    s.appendChild(h("div", { class: "bg", onclick: closeSheet }));
    s.appendChild(box); s.classList.remove("hidden");
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function fmt(n, d) { return n.toLocaleString(Store.d.prefs.lang === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: d == null ? 2 : d }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function applyPrefs() {
    var p = Store.d.prefs, dark = p.theme === "dark" || (p.theme === "auto" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
    var r = document.documentElement;
    r.setAttribute("data-theme", dark ? "dark" : "light");
    r.style.setProperty("--accent", p.color);
    r.lang = p.lang; r.dir = p.lang === "ar" ? "rtl" : "ltr";
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", p.color);
  }

  /* ───────── Modules ───────── */
  var M = {};

  function stats() {
    var it = Store.d.items, s = { n: it.length, fav: 0, done: 0, inc: 0, out: 0 };
    it.forEach(function (x) { if (x.fav) s.fav++; if (x.done) s.done++; if (x.amt) { if (x.kind === "in") s.inc += x.amt; else s.out += x.amt; } });
    return s;
  }
  function card(label, value) { return h("div", { class: "stat" }, [h("b", { text: String(value) }), h("span", { text: label })]); }

  M.home = function (root) {
    var s = stats();
    root.appendChild(h("section", { class: "card hero" }, [
      h("h2", { text: CFG.name }),
      CFG.idea ? h("p", { class: "muted", text: CFG.idea }) : null,
      h("small", { class: "muted", text: "✓ " + t("offline") })
    ]));
    if (CFG.modules.indexOf("items") >= 0) {
      var grid = h("div", { class: "grid" }, [card(t("count"), s.n), card(t("favs"), s.fav)]);
      if (CFG.task) grid.appendChild(card(t("done"), s.done));
      if (CFG.money) grid.appendChild(card(t("balance"), fmt(s.inc - s.out)));
      root.appendChild(grid);
      var inp = h("input", { placeholder: t("ttl"), maxlength: "120" });
      var add = function () {
        var v = inp.value.trim(); if (!v) { toast(t("needTtl")); return; }
        Store.d.items.unshift({ id: uid(), title: v, note: "", cat: "", fav: false, done: false, amt: 0, kind: "out", ts: Date.now() });
        Store.save(); toast(t("saved")); go("home");
      };
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") add(); });
      root.appendChild(h("section", { class: "card" }, [h("h3", { text: t("quick") }), h("div", { class: "row" }, [inp, h("button", { class: "btn", text: "+", onclick: add })])]));
    }
    var nav = h("div", { class: "chips" });
    CFG.modules.forEach(function (id) { if (id !== "home") nav.appendChild(h("button", { class: "chip", text: ICON[id] + " " + t(NAME[id]), onclick: function () { go(id); } })); });
    root.appendChild(h("section", { class: "card" }, [h("h3", { text: t("sections") }), nav]));
  };

  var itemsUi = { q: "", f: "all" };
  function itemForm(it) {
    var isNew = !it, x = it || { title: "", note: "", cat: "", amt: 0, kind: "out" };
    var ti = h("input", { placeholder: t("ttl"), maxlength: "120", value: x.title });
    var no = h("textarea", { placeholder: t("note"), rows: "3" }); no.value = x.note || "";
    var ca = h("input", { placeholder: t("cat"), maxlength: "40", value: x.cat || "" });
    var kids = [ti, no, ca], am = null, kd = null;
    if (CFG.money) {
      am = h("input", { type: "number", inputmode: "decimal", step: "any", min: "0", placeholder: t("amount"), value: x.amt ? String(x.amt) : "" });
      kd = h("select", null, [h("option", { value: "out", text: t("expense") }), h("option", { value: "in", text: t("income") })]);
      kd.value = x.kind || "out"; kids.push(h("div", { class: "row" }, [am, kd]));
    }
    kids.push(h("div", { class: "row end" }, [
      h("button", { class: "btn ghost", text: t("cancel"), onclick: closeSheet }),
      h("button", { class: "btn", text: t("save"), onclick: function () {
        var title = ti.value.trim(); if (!title) { toast(t("needTtl")); return; }
        var amt = 0;
        if (am) { amt = parseFloat(am.value || "0"); if (!isFinite(amt) || amt < 0) { toast(t("needAmt")); return; } }
        var o = { title: title, note: no.value.trim(), cat: ca.value.trim(), amt: amt, kind: kd ? kd.value : "out" };
        if (isNew) Store.d.items.unshift(Object.assign({ id: uid(), fav: false, done: false, ts: Date.now() }, o));
        else Object.assign(it, o);
        Store.save(); closeSheet(); toast(t("saved")); go("items");
      } })
    ]));
    openSheet(isNew ? t("add") : t("edit"), h("div", { class: "form" }, kids));
  }
  function confirmDel(it) {
    openSheet(t("del") + "؟", h("div", { class: "form" }, [h("p", { text: it.title }), h("div", { class: "row end" }, [
      h("button", { class: "btn ghost", text: t("cancel"), onclick: closeSheet }),
      h("button", { class: "btn danger", text: t("del"), onclick: function () {
        Store.d.items = Store.d.items.filter(function (z) { return z !== it; }); Store.save(); closeSheet(); toast(t("deleted")); go("items");
      } })
    ])]));
  }
  M.items = function (root) {
    var q = h("input", { type: "search", placeholder: t("search"), value: itemsUi.q });
    var chips = h("div", { class: "chips" });
    var box = h("div", { class: "list" });
    var cats = [];
    Store.d.items.forEach(function (x) { if (x.cat && cats.indexOf(x.cat) < 0) cats.push(x.cat); });
    var filters = [["all", t("all")], ["fav", "★ " + t("fav")]];
    if (CFG.task) { filters.push(["pending", t("pending")]); filters.push(["done", t("done")]); }
    cats.slice(0, 12).forEach(function (c) { filters.push(["c:" + c, "#" + c]); });
    function draw() {
      var list = Store.d.items.filter(function (x) {
        var f = itemsUi.f;
        if (f === "fav" && !x.fav) return false;
        if (f === "done" && !x.done) return false;
        if (f === "pending" && x.done) return false;
        if (f.indexOf("c:") === 0 && x.cat !== f.slice(2)) return false;
        var s = itemsUi.q.toLowerCase();
        return !s || (x.title + " " + x.note + " " + x.cat).toLowerCase().indexOf(s) >= 0;
      });
      box.textContent = "";
      if (!list.length) { box.appendChild(h("p", { class: "empty", text: Store.d.items.length ? t("noRes") : t("empty") })); return; }
      list.forEach(function (x) {
        var head = [];
        if (CFG.task) head.push(h("input", { type: "checkbox", class: "ck", checked: x.done ? "checked" : false, onchange: function (e) { x.done = e.target.checked; Store.save(); draw(); } }));
        var body = [h("b", { class: x.done ? "ttl strike" : "ttl", text: x.title })];
        if (x.note) body.push(h("p", { class: "muted note", text: x.note }));
        var meta = [];
        if (x.cat) meta.push(h("span", { class: "tag", text: "#" + x.cat }));
        if (CFG.money && x.amt) meta.push(h("span", { class: "tag " + (x.kind === "in" ? "pos" : "neg"), text: (x.kind === "in" ? "+" : "−") + fmt(x.amt) }));
        if (meta.length) body.push(h("div", { class: "meta" }, meta));
        head.push(h("div", { class: "grow" }, body));
        head.push(h("div", { class: "acts" }, [
          h("button", { class: "ico", "aria-label": t("fav"), text: x.fav ? "★" : "☆", onclick: function () { x.fav = !x.fav; Store.save(); draw(); } }),
          h("button", { class: "ico", "aria-label": t("edit"), text: "✎", onclick: function () { itemForm(x); } }),
          h("button", { class: "ico", "aria-label": t("del"), text: "🗑", onclick: function () { confirmDel(x); } })
        ]));
        box.appendChild(h("article", { class: "card item" }, head));
      });
    }
    function drawChips() {
      chips.textContent = "";
      filters.forEach(function (f) { chips.appendChild(h("button", { class: "chip" + (itemsUi.f === f[0] ? " on" : ""), text: f[1], onclick: function () { itemsUi.f = f[0]; drawChips(); draw(); } })); });
    }
    q.addEventListener("input", function () { itemsUi.q = q.value; draw(); });
    root.appendChild(q); root.appendChild(chips); root.appendChild(box);
    root.appendChild(h("button", { class: "fab", text: "+", "aria-label": t("add"), onclick: function () { itemForm(null); } }));
    if (CFG.money) {
      var s = stats();
      root.insertBefore(h("div", { class: "grid" }, [card(t("income"), fmt(s.inc)), card(t("expense"), fmt(s.out)), card(t("balance"), fmt(s.inc - s.out))]), q);
    }
    drawChips(); draw();
  };

  M.counter = function (root) {
    var c = Store.d.counter;
    var ring = h("button", { class: "ring", "aria-label": "+1" });
    var info = h("p", { class: "muted center" });
    function paint() {
      var pct = Math.min(100, (c.value % c.target || (c.value ? c.target : 0)) / c.target * 100);
      ring.style.background = "conic-gradient(var(--accent) " + pct + "%, var(--line) 0)";
      ring.textContent = ""; ring.appendChild(h("span", { text: String(c.value) }));
      var td = (c.days || {})[today()] || 0;
      info.textContent = t("target") + ": " + c.target + " · " + t("today") + ": " + td + " · " + t("total") + ": " + c.total;
    }
    ring.addEventListener("click", function () {
      c.value++; c.total++; c.days = c.days || {}; c.days[today()] = (c.days[today()] || 0) + 1;
      buzz(18);
      if (c.value % c.target === 0) { buzz(120); beep(880, 0.25); toast(t("goal")); }
      Store.save(); paint();
    });
    var chips = h("div", { class: "chips center" });
    [10, 33, 99, 100, 1000].forEach(function (n) {
      chips.appendChild(h("button", { class: "chip" + (c.target === n ? " on" : ""), text: String(n), onclick: function () { c.target = n; Store.save(); go("counter"); } }));
    });
    var custom = h("input", { type: "number", inputmode: "numeric", min: "1", max: "100000", placeholder: t("target") });
    custom.addEventListener("change", function () { var n = parseInt(custom.value, 10); if (n > 0) { c.target = n; Store.save(); go("counter"); } });
    root.appendChild(h("section", { class: "card center" }, [ring, info, h("div", { class: "row end" }, [h("button", { class: "btn ghost", text: t("reset"), onclick: function () { c.value = 0; Store.save(); paint(); } })])]));
    root.appendChild(h("section", { class: "card" }, [h("h3", { text: t("target") }), chips, custom]));
    paint();
  };

  function evalExpr(s) {
    var tk = s.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").match(/\d*\.?\d+|[-+*\/()%]/g) || [], i = 0;
    function peek() { return tk[i]; }
    function nxt() { return tk[i++]; }
    function post(v) { while (peek() === "%") { nxt(); v = v / 100; } return v; }
    function prim() {
      var x = nxt();
      if (x === "(") { var v = expr(); if (nxt() !== ")") throw 0; return post(v); }
      if (x === "-") return -prim();
      if (x === "+") return prim();
      if (x == null || isNaN(+x)) throw 0;
      return post(+x);
    }
    function term() { var v = prim(); while (peek() === "*" || peek() === "/") { var o = nxt(), r = prim(); v = o === "*" ? v * r : v / r; } return v; }
    function expr() { var v = term(); while (peek() === "+" || peek() === "-") { var o = nxt(), r = term(); v = o === "+" ? v + r : v - r; } return v; }
    var r = expr();
    if (i < tk.length || !isFinite(r)) throw 0;
    return r;
  }
  var calcExpr = "";
  M.calc = function (root) {
    var disp = h("div", { class: "cexp" }), res = h("div", { class: "cres" });
    function paint() {
      disp.textContent = calcExpr || "0"; var r = "";
      try { if (calcExpr && /[\d)%]$/.test(calcExpr)) r = "= " + fmt(+evalExpr(calcExpr).toPrecision(12)); } catch (e) {}
      res.textContent = r;
    }
    function press(k) {
      if (k === "C") calcExpr = "";
      else if (k === "⌫") calcExpr = calcExpr.slice(0, -1);
      else if (k === "()") { var o = (calcExpr.match(/\(/g) || []).length, c = (calcExpr.match(/\)/g) || []).length; calcExpr += (o > c && /[\d)%]$/.test(calcExpr)) ? ")" : "("; }
      else if (k === "=") { try { calcExpr = String(+evalExpr(calcExpr).toPrecision(12)); } catch (e) { toast(t("err")); } }
      else calcExpr += k;
      paint();
    }
    var keys = ["C", "()", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "⌫", "="];
    var grid = h("div", { class: "keys" });
    keys.forEach(function (k) { grid.appendChild(h("button", { class: "key" + (/[÷×−+]/.test(k) ? " op" : "") + (k === "=" ? " eq" : ""), text: k, onclick: function () { buzz(10); press(k); } })); });
    root.appendChild(h("section", { class: "card" }, [disp, res])); root.appendChild(grid); paint();
  };

  var TM = { sw: { run: false, t0: 0, acc: 0, laps: [] }, cd: { run: false, end: 0, left: 300000, total: 300000 } };
  function clock(ms, cs) {
    var s = Math.max(0, ms) / 1000, m = Math.floor(s / 60), r = s - m * 60;
    return ("0" + m).slice(-2) + ":" + (r < 10 ? "0" : "") + (cs ? r.toFixed(2) : Math.floor(r));
  }
  function tick() {
    var sw = TM.sw, cd = TM.cd, a = $("#swv"), b = $("#cdv");
    if (a) a.textContent = clock(sw.acc + (sw.run ? Date.now() - sw.t0 : 0), true);
    if (cd.run) {
      cd.left = cd.end - Date.now();
      if (cd.left <= 0) { cd.run = false; cd.left = 0; buzz(400); beep(660, 0.5); toast(t("timeUp")); var bt = $("#cdb"); if (bt) bt.textContent = t("start"); }
    }
    if (b) b.textContent = clock(cd.left + (cd.run ? 999 : 0), false);
  }
  M.timer = function (root) {
    var sw = TM.sw, cd = TM.cd;
    var laps = h("ol", { class: "laps" });
    function drawLaps() { laps.textContent = ""; sw.laps.slice().reverse().forEach(function (l) { laps.appendChild(h("li", { text: clock(l, true) })); }); }
    var swb = h("button", { class: "btn", text: sw.run ? t("stop") : t("start"), onclick: function () {
      if (sw.run) { sw.acc += Date.now() - sw.t0; sw.run = false; } else { sw.t0 = Date.now(); sw.run = true; }
      swb.textContent = sw.run ? t("stop") : t("start"); tick();
    } });
    root.appendChild(h("section", { class: "card center" }, [h("h3", { text: t("sw") }), h("div", { id: "swv", class: "big" }), h("div", { class: "row end" }, [
      swb,
      h("button", { class: "btn ghost", text: t("lap"), onclick: function () { if (sw.run || sw.acc) { sw.laps.push(sw.acc + (sw.run ? Date.now() - sw.t0 : 0)); drawLaps(); } } }),
      h("button", { class: "btn ghost", text: t("reset"), onclick: function () { sw.run = false; sw.acc = 0; sw.laps = []; swb.textContent = t("start"); drawLaps(); tick(); } })
    ]), laps]));
    var mins = h("input", { type: "number", inputmode: "numeric", min: "1", max: "999", value: String(Math.round(cd.total / 60000)), "aria-label": t("min") });
    var cdb = h("button", { id: "cdb", class: "btn", text: cd.run ? t("stop") : t("start"), onclick: function () {
      if (cd.run) { cd.left = cd.end - Date.now(); cd.run = false; }
      else {
        if (cd.left <= 0 || cd.left === cd.total || !cd.left) { var n = Math.max(1, Math.min(999, parseInt(mins.value, 10) || 1)); cd.total = n * 60000; cd.left = cd.total; }
        cd.end = Date.now() + cd.left; cd.run = true;
      }
      cdb.textContent = cd.run ? t("stop") : t("start"); tick();
    } });
    root.appendChild(h("section", { class: "card center" }, [h("h3", { text: t("cd") }), h("div", { id: "cdv", class: "big" }), h("div", { class: "row" }, [mins, h("span", { class: "muted", text: t("min") })]), h("div", { class: "row end" }, [
      cdb, h("button", { class: "btn ghost", text: t("reset"), onclick: function () { cd.run = false; var n = Math.max(1, Math.min(999, parseInt(mins.value, 10) || 1)); cd.total = n * 60000; cd.left = cd.total; cdb.textContent = t("start"); tick(); } })
    ])]));
    drawLaps(); tick();
  };

  var UN = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, "in": 0.0254 },
    weight: { kg: 1, g: 0.001, mg: 0.000001, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
    volume: { L: 1, mL: 0.001, "m³": 1000, gal: 3.785411784, cup: 0.2365882365 },
    speed: { "m/s": 1, "km/h": 0.2777777778, mph: 0.44704, kn: 0.5144444444 },
    dataU: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 },
    temp: { "°C": 1, "°F": 1, K: 1 }
  };
  function convert(cat, v, a, b) {
    if (cat === "temp") {
      var c = a === "°C" ? v : (a === "°F" ? (v - 32) * 5 / 9 : v - 273.15);
      return b === "°C" ? c : (b === "°F" ? c * 9 / 5 + 32 : c + 273.15);
    }
    return v * UN[cat][a] / UN[cat][b];
  }
  var convUi = { cat: "length", a: "m", b: "km", v: "1" };
  M.conv = function (root) {
    var cats = h("div", { class: "chips" });
    Object.keys(UN).forEach(function (c) {
      cats.appendChild(h("button", { class: "chip" + (convUi.cat === c ? " on" : ""), text: t(c), onclick: function () { var k = Object.keys(UN[c]); convUi.cat = c; convUi.a = k[0]; convUi.b = k[1]; go("conv"); } }));
    });
    var v = h("input", { type: "number", inputmode: "decimal", step: "any", value: convUi.v });
    var out = h("div", { class: "big center" });
    function opts(sel, cur) { Object.keys(UN[convUi.cat]).forEach(function (u) { sel.appendChild(h("option", { value: u, text: u })); }); sel.value = cur; }
    var a = h("select"), b = h("select"); opts(a, convUi.a); opts(b, convUi.b);
    function paint() {
      convUi.v = v.value; convUi.a = a.value; convUi.b = b.value;
      var x = parseFloat(v.value);
      out.textContent = isFinite(x) ? fmt(+convert(convUi.cat, x, a.value, b.value).toPrecision(10), 8) + " " + b.value : "—";
    }
    [v, a, b].forEach(function (e) { e.addEventListener("input", paint); e.addEventListener("change", paint); });
    root.appendChild(h("section", { class: "card" }, [cats]));
    root.appendChild(h("section", { class: "card form" }, [h("label", { text: t("val") }), v, h("div", { class: "row" }, [h("div", { class: "grow" }, [h("label", { text: t("from") }), a]), h("div", { class: "grow" }, [h("label", { text: t("to") }), b])]), out]));
    paint();
  };

  var COLORS = ["#7c5cff", "#2563eb", "#0891b2", "#16a34a", "#ca8a04", "#ea580c", "#dc2626", "#db2777"];
  var clearArmed = false;
  function copyText(s) {
    var ta = h("textarea", { class: "off" }); ta.value = s; document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta); return ok;
  }
  M.settings = function (root) {
    var p = Store.d.prefs;
    function seg(list, cur, on) { return h("div", { class: "seg" }, list.map(function (x) { return h("button", { class: "chip" + (cur === x[0] ? " on" : ""), text: x[1], onclick: function () { on(x[0]); } }); })); }
    root.appendChild(h("section", { class: "card" }, [
      h("h3", { text: t("theme") }), seg([["auto", t("auto")], ["light", t("light")], ["dark", t("dark")]], p.theme, function (v) { p.theme = v; Store.save(); applyPrefs(); go("settings"); }),
      h("h3", { text: t("lang") }), seg([["ar", "العربية"], ["en", "English"]], p.lang, function (v) { p.lang = v; Store.save(); applyPrefs(); buildTabs(); go("settings"); }),
      h("h3", { text: t("color") }), h("div", { class: "swatches" }, COLORS.map(function (c) { return h("button", { class: "sw" + (p.color === c ? " on" : ""), style: "background:" + c, "aria-label": c, onclick: function () { p.color = c; Store.save(); applyPrefs(); go("settings"); } }); }))
    ]));
    var ta = h("textarea", { rows: "3", placeholder: t("paste") });
    var clr = h("button", { class: "btn danger", text: t("clear"), onclick: function () {
      if (!clearArmed) { clearArmed = true; clr.textContent = t("sure"); setTimeout(function () { clearArmed = false; clr.textContent = t("clear"); }, 3000); return; }
      clearArmed = false; Store.d = { prefs: Store.d.prefs }; Store.normalize(); Store.save(); toast(t("cleared")); go("settings");
    } });
    root.appendChild(h("section", { class: "card form" }, [
      h("h3", { text: t("data") }),
      h("button", { class: "btn ghost", text: t("exp"), onclick: function () { var j = JSON.stringify(Store.d); if (copyText(j)) toast(t("copied")); else { ta.value = j; ta.select(); } } }),
      ta,
      h("button", { class: "btn ghost", text: t("imp"), onclick: function () {
        try { var o = JSON.parse(ta.value); if (!o || typeof o !== "object" || Array.isArray(o)) throw 0; Store.d = o; Store.normalize(); Store.save(); applyPrefs(); buildTabs(); toast(t("imported")); go("settings"); } catch (e) { toast(t("bad")); }
      } }),
      clr
    ]));
    if (window.Cloud) root.appendChild(h("section", { class: "card form" }, [h("button", { class: "btn", text: p.lang === "ar" ? "☁ الحساب والمزامنة" : "☁ Account & sync", onclick: function () { Cloud.panel(); } })]));
    root.appendChild(h("section", { class: "card" }, [h("h3", { text: t("about") }), h("p", { text: CFG.name }), h("small", { class: "muted", text: t("ver") + " 1.0 · " + t("offline") })]));
  };

  /* ───────── Router ───────── */
  var ICON = { home: "🏠", items: "📋", counter: "🔢", calc: "🧮", timer: "⏱️", conv: "🔁", settings: "⚙️" };
  var NAME = { home: "home", items: "items", counter: "counter", calc: "calc", timer: "timer", conv: "conv", settings: "settings" };
  var cur = "home";
  function go(id) {
    cur = id;
    var v = $("#view"); v.textContent = "";
    try { M[id](v); } catch (e) { v.appendChild(h("p", { class: "empty", text: t("err") })); }
    $("#title").textContent = id === "home" ? CFG.name : t(NAME[id]);
    var bs = document.querySelectorAll("#tabs button");
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle("on", bs[i].getAttribute("data-id") === id);
    v.scrollTop = 0; window.scrollTo(0, 0);
  }
  function buildTabs() {
    var nav = $("#tabs"); nav.textContent = "";
    CFG.modules.forEach(function (id) {
      nav.appendChild(h("button", { "data-id": id, onclick: function () { go(id); } }, [h("i", { text: ICON[id] }), h("span", { text: t(NAME[id]) })]));
    });
  }

  applyPrefs(); buildTabs(); go("home");
  setInterval(tick, 200);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
})();
