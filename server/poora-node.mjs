import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { handlePoora } from './poora-edge.mjs';
let storage;
function roomStore(){
  if(storage)return storage;
  const file=process.env.POORA_DB_PATH||resolve('data/poora.sqlite');
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS newsroom (code TEXT PRIMARY KEY, etag INTEGER NOT NULL, expires INTEGER NOT NULL, payload TEXT NOT NULL); CREATE INDEX IF NOT EXISTS newsroom_expiry ON newsroom(expires)');
  const get=db.prepare('SELECT etag,payload FROM newsroom WHERE code=?');
  const insert=db.prepare('INSERT OR IGNORE INTO newsroom VALUES(?,1,?,?)');
  const revise=db.prepare('UPDATE newsroom SET etag=etag+1,expires=?,payload=? WHERE code=? AND etag=?');
  const purge=db.prepare('DELETE FROM newsroom WHERE expires<=?');
  storage={
    getWithMetadata(code){const row=get.get(code);return row?{etag:String(row.etag),data:JSON.parse(row.payload)}:null},
    setJSON(code,data,options){
      const raw=JSON.stringify(data);
      if(options.onlyIfNew){purge.run(Date.now());return {modified:insert.run(code,data.expires,raw).changes===1}}
      return {modified:revise.run(data.expires,raw,code,Number(options.onlyIfMatch)).changes===1};
    }
  };
  return storage;
}
export async function pooraApiHandler(req,res){
  try{
    const origin=req.headers.origin;
    const base=req.socket.encrypted||req.headers['x-forwarded-proto']==='https'?'https:':'http:';
    const sameHost=origin&&['https://'+req.headers.host,'http://'+req.headers.host].includes(origin);
    const url=new URL(req.url,sameHost?origin:base+'//'+req.headers.host);
    const init={method:req.method,headers:req.headers};
    if(req.method==='POST'){init.body=Readable.toWeb(req);init.duplex='half'}
    const result=await handlePoora(new Request(url,init),roomStore);
    res.writeHead(result.status,Object.fromEntries(result.headers));
    res.end(await result.text());
  }catch{res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'The newsroom could not take that request.'}))}
}

