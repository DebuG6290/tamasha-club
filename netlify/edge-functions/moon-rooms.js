import { getStore } from 'https://esm.sh/@netlify/blobs@11.1.12?bundle&target=es2022';
import { handleMoonEdge } from '../../server/moon-edge.mjs';

export default function moonRooms(request) {
  return handleMoonEdge(request, () => getStore({ name: 'tamasha-moon-rooms-v1', consistency: 'strong' }));
}

export const config = { path: '/api/moon/*' };
