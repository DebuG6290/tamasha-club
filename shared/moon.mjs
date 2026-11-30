export const FAMILIES = ['Sky', 'Sound', 'Garden', 'Time'];
export const OBJECTS = {
  drizzle: { name: 'Indoor Drizzle', family: 'Sky', stamp: 2, note: 'For flats without a forecast.' },
  moon: { name: 'Pocket Moon', family: 'Sky', stamp: 4, note: 'Hand luggage only.' },
  echo: { name: 'Spare Echo', family: 'Sound', stamp: 1, note: 'Replies one second late.' },
  applause: { name: 'Applause in a Jar', family: 'Sound', stamp: 5, note: 'Open after small victories.' },
  cactus: { name: 'Off-Duty Cactus', family: 'Garden', stamp: 0, note: 'Refuses weekend work.' },
  fern: { name: 'Walking Fern', family: 'Garden', stamp: 6, note: 'Always asks for an aisle seat.' },
  minute: { name: 'Borrowed Minute', family: 'Time', stamp: 1, note: 'Please return promptly.' },
  tuesday: { name: 'Bottled Tuesday', family: 'Time', stamp: 5, note: 'Best before Wednesday.' }
};
export const ORDERS = [
  { name: 'Roof concert', families: ['Sky', 'Sound'] },
  { name: 'Rooftop greenhouse', families: ['Sky', 'Garden'] },
  { name: 'Eclipse appointment', families: ['Sky', 'Time'] },
  { name: 'Singing greenhouse', families: ['Sound', 'Garden'] },
  { name: 'Midnight encore', families: ['Sound', 'Time'] },
  { name: 'Patient gardener', families: ['Garden', 'Time'] }
];

export function newShift({ random = Math.random, opener } = {}) {
  const deck = Object.keys(OBJECTS);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const first = opener ?? Math.floor(random() * 2);
  return {
    opener: first, pricer: first, phase: 'offer', shelf: [deck.pop()], deck,
    orders: [0, 1].map(() => Math.floor(random() * ORDERS.length)),
    cabinets: [[], []], tabs: [0, 0], offer: null, receipts: []
  };
}

export function breakdown(cards, tab = 0, orderId = null) {
  const counts = Object.fromEntries(FAMILIES.map(family => [family, 0]));
  let stamps = 0;
  for (const id of cards) {
    const card = OBJECTS[id];
    counts[card.family]++;
    stamps += card.stamp;
  }
  const pairs = 4 * FAMILIES.filter(family => counts[family] === 2).length;
  const order = ORDERS[orderId]?.families.every(family => counts[family] > 0) ? 5 : 0;
  return { stamps, pairs, tab, order, total: stamps + pairs + tab + order };
}

export function playMove(game, seat, move) {
  if (game.phase === 'offer') {
    if (seat !== game.pricer || move.type !== 'offer') throw Error('It is the other clerk’s turn.');
    if (!game.shelf.includes(move.item)) throw Error('Select an object on the counter.');
    if (!Number.isInteger(move.price) || move.price < 0 || move.price > 5) throw Error('Choose a whole price from 0 to 5.');
    game.offer = { item: move.item, price: move.price };
    game.phase = 'choose';
    return;
  }
  if (game.phase !== 'choose' || seat === game.pricer || move.type !== 'choose') throw Error('This decision is already closed.');
  if (typeof move.buy !== 'boolean') throw Error('Choose which clerk buys the object.');
  const { item, price } = game.offer;
  const buyer = move.buy ? seat : game.pricer;
  game.cabinets[buyer].push(item);
  game.tabs[buyer] -= price;
  game.tabs[1 - buyer] += price;
  game.receipts.push({ turn: game.receipts.length + 1, pricer: game.pricer, buyer, item, price });
  game.shelf.splice(game.shelf.indexOf(item), 1);
  while (game.shelf.length < 2 && game.deck.length) game.shelf.push(game.deck.pop());
  game.offer = null;
  game.pricer = 1 - game.pricer;
  game.phase = game.receipts.length === 8 ? 'closed' : 'offer';
}

export function viewShift(game, seat) {
  const closed = game.phase === 'closed';
  return {
    seat, opener: game.opener, pricer: game.pricer, phase: game.phase,
    shelf: [...game.shelf], remaining: game.deck.length, offer: game.offer && { ...game.offer },
    order: game.orders[seat], cabinets: game.cabinets.map(cards => [...cards]),
    tabs: [...game.tabs], receipts: game.receipts.map(receipt => ({ ...receipt })),
    scores: game.cabinets.map((cards, index) => breakdown(cards, game.tabs[index], closed ? game.orders[index] : null)),
    ...(closed ? { orders: [...game.orders] } : {})
  };
}

export function closingMoment(view) {
  if (!view.orders) return null;
  const cards = [[], []];
  for (const receipt of view.receipts) {
    const { buyer, item } = receipt;
    cards[buyer].push(item);
    if (breakdown(cards[buyer], 0, view.orders[buyer]).order) return { receipt, order: view.orders[buyer] };
  }
  return { receipt: view.receipts.at(-1), order: null };
}

function valueOf(cards, item, order) {
  return breakdown([...cards, item], 0, order).total - breakdown(cards, 0, order).total;
}

export function practiceMove(view, random = Math.random) {
  const us = view.seat;
  const values = item => {
    const mine = valueOf(view.cabinets[us], item, view.order);
    const theirs = ORDERS.reduce((sum, _, i) => sum + valueOf(view.cabinets[1 - us], item, i), 0) / ORDERS.length;
    return [mine, theirs];
  };
  if (view.phase === 'choose') {
    const [mine, theirs] = values(view.offer.item);
    const margin = mine + theirs - 4 * view.offer.price;
    return { type: 'choose', buy: margin > 0 || (margin === 0 && random() < 0.5) };
  }
  let best = -Infinity;
  const options = [];
  for (const item of view.shelf) {
    const [mine, theirs] = values(item);
    for (let price = 0; price <= 5; price++) {
      const margin = Math.min(2 * price - theirs, mine - 2 * price);
      if (margin > best) { best = margin; options.length = 0; }
      if (margin === best) options.push({ type: 'offer', item, price });
    }
  }
  return options[Math.floor(random() * options.length)];
}
