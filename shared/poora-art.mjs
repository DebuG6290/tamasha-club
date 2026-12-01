import { WIDTH, HEIGHT, FULL, heightOf, choreography } from './poora-scenes.mjs';

// World coordinates are shared by the photographer, the sealed print and the pullback.
const ink='#303044',paper='#fff2cd',gold='#edb650',red='#cd584a',teal='#397c77',blue='#537995';
const palettes={
  wedding:['#f0b9a2','#d08172','#d3a478'],gully:['#b6d6c3','#bf9377','#bbab84'],
  courtyard:['#d0d8c7','#d8a385','#caaa84'],stage:['#b7becd','#927b89','#be8c70'],
  station:['#b4d2c7','#719392','#bbaa91'],campus:['#c4d5ba','#b99b76','#b8aa8d'],
  bazaar:['#f1c5a6','#bf8981','#ccaa80'],kitchen:['#d6d3af','#a6b7a0','#cbaa8b'],
  mela:['#efd197','#ca9084','#c8aa82'],balcony:['#c0d6d3','#a3adae','#b6a18c'],
  music:['#c8c1ce','#93889b','#b99480'],yard:['#d3ddba','#9eac88','#bcb88b']
};
const n=v=>Math.round(v*10)/10;
function path(d,fill='none',stroke=ink,sw=2.5){return '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round" stroke-linecap="round"/>'}
function rect(x,y,w,h,c,rx=0,s='none',sw=2){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+sw+'"/>'}
function oval(x,y,rx,ry,c,s='none',sw=2){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+sw+'"/>'}
function grp(x,y,body,scale=1,angle=0){return '<g transform="translate('+n(x)+' '+n(y)+') rotate('+n(angle)+') scale('+scale+')">'+body+'</g>'}
function label(x,y,t,size=11,c=ink){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+size+'" font-weight="bold" fill="'+c+'">'+t+'</text>'}
const stem=(d,width=2.7,color=ink)=>path(d,'none',color,width);
const motif=(x,y,c)=>grp(x,y,oval(0,0,3.5,3.5,c)+stem('M-9 0h3m12 0h3M0-9v3m0 12v3',1.4,c));
const flowers=()=>stem('M0 20l-11-25M0 20l5-28M0 20L15-5',2.3,teal)+[[-12,-6],[2,-12],[15,-6],[-3,-3]].map(([x,y],i)=>grp(x,y,oval(0,0,5.5,5.5,i%2?gold:red,ink,1)+oval(0,0,1.6,1.6,paper))).join('');
function prop(k){
  switch(k){
    case 'ring':return oval(0,0,11,13,'none',ink,5)+oval(0,0,11,13,'none',gold,3)+path('M-5-12l5-6 6 6-6 5z','#b7e5dc',ink,1.4);
    case 'flowers':return flowers();
    case 'bell':return path('M-15 8q7-4 7-15 7-13 14 0 1 12 8 15z',gold)+oval(0,11,3,3,ink)+stem('M0-15v-6');
    case 'trumpet':return path('M-19 0h22l12-9v21L3 5h-22z',gold)+stem('M-4 4q0 16 8 7V0M-10-5v6m5-6v6');
    case 'mitt':return path('M-11 12l-8-13q0-5 5-2l6 5-2-16q1-5 4-1l4 10 1-14q2-4 4 0l1 12 4-10q3-3 4 1L9-2q7-4 9-1 1 4-7 14l-10 6z','#bf845c');
    case 'bat':return grp(0,0,path('M-5 23l-4-31 3-6H5l5 36z','#e6bd79')+path('M-3-14h6v-15h-6z',teal),1,20);
    case 'cape':return path('M-6-10q-17-8-36-1 14 4 5 14 20-7 30 12z',red)+stem('M-31-7l16 4',1.7,'#923d45');
    case 'camera':return rect(-17,-9,34,23,'#49586c',4,ink)+rect(-10,-14,10,6,gold,1,ink)+oval(2,2,9,9,teal,ink)+oval(2,2,4,4,'#d2e7d7');
    case 'hat':return oval(0,8,22,6,ink)+path('M-14 6l4-21h20l5 22z','#6c6872')+rect(-12,0,24,5,gold);
    case 'hands':return stem('M-10 4l8-8m1 15 9-9m-16-12-2-6m17 6 6-4',2.3,gold);
    case 'wand':return path('M-5 15L9-17l4 2L-1 17z',ink)+stem('M9-13l3-6',3,paper)+stem('M13-24v-5m6 8 5-3m-17-1-3-4',1.6,gold);
    case 'cup':return path('M-13-12h26q0 18-11 20v7h7v4H-9v-4h7V8Q-13 5-13-12z','#bdd3c9')+stem('M-13-8q-14-4-7 7l9 3m23-10q14-4 7 7l-9 3',2)+stem('M-7-7q0 7 3 10',1.5,paper);
    case 'whistle':return path('M-14 2l12-5q10-10 16 0 4 10-7 12-8 0-9-4l-10 2z','#87adab')+stem('M13-8l6-4m-5 11 7-1',1.3,blue);
    case 'flag':return stem('M-10 21l5-41',2.5)+path('M-5-19q9-5 22 0l-5 10q-9-4-18 1z',red);
    case 'medal':return path('M-12-24l9 19h6l11-19H7L0-12l-6-12z',teal)+oval(0,4,10,11,gold,ink)+path('M0-2l2 4 5 1-4 3 1 4-4-2-4 2 1-4-4-3 5-1z',paper,'none');
    case 'roll':return grp(0,0,rect(-19,-6,38,13,paper,4,ink)+rect(-2,-8,6,17,red,1,ink,1)+oval(-17,0,3,5,'#e8be85',ink,1),1,-19);
    case 'book':return path('M-19-12q11-3 19 2 10-5 20-2v24q-13-4-20 1-9-5-19-2z',paper)+stem('M0-9v21m-14-17 8 1m12-1 8-2',1.3);
    case 'weight':return rect(-13,-7,26,24,'#666b76',4,ink)+oval(0,-9,6,6,'none',ink,4)+label(0,9,'20',9,paper);
    case 'clipboard':return rect(-12,-16,25,34,'#af7f5a',2,ink)+rect(-9,-11,19,24,paper)+rect(-5,-18,10,6,blue,2,ink,1)+stem('M-5-5h10m-10 6h8m-8 6h10',1.2);
    case 'gavel':return grp(0,0,stem('M0 1v24',5,'#6d4640')+rect(-13,-12,26,15,'#9d6550',3,ink)+stem('M-8-11v12m16-12v12',2,gold),1,28);
    case 'card':return rect(-10,-17,22,30,paper,2,ink)+label(1,4,'41',11)+stem('M0 13v9');
    case 'cloche':return path('M-22 8q3-23 22-23t22 23z','#9ab5b0')+oval(0,-16,3,3,gold,ink,1)+rect(-25,8,51,5,paper,2,ink,1.5)+stem('M-15 2q2-8 8-11',1.5,paper);
    case 'mic':return grp(0,0,path('M-4-2h8l-1 23h-5z','#576978')+oval(0,-8,9,12,'#829a9b',ink)+stem('M-6-12l11 2m-12 3 12 2',1.4),1,17);
    case 'knife':return path('M-18-9q15 0 28 16L3 9-19-3z','#b9cec6')+stem('M7 9l9 8',5,'#8a594a');
    case 'cake':return rect(-18,-7,36,21,'#d68d87',3,ink)+rect(-13,-18,26,12,paper,3,ink)+stem('M-17 0q4 5 8 0t9 0t9 0t8-1',2,paper)+stem('M0-19v-9',2,red)+oval(0,-30,2,3,gold);
    case 'flute':return grp(0,0,rect(-23,-3,46,6,gold,3,ink)+[-12,-1,8,17].map(x=>oval(x,-1,1.3,1.3,ink)).join(''),1,-18);
    case 'rope':return stem('M-4 21q-17-8-1-18T1-17',6,'#a78253')+oval(2,-17,5,3,'#a78253',ink,1);
    case 'barbell':return stem('M-27 0h54',5,ink)+[-26,-19,18,25].map(x=>rect(x-3,-11,6,23,blue,2,ink,1.5)).join('');
    case 'umbrella':return stem('M0-8v26q-1 7-7 3',2)+path('M-26-6q7-26 26-26T26-6q-7-5-13 0-7-5-13 0-9-6-13 0-7-6-13 0z',red)+stem('M-13-7q3-14 13-25 11 10 13 25',1.4);
    case 'wheel':return oval(0,0,15,15,'none','#765747',4)+[0,60,120].map(a=>grp(0,0,stem('M-21 0h42',2.6,'#765747'),1,a)).join('')+oval(0,0,3,3,gold,ink,1);
    case 'guitar':return grp(0,0,path('M-3-7q-8-10-12-1-1 4-7 5-8 7 0 15t16 1q0-6 6-7z','#c58d58')+stem('M-2-5l19-16',5,'#8b6451')+oval(-11,3,3,3,ink),1,5);
    case 'music':return prop('book')+label(0,1,'♪',12,teal);
    case 'ribbon':return path('M-19 0q13-10 22 0t28-3l-2 8Q14 12 2 7t-20 1z',red);
    case 'watch':return oval(0,0,13,15,paper,ink)+stem('M0-9v10l6 4m-8-22h7',2);
    default:return '';
  }
}
const tshirts=[teal,red,'#a26070','#5a7697','#b77a4e','#687c5b'];
function actor(scene,part,x,y){
  const a=part===0,seed=[...scene.id].reduce((v,c)=>v+c.charCodeAt(0),0)+(a?0:7);
  const skin=['#c98b67','#ab7057','#db9d76','#aa745c'][seed%4], shirt=tshirts[seed%tshirts.length];
  const hair=['#48414b','#3e4048','#69534a','#d4cbb1'][seed%4];
  const pose=a?scene.pose:'stand',first=a?scene.first:scene.second;
  const raised=pose==='raise',kneel=pose==='kneel',lean=['dive','fly','run'].includes(pose);
  const face=grp(0,0,oval(-1,-45,18,23,skin,ink)+path('M-19-44q-7-31 19-29 17 1 19 15-7-4-16-2-4 9-13 8l-2 13z',hair)+
    path('M12-48l8 9-8 2',skin,ink,1.8)+oval(10,-48,1.8,2.2,ink)+stem('M7-53l6 1m-2 21 6-2',1.5)+oval(-11,-39,3.5,5,skin,ink,1)+
    (seed%3===0?oval(10,-47,7,6,'none',ink,1.1)+stem('M-10-48l12 1',1.1):'')+
    (seed%3===1?path('M6-35q6-5 13-1-4 6-13 1z',hair,'none'):'')+
    (seed%3===2?oval(-13,-59,10,8,hair,ink,1.4)+oval(-12,-32,2.5,3,gold,ink,1):''));
  const legs=kneel?path('M-15 17l-18 24 23 8 8-6-13-7L7 24 18 42h19v-5l-11-4-8-24z','#485767'):
    lean?path('M-18 11l-21 25-22-7-3 6 27 11 28-18 20 13 23-1-1-6-19-4-15-19z','#485767'):
    path('M-17 11l-7 55h9l14-40 7 40h10l-1-56z','#485767');
  const feet=kneel?stem('M-12 46l13 2m21-7h15',5,ink):lean?stem('M-63 34l9 4m80 1 11 1',5,ink):stem('M-23 66h13m16 0h16',5,ink);
  const torso=path('M-16-26q15-8 28 0l12 41-8 6-36-2-4-5z',shirt)+
    path('M-9-27l9 10 7-12',paper,ink,1)+stem('M-1-15l5 29',1.2,'#eee3bc')+
    [0,1,2].map(i=>oval(1+i,-11+i*9,1,1,paper)).join('')+
    (seed%3===2?path('M-15-26l7-3 23 43-8 4z','#e8ae67',ink,.9):'');
  const handY=raised?-45:kneel?-20:-15;
  const arms=stem('M-14-19l-10 23 9 8',8,ink)+stem('M-14-19l-10 23 9 8',5.4,skin)+
    stem('M12-19l13 12 14 '+(handY+7),8.5,ink)+stem('M12-19l13 12 14 '+(handY+7),5.8,skin)+oval(40,handY,4,4,skin,ink,1);
  let figure=legs+feet+torso+face+arms+grp(44,handY-5,prop(first),.86);
  if(lean)figure=grp(0,-4,figure,1,pose==='fly'?23:15);
  const flip=a?1:-1;
  return '<g transform="translate('+n(x)+' '+n(y)+') scale('+flip+' 1)">'+figure+'</g>';
}
const sign=(t,sub='')=>rect(-52,-25,104,46,paper,3,ink,2.2)+rect(-48,-21,96,4,red)+label(0,sub?-1:7,t,sub?13:15)+ (sub?label(0,14,sub,11,teal):'');
const dog=()=>path('M-39 10q-10-15-15-11 3 11 13 18l5 11h7l2-9h20l4 10h8V11l12-6 3-8 13-2q7-2 4-9l-12-2-6-9-5 11-11 5-13 2z','#b58256',ink)+path('M7-16q-7-3-8 6l4 11q7-1 8-11z','#835b48')+oval(19,-10,1.6,1.8,ink)+stem('M-3 1l10 5',3,red);
function giveaway(k){
  switch(k){
    case 'dogring':return grp(-5,0,dog(),.97)+grp(38,-8,oval(0,0,11,9,'none',gold,4))+path('M-1-4l6-5 4 4 5-2-1 8-8-1-5 2z',teal,ink,1);
    case 'kulfi':case 'rollcart':return rect(-46,-11,92,30,'#71a297',3,ink)+[-32,31].map(x=>oval(x,24,8,8,ink)+oval(x,24,3,3,paper)).join('')+stem('M-41-10v-24m82 24v-24')+path('M-48-33h95l5 10h-102z',red)+label(0,9,k==='kulfi'?'KULFI':'KATHI ROLLS',13,paper)+grp(16,-14,k==='kulfi'?path('M-4-8l4 12 5-12z',gold)+oval(0,-9,6,6,'#e8a596',ink,1):prop('roll'),.64);
    case 'cupball':return oval(1,22,45,7,paper,ink)+path('M-27-4h49q-2 28-23 27T-27-4z',paper)+stem('M22-1q25-11 19 8-4 8-19 7',3)+oval(-2,-4,23,6,'#956444',ink,1.4)+oval(1,-13,11,11,red,ink)+stem('M-5-21l12 14',1.6,paper)+stem('M-36-16l-6-9m74 9 8-6',2,teal);
    case 'kiteball':return path('M-28 0L-1-27 32-7 4 15z',gold)+stem('M-28 0l60-7m-33-20 5 42q19 29 42 10',1.2)+oval(27,17,10,10,red,ink)+stem('M21 10l11 14',1.3,paper);
    case 'clapper':return grp(0,0,rect(-39,-9,78,40,'#495560',3,ink)+grp(-39,-10,rect(0,-10,78,10,ink,0,ink)+[2,20,38,56].map(x=>path('M'+x+'-2l7-7h7l-7 7z',paper,'none')).join(''),1,-13)+label(0,15,'TAKE  07',15,paper),1,-5);
    case 'pulley':case 'fishing':return stem('M-53-22h74',7,'#66564b')+oval(17,-9,14,14,'#b6aca0',ink)+oval(17,-9,6,6,paper,ink)+stem('M3-9v36m28-36 15 34',2.4)+grp(-22,7,k==='pulley'?prop('mitt'):path('M-15-2q8-7 30 1l-2 10-25-1z','#a07752'),.75);
    case 'applaud':return sign('APPLAUD','ON CUE')+stem('M0 21v14',4);
    case 'dogwhistle':return grp(-7,0,dog(),1)+stem('M-5 0q-24-30-48-26',2,red)+grp(36,19,path('M-7-3q-6-7-7 0-5 4 1 7l6-2 9 4q6 4 7-2 4-4-2-6z','#e4b668',ink,1));
    case 'cutout':return path('M-33 22l4-33 12-6q-5-20 9-21t12 19l14 6 6 37z','#d5a880',ink)+path('M5 21l25-3 13 12H3z',gold,ink)+stem('M8 23l21 2',1.3)+label(-3,9,'FILM',9);
    case 'chocolates':return path('M-48-5l15-14h66L48-4 42 23h-84z','#c68269',ink)+[-25,0,23].map((x,i)=>grp(x,-8,prop('medal'),.65,i*9)).join('')+label(0,14,'COCOA',13,paper);
    case 'foam':return sign('FOAM','200 g')+grp(-46,14,prop('weight'),.55,-14);
    case 'token':return sign('TOKEN 41','ONION COUNTER');
    case 'tiffins':return [0,1,2].map(i=>rect(-30,-5+i*10,55,12,['#719e93','#b4c7a7','#79a095'][i],4,ink,1.8)).join('')+stem('M-20-5v-10q16-12 31 0v10',3)+grp(32,-8,prop('cloche'),.6)+label(-1,14,'HOME',8);
    case 'cakebase':return path('M-46-12l55-13 32 17-4 37-66 1-17-15z','#c7976b',ink)+stem('M-43-11l20 14 63-10M-23 3v27M0-20l20 14',1.8)+label(6,17,'DISPLAY',10);
    case 'winder':return oval(-6,0,23,22,gold,ink)+oval(-6,0,13,13,'#a87653',ink)+stem('M-4 0l25-7 9 13m-28 14q24 16 51 3',3)+oval(31,7,5,5,red,ink);
    case 'pump':return rect(-27,21,47,7,teal,3,ink)+rect(-13,-10,16,33,gold,3,ink)+stem('M-5-12v-12m-14 0h29',4)+stem('M6 19q32 17 34-16l9-11',3);
    case 'watering':return path('M-30-7l34-6 8 30-32 5z',teal)+path('M5 2l24-16 4 6-24 23z',teal)+stem('M-29 0q-27-23-3-19l8 8',3)+[-1,8,16].map(x=>stem('M'+(27+x)+'-7l4 8',1.6,blue)).join('');
    case 'pool':return oval(0,14,57,15,'#e2a287',ink)+oval(0,10,54,12,'#85b9b1',ink)+oval(16,4,12,6,gold,ink,1.3)+oval(22,-3,6,6,gold,ink,1.3)+path('M27-4l8 3-8 2z',red,ink,1);
    case 'cassette':return rect(-41,-18,71,40,'#657c79',5,ink)+rect(-32,-10,51,21,paper,2,ink)+[-20,6].map(x=>oval(x,0,6,6,blue,ink,1.4)).join('')+stem('M29 9q15 11 22-1l4-7m-5-1 8 2',2.5)+label(-8,18,'SIDE B',7,paper);
    case 'kettle':return path('M-23-3q1-15 23-14 23 0 25 25l-5 10-40 1-5-11z',teal)+path('M-22 1l-16-12-4 5 17 16z',teal)+stem('M18-5q22-15 25 4-1 11-19 12',3)+stem('M-42-13q8-7 1-13m-7 14q3-10-2-14',2,paper)+oval(-1,-17,12,3,gold,ink,1);
    case 'fabric':return rect(-38,-15,75,27,'#c9827d',3,ink)+[0,1,2,3].map(i=>stem('M'+(-32+i*17)+'-14l15 25',2,paper)).join('')+rect(-45,14,90,8,gold,1,ink)+label(0,3,'FABRIC',11,paper);
    case 'dogshow':return sign('BEST IN SHOW')+grp(0,13,oval(0,0,6,4,teal)+[-6,0,6].map(x=>oval(x,-5,2,2,teal)).join(''));
    default:return '';
  }
}

function backdrop(set){
  const [sky,facade,floor]=palettes[set], s=[];
  s.push(rect(0,0,800,450,sky));
  s.push(oval(104,79,33,33,'#efdaa4'));
  if(['stage','kitchen','music'].includes(set)){
    s.push(rect(0,38,800,215,facade));
    for(let x=18;x<820;x+=80)s.push(rect(x,51,66,161,sky,10,'#8b9289',1.3));
    if(set==='music')for(let x=44;x<800;x+=83)s.push(stem('M'+x+' 84l14-8v29',2,facade)+oval(x-4,105,5,3,facade));
    if(set==='kitchen')for(let y=157;y<230;y+=19)s.push(stem('M0 '+y+'h800',1.5,'#b0b6a4'));
    if(set==='stage')s.push(path('M0 23q70 64 143 0 68 55 137 0 67 50 130 0 71 54 134 0 74 55 130 0 57 47 126 0V0H0z','#a16c79',ink,1.7));
  }else{
    s.push(path('M0 190l44-28 38 12 38-29 51 22 54-31 39 26 48-11 60 20 57-29 41 8 54-17 35 16 55-21 60 23 50-4 33 16 49-19 36 12V265H0z','#9eafa0','none'));
    const arched=['wedding','campus','courtyard','station'].includes(set);
    for(let x=-23,i=0;x<810;x+=99,i++){
      let base=111+(i*13)%33;
      s.push(rect(x,base,101,148,facade,0,'#8b8d80',1.4));
      if(arched){s.push(path('M'+(x+16)+' 216v-47q31-49 63 0v47z',sky,'#9a8d79',2));s.push(stem('M'+(x+14)+' '+(base+9)+'h74',2,'#dfc6a6'))}
      else {s.push(rect(x+13,base+13,26,31,'#91a6a0',2,'#8b8d80',1.3)+rect(x+54,base+13,27,31,'#91a6a0',2,'#8b8d80',1.3));}
    }
  }
  s.push(rect(0,252,800,198,floor)+stem('M0 252h800',2,'#8b897c'));
  for(let i=0;i<11;i++){const x=i*83;s.push(stem('M'+x+' 260l'+(i-5)*8+' 186',1,'#ac9c85'))}
  for(const y of [291,344,420])s.push(stem('M0 '+y+'h800',1,'#ac9c85'));
  if(['wedding','mela','campus','yard','gully'].includes(set)){
    s.push(stem('M-10 30Q380 95 810 30',1.8,'#79716e'));
    for(let j=0;j<19;j++){const x=8+j*44,y=31+31*Math.sin(Math.PI*x/800);s.push(path('M'+x+' '+n(y)+'l15 2-8 14z',[red,gold,teal][j%3],'none'))}
  }
  if(['station','balcony','courtyard'].includes(set))s.push(stem('M0 40h800m-800 7h800',3,'#738a8b')+stem('M45 45v201m706-201v201',8,'#778b86'));
  if(set==='bazaar'||set==='mela')for(let x=0;x<800;x+=57)s.push(path('M'+x+' 75h56v14q-29 22-56 0z',x%2?paper:red,'#95776f',1.2));
  if(set==='gully'||set==='yard')s.push(stem('M45 329q176-35 343-22m240-2 100 15',2,paper));
  return s.join('');
}
const backgrounds=new Map();
export function sourceArt(scene,frame,{hideGiveaway=false}={}){
  if(!backgrounds.has(scene.set))backgrounds.set(scene.set,backdrop(scene.set));
  const {a,b,clue,wave}=choreography(scene,frame);
  let extras='';
  if(scene.id==='rain')for(let i=0;i<12;i++){const x=298+(i*37)%178,y=114+(i*23+frame*2)%74;extras+=stem('M'+x+' '+n(y)+'l-3 7',1.9,'#6d9da0')}
  if(scene.id==='guitar'||scene.id==='note')extras+=grp(399,174+wave*2,stem('M-5 0v-10l10-2v9',1.8,teal)+oval(-8,0,3,2,teal)+oval(2,-2,3,2,teal));
  return backgrounds.get(scene.set)+oval(a.x,305,36,5,'#a3917e')+oval(b.x,305,32,4,'#a3917e')+
    extras+actor(scene,0,a.x,a.y)+actor(scene,1,b.x,b.y)+
    (hideGiveaway?'':grp(clue[0],clue[1],giveaway(scene.reveal),1.13,wave*2));
}
export function sceneSvg(scene,frame,rect=FULL,hidden=false){
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[rect.x,rect.y,rect.w,n(heightOf(rect))].join(' ')+'" preserveAspectRatio="xMidYMid meet">'+sourceArt(scene,frame,{hideGiveaway:hidden})+'</svg>';
}

