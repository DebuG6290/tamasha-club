import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { applyCommand, credential, expiresAt, fail, newRoom, occupy, roomRoute, seatFor, visible } from './moon-model.mjs';

const hash = text => createHash('sha256').update(text).digest('hex');
const listeners = new Map();
let db;
function database() {
  if (db) return db;
  const file = process.env.MOON_DB_PATH || resolve('data/moon.sqlite');
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS moon_rooms (code TEXT PRIMARY KEY, creator TEXT UNIQUE NOT NULL, version INTEGER NOT NULL, expires INTEGER NOT NULL, payload TEXT NOT NULL); CREATE INDEX IF NOT EXISTS moon_expiry ON moon_rooms(expires)');
  return db;
}

function getRoom(code) {
  const row = database().prepare('SELECT expires,payload FROM moon_rooms WHERE code=?').get(code);
  if (!row || row.expires <= Date.now()) throw fail(404, 'This counter has closed. Open a new counter from the game entrance.');
  return JSON.parse(row.payload);
}
function save(room, previous) {
  room.version++;
  const expires = expiresAt(room.status);
  const change = database().prepare('UPDATE moon_rooms SET version=?,expires=?,payload=? WHERE code=? AND version=?')
    .run(room.version, expires, JSON.stringify(room), room.code, previous);
  if (change.changes !== 1) throw fail(409, 'The counter has moved on. Refresh the current offer.');
  for (const notify of listeners.get(room.code) || []) notify(room);
}
export function subscribeMoon(code, token, send) {
  const room = getRoom(code);
  const seat = seatFor(room, hash(credential(token)));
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
  const room = newRoom(randomBytes(8).toString('hex'), creator, name);
  database().prepare('INSERT INTO moon_rooms(code,creator,version,expires,payload) VALUES(?,?,?,?,?)')
    .run(room.code, creator, 0, expiresAt(room.status), JSON.stringify(room));
  return visible(room, 0);
}
function joinRoom(room, token, name) {
  const oldSeat = seatFor(room, hash(credential(token)));
  if (oldSeat >= 0) return visible(room, oldSeat);
  occupy(room, hash(token), name);
  save(room, room.version);
  return visible(room, 1);
}
function act(room, seat, input) {
  if (applyCommand(room, seat, input)) save(room, room.version);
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
    const seat = seatFor(room, hash(credential(token)));
    if (seat < 0) throw fail(403, 'This seat belongs to another clerk.');
    send(200, route === 'state' ? visible(room, seat) : act(room, seat, input));
  } catch (error) {
    if (error.code?.startsWith('ERR_SQLITE')) { send(503, { error: 'The counter is temporarily unavailable. Try again.' }); return; }
    send(error.status || 400, { error: error.message || 'The counter could not accept that action.' });
  }
}
