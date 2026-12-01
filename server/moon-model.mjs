import { newShift, playMove, viewShift } from '../shared/moon.mjs';

export const roomCodePattern = '[0-9a-f]{16}';
export const roomRoute = new RegExp('^/api/moon/rooms/(' + roomCodePattern + ')/(join|state|action)$');
export const fail = (status, message) => Object.assign(new Error(message), { status });
export const expiresAt = status => Date.now() + (status === 'playing' ? 20 * 60_000 : 24 * 60 * 60_000);

export function credential(value) {
  if (typeof value !== 'string' || !/^[0-9a-f]{48,96}$/.test(value)) throw fail(403, 'A private seat key is required.');
  return value;
}
function nameFor(value, fallback) {
  const clean = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 22) : '';
  return clean || fallback;
}
function deal(opener) {
  return newShift({ random: () => crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000, opener });
}
export function newRoom(code, keyHash, name) {
  return {
    code, version: 0, status: 'waiting', seats: [{ key: keyHash, name: nameFor(name, 'Mira') }, null],
    game: null, rematch: [false, false], processed: []
  };
}
export function seatFor(room, keyHash) {
  return room.seats.findIndex(seat => seat?.key === keyHash);
}
export function visible(room, seat) {
  return {
    code: room.code, version: room.version, status: room.status, seat,
    names: room.seats.map(s => s?.name || null), rematch: [...room.rematch],
    game: room.game && room.status !== 'abandoned' ? viewShift(room.game, seat) : null
  };
}
export function occupy(room, keyHash, name) {
  if (room.status !== 'waiting' || room.seats[1]) throw fail(409, 'Both seats are taken or this invitation has closed.');
  room.seats[1] = { key: keyHash, name: nameFor(name, 'Noor') };
  room.game = deal();
  room.status = 'playing';
}
export function applyCommand(room, seat, input) {
  if (typeof input.id !== 'string' || !/^[a-f0-9-]{16,96}$/.test(input.id)) throw fail(400, 'This action needs a receipt ID.');
  if (room.processed.some(done => done.seat === seat && done.id === input.id)) return false;
  if (input.version !== room.version) throw fail(409, 'That offer has changed. See the latest counter.');
  const move = input.move || {};
  if (move.type === 'leave') {
    room.status = 'abandoned';
  } else if (move.type === 'rematch') {
    if (room.status !== 'closed') throw fail(409, 'Finish this shift before a rematch.');
    room.rematch[seat] = true;
    if (room.rematch.every(Boolean)) {
      room.game = deal(1 - room.game.opener);
      room.rematch = [false, false];
      room.status = 'playing';
    }
  } else {
    if (room.status !== 'playing') throw fail(409, 'This counter is not taking offers.');
    try { playMove(room.game, seat, move); }
    catch (e) { throw fail(400, e.message); }
    if (room.game.phase === 'closed') room.status = 'closed';
  }
  room.processed.push({ seat, id: input.id });
  if (room.processed.length > 96) room.processed.shift();
  return true;
}
