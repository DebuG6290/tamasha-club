import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { handleMoonEdge } from '../server/moon-edge.mjs';

class TestBlobStore {
  entries = new Map();
  async getWithMetadata(key, options) {
    assert.equal(options.consistency, 'strong');
    return structuredClone(this.entries.get(key)) || null;
  }
  async setJSON(key, data, { onlyIfNew, onlyIfMatch }) {
    const existing = this.entries.get(key);
    if ((onlyIfNew && existing) || (onlyIfMatch && existing?.etag !== onlyIfMatch)) return { modified: false };
    const etag = randomBytes(8).toString('hex');
    this.entries.set(key, { data: structuredClone(data), etag });
    return { modified: true, etag };
  }
}

function counterAPI() {
  const store = new TestBlobStore();
  const keys = Array.from({ length: 3 }, () => randomBytes(32).toString('hex'));
  async function call(path, seat, data, extraHeaders = {}) {
    const request = new Request('https://club.example/api/moon/rooms' + path, {
      method: data === undefined ? 'GET' : 'POST',
      headers: { authorization: 'Bearer ' + keys[seat], 'content-type': 'application/json', ...extraHeaders },
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    const r = await handleMoonEdge(request, () => store);
    return { status: r.status, body: await r.json() };
  }
  return { store, call };
}

test('Netlify seats share eight sales, keep orders private, replay duplicate actions and rematch', async () => {
  const { call } = counterAPI();
  const create = await Promise.all([call('',0,{}),call('',0,{})]);
  assert.equal(create[0].status,201); assert.equal(create[0].body.code,create[1].body.code);
  const path = '/' + create[0].body.code;
  const joined = await call(path+'/join',1,{name:'Mira'});
  assert.equal(joined.body.transport, 'poll'); assert.ok(!('orders' in joined.body.game));
  const open = joined.body.game.opener;
  let version = joined.body.version;
  const command = (seat, move, id=randomBytes(16).toString('hex'), v=version) => call(path+'/action',seat,{version:v,move,id});
  for (let t=0;t<8;t++) {
    const p=(open+t)%2, counter=(await call(path+'/state',p)).body;
    assert.equal(counter.game.seat,p); assert.ok(!('deck' in counter.game));
    const offer=await command(p,{type:'offer',item:counter.game.shelf[0],price:t%6});
    assert.equal(offer.status,200); version=offer.body.version;
    const buyer=1-p, id=randomBytes(16).toString('hex'), move={type:'choose',buy:t%3===0};
    const [one,two]=await Promise.all([command(buyer,move,id),command(buyer,move,id)]);
    assert.equal(one.status,200);assert.equal(two.status,200);assert.equal(one.body.version,two.body.version);
    assert.equal(one.body.game.receipts.length,t+1);version=one.body.version;
  }
  const end=(await call(path+'/state',0)).body;
  assert.equal(end.game.orders.length,2);assert.equal(end.game.tabs[0]+end.game.tabs[1],0);
  const one=await command(0,{type:'rematch'});version=one.body.version;
  const two=await command(1,{type:'rematch'});assert.equal(two.body.status,'playing');assert.equal(two.body.game.opener,1-open);
});

test('only one competing guest gets a seat and expired or foreign requests cannot read it', async () => {
  const { store, call }=counterAPI();
  assert.equal((await call('',0,{}, { origin:'https://other.example' })).status,403);
  const { body }=await call('',0,{});
  const path='/'+body.code;
  const joins=await Promise.all([call(path+'/join',1,{}),call(path+'/join',2,{})]);
  assert.deepEqual(joins.map(r=>r.status).sort(),[200,409]);
  const outsider=joins[0].status===200?2:1;
  assert.equal((await call(path+'/state',outsider)).status,403);
  const state=store.entries.get(body.code);state.data.expires=Date.now()-1;
  assert.equal((await call(path+'/state',0)).status,404);
});
