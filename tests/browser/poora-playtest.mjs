/** Optional end-to-end playtest. Uses three independent browser sessions and a spectator. */
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {SCENES,defaultShot,EDGES} from '../../shared/poora-scenes.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.POORA_PLAYWRIGHT||'playwright');
const origin=process.env.POORA_TEST_ORIGIN||'http://127.0.0.1:4173';
const shots=process.env.POORA_SCREENSHOTS;
const base=origin+'/poora-scene';
const debug=[];
const browser=await chromium.launch({headless:true,...(process.env.POORA_CHROME?{executablePath:process.env.POORA_CHROME}:{})});
const names=['Mira','Kabir','Tara'];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function page(w,h){
  const context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});
  const p=await context.newPage();
  p.on('pageerror',e=>debug.push(e.message));
  p.setDefaultTimeout(10000);return p;
}
async function snap(p,name){
  if(!shots)return;await mkdir(shots,{recursive:true});await p.screenshot({path:path.join(shots,name+'.png'),fullPage:true});
}
async function fits(p){
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Viewport has horizontal overflow');
}
async function adjustCamera(p){
  const heading=p.locator('.ps-desk h2');await heading.waitFor();
  const title=await heading.innerText(),scene=Object.values(SCENES).find(s=>s.headlines[0]===title);
  assert(scene,'Expected a private headline');
  const {crop}=defaultShot(scene);
  const slider=p.getByRole('slider',{name:'Frame size'});
  await slider.evaluate((el,w)=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(w));
    el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
  },crop.w);
  const frame=p.locator('.ps-viewfinder'),r=frame.locator('g[aria-hidden] > rect');
  await p.waitForFunction(w=>+document.querySelector('.ps-viewfinder g[aria-hidden] > rect')?.getAttribute('width')===w,crop.w);
  const from=await r.evaluate(el=>[Number(el.getAttribute('x')),Number(el.getAttribute('y'))]);
  await frame.scrollIntoViewIfNeeded();
  const bounds=await frame.boundingBox();
  const sx=bounds.x+(from[0]+crop.w/2)*bounds.width/800,sy=bounds.y+(from[1]+crop.w*9/32)*bounds.height/450;
  await p.mouse.move(sx,sy);await p.mouse.down();
  await p.mouse.move(sx+(crop.x-from[0])*bounds.width/800,sy+(crop.y-from[1])*bounds.height/450,{steps:8});await p.mouse.up();
  const lock=p.getByRole('button',{name:'Lock my photo'});
  assert(await lock.isEnabled(),'The selected physical crop should be printable');
  return scene;
}
try{
  // Wait for the deployed API itself before testing its screen or creating a seat.
  let ready=false;
  for(let i=0;i<40;i++){
    try{const r=await fetch(origin+'/api/poora/rooms/AAAAAA/watch',{signal:AbortSignal.timeout(7000)});if(r.headers.get('content-type')?.includes('json')&&(await r.json()).error?.includes('newsroom')){ready=true;break}}catch{}
    await sleep(4500);
  }
  assert(ready,'The Poora room API has not appeared at the test origin');
  const host=await page(1360,900),guest=await page(390,844),third=await page(360,800),tv=await page(1280,800);
  await host.goto(origin);await host.locator('a[href="/poora-scene"]').first().click();
  await host.getByRole('button',{name:'Open a newsroom'}).waitFor();await snap(host,'landing-desktop');await fits(host);
  await guest.goto(base);await snap(guest,'landing-mobile');await fits(guest);
  await guest.getByRole('button',{name:'How to play'}).click();await guest.getByRole('button',{name:'Got it'}).click();
  await guest.getByRole('link',{name:'Try this photo'}).click();
  await guest.getByRole('button',{name:/Dadi stops/}).click();await guest.getByRole('button',{name:'bottom',exact:true}).click();
  await guest.getByText('Your ballot earned 3 points.').waitFor();
  await guest.getByRole('button',{name:'Frame it for a friend'}).click();
  await guest.getByRole('button',{name:'Show me a valid frame'}).click();
  await guest.getByRole('button',{name:'Lock my photo'}).click();
  await guest.getByRole('button',{name:'I’m ready to read'}).click();
  await guest.getByRole('heading',{name:'Which headline are they selling?'}).waitFor();
  await host.getByRole('button',{name:'Open a newsroom'}).click();await host.getByLabel('Your byline').fill(names[0]);await host.getByRole('button',{name:'Create invitation'}).click();
  const codeElement=host.locator('.ps-ticket b');await codeElement.waitFor();
  const code=await codeElement.innerText();assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/);
  await Promise.all([guest.goto(base+'/'+code),third.goto(origin),tv.goto(base+'/watch/'+code)]);
  await guest.getByLabel('Your byline').fill(names[1]);await guest.getByRole('button',{name:'Join newsroom'}).click();await guest.locator('.ps-ticket').waitFor();
  await third.getByRole('button',{name:'Join friends'}).click();await third.getByLabel('Room code').fill(code);await third.getByLabel('Your name').fill(names[2]);await third.getByRole('button',{name:"I'm in"}).click();
  await host.getByRole('heading',{name:'3 of 6 seats filled.'}).waitFor();
  assert.equal(await tv.getByRole('button',{name:'Start edition'}).count(),0);
  const desks=[host,guest,third],scores=[0,0,0],seen=new Set();
  await host.getByRole('button',{name:'Start edition'}).click();
  for(let edition=1;edition<=2;edition++){
    await Promise.all(desks.map(p=>p.getByRole('heading',{name:'Make the front page.'}).waitFor()));
    const briefs=await Promise.all(desks.map(adjustCamera));
    for(const s of briefs){assert(!seen.has(s.id));seen.add(s.id)}
    if(edition===1){await snap(guest,'mobile-viewfinder');await fits(guest)}
    await host.getByRole('button',{name:'Lock my photo'}).click();
    if(edition===1){await host.reload();await host.getByRole('heading',{name:'Your photo is in print.'}).waitFor()}
    await Promise.all([guest,third].map(p=>p.getByRole('button',{name:'Lock my photo'}).click()));
    for(let ballot=1;ballot<=2;ballot++){
      await Promise.all(desks.map(p=>p.getByRole('heading',{name:'Which headline are they selling?'}).waitFor()));
      if(edition===1&&ballot===1)await snap(guest,'mobile-print');
      await Promise.all(desks.map(async(p,seat)=>{
        const choices=p.locator('.ps-options button');
        const texts=await choices.allTextContents();
        const who=briefs.findIndex(s=>texts.some(t=>t.includes(s.headlines[0])));assert(who>=0&&who!==seat);
        const story=briefs[who],right=!(edition===2&&ballot===1&&seat===1),caught=!(edition===2&&seat===2);
        await choices.nth(texts.findIndex(t=>t.includes(story.headlines[right?0:1]))).click();
        const edge=caught?story.side:EDGES[(EDGES.indexOf(story.side)+1)%4];
        await p.getByRole('button',{name:edge,exact:true}).click();
        scores[seat]+=right?(caught?3:2):0;scores[who]+=right?(caught?1:2):0;
      }));
    }
    await Promise.all([host,tv].map(p=>p.getByRole('heading',{name:'Poora scene!',exact:true}).waitFor()));
    await tv.locator('.ps-ballot-results').waitFor();
    if(edition===1)await snap(tv,'projector-pullback');
    if(edition===1){
      await host.getByRole('button',{name:'Open edition two'}).waitFor({timeout:26000});
      await host.getByRole('button',{name:'Open edition two'}).click();
    }
  }
  for(const p of [host,guest,third,tv]){
    await p.getByRole('heading',{name:'The final edition.'}).waitFor({timeout:28000});
    const result=await p.locator('.ps-standings li').evaluateAll(rows=>rows.map(row=>[row.querySelector('b').textContent.replace(' (you)',''),Number(row.querySelector('strong').textContent)]));
    assert.deepEqual(Object.fromEntries(result),Object.fromEntries(names.map((n,i)=>[n,scores[i]])));await fits(p);
  }
  await snap(host,'final-edition');
  await host.getByRole('button',{name:'Play another match'}).click();await guest.getByRole('heading',{name:'Make the front page.'}).waitFor();
  assert(!seen.has((await adjustCamera(guest)).id));
  assert.deepEqual(debug,[]);
  console.log('PASS: club navigation, warm-up and custom crop, three isolated phones, six different scenes, twelve ballots, timed reveals, reconnect, wide spectator, exact final scores and a fresh rematch.');
}finally{await browser.close()}

