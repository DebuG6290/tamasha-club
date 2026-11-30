import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { breakdown, closingMoment, newShift, OBJECTS, ORDERS, playMove, practiceMove, viewShift } from '../shared/moon.mjs';
import { createGameServer } from '../server/index.mjs';

test('eight objects, four quotes each, independent orders and a private seat view', () => {
  for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) {
    const game = newShift({ opener: (a + b) % 2 });
    game.orders = [a, b];
    for (let turn = 0; turn < 8; turn++) {
      assert.equal(game.shelf.length, turn === 0 || turn === 7 ? 1 : 2);
      assert.equal(game.pricer, (game.opener + turn) % 2);
      const p = game.pricer, before = viewShift(game, p);
      assert.equal(before.order, game.orders[p]);
      assert.ok(!('orders' in before) && !('deck' in before));
      before.shelf.length = 0;
      assert.ok(game.shelf.length);
      const action = practiceMove(viewShift(game, p));
      playMove(game, p, action);
      assert.throws(() => playMove(game, p, { type: 'choose', buy: true }));
      playMove(game, 1 - p, practiceMove(viewShift(game, 1 - p)));
      assert.equal(game.tabs[0] + game.tabs[1], 0);
    }
    const end = viewShift(game, 0);
    assert.deepEqual(end.orders, [a, b]);
    assert.equal(end.phase, 'closed');
    assert.deepEqual([...game.cabinets.flat()].sort(), Object.keys(OBJECTS).sort());
    assert.ok(closingMoment(end).receipt);
  }
});

test('free objects transfer, negative tabs are legal and invalid prices and buyers fail', () => {
  const g = newShift({ opener: 0 });
  for (const price of [-1, 6, 1.5, '2']) assert.throws(() => playMove(g, 0, { type: 'offer', item: g.shelf[0], price }));
  assert.throws(() => playMove(g, 1, { type: 'offer', item: g.shelf[0], price: 1 }));
  playMove(g, 0, { type: 'offer', item: g.shelf[0], price: 0 });
  assert.throws(() => playMove(g, 1, { type: 'choose', buy: 'no' }));
  playMove(g, 1, { type: 'choose', buy: true });
  assert.deepEqual(g.tabs, [0, 0]);
  playMove(g, 1, { type: 'offer', item: g.shelf[0], price: 5 });
  playMove(g, 0, { type: 'choose', buy: false });
  assert.deepEqual(g.tabs, [5, -5]);
});

test('the documented Moon purchase wins 17–16 and returning it draws 16–16', () => {
  const base = newShift({ opener: 0 });
  Object.assign(base, { pricer: 0, shelf: ['moon'], deck: [], orders: [3,0],
    cabinets: [['drizzle','fern','minute'], ['echo','applause','cactus','tuesday']], tabs: [3,-3],
    receipts: Array.from({ length: 7 }, (_, i) => ({ turn: i + 1 })) });
  assert.deepEqual(base.cabinets.map((c,i) => breakdown(c,base.tabs[i],base.orders[i]).total), [12,12]);
  for (const [buy, expected] of [[true,[16,17]],[false,[16,16]]]) {
    const g = structuredClone(base);
    playMove(g, 0, { type: 'offer', item: 'moon', price: 4 }); playMove(g, 1, { type: 'choose', buy });
    assert.deepEqual(viewShift(g, 1).scores.map(s => s.total), expected);
  }
});

test('private HTTP and WebSocket seats survive retries, reconnects and a complete rematch handshake', async t => {
  const root = await mkdtemp(join(tmpdir(), 'club-moon-test-'));
  process.env.MOON_DB_PATH = ':memory:';
  await writeFile(join(root, 'index.html'), '<h1>Fine, Keep the Moon</h1>');
  const server = createGameServer({ staticRoot: root });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const sockets = new Set();
  t.after(async () => {
    for (const s of sockets) s.terminate();
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
    await rm(root, { recursive: true, force: true });
  });
  const keys = Array.from({ length: 3 }, () => randomBytes(32).toString('hex'));
  async function api(path, seat, body) {
    const r = await fetch(base + '/api/moon/rooms' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: 'Bearer ' + keys[seat], 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: r.status, data: await r.json() };
  }
  const host = await api('', 0, { name: 'Dev' });
  assert.equal(host.status, 201);
  const prefix = '/' + host.data.code;
  assert.equal((await api('', 0, {})).data.code, host.data.code);
  for (const path of ['/moon','/moon/practice','/moon' + prefix]) assert.equal((await fetch(base + path)).status, 200);
  const guest = await api(prefix + '/join', 1, { name: 'Mira' });
  assert.equal(guest.data.game.seat, 1);
  assert.equal((await api(prefix + '/join', 1, {})).data.version, guest.data.version);
  assert.equal((await api(prefix + '/join', 2, {})).status, 409);
  assert.equal((await api(prefix + '/state', 2)).status, 403);
  async function openSocket(seat) {
    const ws = new WebSocket(base.replace('http:', 'ws:') + '/api/moon/rooms' + prefix + '/socket');
    sockets.add(ws); await once(ws, 'open');
    const first = once(ws, 'message'); ws.send(JSON.stringify({ token: keys[seat] }));
    return [ws, JSON.parse(String((await first)[0]))];
  }
  const [socket, socketState] = await openSocket(0);
  assert.equal(socketState.seat, 0);
  assert.ok(!('orders' in socketState.game) && !('deck' in socketState.game));
  let version = guest.data.version;
  const command = (seat, move, id = randomBytes(16).toString('hex'), v = version) => api(prefix + '/action', seat, { id, version: v, move });
  const opener = guest.data.game.opener;
  for (let i = 0; i < 8; i++) {
    const p = (opener + i) % 2;
    const g = (await api(prefix + '/state', p)).data.game;
    const offer = { type: 'offer', item: g.shelf[0], price: i % 6 };
    if (i === 0) assert.equal((await command(1-p, offer)).status, 400);
    const notice = i === 0 ? once(socket, 'message') : null;
    const id = randomBytes(16).toString('hex'), oldVersion = version;
    const o = await command(p, offer, id);
    assert.equal(o.status, 200); version = o.data.version;
    if (i === 0) {
      assert.equal(JSON.parse(String((await notice)[0])).game.phase, 'choose');
      assert.equal((await command(p, offer, id, oldVersion)).data.version, version);
      assert.equal((await command(p, offer, undefined, oldVersion)).status, 409);
      const [fresh, afterReload] = await openSocket(1-p);
      assert.deepEqual(afterReload.game.offer, { item: offer.item, price: offer.price });
      fresh.close();
    }
    const choice = { type: 'choose', buy: i % 2 === 0 };
    const sameId = randomBytes(16).toString('hex');
    const both = await Promise.all([command(1-p, choice, sameId), command(1-p, choice, sameId)]);
    assert.deepEqual(both.map(r => r.status), [200,200]);
    assert.equal(both[0].data.version, both[1].data.version);
    version = both[0].data.version;
  }
  const end = (await api(prefix + '/state', 0)).data;
  assert.equal(end.status, 'closed'); assert.equal(end.game.receipts.length, 8); assert.equal(end.game.orders.length, 2);
  const wait = await command(0, { type: 'rematch' }); version = wait.data.version;
  assert.equal(wait.data.status, 'closed');
  const fresh = await command(1, { type: 'rematch' }); version = fresh.data.version;
  assert.equal(fresh.data.game.opener, 1-opener); assert.equal(fresh.data.game.receipts.length, 0);
  assert.ok(!('orders' in fresh.data.game));
  assert.equal((await command(1, { type: 'leave' })).data.status, 'abandoned');
  assert.equal((await api(prefix + '/state', 0)).data.game, null);
});
