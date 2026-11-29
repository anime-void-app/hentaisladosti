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
  Menu,
  Compass,
  ChevronDown,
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
  const [charSort, setCharSort] = useState('popular');
  const [openGroup, setOpenGroup] = useState(PREFERENCE_GROUPS[0].title);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [prefTags, setPrefTags] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('hs_prefs') || '[]');
    } catch {
      return [];
    }
  });
  const [nsfw, setNsfw] = useState(true);
  const [sort, setSort] = useState('newest');
  const [gridSize, setGridSize] = useState('compact');
  const [viewMode, setViewMode] = useState('all');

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
    let list =
      viewMode === 'favorites'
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

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between overflow-y-auto p-4">
      <div className="space-y-6">
        {/* Логотип */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setSelectedChar(CHARACTERS[0]);
              setSearch('');
              setViewMode('all');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-violet-600 text-white shadow-md shadow-pink-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="bg-gradient-to-r from-pink-400 to-violet-400 bg-clip-text text-lg font-extrabold tracking-tight text-transparent">
                HentaiSladosti
              </span>
              <p className="text-[10px] text-zinc-500">Art Portal</p>
            </div>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Навигация */}
        <div className="space-y-1">
          <button
            onClick={() => {
              setViewMode('all');
              setSidebarOpen(false);
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
              viewMode === 'all'
                ? 'bg-pink-500/15 text-pink-400'
                : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>Лента артов</span>
          </button>
          <button
            onClick={() => {
              setViewMode('favorites');
              setSidebarOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition ${
              viewMode === 'favorites'
                ? 'bg-violet-500/15 text-violet-300'
                : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Bookmark className="h-4 w-4" />
              <span>Избранное</span>
            </span>
            {favoriteIds.length > 0 && (
              <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
                {favoriteIds.length}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              setIsUploadOpen(true);
              setSidebarOpen(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 px-3 py-2 text-sm font-semibold text-white shadow-md shadow-pink-500/20 transition hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>Загрузить арт</span>
          </button>
        </div>

        {/* Каталог персонажей */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              <Users className="h-3.5 w-3.5 text-pink-400" />
              Персонажи
            </span>
            <select
              value={charSort}
              onChange={(e) => setCharSort(e.target.value)}
              className="rounded bg-zinc-900 px-1.5 py-0.5 text-[11px] text-zinc-400 outline-none"
            >
              <option value="popular">Топ</option>
              <option value="alpha">A–Z</option>
              <option value="fandom">Фандом</option>
            </select>
          </div>
          <div className="max-h-52 space-y-1 overflow-y-auto pr-1">
            {sortedCharacters.map((char) => {
              const isActive = !search.trim() && selectedChar.id === char.id;
              return (
                <button
                  key={char.id || 'all'}
                  onClick={() => {
                    setSearch('');
                    setSelectedChar(char);
                    setViewMode('all');
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    isActive
                      ? 'bg-zinc-800 font-semibold text-pink-400'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                  }`}
                >
                  <span className="truncate">{char.label}</span>
                  <span className="ml-2 shrink-0 text-[10px] text-zinc-600">
                    {char.fandom === 'Все фандомы' ? 'All' : char.fandom.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Мои вкусы / Теги */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              <SlidersHorizontal className="h-3.5 w-3.5 text-pink-400" />
              Мои вкусы
            </span>
            {prefTags.length > 0 && (
              <button
                onClick={() => {
                  setPrefTags([]);
                  localStorage.setItem('hs_prefs', '[]');
                }}
                className="text-[11px] text-pink-400 hover:underline"
              >
                Сбросить ({prefTags.length})
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            {PREFERENCE_GROUPS.map((group) => {
              const isOpen = openGroup === group.title;
              return (
                <div key={group.title} className="rounded-xl border border-zinc-800/80 bg-zinc-900/40">
                  <button
                    onClick={() => setOpenGroup(isOpen ? '' : group.title)}
                    className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-zinc-300"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-zinc-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="flex flex-wrap gap-1.5 px-2.5 pb-2.5">
                      {group.items.map((tag) => {
                        const active = prefTags.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            onClick={() => togglePrefTag(tag.id)}
                            className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                              active
                                ? 'bg-pink-500 text-white'
                                : 'bg-zinc-800/80 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {tag.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#09090f] text-zinc-100">
      {/* Десктопный сайдбар */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-zinc-800/80 bg-[#0d0d15] lg:block">
        <SidebarContent />
      </aside>

      {/* Мобильный сайдбар */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="h-full w-72 border-r border-zinc-800 bg-[#0d0d15]"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Основная часть */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Верхняя панель */}
        <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090f]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-2.5">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-zinc-800 bg-[#12121c] p-2 text-zinc-300 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="relative max-w-md flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Поиск персонажа или тега..."
                  className="w-full rounded-xl border border-zinc-800 bg-[#12121c] py-2 pl-9 pr-8 text-sm text-white placeholder-zinc-500 outline-none focus:border-pink-500/70"
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setNsfw((v) => !v)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  nsfw
                    ? 'border-pink-500/60 bg-pink-500/15 text-pink-400'
                    : 'border-zinc-800 bg-[#12121c] text-zinc-400'
                }`}
              >
                {nsfw ? '18+ ON' : 'SFW'}
              </button>

              <div className="hidden items-center gap-1 rounded-xl border border-zinc-800 bg-[#12121c] p-1 sm:flex">
                <button
                  onClick={() => setGridSize(gridSize === 'compact' ? 'large' : 'compact')}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  {gridSize === 'compact' ? '5 в ряд' : '3 в ряд'}
                </button>
                <div className="h-4 w-px bg-zinc-800" />
                <button
                  onClick={() => setSort('newest')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                    sort === 'newest' ? 'bg-zinc-800 text-pink-400' : 'text-zinc-400'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  Новые
                </button>
                <button
                  onClick={() => setSort('popular')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                    sort === 'popular' ? 'bg-zinc-800 text-pink-400' : 'text-zinc-400'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  Топ
                </button>
                <button
                  onClick={() => setSort('title')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                    sort === 'title' ? 'bg-zinc-800 text-pink-400' : 'text-zinc-400'
                  }`}
                >
                  <ArrowDownAZ className="h-3.5 w-3.5" />
                  А–Я
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Галерея */}
        <main className="flex-1 p-4 sm:p-6">
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 sm:gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <div
                  key={n}
                  className="aspect-[3/4] animate-pulse rounded-xl border border-zinc-800/60 bg-[#12121c]"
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
                Попробуйте выбрать другого персонажа или сбросить фильтры.
              </p>
            </div>
          ) : (
            <>
              <div
                className={
                  gridSize === 'compact'
                    ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 sm:gap-4'
                    : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5'
                }
              >
                {displayedArts.map((art) => {
                  const isLiked = likedIds.includes(art.id);
                  const isFav = favoriteIds.includes(art.id);

                  return (
                    <article
                      key={art.id}
                      onClick={() => setSelectedArtId(art.id)}
                      className="group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-xl border border-zinc-800/80 bg-[#12121c] transition-colors hover:border-pink-500/60"
                    >
                      <img
                        src={art.imageUrl}
                        alt={art.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFavorite(art.id);
                        }}
                        className={`absolute right-2.5 top-2.5 rounded-full p-1.5 transition ${
                          isFav
                            ? 'bg-violet-600 text-white'
                            : 'bg-black/60 text-zinc-300 opacity-0 group-hover:opacity-100 hover:bg-violet-600 hover:text-white'
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${isFav ? 'fill-white' : ''}`} />
                      </button>

                      <div className="absolute inset-x-0 bottom-0 p-3">
                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-xs font-bold capitalize text-white sm:text-sm">
                              {art.title}
                            </h3>
                            <p className="truncate text-[11px] text-zinc-400">{art.author}</p>
                          </div>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLike(art.id);
                            }}
                            className={`flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                              isLiked
                                ? 'bg-pink-500 text-white'
                                : 'bg-black/60 text-zinc-300 hover:bg-pink-500/80 hover:text-white'
                            }`}
                          >
                            <Heart className={`h-3 w-3 ${isLiked ? 'fill-white' : ''}`} />
                            <span>{art.likes}</span>
                          </button>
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
      </div>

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
