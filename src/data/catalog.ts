export interface DishSize {
  label: string;
  price: number;
}

export interface Dish {
  id: string;
  cat: string;
  category: string;
  name: string;
  price: number | null;
  sizes: DishSize[];
  veg?: boolean | null;
  best: boolean;
  description?: string | null;
  rgb: string;
  itemNo: number;
}

export interface DishVariant {
  key: string;
  id: string;
  code: number;
  size: string;
  title: string;
  cat: string;
  catName: string;
  rgb: string;
  price: number;
  desc: string;
  veg?: boolean | null;
  best: boolean;
}

export interface CategoryMeta {
  id: string;
  name: string;
  rgb: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  { id: 'burgers', name: 'Burgers', rgb: '255,140,40' },
  { id: 'pizza', name: 'Pizza', rgb: '238,80,70' },
  { id: 'grills', name: 'Grills & Mandi', rgb: '214,160,96' },
  { id: 'meals', name: 'Meals', rgb: '255,198,26' },
  { id: 'bucket', name: 'Bucket Meals', rgb: '236,90,60' },
  { id: 'chinese', name: 'Chinese & Momos', rgb: '150,210,170' },
  { id: 'shawarma', name: 'Shawarma & Rolls', rgb: '176,214,84' },
  { id: 'snacks', name: 'Snacks & Sides', rgb: '240,170,200' },
  { id: 'mojitos', name: 'Mojitos', rgb: '53,208,217' },
  { id: 'shakes', name: 'Milk Shakes', rgb: '230,200,170' },
  { id: 'extras', name: 'Extras', rgb: '232,199,106' },
];

export const MENU_TABS = ['Specials', ...CATEGORY_LIST.map((c) => c.name)];

const catById = Object.fromEntries(CATEGORY_LIST.map((c) => [c.id, c]));
const sz = (...pairs: [string, number][]): DishSize[] => pairs.map(([label, price]) => ({ label, price }));

type RawItem = [
  cat: string,
  id: string,
  name: string,
  price: number | null,
  sizes?: DishSize[],
  veg?: boolean | null,
  best?: boolean,
  description?: string,
];

const RAW_ITEMS: RawItem[] = [
  ['burgers', 'kid-burger', 'Kid Burger', 79],
  ['burgers', 'hot-burger', 'Hot Burger', 130],
  ['burgers', 'cheese-burger', 'Cheese Burger', 89],
  ['burgers', 'classic-supreme-crunchy', 'Classic Supreme Crunchy', 169],
  ['burgers', 'cheese-zinger-burger', 'Cheese Zinger Burger', 159, [], null, true],
  ['burgers', 'king-chicken-burger', 'King Chicken Burger', 169, [], false, true],
  ['burgers', 'classic-crunchy', 'Classic Crunchy', 169],
  ['burgers', 'chicken-burger', 'Chicken Burger', 99, [], false],
  ['burgers', 'veg-burger', 'Veg Burger', 99, [], true],

  ['pizza', 'chicken-delight-pizza', 'Chicken Delight Pizza', null, sz(['Medium', 209], ['Large', 319]), false, true],
  ['pizza', 'aloha-chicken-pizza', 'Aloha Chicken Pizza', null, sz(['Medium', 209], ['Large', 319]), false],
  ['pizza', 'bbq-chicken-pizza', 'BBQ Chicken Pizza', null, sz(['Medium', 209], ['Large', 319]), false],
  ['pizza', 'garlic-chicken-pizza', 'Garlic Chicken Pizza', null, sz(['Medium', 209], ['Large', 319]), false],
  ['pizza', 'browny-chicken-pizza', 'Browny Chicken Pizza', null, sz(['Medium', 209], ['Large', 319]), false],
  ['pizza', 'mushroom-pizza', 'Mushroom Pizza', null, sz(['Medium', 189], ['Large', 299]), true],
  ['pizza', 'mexican-green-pizza', 'Mexican Green Pizza', null, sz(['Medium', 189], ['Large', 299])],
  ['pizza', 'margherita-pizza', 'Margherita Pizza', null, sz(['Medium', 179], ['Large', 289]), true],

  ['grills', 'chicken-mandi', 'Chicken Mandi', null, sz(['Full', 800], ['Half', 400], ['Quarter', 200]), false, true],
  ['grills', 'alfam-mandi', 'Alfam Mandi', null, sz(['Full', 800], ['Half', 400], ['Quarter', 250]), false],
  ['grills', 'tikka-mandi', 'Tikka Mandi', null, sz(['Full', 1000], ['Half', 500], ['Quarter', 250]), false],
  ['grills', 'mutton-mandi', 'Mutton Mandi', null, sz(['Full', 1400], ['Half', 700], ['Quarter', 350]), false],
  ['grills', 'chicken-al-faham', 'Chicken Al-Faham', null, sz(['Full', 480], ['Half', 240], ['Quarter', 120]), false, true],
  ['grills', 'chicken-tikka', 'Chicken Tikka', null, sz(['Full', 560], ['Half', 280], ['Quarter', 140]), false],
  ['grills', 'hariyali-tikka', 'Hariyali Tikka', null, sz(['Full', 560], ['Half', 280], ['Quarter', 140]), false],
  ['grills', 'malai-tikka', 'Malai Tikka', null, sz(['Full', 560], ['Half', 280], ['Quarter', 140]), false],

  ['meals', 'grill-talab-meal', 'Grill Talab Meal', 199, [], false, true, '1 pc chicken, French fries, garlic paste, shawarma and salad'],
  ['meals', 'kids-meal', 'Kids Meal', 199, [], false, false, '1 pc chicken, French fries, garlic paste, ketchup and Pepsi'],

  ['bucket', 'dinner-meal', 'Dinner Meal', 599, [], false, false, '6 pc chicken, 3 pc kubhoos, French fries, garlic paste, ketchup, coleslaw, 400 ml Pepsi'],
  ['bucket', 'small-family-meal', 'Small Family Meal', 799, [], false, false, '8 pc chicken, 4 pc kubhoos, French fries, garlic paste, ketchup, coleslaw, 400 ml Pepsi'],
  ['bucket', 'family-meal', 'Family Meal', 999, [], false, false, '10 pc chicken, 5 pc kubhoos, French fries, garlic paste, ketchup, coleslaw, 400 ml Pepsi'],
  ['bucket', 'family-bucket-meal', 'Family Bucket Meal', 1099, [], false, true, '12 pc chicken, 6 pc kubhoos, French fries, coleslaw and 800 ml Pepsi'],
  ['bucket', 'jumbo-meal', 'Jumbo Meal', 1299, [], false, false, '14 pc chicken, 7 pc kubhoos, French fries, garlic paste, ketchup, coleslaw, 800 ml Pepsi'],
  ['bucket', 'jumbo-family-meal', 'Jumbo Family Meal', 1599, [], false, false, '18 pc chicken, 9 pc kubhoos, French fries, garlic paste, ketchup, coleslaw, 1 ltr Pepsi'],
  ['bucket', 'party-meal', 'Party Meal', 2199, [], false, false, '24 pc chicken, 12 pc kubhoos, French fries, garlic paste, ketchup, coleslaw, 2 ltr Pepsi'],
  ['bucket', 'party-jumbo-meal', 'Party Jumbo Meal', 2699, [], false, false, '30 pc chicken, 15 pc kubhoos, French fries, garlic paste, ketchup, coleslaw, 2 ltr Pepsi'],

  ['chinese', 'chilly-chicken', 'Chilly Chicken', 120, [], false],
  ['chinese', 'chicken-manchurian', 'Chicken Manchurian', 150, [], false],
  ['chinese', 'pepper-chicken', 'Pepper Chicken', 130, [], false],
  ['chinese', 'chicken-65', 'Chicken 65', 120, [], false],
  ['chinese', 'chicken-noodles', 'Chicken Noodles', 130, [], false],
  ['chinese', 'schezwan-noodles', 'Schezwan Noodles', 130],
  ['chinese', 'egg-noodles', 'Egg Noodles', 120, [], false],
  ['chinese', 'momos', 'Momos', 99, [], null, true],

  ['shawarma', 'shawarma-roll', 'Shawarma Roll', 60, [], null, true],
  ['shawarma', 'shawarma-cheese', 'Shawarma Cheese', 70],
  ['shawarma', 'hammus-roll', 'Hammus Roll', 80],
  ['shawarma', 'chicken-meat-shawarma', 'Chicken Meat Shawarma', 99, [], false],
  ['shawarma', 'cheesy-zinger-roll', 'Cheesy Zinger Roll', 99, [], false],
  ['shawarma', 'special-roll', 'Special Roll', 100],
  ['shawarma', 'plate-shawarma', 'Plate Shawarma', 130, [], false],
  ['shawarma', 'cheesy-plate-shawarma', 'Cheesy Plate Shawarma', 150, [], false],
  ['shawarma', 'classic-wrap', 'Classic Wrap', 169],
  ['shawarma', 'mexican-wrap', 'Mexican Wrap', 179],

  ['snacks', 'french-fries', 'French Fries', null, sz(['Medium', 89], ['Large', 109]), true],
  ['snacks', 'hot-wings-peri-peri', 'Hot Wings Peri Peri', null, sz(['6 pieces', 210], ['12 pieces', 320]), false, true],
  ['snacks', 'chicken-strips', 'Chicken Strips', null, sz(['3 pieces', 149], ['6 pieces', 249], ['8 pieces', 349], ['12 pieces', 549]), false],
  ['snacks', 'chicken-nuggets', 'Chicken Nuggets', 99, [], false],
  ['snacks', 'veg-nuggets', 'Veg Nuggets', 99, [], true],
  ['snacks', 'choice-piece', 'Choice Piece', 99, [], false],
  ['snacks', 'one-piece', 'One Piece', 59, [], false],

  ['mojitos', 'zon-mojito', 'Zon Mojito', 80, [], true],
  ['mojitos', 'manama-lime', 'Manama Lime', 90, [], true],
  ['mojitos', 'blue-berry', 'Blue Berry', 80, [], true],
  ['mojitos', 'water-melon', 'Water Melon', 80, [], true],
  ['mojitos', 'green-apple', 'Green Apple', 80, [], true],
  ['mojitos', 'peach', 'Peach', 90, [], true],
  ['mojitos', 'passion-fruit', 'Passion Fruit', 100, [], true, true],

  ['shakes', 'shake-chiku', 'Chiku', 80, [], true],
  ['shakes', 'shake-apple', 'Apple', 80, [], true],
  ['shakes', 'shake-musk-melon', 'Musk Melon', 80, [], true],
  ['shakes', 'shake-banana', 'Banana', 80, [], true],
  ['shakes', 'shake-water-melon', 'Water Melon', 80, [], true],
  ['shakes', 'shake-dragon-fruit', 'Dragon Fruit', 80, [], true],
  ['shakes', 'shake-mango', 'Mango', 80, [], true],

  ['extras', 'bun', 'Bun', 15, [], true],
  ['extras', 'parota', 'Parota', 20, [], true],
  ['extras', 'mayonnaise', 'Mayonnaise', 20, [], true],
  ['extras', 'cheese', 'Cheese', 10, [], true],
  ['extras', 'kubhoos', 'Kubhoos', 10, [], true],
  ['extras', 'extra-cheese-topping', 'Extra Cheese Topping', 40, [], true],
  ['extras', 'extra-chicken-topping', 'Extra Chicken Topping', 50, [], false],
];

export const DISHES: Dish[] = RAW_ITEMS.map(([cat, id, name, price, sizes = [], veg = null, best = false, description = null], idx) => ({
  id,
  cat,
  category: catById[cat]?.name ?? cat,
  name,
  price,
  sizes,
  veg,
  best,
  description,
  rgb: catById[cat]?.rgb ?? '243,199,122',
  itemNo: idx + 1,
}));

export const VARIANTS: DishVariant[] = DISHES.flatMap((d) =>
  (d.sizes.length ? d.sizes : [{ label: '', price: d.price ?? 0 }]).map((s) => ({
    key: s.label ? `${d.id}|${s.label}` : d.id,
    id: d.id,
    code: 0,
    size: s.label,
    title: s.label ? `${d.name} · ${s.label}` : d.name,
    cat: d.cat,
    catName: d.category,
    rgb: d.rgb,
    price: s.price,
    desc: d.description ?? '',
    veg: d.veg,
    best: d.best,
  }))
).map((v, idx) => ({ ...v, code: idx + 1 }));

export const VARIANT_BY_KEY = Object.fromEntries(VARIANTS.map((v) => [v.key, v]));

export const SPECIAL_OFFERS = [
  { tag: 'BESTSELLER', key: 'grill-talab-meal', title: 'Grill Talab Meal', price: 199, desc: '1 pc chicken, fries, garlic paste, shawarma and salad.' },
  { tag: 'FAMILY DEAL', key: 'family-bucket-meal', title: 'Family Bucket Meal', price: 1099, desc: '12 pc chicken, 6 pc kubhoos, fries, coleslaw and 800 ml Pepsi.' },
  { tag: 'HIGHLIGHT', key: 'cheese-zinger-burger', title: 'Cheese Zinger Burger', price: 159, desc: 'Our most-loved crispy burger, stacked fresh to order.' },
  { tag: 'REFRESHING', key: 'passion-fruit', title: 'Passion Fruit Mojito', price: 100, desc: 'Bright, tangy and chilled — top non-alcoholic pick.' },
];

export const BOOKLET_PAGES = Array.from({ length: 12 }, (_, i) => `/assets/booklet/p${String(i + 1).padStart(2, '0')}.jpg`);

export const FEATURED_BY_CAT: Record<string, string> = {
  burgers: '/assets/featured/burger.jpg',
  pizza: '/assets/featured/pizza.jpg',
  grills: '/assets/featured/grill.jpg',
  meals: '/assets/featured/meals.jpg',
  bucket: '/assets/featured/bucket.jpg',
  chinese: '/assets/featured/chinese.jpg',
  shawarma: '/assets/featured/shawarma.jpg',
  snacks: '/assets/featured/snacks.jpg',
  mojitos: '/assets/featured/mojitos.jpg',
  shakes: '/assets/featured/shakes.jpg',
  extras: '/assets/featured/extras.jpg',
};

const FEATURED_DISH_PHOTOS: Record<string, string> = {
  'cheese-zinger-burger': '/assets/featured/burger.jpg',
  'chicken-delight-pizza': '/assets/featured/pizza.jpg',
  'chicken-al-faham': '/assets/featured/grill.jpg',
  'chicken-mandi': '/assets/featured/mandi.jpg',
  'alfam-mandi': '/assets/featured/mandi.jpg',
  'tikka-mandi': '/assets/featured/mandi.jpg',
  'hariyali-tikka': '/assets/featured/grill.jpg',
  'malai-tikka': '/assets/featured/grill.jpg',
  'grill-talab-meal': '/assets/featured/meals.jpg',
  'dinner-meal': '/assets/featured/bucket.jpg',
  'small-family-meal': '/assets/featured/bucket.jpg',
  'family-meal': '/assets/featured/bucket.jpg',
  'family-bucket-meal': '/assets/featured/bucket.jpg',
  'jumbo-meal': '/assets/featured/bucket.jpg',
  'jumbo-family-meal': '/assets/featured/bucket.jpg',
  'party-meal': '/assets/featured/bucket.jpg',
  'party-jumbo-meal': '/assets/featured/bucket.jpg',
  'chilly-chicken': '/assets/featured/chinese.jpg',
  'shawarma-roll': '/assets/featured/shawarma.jpg',
  'chicken-meat-shawarma': '/assets/featured/shawarma.jpg',
  'cheesy-zinger-roll': '/assets/featured/shawarma.jpg',
  'plate-shawarma': '/assets/featured/shawarma.jpg',
  'cheesy-plate-shawarma': '/assets/featured/shawarma.jpg',
  'hot-wings-peri-peri': '/assets/featured/snacks.jpg',
  'passion-fruit': '/assets/featured/mojitos.jpg',
  'shake-mango': '/assets/featured/shakes.jpg',
  'extra-cheese-topping': '/assets/featured/extras.jpg',
  'mayonnaise': '/assets/featured/extras.jpg',
};

export const dishPhoto = (id: string, _cat?: string) => {
  if (FEATURED_DISH_PHOTOS[id]) return FEATURED_DISH_PHOTOS[id];
  return `/assets/dishes/${id}.jpg`;
};
export const catFallbackPhoto = (cat: string) => FEATURED_BY_CAT[cat] ?? '/assets/featured/grill.jpg';
export const money = (n: number) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
export const startingPrice = (dish: Dish) => dish.price ?? dish.sizes[0]?.price ?? 0;
export const priceText = (dish: Dish) => (dish.price != null ? money(dish.price) : `from ${money(startingPrice(dish))}`);
