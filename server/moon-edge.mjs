import { applyCommand, credential, expiresAt, fail, newRoom, occupy, roomRoute, seatFor, visible } from './moon-model.mjs';

const unavailable = () => fail(404, 'This counter has closed. Open a new counter from the game entrance.');
const encoder = new TextEncoder();
async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}
function json(status, value) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
async function inputFor(request) {
  if (!request.body) return {};
  const reader = request.body.getReader(), decoder = new TextDecoder();
  let value = '', size = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 4096) { await reader.cancel(); throw fail(413, 'This request is too large.'); }
      value += decoder.decode(part.value, { stream: true });
    }
    value += decoder.decode();
    const obj = JSON.parse(value || '{}');
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) return obj;
  } catch (e) { if (e.status) throw e; }
  finally { reader.releaseLock(); }
  throw fail(400, 'Please send a valid game action.');
}
async function readRecord(store, code) {
  const entry = await store.getWithMetadata(code, { type: 'json', consistency: 'strong' });
  if (!entry?.data || entry.data.expires <= Date.now()) throw unavailable();
  return entry;
}
function seatView(room, seat) {
  return { ...visible(room, seat), transport: 'poll' };
}
async function create(store, token, key, name) {
  // Separate digests keep invitations reproducible on retries and separate from seat credentials.
  const code = (await digest('moon:invite:' + token)).slice(0, 16);
  const room = newRoom(code, key, name);
  const result = await store.setJSON(code, { room, expires: expiresAt(room.status) }, { onlyIfNew: true });
  if (result.modified) return seatView(room, 0);
  const { data } = await readRecord(store, code);
  if (seatFor(data.room, key) !== 0) throw fail(409, 'Open another invitation to get a new counter.');
  return seatView(data.room, 0);
}
async function useRoom(store, code, route, key, input) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, etag } = await readRecord(store, code);
    const room = data.room;
    let seat = seatFor(room, key);
    if (route === 'join') {
      if (seat >= 0) return seatView(room, seat);
      occupy(room, key, input.name);
      seat = 1;
    } else {
      if (seat < 0) throw fail(403, 'This seat belongs to another clerk.');
      if (route === 'state' || !applyCommand(room, seat, input)) return seatView(room, seat);
    }
    room.version++;
    const result = await store.setJSON(code, { room, expires: expiresAt(room.status) }, { onlyIfMatch: etag });
    if (result.modified) return seatView(room, seat);
    // A competing request won. Re-read to replay its receipt or reject an obsolete command.
  }
  throw fail(409, 'The counter has moved on. Please try the latest offer.');
}

export async function handleMoonEdge(request, storeFactory) {
  try {
    const url = new URL(request.url), origin = request.headers.get('origin');
    if (origin && origin !== url.origin) throw fail(403, 'Use the invitation from this site.');
    const token = credential(request.headers.get('authorization')?.replace(/^Bearer /, ''));
    const key = await digest(token);
    if (url.pathname === '/api/moon/rooms' && request.method === 'POST') {
      const input = await inputFor(request);
      return json(201, await create(storeFactory(), token, key, input.name));
    }
    const match = roomRoute.exec(url.pathname);
    if (!match) throw fail(404, 'Unknown counter.');
    const [, code, route] = match;
    if (request.method !== (route === 'state' ? 'GET' : 'POST')) throw fail(405, 'Method not allowed.');
    const input = route === 'state' ? null : await inputFor(request);
    return json(200, await useRoom(storeFactory(), code, route, key, input));
  } catch (e) {
    return json(e.status || 503, { error: e.status ? e.message : 'The room service is temporarily unavailable. Try again.' });
  }
}
