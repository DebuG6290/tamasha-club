/** Each press assignment has its own two story anchors, visual giveaway and three plausible headlines. */
export const WIDTH = 800;
export const HEIGHT = 450;
export const LAST_FRAME = 59;
export const EDGES = ['top', 'right', 'bottom', 'left'];
export const FULL = { x: 0, y: 0, w: WIDTH };
const records = [
  // id, set, hidden edge, focal prop, partner prop, reveal prop, pose, assigned headline, alternatives, truth
  ['ring','wedding','right','ring','flowers','dogring','kneel','Uncle proposes all over again.','The bride auctions her ring.','Uncle blesses the bouquet.','Bruno is waiting for his golden fetch ring. The flowers happen to be in the shot.'],
  ['encore','wedding','left','bell','trumpet','kulfi','raise','The groom demands an encore.','The trumpeter calls for quiet.','Uncle awards the band a prize.','He rang for the kulfi cart. The trumpeter is waiting for a pista cone.'],
  ['diving','gully','right','mitt','bat','cupball','dive','A one-handed catch saves the match.','The umpire calls a no-ball.','The batter hands in his bat.','The ball has already landed in the chai. The fielder is diving for the saucer.'],
  ['sixer','gully','top','bat','mitt','kiteball','raise','The batter sends a six into the sky.','The keeper signals a wide.','The players salute the umpire.','The red ball is tangled in a kite. The batter is trying to knock it loose.'],
  ['movie','courtyard','left','flowers','ring','clapper','kneel','Two film stars announce their engagement.','A fan asks the star for flowers.','The actors exchange medals.','A crew member holds up the clapperboard for take seven. They have proposed six times today.'],
  ['flying','courtyard','top','cape','camera','pulley','fly','A caped hero flies over the courtyard.','A photographer loses his camera.','The hero bows to his fans.','A pulley and a very tired crew member are lifting the hero for the shot.'],
  ['ovation','stage','top','hat','hands','applaud','bow','The audience gives the star an ovation.','The star conducts the orchestra.','The star awards a hat to a fan.','The stage manager has raised the APPLAUD sign. Even the star is watching for the cue.'],
  ['magic','stage','top','wand','cup','fishing','raise','A magician makes a silver cup float.','A singer wins a silver trophy.','The assistant steals the wand.','A fishing line is taking the weight. Follow it up to the rod.'],
  ['whistle','station','bottom','whistle','flag','dogwhistle','stand','The whistle brings the station to a halt.','The guard waves a runner through.','Two commuters swap tickets.','The guard is teaching his dog to sit. Its lead and biscuit are just out of shot.'],
  ['arrival','station','left','flowers','camera','cutout','reach','A film star gets a platform welcome.','The porter wins a bouquet.','The photographer catches the last train.','The celebrity is a cardboard cutout with a folding stand. It travels with the bookstall.'],
  ['medal','campus','bottom','medal','hands','chocolates','raise','The gold medallist takes a bow.','The dean returns a lost pendant.','The winner hands back the prize.','A box of chocolate medals is open at their feet. This one is already losing its foil.'],
  ['degree','campus','right','roll','book','rollcart','reach','The dean presents the first degree.','A student reads the lunch menu.','The lecturer asks for an autograph.','The convocation lunch counter is serving paper-wrapped kathi rolls. The dean ordered two.'],
  ['scales','bazaar','bottom','weight','clipboard','foam','raise','A shopper breaks the lifting record.','A vendor auctions an antique weight.','The referee checks the bill.','The discarded packaging says FOAM. The photographer left the matching hollow weight on the floor.'],
  ['bids','bazaar','left','gavel','card','token','raise','The last bidder wins the auction.','The vendor opens a new shop.','A customer demands a refund.','The number board is calling the next customer. It is a token queue for onions.'],
  ['feast','kitchen','right','cloche','mic','tiffins','reach','The TV chef unveils a signature dish.','The host takes a lunch order.','The chef wins a silver microphone.','A home cook is passing the finished dish through the hatch. The chef has only lifted the lid.'],
  ['cake','kitchen','bottom','knife','cake','cakebase','reach','The family cuts the wedding cake.','The baker counts the candles.','The host hides a birthday gift.','The decorated tiers stand on a cardboard support stamped DISPLAY. Dessert is still in the kitchen.'],
  ['charmer','mela','left','flute','rope','winder','stand','The flute makes a cobra dance.','The flautist teaches a dance step.','A juggler drops his rope.','The swaying shape is a painted rope. Someone out of frame is turning the handle.'],
  ['strong','mela','bottom','barbell','hands','pump','raise','The strongman lifts a monster barbell.','The judges call a false start.','A spectator borrows the weights.','A foot pump and its hose are inflating the barbell. Listen for the squeak.'],
  ['rain','balcony','top','mic','umbrella','watering','stand','The reporter braves the first monsoon shower.','The neighbours trade umbrellas.','The reporter announces a heatwave.','A gardener on the balcony is watering the plants. The forecast downstairs is extremely local.'],
  ['captain','balcony','bottom','wheel','flag','pool','stand','A captain pilots the rescue boat.','The sailor flags down a taxi.','Two neighbours rehearse a salute.','The whole ship fits inside a paddling pool. The rubber duck is the only passenger.'],
  ['guitar','music','left','guitar','mic','cassette','stand','A guitarist plays the solo of his life.','The singer hands back the microphone.','The band takes its final bow.','The cassette player is running and the guitar lead is loose. The solo was on side B.'],
  ['note','music','right','mic','music','kettle','stand','The singer holds an impossible high note.','The conductor calls for silence.','The singer reads a request.','The kettle behind the sound desk is whistling. The singer is as surprised as the audience.'],
  ['finish','yard','right','ribbon','watch','fabric','run','A sprinter breaks the finish tape.','The timekeeper loses the stopwatch.','The runner presents a medal.','The tailor is measuring ribbon by the metre. The runner has taken the loose end.'],
  ['champion','yard','top','cup','medal','dogshow','raise','The club awards its championship trophy.','The coach replaces a lost medal.','The captain challenges the referee.','Look up at the BEST IN SHOW banner with its paw print. The real champion has four legs.']
];
export const SCENES = Object.fromEntries(records.map(([id,set,side,first,second,reveal,pose,...copy]) => [
  id,{id,set,side,first,second,reveal,pose,headlines:copy.slice(0,3),truth:copy[3]}
]));
export const TUTORIAL = {
  id:'annual-day',set:'school',side:'bottom',headlines:['Dadi stops the 8:15 express with one hand.','Dadi waves goodbye to the driver.','Dadi races the train down the platform.'],
  truth:'Two schoolchildren are carrying a cardboard locomotive. Dadi is cueing their entrance.'
};
export const SCENE_IDS=Object.keys(SCENES);
export const sceneById=id=>id===TUTORIAL.id?TUTORIAL:SCENES[id];
export const heightOf=rect=>rect.w*HEIGHT/WIDTH;
export const limit=(v,a,b)=>Math.max(a,Math.min(b,v));
export function fitCamera(x,y,width){
  const w=Math.round(limit(width,272,624));
  return {x:Math.round(limit(x,0,WIDTH-w)),y:Math.min(Math.round(limit(y,0,HEIGHT-heightOf({w}))),Math.floor(HEIGHT-heightOf({w}))),w};
}
const defaults={top:[182,133,435],right:[119,82,408],bottom:[183,53,431],left:[269,84,417]};
export function defaultShot(scene){
  if(scene.id===TUTORIAL.id)return {frame:23,crop:{x:150,y:78,w:444}};
  const [x,y,w]=defaults[scene.side];
  return {frame:24,crop:{x,y,w}};
}
const origins={top:[410,57],right:[672,214],bottom:[398,381],left:[113,214]};
export function choreography(scene,frame){
  const progress=frame/LAST_FRAME;
  const phase=Math.sin(progress*Math.PI*2);
  const lift=Math.sin(progress*Math.PI);
  const energetic=['run','fly','dive'].includes(scene.pose);
  return {
    a:{x:317+phase*(energetic?22:6),y:236-lift*(energetic?18:5)},
    b:{x:469-phase*8,y:234+phase*4},
    clue:origins[scene.side], wave:phase
  };
}
export function evidence(scene,frame){
  if(scene.id===TUTORIAL.id)return {anchors:[[330,194,14],[400,246,12]],clue:[411,348,185,37]};
  const {a,b,clue}=choreography(scene,frame);
  return {anchors:[[a.x+38,a.y-(scene.pose==='raise'?45:23),21],[b.x-40,b.y-22,20]],clue:[clue[0]-75,clue[1]-48,150,96]};
}
export function assess(scene,frame,r){
  if(!r||!Number.isInteger(frame)||frame<0||frame>LAST_FRAME||![r.x,r.y,r.w].every(Number.isInteger)||
    r.w<272||r.w>624||r.x<0||r.y<0||r.x+r.w>WIDTH||r.y+heightOf(r)>HEIGHT)return {error:'Keep the frame on the photograph.'};
  const {anchors,clue:[x,y,w,h]}=evidence(scene,frame), bottom=r.y+heightOf(r),right=r.x+r.w;
  if(!anchors.every(([cx,cy,p])=>cx-p>=r.x&&cx+p<=right&&cy-p>=r.y&&cy+p<=bottom))return {error:'Keep both marked story details in your frame.'};
  const outside=[y+h<=r.y,x>=right,y>=bottom,x+w<=r.x];
  if(outside.filter(Boolean).length!==1)return {error:'Leave the whole giveaway beyond one edge.'};
  return {edge:EDGES[outside.indexOf(true)]};
}

