const fail = (status, message) => Object.assign(new Error(message), { status });
const encoder = new TextEncoder();
export async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}
export function json(status, value) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
export async function inputFor(request) {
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
