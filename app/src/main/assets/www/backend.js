"use strict";
/* AppForge Cloud Layer: Auth · API · Local DB · Media · Events · Remote Sync */
(function () {
  var NS = "yjhbbccwe3", KEY = "afc:" + NS, AR = (document.documentElement.lang || "ar") === "ar";
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { S = null; }
  if (!S || typeof S !== "object") S = {};
  S.users = S.users || {}; S.ops = S.ops || []; S.tokens = S.tokens || {}; S.seq = S.seq || {};
  S.me = S.me || ""; S.server = S.server || ""; S.last = S.last || 0;
  var ids = {}; S.ops.forEach(function (o) { ids[o.id] = o; });
  var subs = [], status = "", syncing = null, timer = null;

  function L(a, e) { return AR ? a : e; }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
    catch (e) { toast(L("مساحة التخزين ممتلئة", "Storage is full")); return false; }
  }
  function emit() { subs.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  function rid() {
    var s = ""; while (s.length < 20) s += Math.random().toString(36).slice(2);
    return Date.now().toString(36) + s.slice(0, 10);
  }
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function hash(str) {
    if (window.crypto && crypto.subtle) return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (b) { return "s" + hex(b); });
    var a = 2166136261, b = 5381;
    for (var r = 0; r < 500; r++) for (var i = 0; i < str.length; i++) { a = Math.imul(a ^ str.charCodeAt(i), 16777619); b = (Math.imul(b, 33) + str.charCodeAt(i)) | 0; }
    return Promise.resolve("f" + (a >>> 0).toString(16) + (b >>> 0).toString(16));
  }
  function fail(m) { return Promise.reject(new Error(m)); }

  /* ── Auth ── */
  function checkCred(u, p) {
    if (!/^[a-z0-9_.]{3,20}$/.test(u)) return L("اسم المستخدم: 3-20 حرفًا لاتينيًا أو رقمًا أو _ .", "Username: 3-20 latin letters, digits, _ .");
    if (String(p).length < 6) return L("كلمة المرور 6 أحرف على الأقل", "Password needs 6+ characters");
    return "";
  }
  function register(u, p) {
    u = String(u).trim().toLowerCase();
    var bad = checkCred(u, p); if (bad) return fail(bad);
    if (S.users[u]) return fail(L("الاسم مستخدم على هذا الجهاز", "Name already used on this device"));
    var salt = rid();
    return hash(salt + p).then(function (h) { S.users[u] = { salt: salt, hash: h }; S.me = u; write("profile", { name: u, bio: "" }); });
  }
  function login(u, p) {
    u = String(u).trim().toLowerCase();
    var x = S.users[u]; if (!x) return fail(L("لا يوجد حساب بهذا الاسم على الجهاز", "No such account on this device"));
    return hash(x.salt + p).then(function (h) {
      if (h !== x.hash) throw new Error(L("كلمة المرور خاطئة", "Wrong password"));
      S.me = u; save(); emit(); schedule();
    });
  }
  function logout() { S.me = ""; save(); emit(); }

  /* ── Local DB (operation log) ── */
  function write(t, d) {
    if (!S.me) { toast(L("سجّل الدخول أولًا", "Sign in first")); return null; }
    var o = { id: rid(), t: t, u: S.me, ts: Date.now(), d: d };
    S.ops.push(o); ids[o.id] = o;
    if (!save()) { S.ops.pop(); delete ids[o.id]; return null; }
    emit(); schedule(); return o;
  }
  function ops(t) { return S.ops.filter(function (o) { return o.t === t; }).sort(function (a, b) { return a.ts - b.ts; }); }
  function removed() { var r = {}; ops("del").forEach(function (o) { var x = ids[o.d.ref]; if (x && x.u === o.u) r[x.id] = 1; }); return r; }
  function items(t) { var r = removed(); return ops(t).filter(function (o) { return !r[o.id]; }).reverse(); }
  function latest(t, key) { var m = {}; ops(t).forEach(function (o) { m[key(o)] = o; }); return m; }
  function profile(u) { var p = latest("profile", function (o) { return o.u; })[u]; return p ? p.d : { name: u, bio: "" }; }
  function people() { var m = {}; Object.keys(S.users).forEach(function (u) { m[u] = 1; }); S.ops.forEach(function (o) { if (o.t !== "kv") m[o.u] = 1; }); return Object.keys(m).sort(); }
  function likes(pid) { var m = latest("like", function (o) { return o.u + "|" + o.d.pid; }); return Object.keys(m).map(function (k) { return m[k]; }).filter(function (o) { return o.d.pid === pid && o.d.on; }); }
  function comments(pid) { return ops("comment").filter(function (o) { return o.d.pid === pid; }); }
  function follows() { var m = latest("follow", function (o) { return o.u + "|" + o.d.to; }); return Object.keys(m).map(function (k) { return m[k]; }).filter(function (o) { return o.d.on; }); }
  function isFollowing(a, b) { return follows().some(function (o) { return o.u === a && o.d.to === b; }); }
  function alerts() {
    var me = S.me; if (!me) return [];
    return S.ops.filter(function (o) {
      if (o.u === me) return false;
      if (o.t === "follow") return o.d.to === me && o.d.on;
      if (o.t === "like" || o.t === "comment") { var p = ids[o.d.pid]; return !!p && p.u === me && (o.t === "comment" || o.d.on); }
      return (o.t === "order" || o.t === "ostat") && o.d.to === me;
    }).sort(function (a, b) { return b.ts - a.ts; });
  }
  function score(v, level) {
    if (!S.me || !(v > 0)) return;
    if (ops("score").some(function (o) { return o.u === S.me && o.d.value >= v; })) return;
    write("score", { value: Math.floor(v), level: level || 1 });
  }
  function leaderboard() {
    var m = {}; ops("score").forEach(function (o) { if (!m[o.u] || o.d.value > m[o.u].d.value) m[o.u] = o; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.d.value - a.d.value; }).slice(0, 20);
  }

  /* ── Media (IndexedDB) ── */
  var mem = {}, urls = {};
  function idb() {
    return new Promise(function (res, rej) {
      try {
        var r = indexedDB.open("afm-" + NS, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore("m"); };
        r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
      } catch (e) { rej(e); }
    });
  }
  function tx(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction("m", mode), q = fn(t.objectStore("m"));
        t.oncomplete = function () { db.close(); res(q.result); }; t.onerror = t.onabort = function () { db.close(); rej(t.error); };
      });
    });
  }
  function putMedia(blob) {
    if (blob.size > 25 * 1048576) return fail(L("الملف أكبر من 25MB", "File exceeds 25MB"));
    var id = rid();
    return tx("readwrite", function (s) { return s.put(blob, id); }).then(function () { return id; }, function () { mem[id] = blob; toast(L("حُفظ مؤقتًا فقط (التخزين غير متاح)", "Saved for this session only")); return id; });
  }
  function getBlob(id) { if (mem[id]) return Promise.resolve(mem[id]); return tx("readonly", function (s) { return s.get(id); }).catch(function () { return null; }); }
  function mediaURL(id) {
    if (urls[id]) return Promise.resolve(urls[id]);
    return getBlob(id).then(function (b) {
      if (b) { urls[id] = URL.createObjectURL(b); return urls[id]; }
      return S.server ? S.server + "/api/media/" + id : "";
    });
  }

  /* ── Remote API + Sync ── */
  function api(method, path, body, token, type) {
    var c = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (c) c.abort(); }, type ? 120000 : 20000);
    var h = {}; if (token) h.Authorization = "Bearer " + token;
    if (body != null) h["Content-Type"] = type || "application/json";
    return fetch(S.server + path, { method: method, headers: h, body: body == null ? undefined : (type ? body : JSON.stringify(body)), signal: c ? c.signal : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error(j.error || ("HTTP " + r.status)); e.code = r.status; throw e; }
          return j;
        });
      }, function () { throw new Error(L("تعذّر الوصول إلى الخادم", "Server unreachable")); })
      .finally(function () { clearTimeout(to); });
  }
  function connect(url, pass) {
    url = String(url).trim().replace(/\/+$/, "");
    if (!/^https?:\/\/[^\s]+$/.test(url)) return fail(L("رابط الخادم يبدأ بـ https://", "Server URL starts with https://"));
    var u = S.me; if (!u) return fail(L("سجّل الدخول أولًا", "Sign in first"));
    var x = S.users[u], prev = S.server;
    return hash(x.salt + pass).then(function (h) {
      if (h !== x.hash) throw new Error(L("كلمة المرور خاطئة", "Wrong password"));
      S.server = url;
      return api("GET", "/api/health").then(function () {
        return api("POST", "/api/auth/login", { u: u, p: pass }).catch(function (e) {
          if (e.code !== 404) throw e;
          return api("POST", "/api/auth/register", { u: u, p: pass });
        });
      });
    }).then(function (j) {
      if (prev !== url) { S.tokens = {}; S.seq = {}; S.ops.forEach(function (o) { delete o.sent; }); }
      S.tokens[u] = j.token; save(); return sync();
    }).catch(function (e) { if (!S.tokens[u] || S.server !== url) S.server = prev; save(); throw e; });
  }
  function disconnect() { S.server = ""; S.tokens = {}; S.seq = {}; S.ops.forEach(function (o) { delete o.sent; }); status = ""; save(); emit(); }
  function pending() { return S.ops.filter(function (o) { return o.u === S.me && !o.sent; }); }
  function sync() {
    if (syncing) return syncing;
    var u = S.me, token = S.tokens[u], base = S.server;
    if (!base || !token) return Promise.resolve(false);
    if (navigator.onLine === false) { status = L("بدون إنترنت — ستتم المزامنة لاحقًا", "Offline — will sync later"); emit(); return Promise.resolve(false); }
    var changed = false;
    function stale() { return S.server !== base || S.tokens[u] !== token; }
    function push() {
      var batch = pending().slice(0, 50); if (!batch.length || stale() || S.me !== u) return Promise.resolve();
      var chain = Promise.resolve();
      batch.forEach(function (o) {
        if (o.d && o.d.media) chain = chain.then(function () { return getBlob(o.d.media).then(function (b) { if (b) return api("PUT", "/api/media/" + o.d.media, b, token, b.type || "application/octet-stream"); }); });
      });
      return chain.then(function () { return api("POST", "/api/sync", { ops: batch.map(function (o) { return { id: o.id, t: o.t, ts: o.ts, d: o.d }; }) }, token); })
        .then(function (j) {
          var done = (j.accepted || []).concat(j.rejected || []);
          done.forEach(function (id) { if (ids[id]) ids[id].sent = 1; }); changed = true; save();
          if (done.length) return push();
        });
    }
    function pull() {
      if (stale()) return Promise.resolve();
      return api("GET", "/api/sync?since=" + (S.seq[u] || 0), null, token).then(function (j) {
        if (stale()) return;
        (j.ops || []).forEach(function (o) {
          if (ids[o.id]) { ids[o.id].sent = 1; return; }
          o.sent = 1; S.ops.push(o); ids[o.id] = o; changed = true;
        });
        S.seq[u] = j.seq || 0; save(); if (j.more) return pull();
      });
    }
    syncing = push().then(pull).then(function () { S.last = Date.now(); status = L("تمت المزامنة", "Synced"); save(); return true; })
      .catch(function (e) {
        if (e.code === 401) { delete S.tokens[u]; save(); status = L("انتهت جلسة الخادم، أعد الاتصال", "Server session expired"); }
        else status = e.message;
        return false;
      })
      .then(function (ok) { syncing = null; if (changed) emit(); return ok; });
    return syncing;
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(sync, 1500); }
  window.addEventListener("online", schedule);
  setInterval(function () { if (!document.hidden) sync(); }, 30000);
  setTimeout(sync, 800);

  /* ── Backup of app data (private) ── */
  function appKeys() {
    var out = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf("afc:") !== 0 && (location.protocol === "file:" || k.indexOf(NS) >= 0)) out.push(k); }
    return out;
  }
  function backup() {
    try {
      var data = {}; appKeys().forEach(function (k) { data[k] = localStorage.getItem(k); });
      S.ops = S.ops.filter(function (o) { if (o.t === "kv" && o.u === S.me) { delete ids[o.id]; return false; } return true; });
      return !!write("kv", { data: data });
    } catch (e) { return false; }
  }
  function restore() {
    var l = ops("kv").filter(function (o) { return o.u === S.me; }).pop(); if (!l) return false;
    try { Object.keys(l.d.data).forEach(function (k) { if (k.indexOf("afc:") !== 0) localStorage.setItem(k, l.d.data[k]); }); } catch (e) { return false; }
    return true;
  }

  /* ── UI helpers + account panel ── */
  function h(tag, a, kids) {
    var e = document.createElement(tag);
    for (var k in (a || {})) {
      var v = a[k]; if (v === false || v == null) continue;
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  var toastEl = null, toastT = null;
  function toast(m) {
    if (!document.body) return;
    if (!toastEl) { toastEl = h("div", { class: "afc-toast" }); document.body.appendChild(toastEl); }
    toastEl.textContent = m; toastEl.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(function () { toastEl.style.display = "none"; }, 2600);
  }
  var css = ".afc-toast{position:fixed;left:16px;right:16px;bottom:84px;z-index:99;background:#1e2559;color:#fff;padding:12px;border-radius:12px;text-align:center}" +
    ".afc-ov{position:fixed;inset:0;z-index:50;background:rgba(3,5,20,.8);display:flex;align-items:center;justify-content:center;padding:16px}" +
    ".afc-box{background:#141838;color:#eee;border-radius:20px;padding:18px;width:100%;max-width:420px;max-height:90%;overflow:auto;display:flex;flex-direction:column;gap:8px}" +
    ".afc-box input{user-select:text;-webkit-user-select:text;width:100%;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #39407a;background:#090e2b;color:#fff;font:inherit}" +
    ".afc-box button{padding:12px;border:0;border-radius:10px;background:#6d4aff;color:#fff;font:inherit;font-weight:700}.afc-box button.alt{background:#2a3063}" +
    ".afc-box h3,.afc-box h4,.afc-box p{margin:2px 0}.afc-fab{position:fixed;bottom:16px;left:16px;z-index:40;width:48px;height:48px;border-radius:50%;border:0;background:#6d4aff;color:#fff;font-size:22px}";
  document.head.appendChild(h("style", { text: css }));

  function account(box, redraw) {
    function run(p) { p.then(redraw, function (e) { toast(e.message); }); }
    if (!S.me) {
      var u = h("input", { placeholder: L("اسم المستخدم", "Username"), autocapitalize: "off", maxlength: "20" }), p = h("input", { type: "password", placeholder: L("كلمة المرور", "Password") });
      [u, p, h("button", { text: L("تسجيل الدخول", "Sign in"), onclick: function () { run(login(u.value, p.value)); } }),
        h("button", { class: "alt", text: L("إنشاء حساب", "Create account"), onclick: function () { run(register(u.value, p.value)); } })].forEach(function (x) { box.appendChild(x); });
      return;
    }
    box.appendChild(h("p", { text: "@" + S.me }));
    box.appendChild(h("button", { class: "alt", text: L("تسجيل الخروج", "Sign out"), onclick: function () { logout(); redraw(); } }));
    box.appendChild(h("h4", { text: L("الخادم السحابي (اختياري)", "Cloud server (optional)") }));
    if (S.server && S.tokens[S.me]) {
      box.appendChild(h("p", { text: S.server }));
      box.appendChild(h("p", { text: (status || "") + " · " + L("بانتظار الرفع: ", "Pending: ") + pending().length }));
      box.appendChild(h("button", { text: L("مزامنة الآن", "Sync now"), onclick: function () { sync().then(redraw); } }));
      box.appendChild(h("button", { class: "alt", text: L("قطع الاتصال", "Disconnect"), onclick: function () { disconnect(); redraw(); } }));
    } else {
      var url = h("input", { placeholder: "https://your-server.example", dir: "ltr" }); url.value = S.server;
      var pw = h("input", { type: "password", placeholder: L("كلمة مرور حسابك", "Your account password") });
      box.appendChild(url); box.appendChild(pw);
      var b = h("button", { text: L("اتصال ومزامنة", "Connect & sync"), onclick: function () { b.disabled = true; connect(url.value, pw.value).then(redraw, function (e) { b.disabled = false; toast(e.message); }); } });
      box.appendChild(b);
      box.appendChild(h("p", { text: L("البيانات محفوظة على جهازك. كود الخادم موجود في مجلد server بالمستودع.", "Data is stored on this device. Server code is in the repo's server folder.") }));
    }
  }
  var panelEl = null;
  function panel(opt) {
    opt = opt || {};
    if (panelEl) panelEl.remove();
    var box = h("div", { class: "afc-box" }), ov = panelEl = h("div", { class: "afc-ov" }, [box]);
    ov.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    function draw() {
      box.textContent = "";
      box.appendChild(h("h3", { text: opt.scores ? L("الحساب والمتصدرون", "Account & leaderboard") : L("الحساب والمزامنة", "Account & sync") }));
      account(box, draw);
      if (opt.scores) {
        var l = leaderboard();
        box.appendChild(h("h4", { text: L("لوحة الصدارة", "Leaderboard") }));
        if (!l.length) box.appendChild(h("p", { text: L("لا توجد نتائج بعد", "No scores yet") }));
        l.forEach(function (o, i) { box.appendChild(h("p", { text: (i + 1) + ". @" + o.u + " — " + o.d.value })); });
      } else if (S.me) {
        box.appendChild(h("button", { text: L("حفظ نسخة من بيانات التطبيق", "Back up app data"), onclick: function () { if (backup()) toast(L("تم الحفظ", "Saved")); draw(); } }));
        box.appendChild(h("button", { class: "alt", text: L("استعادة آخر نسخة", "Restore last backup"), onclick: function () { if (restore()) location.reload(); else toast(L("لا توجد نسخة", "No backup")); } }));
      }
      box.appendChild(h("button", { class: "alt", text: L("إغلاق", "Close"), onclick: function () { ov.remove(); panelEl = null; } }));
    }
    draw(); document.body.appendChild(ov);
  }
  var tag = document.currentScript;
  if (tag && tag.getAttribute("data-fab")) document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(h("button", { class: "afc-fab", text: "☁", "aria-label": "cloud", onclick: function () { panel(); } })); });

  window.Cloud = {
    L: L, h: h, toast: toast, me: function () { return S.me; }, register: register, login: login, logout: logout,
    write: write, ops: ops, items: items, get: function (id) { return ids[id]; }, profile: profile, people: people, likes: likes, comments: comments,
    isFollowing: isFollowing, follows: follows, alerts: alerts, score: score, leaderboard: leaderboard, putMedia: putMedia, mediaURL: mediaURL,
    connect: connect, disconnect: disconnect, sync: sync, backup: backup, restore: restore, account: account, panel: panel,
    on: function (f) { subs.push(f); }
  };
})();
