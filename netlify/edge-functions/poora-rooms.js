import { getStore } from 'https://esm.sh/@netlify/blobs@11.1.12?bundle&target=es2022';
import { handlePoora } from '../../server/poora-edge.mjs';

export default function newsroom(request){
  return handlePoora(request,()=>getStore({name:'tamasha-poora-rooms-v1',consistency:'strong'}));
}
export const config={path:'/api/poora/*'};

