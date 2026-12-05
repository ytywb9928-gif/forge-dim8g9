'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'afs-'));
const server = require('./server');
server.listen(0, async () => {
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (p, o = {}) => { const r = await fetch(base + p, o); return [r.status, await r.json()]; };
  const post = (p, b, t) => call(p, { method: 'POST', headers: t ? { authorization: 'Bearer ' + t } : {}, body: JSON.stringify(b) });
  try {
    const [, a] = await post('/api/auth/register', { u: 'alice', p: 'secret1' });
    const [, b] = await post('/api/auth/register', { u: 'bob', p: 'secret2' });
    assert.strictEqual((await post('/api/sync', { ops: [] }))[0], 401);
    const [, s] = await post('/api/sync', { ops: [{ id: 'post000001', t: 'post', ts: 1, d: { text: 'hi' } }, { id: 'kv00000001', t: 'kv', ts: 2, d: { data: {} } }] }, a.token);
    assert.strictEqual(s.accepted.length, 2);
    const [, x] = await post('/api/sync', { ops: [{ id: 'del0000001', t: 'del', ts: 3, d: { ref: 'post000001' } }] }, b.token);
    assert.deepStrictEqual(x.rejected, ['del0000001']);
    const [, g] = await call('/api/sync?since=0', { headers: { authorization: 'Bearer ' + b.token } });
    assert.deepStrictEqual(g.ops.map(o => o.id), ['post000001']);
    assert.strictEqual((await call('/api/media/media00001', { method: 'PUT', headers: { authorization: 'Bearer ' + a.token, 'content-type': 'image/png' }, body: 'abcdef' }))[0], 200);
    const r = await fetch(base + '/api/media/media00001', { headers: { range: 'bytes=1-3' } });
    assert.strictEqual(r.status, 206); assert.strictEqual(await r.text(), 'bcd');
    console.log('server tests passed'); process.exit(0);
  } catch (e) { console.error(e); process.exit(1); }
});
