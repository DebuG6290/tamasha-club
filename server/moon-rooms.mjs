import { createHash, randomBytes, randomInt } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { newShift, playMove, viewShift } from '../shared/moon.mjs';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const hash = text => createHash('sha256').update(text).digest('hex');
const fail = (status, message) => Object.assign(new Error(message), { status });
const listeners = new Map();
export const roomCodePattern = '[0-9a-f]{16}';
const roomRoute = new RegExp('^/api/moon/rooms/(' + roomCodePattern + ')/(join|state|action)$');
let db;
function database() {
  if (db) return db;
  const file = process.env.MOON_DB_PATH || resolve('data/moon.sqlite');
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS moon_rooms (code TEXT PRIMARY KEY, creator TEXT UNIQUE NOT NULL, version INTEGER NOT NULL, expires INTEGER NOT NULL, payload TEXT NOT NULL); CREATE INDEX IF NOT EXISTS moon_expiry ON moon_rooms(expires)');
  return db;
}

function newGame(opener) {
  return newShift({ random: () => randomInt(0x1000000) / 0x1000000, opener });
}
function getRoom(code) {
  const row = database().prepare('SELECT expires,payload FROM moon_rooms WHERE code=?').get(code);
  if (!row || row.expires <= Date.now()) throw fail(404, 'This counter has closed. Open a new counter from the game entrance.');
  return JSON.parse(row.payload);
}
function seatFor(room, token) {
  if (!token || !/^[0-9a-f]{48,96}$/.test(token)) throw fail(403, 'Join this counter to take a seat.');
  const hashed = hash(token);
  return room.seats.findIndex(seat => seat?.key === hashed);
}
function credential(value) {
  if (typeof value !== 'string' || !/^[0-9a-f]{48,96}$/.test(value)) throw fail(403, 'A private seat key is required.');
  return value;
}
function nameFor(value, fallback) {
  const clean = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 22) : '';
  return clean || fallback;
}
function visible(room, seat) {
  return {
    code: room.code, version: room.version, status: room.status, seat,
    names: room.seats.map(s => s?.name || null), rematch: [...room.rematch],
    game: room.game && room.status !== 'abandoned' ? viewShift(room.game, seat) : null
  };
}
function save(room, previous) {
  room.version++;
  const expires = Date.now() + (room.status === 'playing' ? 20 * MINUTE : DAY);
  const change = database().prepare('UPDATE moon_rooms SET version=?,expires=?,payload=? WHERE code=? AND version=?')
    .run(room.version, expires, JSON.stringify(room), room.code, previous);
  if (change.changes !== 1) throw fail(409, 'The counter has moved on. Refresh the current offer.');
  for (const notify of listeners.get(room.code) || []) notify(room);
}
export function subscribeMoon(code, token, send) {
  const room = getRoom(code);
  const seat = seatFor(room, token);
  if (seat < 0) throw fail(403, 'This seat belongs to another clerk.');
  const group = listeners.get(code) || new Set();
  listeners.set(code, group);
  const notify = next => send(visible(next, seat));
  group.add(notify);
  notify(room);
  return () => { group.delete(notify); if (!group.size) listeners.delete(code); };
}

function createRoom(key, name) {
  const creator = hash(credential(key));
  database().prepare('DELETE FROM moon_rooms WHERE expires<=?').run(Date.now());
  const previous = database().prepare('SELECT payload FROM moon_rooms WHERE creator=?').get(creator);
  if (previous) return visible(JSON.parse(previous.payload), 0);
  const room = {
    code: randomBytes(8).toString('hex'), version: 0, status: 'waiting',
    seats: [{ key: creator, name: nameFor(name, 'Mira') }, null],
    game: null, rematch: [false, false], processed: []
  };
  database().prepare('INSERT INTO moon_rooms(code,creator,version,expires,payload) VALUES(?,?,?,?,?)')
    .run(room.code, creator, 0, Date.now() + DAY, JSON.stringify(room));
  return visible(room, 0);
}
function joinRoom(room, token, name) {
  const oldSeat = seatFor(room, token);
  if (oldSeat >= 0) return visible(room, oldSeat);
  if (room.status !== 'waiting' || room.seats[1]) throw fail(409, 'Both seats are taken or this invitation has closed.');
  room.seats[1] = { key: hash(token), name: nameFor(name, 'Noor') };
  room.game = newGame();
  room.status = 'playing';
  save(room, room.version);
  return visible(room, 1);
}
function act(room, seat, input) {
  if (typeof input.id !== 'string' || !/^[a-f0-9-]{16,96}$/.test(input.id)) throw fail(400, 'This action needs a receipt ID.');
  if (room.processed.some(done => done.seat === seat && done.id === input.id)) return visible(room, seat);
  if (input.version !== room.version) throw fail(409, 'That offer has changed. See the latest counter.');
  const move = input.move || {};
  if (move.type === 'leave') {
    room.status = 'abandoned';
  } else if (move.type === 'rematch') {
    if (room.status !== 'closed') throw fail(409, 'Finish this shift before a rematch.');
    room.rematch[seat] = true;
    if (room.rematch.every(Boolean)) {
      room.game = newGame(1 - room.game.opener);
      room.rematch = [false, false];
      room.status = 'playing';
    }
  } else {
    if (room.status !== 'playing') throw fail(409, 'This counter is not taking offers.');
    playMove(room.game, seat, move);
    if (room.game.phase === 'closed') room.status = 'closed';
  }
  room.processed.push({ seat, id: input.id });
  if (room.processed.length > 96) room.processed.shift();
  save(room, room.version);
  return visible(room, seat);
}

async function readInput(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 4096) throw fail(413, 'This request is too large.');
    chunks.push(chunk);
  }
  try { const value = JSON.parse(Buffer.concat(chunks).toString() || '{}'); if (value && typeof value === 'object' && !Array.isArray(value)) return value; }
  catch { /* The client gets a consistent validation message. */ }
  throw fail(400, 'Please send a valid game action.');
}

export async function moonApiHandler(req, res, pathname) {
  const send = (status, obj) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(obj));
  };
  try {
    const token = credential(req.headers.authorization?.replace(/^Bearer /, ''));
    if (pathname === '/api/moon/rooms' && req.method === 'POST') {
      const input = await readInput(req);
      send(201, createRoom(token, input.name));
      return;
    }
    const match = roomRoute.exec(pathname);
    if (!match) throw fail(404, 'Unknown counter.');
    const [, code, route] = match;
    if (req.method !== (route === 'state' ? 'GET' : 'POST')) throw fail(405, 'Method not allowed.');
    const input = req.method === 'POST' ? await readInput(req) : null;
    const room = getRoom(code);
    if (route === 'join') { send(200, joinRoom(room, token, input.name)); return; }
    const seat = seatFor(room, token);
    if (seat < 0) throw fail(403, 'This seat belongs to another clerk.');
    send(200, route === 'state' ? visible(room, seat) : act(room, seat, input));
  } catch (error) {
    if (error.code?.startsWith('ERR_SQLITE')) { send(503, { error: 'The counter is temporarily unavailable. Try again.' }); return; }
    send(error.status || 400, { error: error.message || 'The counter could not accept that action.' });
  }
}
