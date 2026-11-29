import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'arts.json');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const DEFAULT_ARTS = [
  {
    id: 'demo-1',
    title: 'Neon Kitsune',
    author: 'KuroNeko',
    tags: ['kitsune', 'neon', 'cyberpunk', 'original'],
    description: 'Лисичка-кицунэ в неоновом Токио под дождём.',
    imageUrl: '/demo/art-1.svg',
    likes: 142,
    createdAt: '2026-11-28T18:30:00.000Z',
  },
  {
    id: 'demo-2',
    title: 'Midnight Succubus',
    author: 'AoiSakura',
    tags: ['succubus', 'dark', 'fantasy', 'wings'],
    description: 'Ночная суккуб в лунном свете с фиолетовыми акцентами.',
    imageUrl: '/demo/art-2.svg',
    likes: 218,
    createdAt: '2026-11-28T20:15:00.000Z',
  },
  {
    id: 'demo-3',
    title: 'Sakura Shrine Maiden',
    author: 'YukiArt',
    tags: ['miko', 'sakura', 'traditional', 'pastel'],
    description: 'Храмовая дева среди цветущей сакуры на закате.',
    imageUrl: '/demo/art-3.svg',
    likes: 95,
    createdAt: '2026-11-27T14:10:00.000Z',
  },
  {
    id: 'demo-4',
    title: 'Cyber Bunny 2099',
    author: 'VexPixel',
    tags: ['bunny', 'cyberpunk', 'neon', 'sci-fi'],
    description: 'Футуристичный кибер-кролик в голографическом костюме.',
    imageUrl: '/demo/art-4.svg',
    likes: 304,
    createdAt: '2026-11-29T00:05:00.000Z',
  },
  {
    id: 'demo-5',
    title: 'Velvet Vampire',
    author: 'LilithDraw',
    tags: ['vampire', 'gothic', 'dark', 'red'],
    description: 'Готическая вампирша в бархатном платье.',
    imageUrl: '/demo/art-5.svg',
    likes: 176,
    createdAt: '2026-11-26T22:40:00.000Z',
  },
  {
    id: 'demo-6',
    title: 'Starlight Elf',
    author: 'ElvenMist',
    tags: ['elf', 'fantasy', 'magic', 'original'],
    description: 'Звёздная эльфийка, плетущая магию космоса.',
    imageUrl: '/demo/art-6.svg',
    likes: 129,
    createdAt: '2026-11-25T16:20:00.000Z',
  },
];

function readArts() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_ARTS, null, 2), 'utf-8');
    return DEFAULT_ARTS;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_ARTS;
  } catch {
    return DEFAULT_ARTS;
  }
}

function writeArts(arts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(arts, null, 2), 'utf-8');
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Разрешены только изображения'));
    }
  },
});

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/arts', (req, res) => {
  const { q = '', tag = '', sort = 'newest' } = req.query;
  let arts = readArts();

  const query = String(q).trim().toLowerCase();
  if (query) {
    arts = arts.filter(
      (a) =>
        a.title.toLowerCase().includes(query) ||
        a.author.toLowerCase().includes(query) ||
        a.description.toLowerCase().includes(query) ||
        a.tags.some((t) => t.toLowerCase().includes(query))
    );
  }

  const activeTag = String(tag).trim().toLowerCase();
  if (activeTag) {
    arts = arts.filter((a) => a.tags.some((t) => t.toLowerCase() === activeTag));
  }

  if (sort === 'popular') {
    arts = [...arts].sort((a, b) => b.likes - a.likes);
  } else if (sort === 'title') {
    arts = [...arts].sort((a, b) => a.title.localeCompare(b.title));
  } else {
    arts = [...arts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  res.json(arts);
});

app.get('/api/tags', (_req, res) => {
  const arts = readArts();
  const counts = {};
  for (const art of arts) {
    for (const tag of art.tags) {
      const normalized = tag.toLowerCase();
      counts[normalized] = (counts[normalized] || 0) + 1;
    }
  }
  const tags = Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  res.json(tags);
});

app.post('/api/arts', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Файл изображения обязателен' });
  }

  const title = String(req.body.title || '').trim() || 'Без названия';
  const author = String(req.body.author || '').trim() || 'Аноним';
  const description = String(req.body.description || '').trim();
  const rawTags = String(req.body.tags || '');
  const tags = rawTags
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 12);

  const newArt = {
    id: `art-${Date.now()}`,
    title,
    author,
    tags: tags.length > 0 ? tags : ['original'],
    description,
    imageUrl: `/uploads/${req.file.filename}`,
    likes: 0,
    createdAt: new Date().toISOString(),
  };

  const arts = readArts();
  arts.unshift(newArt);
  writeArts(arts);

  res.status(201).json(newArt);
});

app.post('/api/arts/:id/like', (req, res) => {
  const { id } = req.params;
  const { delta = 1 } = req.body || {};
  const arts = readArts();
  const idx = arts.findIndex((a) => a.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Арт не найден' });
  }
  arts[idx].likes = Math.max(0, arts[idx].likes + (delta >= 0 ? 1 : -1));
  writeArts(arts);
  res.json(arts[idx]);
});

app.delete('/api/arts/:id', (req, res) => {
  const { id } = req.params;
  const arts = readArts();
  const idx = arts.findIndex((a) => a.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Арт не найден' });
  }
  const [removed] = arts.splice(idx, 1);
  writeArts(arts);

  if (removed.imageUrl && removed.imageUrl.startsWith('/uploads/')) {
    const filePath = path.join(ROOT_DIR, removed.imageUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  res.json({ ok: true, id });
});

const DIST_DIR = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`API server listening on http://0.0.0.0:${PORT}`);
});
