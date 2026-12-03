// ITEMS below is FICTIONAL demo data (dataset 'demo'). REAL_ITEMS further down is information the restaurants
// themselves published (dataset 'real'), with the source link and the date we read it.
import { REAL_MENU_ITEMS } from './seed-real-menus.js';
export const SEED_VERSION = 4;

// Which questions each food category asks.
export const CATEGORIES = {
  fries:  { label: 'Fries',  dims: ['cut', 'texture', 'seasoning', 'topping'] },
  burger: { label: 'Burgers', dims: ['patty', 'cheese', 'sauce', 'bun'] },
  drink:  { label: 'Drinks', dims: ['drink', 'ice', 'fizz'] },
  mac:    { label: 'Mac & cheese', dims: ['mac'] },
};

export const DIMENSIONS = {
  cut:       { label: 'Cut',        values: ['shoestring', 'standard', 'thick', 'waffle', 'crinkle'] },
  texture:   { label: 'Texture',    values: ['crispy', 'soft'] },
  seasoning: { label: 'Seasoning',  values: ['none', 'salt only', 'spiced'] },
  topping:   { label: 'Topping',    values: ['none', 'cheese', 'chili'] },
  patty:     { label: 'Patty',      values: ['seasoned beef', 'unseasoned beef', 'turkey', 'plant-based (Beyond or other vegan)'] },
  cheese:    { label: 'Cheese',     values: ['none', 'american'] },
  sauce:     { label: 'Sauce',      values: ['ketchup only', 'special sauce', 'mustard'] },
  bun:       { label: 'Bun',        values: ['plain', 'sesame'] },
  drink:     { label: 'Drink',      values: ['Coke', 'Pepsi', 'Sprite', '7-Up', 'Mountain Dew', 'fruit punch', 'sweet tea', 'lemonade', 'Hi-C', 'Coca-Cola Freestyle'] },
  ice:       { label: 'Ice',        values: ['none', 'light', 'regular'] },
  fizz:      { label: 'Fizz',       values: ['still', 'sparkling'] },
  mac:       { label: 'Has mac & cheese', values: ['yes', 'no'] },
};

// Evidence kinds shown in the "why?" panel. Every kind here is a fictional demo fixture.
export const EVIDENCE_KINDS = {
  menu: 'Menu listing (fictional demo)',
  report: 'Diner report (fictional demo)',
  official: "The restaurant's own published information",
  secondary: 'Third-party report (not the restaurant)',
};

// claims: only the dimensions we "know". A missing dimension is UNKNOWN, never assumed.
//   A claim can be a list ("this place offers any of these"), e.g. a fountain lineup or the patties a chain sells.
// openList: true = the claim list is what we confirmed, not the whole menu, so anything not listed stays UNKNOWN
//   (without it, a value outside the list is a MISMATCH, which is right for a single dish).
// notOffered: { dim: [values] } = the place's own full menu shows these are not sold. Allowed only when the
//   evidence is a menu listing ('official' or demo 'menu') and evidence.menuUrl names that menu (real data).
//   A third-party or diner report can never make something "not offered"; it stays unknown.
// evidence: omit for "no evidence on file". fryer: dedicated | shared | (omit = unknown)
export const ITEMS = [
  // ---- fries
  { id: 'f01', cat: 'fries', name: 'Plain Jane Shoestrings', place: 'Plain Jane Diner',
    claims: { cut: 'shoestring', texture: 'crispy', seasoning: 'none', topping: 'none' },
    evidence: { kind: 'menu', checked: '2026-11-12', note: 'Demo menu says "unsalted on request"' }, fryer: 'dedicated' },
  { id: 'f02', cat: 'fries', name: 'Checkerboard Classic Fries', place: 'Checkerboard Grill',
    claims: { cut: 'standard', texture: 'crispy', seasoning: 'salt only', topping: 'none' },
    evidence: { kind: 'menu', checked: '2026-11-14', note: 'Demo menu lists salt only' }, fryer: 'shared' },
  { id: 'f03', cat: 'fries', name: 'Waffle Wonders', place: 'Checkerboard Grill',
    claims: { cut: 'waffle', texture: 'crispy', seasoning: 'spiced', topping: 'none' },
    evidence: { kind: 'menu', checked: '2026-11-14', note: 'Demo menu lists house spice mix' }, fryer: 'shared' },
  { id: 'f04', cat: 'fries', name: 'Chili Cheese Mountain', place: 'Ketchup & Co.',
    claims: { cut: 'thick', texture: 'soft', seasoning: 'spiced', topping: 'chili' },
    evidence: { kind: 'menu', checked: '2026-11-10', note: 'Demo menu lists chili topping' }, fryer: 'shared' },
  { id: 'f05', cat: 'fries', name: 'Mystery Basket Fries', place: 'Ketchup & Co.',
    claims: { cut: 'standard', texture: 'crispy' },
    evidence: { kind: 'report', checked: '2026-11-08', note: 'One diner report; seasoning not stated' } },
  { id: 'f06', cat: 'fries', name: 'Crinkle Crunch', place: 'Plain Jane Diner',
    claims: { cut: 'crinkle', texture: 'crispy', seasoning: 'none', topping: 'none' },
    evidence: { kind: 'report', checked: '2026-11-09', note: 'Diner report says plain' }, fryer: 'dedicated' },
  { id: 'f07', cat: 'fries', name: 'Soft Steak Fries', place: 'Sunny Side Counter',
    claims: { cut: 'thick', texture: 'soft', seasoning: 'salt only', topping: 'none' },
    evidence: { kind: 'menu', checked: '2026-11-11', note: 'Demo menu' } },
  { id: 'f08', cat: 'fries', name: 'Back-of-Menu Fries', place: 'Sunny Side Counter',
    claims: { cut: 'shoestring', seasoning: 'none' } },
  { id: 'f09', cat: 'fries', name: 'Thin & Crispy (unsalted on request)', place: 'Sunny Side Counter',
    claims: { cut: 'shoestring', texture: 'crispy', seasoning: 'salt only', topping: 'none' },
    requests: { seasoning: ['none'] },
    evidence: { kind: 'menu', checked: '2026-11-13', note: 'Demo menu lists unsalted option' }, fryer: 'shared' },
  // ---- burgers
  { id: 'b01', cat: 'burger', name: 'Ketchup-Only Cheeseburger', place: 'Ketchup & Co.',
    claims: { patty: 'seasoned beef', cheese: 'american', sauce: 'ketchup only', bun: 'sesame' },
    evidence: { kind: 'menu', checked: '2026-11-10', note: 'Demo menu' }, fryer: 'dedicated' },
  { id: 'b02', cat: 'burger', name: 'Plain Hamburger', place: 'Plain Jane Diner',
    claims: { cheese: 'none', sauce: 'ketchup only', bun: 'plain' },
    evidence: { kind: 'menu', checked: '2026-11-12', note: 'Demo menu' } },
  { id: 'b03', cat: 'burger', name: 'Special Sauce Stack', place: 'Checkerboard Grill',
    claims: { patty: 'seasoned beef', cheese: 'american', sauce: 'special sauce', bun: 'sesame' },
    evidence: { kind: 'menu', checked: '2026-11-14', note: 'Demo menu' } },
  { id: 'b04', cat: 'burger', name: 'Mustard Melt', place: 'Sunny Side Counter',
    claims: { patty: 'turkey', cheese: 'american', sauce: 'mustard', bun: 'plain' },
    evidence: { kind: 'report', checked: '2026-11-07', note: 'Diner report' } },
  { id: 'b05', cat: 'burger', name: 'Mystery Slider', place: 'Sunny Side Counter',
    claims: { bun: 'plain' } },
  { id: 'b06', cat: 'burger', name: 'Garden Gate Plant Burger', place: 'Sunny Side Counter',
    claims: { patty: 'plant-based (Beyond or other vegan)', cheese: 'none', sauce: 'ketchup only', bun: 'plain' },
    evidence: { kind: 'menu', checked: '2026-12-03', note: 'Demo menu lists a plant-based patty' } },
  { id: 'b08', cat: 'burger', name: 'Burger patties', place: 'Checkerboard Grill',
    claims: { patty: ['seasoned beef'] }, notOffered: { patty: ['turkey', 'plant-based (Beyond or other vegan)'] }, openList: true,
    evidence: { kind: 'menu', checked: '2026-12-03', note: 'Demo menu lists beef burgers only' } },
  { id: 'b07', cat: 'burger', name: 'Plain Jane Turkey Burger', place: 'Plain Jane Diner',
    claims: { patty: 'turkey', cheese: 'none', bun: 'plain' },
    evidence: { kind: 'report', checked: '2026-12-03', note: 'Diner report; sauce not stated' } },
  // ---- drinks
  { id: 'd01', cat: 'drink', name: 'Cola, No Ice', place: 'Plain Jane Diner',
    claims: { drink: 'Coke', ice: 'none', fizz: 'sparkling' },
    evidence: { kind: 'menu', checked: '2026-11-12', note: 'Demo menu: "no ice on request"' } },
  { id: 'd02', cat: 'drink', name: 'Lemonade, Regular Ice', place: 'Checkerboard Grill',
    claims: { drink: 'lemonade', ice: 'regular', fizz: 'still' },
    evidence: { kind: 'menu', checked: '2026-11-14', note: 'Demo menu' } },
  { id: 'd03', cat: 'drink', name: 'Mystery Soda', place: 'Ketchup & Co.',
    claims: { fizz: 'sparkling' },
    evidence: { kind: 'report', checked: '2026-11-06', note: 'Ice level not stated' } },
  { id: 'd04', cat: 'drink', name: 'Light-Ice Iced Tea', place: 'Sunny Side Counter',
    claims: { drink: 'sweet tea', ice: 'light', fizz: 'still' } },
  { id: 'd05', cat: 'drink', name: 'Freestyle Machine Pour', place: 'Checkerboard Grill',
    claims: { drink: 'Coca-Cola Freestyle', fizz: 'sparkling' },
    evidence: { kind: 'menu', checked: '2026-12-03', note: 'Demo menu: self-serve Freestyle machine; ice is up to you' } },
  { id: 'd06', cat: 'drink', name: 'Hi-C Fruit Punch', place: 'Ketchup & Co.',
    claims: { drink: 'Hi-C', ice: 'regular', fizz: 'still' },
    evidence: { kind: 'menu', checked: '2026-12-03', note: 'Demo menu' } },
  { id: 'd07', cat: 'drink', name: 'Pepsi Fountain', place: 'Sunny Side Counter',
    claims: { drink: 'Pepsi', fizz: 'sparkling' },
    evidence: { kind: 'report', checked: '2026-12-03', note: 'Diner report; ice level not stated' } },
  { id: 'd08', cat: 'drink', name: 'Sprite, No Ice', place: 'Plain Jane Diner',
    claims: { drink: 'Sprite', ice: 'none', fizz: 'sparkling' },
    evidence: { kind: 'menu', checked: '2026-12-03', note: 'Demo menu: "no ice on request"' } },
  { id: 'd09', cat: 'drink', name: 'Fountain drinks', place: 'Plain Jane Diner',
    claims: { drink: ['Coke', 'Sprite', 'lemonade'] }, notOffered: { drink: ['Pepsi', 'Mountain Dew'] }, openList: true,
    evidence: { kind: 'menu', checked: '2026-12-03', note: 'Demo drinks menu lists Coke, Sprite and lemonade; no Pepsi products' } },
  { id: 'd10', cat: 'drink', name: 'Fountain drinks', place: 'Sunny Side Counter',
    claims: { drink: ['Pepsi'] }, notOffered: { drink: ['Coke'] }, openList: true,
    evidence: { kind: 'report', checked: '2026-12-03', note: 'Diner report only, so "not offered" is ignored (needs a menu)' } },
  // ---- mac & cheese (just yes or no for now)
  { id: 'm01', cat: 'mac', name: 'Mac & cheese', place: 'Plain Jane Diner',
    claims: { mac: 'yes' }, evidence: { kind: 'menu', checked: '2026-12-03', note: 'Demo menu lists mac & cheese' } },
  { id: 'm02', cat: 'mac', name: 'Mac & cheese', place: 'Checkerboard Grill',
    claims: { mac: 'yes' }, evidence: { kind: 'report', checked: '2026-12-03', note: 'Diner report' } },
  { id: 'm03', cat: 'mac', name: 'Mac & cheese', place: 'Ketchup & Co.',
    claims: { mac: 'no' }, notOffered: { mac: ['yes'] }, evidence: { kind: 'menu', checked: '2026-12-03', note: 'Not on the demo menu' } },
  { id: 'm04', cat: 'mac', name: 'Mac & cheese', place: 'Sunny Side Counter',
    claims: {} },
];

// Preset profiles for the demo buttons. Users can edit every value.
export const PRESETS = {
  fries:  { 'Just fries, I said plain': { cut: 'shoestring', texture: 'crispy', seasoning: 'none', topping: 'none' } },
  burger: { 'Only ketchup': { sauce: 'ketchup only' }, 'Unseasoned beef': { patty: 'unseasoned beef' }, 'Turkey patty': { patty: 'turkey' }, 'Beyond / vegan patty': { patty: 'plant-based (Beyond or other vegan)' } },
  drink:  { 'No ice': { ice: 'none' }, 'Pepsi': { drink: 'Pepsi' }, 'Coca-Cola Freestyle': { drink: 'Coca-Cola Freestyle' } },
  mac:    { 'Has mac & cheese': { mac: 'yes' } },
};

// ---- REAL data: read from each restaurant's own pages on 2026-11-21. Only what was actually published is
// recorded; everything else is left out so it shows as UNKNOWN. Recipes and kitchens vary by location and change over time.
const READ_ON = '2026-11-21';
export const REAL_ITEMS = [
  { id: 'r01', cat: 'fries', name: 'Five Guys Style Fries', place: 'Five Guys',
    claims: { seasoning: 'salt only', topping: 'none' },
    fryer: 'dedicated', fryerSource: { kind: 'official', url: 'https://www.fiveguys.com/support-hub/faqs/', note: 'US FAQ: fries are only fried in refined peanut oil using fryers that cook absolutely nothing else; fries are the only item cooked in peanut oil. Read 2026-11-21. Peanut oil and open peanut containers are still a peanut-allergy risk.' },
    evidence: { kind: 'official', checked: READ_ON,
      url: 'https://fiveguys.com/-/media/public-site/files/allergen-ingredients-and-nutrition-info/five-guys-us-nutrition--allergen-guide-english.pdf',
      note: 'US guide lists potatoes, refined peanut oil and salt. Cooked in 100% peanut oil. Cut shape and fryer sharing are not stated in the US pages we read (the UK site says dedicated fryers; US not confirmed).' } },
  { id: 'r02', cat: 'fries', name: 'Five Guys Cajun Style Fries', place: 'Five Guys',
    claims: { seasoning: 'spiced', topping: 'none' },
    fryer: 'dedicated', fryerSource: { kind: 'official', url: 'https://www.fiveguys.com/support-hub/faqs/', note: 'US FAQ: fries are only fried in refined peanut oil using fryers that cook absolutely nothing else; fries are the only item cooked in peanut oil. Read 2026-11-21. Peanut oil and open peanut containers are still a peanut-allergy risk.' },
    evidence: { kind: 'official', checked: READ_ON,
      url: 'https://fiveguys.com/-/media/public-site/files/allergen-ingredients-and-nutrition-info/five-guys-us-nutrition--allergen-guide-english.pdf',
      note: 'US guide lists a Cajun seasoning blend on top of the salted fries. Cooked in 100% peanut oil.' } },
  { id: 'r03', cat: 'fries', name: 'World Famous Fries', place: "McDonald's (US)",
    claims: { seasoning: 'salt only', topping: 'none' }, requests: { seasoning: ['none'] },
    evidence: { kind: 'official', checked: READ_ON,
      url: 'https://www.mcdonalds.com/us/en-us/about-our-food/our-food-your-questions/snacks-and-sides.html',
      note: 'Salt is added after cooking. They say you can ask for no salt, with a small amount possibly transferred from the bin or scoop. Cut shape and fryer sharing not stated there.' } },
  { id: 'r04', cat: 'fries', name: 'Waffle Potato Fries', place: 'Chick-fil-A',
    claims: { cut: 'waffle', seasoning: 'salt only', topping: 'none' },
    evidence: { kind: 'official', checked: READ_ON,
      url: 'https://www.chick-fil-a.com/menu/sides/chick-fil-a-waffle-potato-fries',
      note: 'Menu page: waffle-cut potatoes cooked in canola oil, sprinkled with sea salt. Ingredients vary by location, so check your restaurant. Fryer sharing not stated.' } },
  { id: 'r05', cat: 'fries', name: 'Natural-Cut Fries with Sea Salt', place: "Wendy's (US)",
    claims: { seasoning: 'salt only', topping: 'none' },
    fryer: 'shared', fryerSource: { kind: 'secondary', url: 'https://www.vrg.org/blog/?p=1818', note: 'A Vegetarian Resource Group page quoting Wendys allergen wording: cooked in the same oil as items containing wheat, egg, milk and fish (where available). Not read on wendys.com.' },
    evidence: { kind: 'official', checked: READ_ON,
      url: 'https://wendys.com/hot-crispy-fries',
      note: "Wendy's says natural-cut, skin-on potatoes, vegetable oil and sea salt. That cut is not one of the shapes we track, so cut stays unknown. Fryer sharing not stated there." } },
  { id: 'r06', cat: 'fries', name: 'Crinkle Cut Fries', place: 'Shake Shack',
    claims: { cut: 'crinkle', topping: 'none' },
    fryerSource: { kind: 'secondary', url: 'https://www.foodrepublic.com/1857152/fast-food-chain-gluten-free-fries/', note: 'Sources conflict: Food Republic says a dedicated basket; ntro.it.com says a shared fryer. No Shake Shack statement found, so unknown.' },
    evidence: { kind: 'secondary', checked: READ_ON,
      url: 'https://www.mspairport.com/sites/default/files/attachments/Menu_ShakeShack.pdf',
      note: 'The crinkle-cut name comes from a Shake Shack menu hosted by an airport, not Shake Shack\'s own site. Third-party reports disagree about whether the fryer is shared; we found no official statement.' } },
  { id: 'r07', cat: 'fries', name: 'French Fries', place: 'In-N-Out Burger',
    claims: { topping: 'none' },
    fryer: 'dedicated', fryerSource: { kind: 'secondary', url: 'https://godairyfree.org/dining-out/in-n-out-burger-dairy-free', note: 'Third-party allergy guide: fries are the only fried food at In-N-Out. We read in-n-out.com/menu/food-quality on 2026-11-21: it says sunflower oil and nothing about fryers. in-n-out.com/allergeninfo exists; we have not confirmed it covers the fryer.' },
    evidence: { kind: 'official', checked: READ_ON,
      url: 'https://www.in-n-out.com/menu/food-quality',
      note: 'Official page says fresh potatoes cut in the store and cooked in 100% sunflower oil. It does not state cut shape or seasoning, so those stay unknown.' } },
  // Burgers, drinks, mac & cheese (and some fries) for 24 chains, read 2026-12-03. See seed-real-menus.js.
  ...REAL_MENU_ITEMS,
];

export const PRESETS_REAL = {
  fries: {
    'Plain, no added salt': { seasoning: 'none' },
    'Waffle cut': { cut: 'waffle' },
  },
  burger: {}, drink: {}, mac: {},
};
