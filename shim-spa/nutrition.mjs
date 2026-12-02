export async function loadJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

export async function loadCatalog() {
  const [foods, images] = await Promise.all([
    loadJson('./data/nutritions.json'), loadJson('./data/images.json')
  ]);
  if (!Array.isArray(foods) || foods.some(food => !food.food_code || !food.food_name)) {
    throw new Error('Invalid food catalog');
  }
  return { foods, images };
}

export function localized(value, language) {
  if (value == null) return '—';
  if (typeof value !== 'object') return value === '' ? '—' : String(value);
  return value[language] || value.en || value.mn || '—';
}

function normalize(text) {
  return String(text).normalize('NFC').toLowerCase().trim();
}

export function filterFoods(foods, { query = '', group = '', codes = new Set() }) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return foods.filter(food => {
    if (group && food.food_group.en !== group) return false;
    if (codes.size && !codes.has(food.food_code)) return false;
    const fields = [...Object.values(food.food_name), food.food_code, food.scientific_name ?? ''];
    const tokens = fields.flatMap(text => normalize(text).split(/[^\p{L}\p{N}_]+/u));
    return words.every(word => tokens.some(token => token.startsWith(word)));
  });
}

export function sampleImages(images, code) {
  return Object.hasOwn(images, code) ? images[code] : [];
}

export function nextIndex(index, step, length) {
  return length ? (index + step + length) % length : 0;
}
