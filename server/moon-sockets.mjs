import { WebSocket, WebSocketServer } from 'ws';
import { subscribeMoon } from './moon-rooms.mjs';

export function moonSockets(server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024, perMessageDeflate: false });
  const pulse = setInterval(() => {
    for (const socket of wss.clients) {
      if (!socket.alive) { socket.terminate(); continue; }
      socket.alive = false;
      socket.ping();
    }
  }, 30_000);
  pulse.unref();
  server.once('close', () => {
    clearInterval(pulse);
    for (const socket of wss.clients) socket.terminate();
    wss.close();
  });
  return (req, net, head, code) => wss.handleUpgrade(req, net, head, socket => {
    socket.alive = true;
    socket.on('pong', () => { socket.alive = true; });
    socket.on('error', () => {});
    const timer = setTimeout(() => socket.close(1008, 'Join the counter first.'), 5000);
    let unsubscribe;
    socket.once('message', data => {
      clearTimeout(timer);
      try {
        const { token } = JSON.parse(String(data));
        unsubscribe = subscribeMoon(code, token, state => {
          if (socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 131072) socket.send(JSON.stringify(state));
        });
      } catch { socket.close(1008, 'Seat unavailable.'); }
    });
    socket.once('close', () => { clearTimeout(timer); unsubscribe?.(); });
  });
}
