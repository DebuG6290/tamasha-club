// Category Dash: everyone gets a category, types one answer, unique answers score higher.

const CATEGORIES = [
  {label:'Chaat break',hint:'Golgappa, samosa, bhel puri...'},
  {label:'Ghar ki cheezein',hint:'Pressure cooker, TV remote, steel dabba...'},
  {label:'Bahar chalte hain',hint:'Cinema, railway station, beach, airport...'},
  {label:'Getting around',hint:'Auto, cycle, metro, scooter, train...'},
  {label:'Sweet tooth',hint:'Jalebi, gulab jamun, rasgulla, kulfi...'},
  {label:'Chhutti ka plan',hint:'Picnic, road trip, camping, movie night...'},
  {label:'Shaadi scenes',hint:'Baraat, buffet, mehendi, DJ, stage sofa...'},
  {label:'School memories',hint:'Lunch box, blackboard, homework, PT period...'},
  {label:'Bollywood titles',hint:'Films you can quote every line of.'},
  {label:'Cricket terms',hint:'Bowling, batting, fielding words.'},
  {label:'Street food',hint:'Chole bhature, pani puri, vada pav, momos...'},
  {label:'Indian festivals',hint:'Diwali, Holi, Eid, Pongal, Baisakhi...'},
  {label:'Things in a fridge',hint:'What do you reach for first?'},
  {label:'Superheroes',hint:'Marvel, DC, desi — cape wearers.'},
  {label:'Desi brands',hint:'Amul, Parle-G, Havells, Natraj...'},
  {label:'Nasta items',hint:'The real reason we look forward to evening.'},
  {label:'Travel destinations',hint:'Beaches, mountains, cities, heritage.'},
  {label:'Things Virat Kohli would say',hint:'On the field, off the field, very intense.'},
  {label:'Things in a Mumbai local',hint:'The full experience.'},
  {label:'Board games & carrom',hint:'Ludo, Snakes & Ladders, carrom, chess.'},
  {label:'Things you find at a railway station',hint:'Platform food, chai, hawkers, announcements.'},
  {label:'TV shows you binge',hint:'Daily soaps, Netflix, childhood cartoons.'},
  {label:'Indian snacks',hint:'Namkeen, chakna, bhujia, sev...'},
  {label:'Things in a mall',hint:'Food court, arcade, fitting rooms, parking.'},
  {label:'Breakfast foods',hint:'Idli, dosa, paratha, poha, upma...'},
  {label:'Things at a wedding',hint:'The baraat, the buffet, the dance floor.'},
  {label:'Indian cars',hint:'Maruti, Tata, Mahindra, Hyundai...'},
  {label:'Things in a classroom',hint:'Blackboard, chalk, duster, homework.'},
  {label:'Festival sweets',hint:'Laddoo, barfi, peda, gujiya, modak...'},
  {label:'Things in a park',hint:'Morning walkers, benches, dogs, joggers.'},
  {label:'School subjects',hint:'Maths, science, SST, Hindi, English.'},
  {label:'Things you buy on a road trip',hint:'Snacks, water, music, sunglasses.'},
  {label:'Indian cricketers (past)',hint:'Sachin, Dravid, Ganguly, Dhoni...'},
  {label:'Things at the beach',hint:'Sand, waves, umbrella, coconut water.'},
  {label:'Cold drinks',hint:'Coca-Cola, Thumbs Up, Sprite, Limca...'},
  {label:'Things in a temple',hint:'Bells, flowers, prasad, aartis.'},
  {label:'Indian dance forms',hint:'Bharatanatyam, Kathak, Bhangra, Odissi...'},
  {label:'Things at a cricket stadium',hint:'Cheering, chants, sixes, boundaries.'},
  {label:'Indian fashion',hint:'Saree, kurta, sherwani, lehenga, dhoti.'},
  {label:'Things in a chemistry lab',hint:'Bunsen burner, test tube, beaker...'},
  {label:'Things you do on a Sunday',hint:'Sleep, family, food, maybe a walk.'},
  {label:'Indian mythology',hint:'Ramayana, Mahabharata, gods, goddesses.'},
  {label:'Things at a wedding sangeet',hint:'DJ, performances, dhol, choreography.'},
  {label:'Popular memes',hint:'The ones you send in every group chat.'},
  {label:'Things in a tea shop',hint:'Chai, biscuit, adda, newspaper.'},
  {label:'Indian street games',hint:'Gilli danda, kho kho, kabaddi, lagori.'},
  {label:'Things you find in a handbag',hint:'The essentials and ten other things.'},
];

export const CATEGORY_ROUNDS = 8;
export const CATEGORY_SECONDS = {answer:20, reveal:8};

export function makeCategory(players, random = Math.random) {
  if (players.length < 2) throw Error('Bring at least two players, or add demo players.');
  const indices = [];
  const used = new Set();
  while (indices.length < CATEGORY_ROUNDS) {
    const i = Math.floor(random() * CATEGORIES.length);
    if (!used.has(i)) { used.add(i); indices.push(i); }
  }
  const g = {
    kind: 'category',
    round: 1,
    total: CATEGORY_ROUNDS,
    epoch: 0,
    step: 'answer',
    categories: indices.map(i => CATEGORIES[i]),
    inputs: {},
    scores: Object.fromEntries(players.map(p => [p.id, 0])),
    outcome: null,
    done: false,
  };
  return g;
}

export function categorySeconds(g) {
  return g.step === 'answer' ? CATEGORY_SECONDS.answer : CATEGORY_SECONDS.reveal;
}

export function advanceCategory(g) {
  if (g.step === 'reveal') {
    if (g.round >= g.total) { g.done = true; return; }
    g.round++;
    g.step = 'answer';
    g.inputs = {};
    g.outcome = null;
    g.epoch++;
  } else if (g.step === 'answer') {
    // Score the round.
    const cat = g.categories[g.round - 1];
    const answers = Object.entries(g.inputs).map(([id, text]) => ({ id, text: String(text).trim().toLowerCase() }));
    const counts = {};
    for (const a of answers) { if (a.text) counts[a.text] = (counts[a.text] || 0) + 1; }
    const rows = answers.map(a => {
      const unique = a.text && counts[a.text] === 1;
      const points = a.text ? (unique ? 10 : 5) : 0;
      g.scores[a.id] += points;
      return { id: a.id, text: a.text || '(no answer)', points, unique, count: counts[a.text] || 0 };
    });
    g.outcome = { category: cat.label, rows, totalEntries: answers.filter(a => a.text).length };
    g.step = 'reveal';
    g.epoch++;
  }
}

export function categoryAction(g, id, a) {
  if (g.done || g.step !== 'answer') throw Error('Wait for the next round.');
  if (g.inputs[id]) throw Error('Your answer is locked.');
  if (a.type !== 'answer' || typeof a.text !== 'string') throw Error('Type one answer.');
  if (a.text.length > 40) throw Error('Keep it under 40 characters.');
  if (!a.text.trim()) throw Error('Type something.');
  g.inputs[id] = a.text.trim();
}

export function categoryBotAction(g, players) {
  const available = players.filter(p => p.bot && !g.inputs[p.id]);
  if (!available.length) return false;
  const cat = g.categories[g.round - 1];
  const hint = cat.hint || cat.label;
  // Pick a word from the hint or label.
  const words = hint.split(/[\s,]+/).filter(w => w.length > 2);
  const p = available[Math.floor(Math.random() * available.length)];
  const answer = words.length ? words[Math.floor(Math.random() * words.length)] : 'Something';
  g.inputs[p.id] = answer.charAt(0).toUpperCase() + answer.slice(1).toLowerCase();
  return true;
}

export function categoryView(g) {
  const cat = g.categories[g.round - 1];
  return {
    kind: g.kind,
    round: g.round,
    total: g.total,
    epoch: g.epoch,
    step: g.step,
    done: g.done,
    category: cat,
    scores: { ...g.scores },
    outcome: g.outcome,
  };
}

export function categoryStandings(g, players) {
  const rows = players.map(p => ({ id: p.id, ids: [p.id], score: g.scores[p.id], detail: `${g.scores[p.id]} points · ${Object.keys(g.inputs).includes(p.id) ? 'answered' : 'missed'}` }));
  rows.sort((a, b) => b.score - a.score);
  rows.forEach((r, i) => { r.rank = i && r.score === rows[i - 1].score ? rows[i - 1].rank : i + 1; });
  return rows;
}
