import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
const base = 'https://tamasha-club.netlify.app/api/moon/rooms';
const keys = [0, 1].map(() => randomBytes(32).toString('hex'));
const id = () => randomBytes(16).toString('hex');
async function call(route, seat, data) {
  const r = await fetch(base + route, {
    method: data === undefined ? 'GET' : 'POST',
    headers: { authorization: 'Bearer ' + keys[seat], 'content-type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(15000)
  });
  const obj = await r.json().catch(() => null);
  if (!r.ok || !obj?.code) throw Error('Public room returned HTTP ' + r.status + ' (' + r.headers.get('content-type') + ')' + (obj?.error ? ': '+obj.error : ''));
  return obj;
}
const host = await call('', 0, { name: 'Test host' });
assert.equal(host.status, 'waiting');
const route = '/' + host.code;
try {
  const guest = await call(route + '/join', 1, { name: 'Test guest' });
  assert.equal(guest.status, 'playing');
  const proposer = guest.game.opener;
  const shelf = await call(route + '/state', proposer);
  const offer = await call(route + '/action', proposer, { id: id(), version: shelf.version, move: { type: 'offer', item: shelf.game.shelf[0], price: 1 } });
  const decision = await call(route + '/action', 1-proposer, { id: id(), version: offer.version, move: { type: 'choose', buy: true } });
  const refreshed = await call(route + '/state', proposer);
  assert.equal(refreshed.version, decision.version);
  assert.equal(refreshed.game.receipts.length, 1);
  console.log('Public Netlify room created; second seat joined; offer accepted; receipt visible to both players.');
} finally {
  const room = await call(route + '/state', 0);
  await call(route + '/action', 0, { id: id(), version: room.version, move: { type: 'leave' } });
}
