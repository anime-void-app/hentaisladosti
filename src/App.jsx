import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Plus,
  Heart,
  Bookmark,
  Sparkles,
  Flame,
  Clock,
  ArrowDownAZ,
  X,
  ImageOff,
  RefreshCw,
  Users,
  SlidersHorizontal,
} from 'lucide-react';
import UploadModal from './components/UploadModal';
import LightboxModal from './components/LightboxModal';
import { getLocalArts, saveLocalArts } from './fallbackData';
import { CHARACTERS, PREFERENCE_GROUPS, fetchOnlineArts } from './services/artApi';

export default function App() {
  const [arts, setArts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');
  const [selectedChar, setSelectedChar] = useState(CHARACTERS[0]);
  const [charSort, setCharSort] = useState('popular'); // 'popular' | 'alpha' | 'fandom'
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefTags, setPrefTags] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hs_prefs') || '[]');
    } catch {
      return [];
    }
  });
  const [nsfw, setNsfw] = useState(true);
  const [sort, setSort] = useState('newest');
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'favorites'

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [selectedArtId, setSelectedArtId] = useState(null);

  const [likedIds, setLikedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hs_liked') || '[]');
    } catch {
      return [];
    }
  });

  const [favoriteIds, setFavoriteIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hs_favorites') || '[]');
    } catch {
      return [];
    }
  });

  const sortedCharacters = useMemo(() => {
    const [first, ...rest] = CHARACTERS;
    const sorted = [...rest].sort((a, b) => {
      if (charSort === 'alpha') return a.label.localeCompare(b.label);
      if (charSort === 'fandom') return a.fandom.localeCompare(b.fandom);
      return b.popularity - a.popularity;
    });
    return [first, ...sorted];
  }, [charSort]);

  const togglePrefTag = (tagId) => {
    setPrefTags((prev) => {
      const next = prev.includes(tagId)
        ? prev.filter((t) => t !== tagId)
        : [...prev, tagId];
      localStorage.setItem('hs_prefs', JSON.stringify(next));
      return next;
    });
  };

  const activeQuery = useMemo(() => {
    if (search.trim()) {
      return search.trim().toLowerCase().replace(/\s+/g, '_');
    }
    return selectedChar.query;
  }, [search, selectedChar]);

  const loadArts = useCallback(
    async (pageNum = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const online = await fetchOnlineArts({
          charQuery: activeQuery,
          prefTags,
          waifuTag: search.trim() ? 'waifu' : selectedChar.waifuTag,
          nsfw,
          page: pageNum,
        });

        if (append) {
          setArts((prev) => {
            const existingIds = new Set(prev.map((a) => a.id));
            const fresh = online.filter((a) => !existingIds.has(a.id));
            return [...prev, ...fresh];
          });
        } else if (online.length > 0) {
          setArts(online);
        } else {
          setArts(getLocalArts());
        }
      } catch {
        if (!append) setArts(getLocalArts());
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeQuery, prefTags, nsfw, search, selectedChar.waifuTag]
  );

  useEffect(() => {
    setPage(1);
    const timer = setTimeout(() => loadArts(1, false), 250);
    return () => clearTimeout(timer);
  }, [loadArts]);

  const displayedArts = useMemo(() => {
    let list = viewMode === 'favorites'
      ? arts.filter((a) => favoriteIds.includes(a.id))
      : arts;

    if (sort === 'popular') {
      list = [...list].sort((a, b) => b.likes - a.likes);
    } else if (sort === 'title') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [arts, viewMode, favoriteIds, sort]);

  const selectedIndex = useMemo(
    () => displayedArts.findIndex((a) => a.id === selectedArtId),
    [displayedArts, selectedArtId]
  );
  const selectedArt = selectedIndex >= 0 ? displayedArts[selectedIndex] : null;

  const handleLike = (id) => {
    const alreadyLiked = likedIds.includes(id);
    const delta = alreadyLiked ? -1 : 1;

    const nextLiked = alreadyLiked
      ? likedIds.filter((x) => x !== id)
      : [...likedIds, id];
    setLikedIds(nextLiked);
    localStorage.setItem('hs_liked', JSON.stringify(nextLiked));

    setArts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, likes: Math.max(0, a.likes + delta) } : a))
    );
  };

  const handleToggleFavorite = (id) => {
    const next = favoriteIds.includes(id)
      ? favoriteIds.filter((x) => x !== id)
      : [...favoriteIds, id];
    setFavoriteIds(next);
    localStorage.setItem('hs_favorites', JSON.stringify(next));
  };

  const handleDelete = (id) => {
    setArts((prev) => {
      const next = prev.filter((a) => a.id !== id);
      saveLocalArts(next);
      return next;
    });
    if (selectedArtId === id) setSelectedArtId(null);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    loadArts(nextPage, true);
  };

  return (
    <div className="min-h-screen bg-[#09090f] text-zinc-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b from-pink-500/10 via-violet-600/5 to-transparent blur-3xl" />

      {/* Шапка */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090f]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            onClick={() => {
              setSelectedChar(CHARACTERS[0]);
              setSearch('');
              setViewMode('all');
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 text-white shadow-lg shadow-pink-500/25">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="bg-gradient-to-r from-pink-400 via-fuchsia-300 to-violet-400 bg-clip-text text-xl font-extrabold tracking-tight text-transparent">
                HentaiSladosti
              </span>
              <p className="text-[11px] text-zinc-500">Автопоиск • Персонажи • 18+</p>
            </div>
          </button>

          {/* Поиск */}
          <div className="order-3 w-full sm:order-2 sm:max-w-md sm:flex-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск персонажа или тега (напр. asuka, neko)..."
                className="w-full rounded-xl border border-zinc-800 bg-[#12121c] py-2.5 pl-10 pr-9 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-pink-500/70 focus:ring-2 focus:ring-pink-500/20"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Действия */}
          <div className="order-2 flex items-center gap-2 sm:order-3">
            <button
              onClick={() => setNsfw((v) => !v)}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                nsfw
                  ? 'border-pink-500/60 bg-pink-500/15 text-pink-400'
                  : 'border-zinc-800 bg-[#12121c] text-zinc-400 hover:text-white'
              }`}
              title="Переключить режим 18+ / SFW"
            >
              {nsfw ? '18+ ON' : 'SFW'}
            </button>

            <button
              onClick={() => setViewMode(viewMode === 'all' ? 'favorites' : 'all')}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition ${
                viewMode === 'favorites'
                  ? 'border-violet-500/60 bg-violet-500/15 text-violet-300'
                  : 'border-zinc-800 bg-[#12121c] text-zinc-300 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${
                  viewMode === 'favorites' ? 'fill-violet-400 text-violet-400' : ''
                }`}
              />
              <span className="hidden md:inline">Избранное</span>
              {favoriteIds.length > 0 && (
                <span className="rounded-full bg-zinc-800 px-1.5 py-0.5 text-xs text-zinc-300">
                  {favoriteIds.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsUploadOpen(true)}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-pink-500/25 transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Загрузить</span>
            </button>
          </div>
        </div>
      </header>

      {/* Панель выбора персонажей и сортировки */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Users className="h-3.5 w-3.5 text-pink-400" />
            <span>Каталог персонажей</span>
            <select
              value={charSort}
              onChange={(e) => setCharSort(e.target.value)}
              className="ml-2 rounded-lg border border-zinc-800 bg-[#12121c] px-2 py-1 text-[11px] font-medium normal-case text-zinc-300 outline-none focus:border-pink-500"
            >
              <option value="popular">По популярности</option>
              <option value="alpha">По алфавиту (A–Z)</option>
              <option value="fandom">По фандому</option>
            </select>
          </div>

          <button
            onClick={() => setShowPrefs((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              showPrefs || prefTags.length > 0
                ? 'border-pink-500/60 bg-pink-500/15 text-pink-300'
                : 'border-zinc-800 bg-[#12121c] text-zinc-300 hover:border-zinc-700'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Мои вкусы / Теги</span>
            {prefTags.length > 0 && (
              <span className="rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] text-white">
                {prefTags.length}
              </span>
            )}
          </button>
        </div>

        {showPrefs && (
          <div className="mb-5 rounded-2xl border border-zinc-800/90 bg-[#12121c]/95 p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-zinc-800/80 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">Умный фильтр предпочтений</h3>
                <p className="text-xs text-zinc-400">
                  Отметьте позы, одежду, фетиши и детали — лента подстроится автоматически
                </p>
              </div>
              {prefTags.length > 0 && (
                <button
                  onClick={() => {
                    setPrefTags([]);
                    localStorage.setItem('hs_prefs', '[]');
                  }}
                  className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-pink-500/50 hover:text-pink-400"
                >
                  Сбросить ({prefTags.length})
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PREFERENCE_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-pink-400">
                    {group.title}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.items.map((tag) => {
                      const active = prefTags.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          onClick={() => togglePrefTag(tag.id)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                            active
                              ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white shadow-sm shadow-pink-500/30'
                              : 'border border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:border-pink-500/40 hover:text-zinc-200'
                          }`}
                        >
                          {tag.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {sortedCharacters.map((char) => {
              const isActive = !search.trim() && selectedChar.id === char.id;
              return (
                <button
                  key={char.id || 'all'}
                  onClick={() => {
                    setSearch('');
                    setSelectedChar(char);
                    setViewMode('all');
                  }}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-pink-500 to-violet-600 text-white shadow-md shadow-pink-500/30'
                      : 'border border-zinc-800 bg-[#12121c] text-zinc-300 hover:border-pink-500/40 hover:text-pink-300'
                  }`}
                  title={char.fandom}
                >
                  {char.label}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 self-end rounded-xl border border-zinc-800 bg-[#12121c] p-1 sm:self-auto">
            <button
              onClick={() => setSort('newest')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                sort === 'newest'
                  ? 'bg-zinc-800 text-pink-400'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Новые
            </button>
            <button
              onClick={() => setSort('popular')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                sort === 'popular'
                  ? 'bg-zinc-800 text-pink-400'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Топ
            </button>
            <button
              onClick={() => setSort('title')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                sort === 'title'
                  ? 'bg-zinc-800 text-pink-400'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ArrowDownAZ className="h-3.5 w-3.5" />
              А–Я
            </button>
          </div>
        </div>
      </div>

      {/* Сетка артов */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="mb-5 h-72 animate-pulse break-inside-avoid rounded-2xl border border-zinc-800/60 bg-[#12121c]"
              />
            ))}
          </div>
        ) : displayedArts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-800 bg-[#12121c]/50 py-20 text-center">
            <ImageOff className="mb-3 h-12 w-12 text-zinc-600" />
            <h3 className="text-lg font-semibold text-zinc-200">
              {viewMode === 'favorites' ? 'В избранном пока пусто' : 'Арты не найдены'}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-zinc-500">
              {viewMode === 'favorites'
                ? 'Добавляйте понравившиеся арты в избранное, нажимая на иконку закладки.'
                : 'Попробуйте выбрать другого персонажа или изменить поисковый запрос.'}
            </p>
          </div>
        ) : (
          <>
            <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 xl:columns-4">
              {displayedArts.map((art) => {
                const isLiked = likedIds.includes(art.id);
                const isFav = favoriteIds.includes(art.id);

                return (
                  <article
                    key={art.id}
                    onClick={() => setSelectedArtId(art.id)}
                    className="group relative mb-5 cursor-pointer break-inside-avoid overflow-hidden rounded-2xl border border-zinc-800/80 bg-[#12121c] transition duration-300 hover:-translate-y-1 hover:border-pink-500/40 card-glow"
                  >
                    <div className="relative overflow-hidden bg-zinc-950">
                      <img
                        src={art.imageUrl}
                        alt={art.title}
                        loading="lazy"
                        className="w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090f]/80 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFavorite(art.id);
                        }}
                        className={`absolute right-3 top-3 rounded-full p-2 backdrop-blur-md transition ${
                          isFav
                            ? 'bg-violet-600/90 text-white'
                            : 'bg-black/50 text-zinc-300 opacity-0 group-hover:opacity-100 hover:bg-violet-600/80 hover:text-white'
                        }`}
                        title={isFav ? 'Убрать из избранного' : 'В избранное'}
                      >
                        <Bookmark className={`h-4 w-4 ${isFav ? 'fill-white' : ''}`} />
                      </button>
                    </div>

                    <div className="p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold capitalize text-white group-hover:text-pink-300">
                            {art.title}
                          </h3>
                          <p className="truncate text-xs text-zinc-400">by {art.author}</p>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLike(art.id);
                          }}
                          className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                            isLiked
                              ? 'bg-pink-500/15 text-pink-400'
                              : 'bg-zinc-900 text-zinc-400 hover:bg-pink-500/10 hover:text-pink-300'
                          }`}
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              isLiked ? 'fill-pink-500 text-pink-500' : ''
                            }`}
                          />
                          <span>{art.likes}</span>
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {art.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSearch(tag);
                            }}
                            className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-400 transition hover:bg-pink-500/15 hover:text-pink-300"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {viewMode === 'all' && (
              <div className="mt-8 flex justify-center">
                <button
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-[#12121c] px-6 py-3 text-sm font-semibold text-zinc-200 transition hover:border-pink-500/60 hover:text-pink-300 disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${loadingMore ? 'animate-spin' : ''}`} />
                  {loadingMore ? 'Загрузка...' : 'Найти ещё арты'}
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploaded={(newArt) => {
          setArts((prev) => [newArt, ...prev]);
        }}
      />

      <LightboxModal
        art={selectedArt}
        isLiked={selectedArt ? likedIds.includes(selectedArt.id) : false}
        isFavorite={selectedArt ? favoriteIds.includes(selectedArt.id) : false}
        onClose={() => setSelectedArtId(null)}
        onLike={handleLike}
        onToggleFavorite={handleToggleFavorite}
        onDelete={handleDelete}
        onTagClick={(tag) => setSearch(tag)}
        hasPrev={selectedIndex > 0}
        hasNext={selectedIndex >= 0 && selectedIndex < displayedArts.length - 1}
        onPrev={() => setSelectedArtId(displayedArts[selectedIndex - 1].id)}
        onNext={() => setSelectedArtId(displayedArts[selectedIndex + 1].id)}
      />
    </div>
  );
}
