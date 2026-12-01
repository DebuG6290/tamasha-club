import { useCallback, useEffect, useRef, useState } from 'react';

const cache = new Map();
export function readStore(key) {
  for (const name of ['localStorage', 'sessionStorage']) {
    try { const value = window[name].getItem(key); if (value !== null) return value; } catch { /* Temporary memory still works. */ }
  }
  return cache.get(key) ?? null;
}
export function writeStore(key, value) {
  cache.set(key, value);
  for (const name of ['localStorage', 'sessionStorage']) {
    try { window[name].setItem(key, value); return; } catch { /* Try the next store. */ }
  }
}
export function randomKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
}
const nativeNetlify = import.meta.env.VITE_MOON_BACKEND === 'netlify';
const apiBase = nativeNetlify ? '' : (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
const seatKey = code => 'tamasha:moon:seat:' + code;

async function request(path, key, body) {
  let response;
  try {
    response = await fetch(apiBase + '/api/moon/rooms' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: 'Bearer ' + key, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store', signal: AbortSignal.timeout(9000)
    });
  } catch { throw Error('The counter is out of reach. Check your connection and try again.'); }
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.code) {
    const error = Error(result.error || 'The room server is unavailable. Solo practice still works.');
    error.status = response.status;
    throw error;
  }
  return result;
}

export async function openCounter(name, key) {
  const state = await request('', key, { name });
  writeStore(seatKey(state.code), key);
  return state;
}

export function useCounter(code) {
  const [key, setKey] = useState(() => readStore(seatKey(code)));
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const retry = useRef(null);
  const guestKey = useRef(null);
  const latest = useRef(null);
  const accept = useCallback(next => {
    if (!latest.current || next.version >= latest.current.version) {
      latest.current = next;
      setState(next);
    }
    setOnline(true);
  }, []);
  useEffect(() => {
    if (!key) return;
    let stopped = false, socket, pollTimer, reconnectTimer, attempts = 0, terminal = false, startedSocket = false;
    const poll = async () => {
      try {
        const next = await request('/' + code + '/state', key);
        if (!stopped) {
          accept(next); setError('');
          if (next.status === 'abandoned') { terminal = true; socket?.close(); }
          else if (!nativeNetlify && next.transport !== 'poll' && !startedSocket) { startedSocket = true; connect(); }
        }
      } catch (e) {
        if (!stopped) {
          setOnline(false); setError(e.message);
          terminal = e.status === 403 || e.status === 404;
          if (terminal) { setUnavailable(true); socket?.close(); }
        }
      } finally {
        const interval = document.hidden || socket?.readyState === WebSocket.OPEN ? 10000 : 1800;
        if (!stopped && !terminal) pollTimer = setTimeout(poll, interval);
      }
    };
    const connect = () => {
      const url = new URL(apiBase || location.origin, location.origin);
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
      url.pathname = '/api/moon/rooms/' + code + '/socket';
      socket = new WebSocket(url);
      socket.onopen = () => { if (!stopped) { attempts = 0; socket.send(JSON.stringify({ token: key })); } };
      socket.onmessage = e => { if (!stopped) { try { accept(JSON.parse(e.data)); setError(''); } catch { /* Poll again. */ } } };
      socket.onerror = () => {};
      socket.onclose = () => { if (!stopped && !terminal) reconnectTimer = setTimeout(connect, Math.min(7000, 800 * 2 ** attempts++)); };
    };
    poll();
    return () => { stopped = true; clearTimeout(pollTimer); clearTimeout(reconnectTimer); socket?.close(); };
  }, [code, key, accept]);
  const join = async name => {
    if (active.current) return;
    active.current = true; setBusy(true); setError('');
    const token = guestKey.current || (guestKey.current = randomKey());
    try {
      const next = await request('/' + code + '/join', token, { name });
      writeStore(seatKey(code), token); accept(next); setKey(token);
    } catch (e) { setError(e.message); }
    finally { active.current = false; setBusy(false); }
  };
  const act = async move => {
    if (active.current || !latest.current) return false;
    active.current = true; setBusy(true); setError('');
    const version = latest.current.version;
    const sign = version + JSON.stringify(move);
    if (retry.current?.sign !== sign) retry.current = { sign, input: { id: randomKey(), version, move } };
    try {
      accept(await request('/' + code + '/action', key, retry.current.input));
      retry.current = null;
      return true;
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        try { accept(await request('/' + code + '/state', key)); } catch { setOnline(false); }
      }
      return false;
    } finally { active.current = false; setBusy(false); }
  };
  return { key, state, join, act, error, busy, online, unavailable };
}

export async function copyInvite() {
  const link = location.origin + location.pathname;
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(link); return true; } catch { /* Use selectable text. */ }
  }
  return false;
}

let context;
export function unlockSound() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio) { context ||= new Audio(); context.resume().catch(() => {}); }
  } catch { /* Captions also convey every sound. */ }
}
export function receiptSound(item) {
  if (!context || context.state !== 'running') return;
  const start = context.currentTime;
  const notes = item === 'cactus' ? [113] : item === 'applause' ? [410, 510, 455] : [494, 740];
  notes.forEach((freq, i) => {
    const osc = context.createOscillator(), gain = context.createGain(), t = start + i * 0.066;
    osc.type = item === 'cactus' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(0.059, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    osc.connect(gain).connect(context.destination); osc.start(t); osc.stop(t + 0.2);
  });
}
