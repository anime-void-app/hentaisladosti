export const FALLBACK_ARTS = [
  {
    id: 'demo-1',
    title: 'Neon Kitsune',
    author: 'KuroNeko',
    tags: ['kitsune', 'neon', 'cyberpunk', 'original'],
    description: 'Лисичка-кицунэ в неоновом Токио под дождём.',
    imageUrl: './demo/art-1.svg',
    likes: 142,
    createdAt: '2026-11-28T18:30:00.000Z',
  },
  {
    id: 'demo-2',
    title: 'Midnight Succubus',
    author: 'AoiSakura',
    tags: ['succubus', 'dark', 'fantasy', 'wings'],
    description: 'Ночная суккуб в лунном свете с фиолетовыми акцентами.',
    imageUrl: './demo/art-2.svg',
    likes: 218,
    createdAt: '2026-11-28T20:15:00.000Z',
  },
  {
    id: 'demo-3',
    title: 'Sakura Shrine Maiden',
    author: 'YukiArt',
    tags: ['miko', 'sakura', 'traditional', 'pastel'],
    description: 'Храмовая дева среди цветущей сакуры на закате.',
    imageUrl: './demo/art-3.svg',
    likes: 95,
    createdAt: '2026-11-27T14:10:00.000Z',
  },
  {
    id: 'demo-4',
    title: 'Cyber Bunny 2099',
    author: 'VexPixel',
    tags: ['bunny', 'cyberpunk', 'neon', 'sci-fi'],
    description: 'Футуристичный кибер-кролик в голографическом костюме.',
    imageUrl: './demo/art-4.svg',
    likes: 304,
    createdAt: '2026-11-29T00:05:00.000Z',
  },
  {
    id: 'demo-5',
    title: 'Velvet Vampire',
    author: 'LilithDraw',
    tags: ['vampire', 'gothic', 'dark', 'red'],
    description: 'Готическая вампирша в бархатном платье.',
    imageUrl: './demo/art-5.svg',
    likes: 176,
    createdAt: '2026-11-26T22:40:00.000Z',
  },
  {
    id: 'demo-6',
    title: 'Starlight Elf',
    author: 'ElvenMist',
    tags: ['elf', 'fantasy', 'magic', 'original'],
    description: 'Звёздная эльфийка, плетущая магию космоса.',
    imageUrl: './demo/art-6.svg',
    likes: 129,
    createdAt: '2026-11-25T16:20:00.000Z',
  },
];

export function getLocalArts() {
  try {
    const raw = localStorage.getItem('hs_local_arts');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return FALLBACK_ARTS;
}

export function saveLocalArts(arts) {
  try {
    localStorage.setItem('hs_local_arts', JSON.stringify(arts));
  } catch {}
}
