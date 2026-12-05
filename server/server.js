'use strict';
// Zero-dependency backend (Node 18+): auth, sync API, media storage. Run: node server.js
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const MEDIA = path.join(DIR, 'media'), FILE = path.join(DIR, 'db.json');
fs.mkdirSync(MEDIA, { recursive: true });
let db = { users: {}, tokens: {}, ops: [], media: {}, seq: 0 };
if (fs.existsSync(FILE)) db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const ids = new Map(db.ops.map(o => [o.id, o]));
const save = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const scrypt = (p, salt) => crypto.scryptSync(p, salt, 32).toString('hex');
const TYPES = ['profile', 'post', 'del', 'like', 'comment', 'follow', 'score', 'kv', 'product', 'order', 'ostat'];
const MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime', 'video/3gpp'];
const hits = new Map();
setInterval(() => hits.clear(), 60000).unref();

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function body(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { reject(Object.assign(new Error('too large'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
const json = async (req, limit = 1048576) => {
  try { return JSON.parse((await body(req, limit)).toString() || '{}') || {}; }
  catch (e) { throw Object.assign(new Error(e.code === 413 ? 'too large' : 'bad json'), { code: e.code === 413 ? 413 : 400 }); }
};
function auth(req) {
  const t = (req.headers.authorization || '').replace(/^Bearer /, '');
  return t ? db.tokens[sha(t)] : undefined;
}
function issue(u) { const t = crypto.randomBytes(24).toString('hex'); db.tokens[sha(t)] = u; save(); return t; }
function valid(o, u) {
  if (!o || typeof o.id !== 'string' || !/^[a-z0-9]{8,40}$/.test(o.id) || !TYPES.includes(o.t)) return false;
  if (!o.d || typeof o.d !== 'object' || Array.isArray(o.d) || !Number.isFinite(o.ts)) return false;
  if (JSON.stringify(o.d).length > (o.t === 'kv' ? 800000 : 20000)) return false;
  if (o.t === 'del') { const x = ids.get(o.d.ref); return !!x && x.u === u; }
  if (o.t === 'score') return Number.isFinite(o.d.value) && o.d.value >= 0;
  return true;
}
const visible = (o, u) => o.t === 'kv' ? o.u === u : (o.t === 'order' || o.t === 'ostat') ? (o.u === u || o.d.to === u) : true;

async function handle(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Range');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, 'http://x'), p = url.pathname;
  if (p === '/api/health') return send(res, 200, { ok: true });
  if (req.method === 'POST' && (p === '/api/auth/register' || p === '/api/auth/login')) {
    const ip = req.socket.remoteAddress;
    hits.set(ip, (hits.get(ip) || 0) + 1);
    if (hits.get(ip) > 30) return send(res, 429, { error: 'too many attempts' });
    const b = await json(req), u = String(b.u || ''), pw = String(b.p || '');
    if (!/^[a-z0-9_.]{3,20}$/.test(u) || pw.length < 6 || pw.length > 200) return send(res, 400, { error: 'invalid username or password' });
    const x = Object.prototype.hasOwnProperty.call(db.users, u) ? db.users[u] : null;
    if (p.endsWith('register')) {
      if (x) return send(res, 409, { error: 'username taken' });
      const salt = crypto.randomBytes(16).toString('hex');
      db.users[u] = { salt, hash: scrypt(pw, salt) };
      return send(res, 200, { token: issue(u) });
    }
    if (!x) return send(res, 404, { error: 'unknown user' });
    if (!crypto.timingSafeEqual(Buffer.from(x.hash), Buffer.from(scrypt(pw, x.salt)))) return send(res, 401, { error: 'wrong password or username taken' });
    return send(res, 200, { token: issue(u) });
  }
  const m = p.match(/^\/api\/media\/([a-z0-9]{8,40})$/);
  if (m && req.method === 'GET') {
    const meta = db.media[m[1]], f = path.join(MEDIA, m[1]);
    if (!meta || !fs.existsSync(f)) return send(res, 404, { error: 'not found' });
    const size = fs.statSync(f).size, r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let start = 0, end = size - 1, code = 200;
    if (r && (r[1] || r[2])) {
      if (r[1]) { start = +r[1]; if (r[2]) end = Math.min(+r[2], end); } else start = Math.max(0, size - +r[2]);
      if (start > end) { res.writeHead(416, { 'Content-Range': 'bytes */' + size }); return res.end(); }
      code = 206; res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
    }
    res.writeHead(code, { 'Content-Type': meta.type, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes' });
    return fs.createReadStream(f, { start, end }).pipe(res);
  }
  const u = auth(req);
  if (!u) return send(res, 401, { error: 'unauthorized' });
  if (m && req.method === 'PUT') {
    const type = String(req.headers['content-type'] || '').split(';')[0];
    if (!MIME.includes(type)) return send(res, 415, { error: 'unsupported media type' });
    if (db.media[m[1]] && db.media[m[1]].u !== u) return send(res, 403, { error: 'forbidden' });
    fs.writeFileSync(path.join(MEDIA, m[1]), await body(req, 26 * 1048576));
    db.media[m[1]] = { u, type }; save();
    return send(res, 200, { ok: true });
  }
  if (p === '/api/sync' && req.method === 'POST') {
    const b = await json(req, 2 * 1048576), accepted = [], rejected = [];
    for (const o of (Array.isArray(b.ops) ? b.ops.slice(0, 100) : [])) {
      const old = o && ids.get(o.id);
      if (old) { (old.u === u ? accepted : rejected).push(o.id); continue; }
      if (!valid(o, u)) { if (o && o.id) rejected.push(o.id); continue; }
      if (o.t === 'kv') db.ops = db.ops.filter(x => !(x.t === 'kv' && x.u === u && ids.delete(x.id)));
      const n = { id: o.id, t: o.t, u, ts: o.ts, d: o.d, seq: ++db.seq };
      db.ops.push(n); ids.set(n.id, n); accepted.push(n.id);
    }
    save();
    return send(res, 200, { accepted, rejected });
  }
  if (p === '/api/sync' && req.method === 'GET') {
    const since = Number(url.searchParams.get('since')) || 0;
    const list = db.ops.filter(o => o.seq > since && visible(o, u)), page = list.slice(0, 200), more = list.length > page.length;
    return send(res, 200, { ops: page.map(({ seq, ...o }) => o), seq: more ? page[page.length - 1].seq : db.seq, more });
  }
  send(res, 404, { error: 'not found' });
}
const server = http.createServer((req, res) => handle(req, res).catch(e => {
  console.error(e.message);
  if (!res.headersSent) send(res, e.code >= 400 && e.code < 500 ? e.code : 500, { error: e.code ? e.message : 'server error' });
}));
if (require.main === module) { const port = process.env.PORT || 8787; server.listen(port, () => console.log('API on :' + port)); }
module.exports = server;
