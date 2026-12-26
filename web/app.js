import {
  ageInHours,
  avatar,
  brandMark,
  escapeHtml as esc,
  formatCount,
  formatDate,
  formatDateTime,
  formatRise,
  icon,
  imageTag,
  relativeIso,
  safeUrl,
  timeAgo,
  todayLabel,
} from './ui.js';

const appRoot = document.getElementById('app');
const sheetRoot = document.getElementById('sheet-root');
const sheetContent = document.getElementById('sheet-content');
const toastEl = document.getElementById('toast');

const CACHE_KEY = 'vradar:snapshot:v4';
const FAVORITES_KEY = 'vradar:favorites:v1';
const THEME_KEY = 'vradar:theme';
const BILI_SPACE = 'https://space.bilibili.com/';
const BILI_SEARCH = 'https://search.bilibili.com/all?keyword=';
const STATIC = Boolean(window.VRADAR_STATIC);

const NAV = [
  { id: 'home', label: '首页', icon: 'home' },
  { id: 'clips', label: '切片', icon: 'clips' },
  { id: 'hot', label: '热点', icon: 'hot' },
  { id: 'wind', label: '风向', icon: 'wind' },
  { id: 'covers', label: '翻唱', icon: 'covers' },
  { id: 'remake', label: '翻拍', icon: 'sparkle' },
  { id: 'tools', label: '工具', icon: 'tools' },
  { id: 'me', label: '我的', icon: 'me' },
];

const PAGE_TITLES = {
  home: 'V圈雷达 · 主播运营情报站',
  clips: '切片雷达 · V圈雷达',
  hot: '热点与梗 · V圈雷达',
  wind: STATIC ? 'V圈风向 · 急上升/急下降/爆款/资讯' : 'V圈风向 · 急上升/急下降/爆款/资讯/查主播',
  covers: '翻唱雷达 · V圈雷达',
  remake: '翻拍潜力 · V圈雷达',
  tools: '直播工具箱 · V圈雷达',
  me: '我的运营台 · V圈雷达',
};

const RANGE_OPTIONS = [
  { value: '24h', label: '24小时', full: '24小时' },
  { value: '7d', label: '7天', full: '7天' },
  { value: '30d', label: '30天', full: '30天' },
];

const VIEW_OPTIONS = [
  { value: 10000, label: '1万+' },
  { value: 50000, label: '5万+' },
  { value: 100000, label: '10万+' },
  { value: 200000, label: '20万+' },
];

const SORT_OPTIONS = [
  { value: 'hot', label: '最热' },
  { value: 'new', label: '最新' },
];

const COVER_TABS = [
  { id: 'all', label: '全站热歌' },
  { id: 'vtuber', label: 'V圈歌回' },
];

const HOT_TABS = [
  { id: 'trends', label: 'V圈热点' },
  { id: 'anime', label: '二次元' },
  { id: 'hotsearch', label: 'B站热搜' },
  { id: 'memes', label: '梗百科' },
];

const MEME_SCOPES = [
  { id: 'vtuber', label: 'V圈黑话' },
  { id: 'net', label: '网络热梗' },
];

const CLIP_MODES = [
  { id: 'clips', label: '切片雷达' },
  { id: 'top100', label: 'Top100' },
];

const TOP_SORTS = [
  { id: 'views', label: '按播放', compact: '播放' },
  { id: 'likes', label: '按点赞', compact: '点赞' },
];

const ANIME_RANGES = [
  { id: '7d', label: '7天' },
  { id: '30d', label: '30天' },
];

const REMAKE_RANGES = [
  { id: '7d', label: '7天' },
  { id: '30d', label: '30天' },
];

const REMAKE_FILTERS = [
  { id: 'vtuber', label: '翻拍适配' },
  { id: 'friendly', label: '≤90秒' },
  { id: 'all', label: '全部候选' },
];

const TOOL_TABS = [
  { id: 'tools', label: '直播工具' },
  { id: 'assets', label: '直播素材' },
];

const TOOL_CATEGORIES = {
  tools: ['全部', '互动玩法', '弹幕姬', '点歌姬', '直播软件'],
  assets: ['全部', '直播UI', '直播背景', '直播滤镜', '直播素材'],
};

const WIND_TABS = [
  { id: 'rising', label: '急上升' },
  { id: 'drops', label: '急下降' },
  { id: 'bursts', label: '爆款' },
  { id: 'news', label: 'V圈资讯' },
  { id: 'uid', label: '查主播' },
].filter((tab) => !STATIC || tab.id !== 'uid');

const BURST_RANGES = [
  { id: '24h', label: '24小时', full: '近24小时' },
  { id: '7d', label: '7天', full: '近7天' },
];

const BURST_TIERS = [
  { id: 'all', label: '全部', min: 0, max: Infinity },
  { id: '10w', label: '10w–50w', min: 100000, max: 499999 },
  { id: '50w', label: '50w+', min: 500000, max: Infinity },
];

const NEWS_FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'nga', label: 'NGA' },
  { id: 'tieba', label: '百度贴吧' },
];

const GENERIC_DISPLAY_TAGS = new Set(
  [
    '虚拟主播',
    '虚拟UP主',
    '虚拟偶像',
    'VTuber',
    'VUP',
    'VirtuaReal',
    'V圈',
    '切片',
    '直播切片',
    '歌切',
    '虚拟主播切片',
    '虚拟UP主日常和虚拟主播切片',
    '直播',
    '直播回放',
    '日常',
    '娱乐',
    '搞笑',
    '可爱',
    '萌',
    '虚拟',
    '二次元',
    '音乐',
    '歌曲',
    '唱歌',
    '游戏',
    '实况',
    '原创',
    '动画',
    '主播',
    '虚拟主播日常',
  ].map((tag) => tag.toLowerCase()),
);

const MEME_CATEGORY_CLASS = {
  基础: 'base',
  直播: 'live',
  粉丝: 'fan',
  商业: 'biz',
  运营红线: 'red',
};

const state = {
  data: null,
  route: 'home',
  favorites: loadFavorites(),
  filters: {
    clips: { range: '30d', minViews: 10000, q: '', sort: 'hot' },
  },
  theme: loadTheme(),
  coverTab: 'all',
  coverGenre: '全部',
  hotTab: 'trends',
  windTab: 'rising',
  clipMode: 'clips',
  topSort: 'views',
  animeRange: '7d',
  memeScope: 'vtuber',
  netMemeQuery: '',
  remakeRange: '7d',
  remakeFilter: 'vtuber',
  toolTab: 'tools',
  toolCategory: '全部',
  toolQuery: '',
  burstRange: '24h',
  burstTier: 'all',
  newsSource: 'all',
  uidInput: '',
  uidBvidInput: '',
  uidLoading: false,
  uidError: '',
  uidResult: null,
  focusUid: false,
  memeCategory: '全部',
  memeQuery: '',
  sheet: null,
  installPrompt: null,
  fromCache: false,
  focusSearch: false,
};

let clipMap = new Map();
let songMap = new Map();
let memeMap = new Map();
let lastFocused = null;
let toastTimer = null;
let sheetHideTimer = null;
let clipInputTimer = null;
let memeInputTimer = null;
let netMemeInputTimer = null;
let toolInputTimer = null;

/* ------------------------------------------------------------------ */
/* 基础工具                                                            */
/* ------------------------------------------------------------------ */

function loadFavorites() {
  try {
    const raw = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites]));
  } catch {
    // 隐私模式或空间不足时不阻塞主流程
  }
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // 隐私模式下使用默认主题
  }
  return 'dark';
}

function applyTheme(theme, { persist = true } = {}) {
  const value = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = value;
  document.documentElement.style.colorScheme = value;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', value === 'light' ? '#f4f6fa' : '#080a0f');
  const statusBar = document.getElementById('apple-status-bar');
  if (statusBar) statusBar.setAttribute('content', value === 'light' ? 'default' : 'black-translucent');
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, value);
    } catch {
      // 忽略存储失败
    }
  }
}

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)')?.matches || navigator.standalone === true;
}

function isIOS() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
}

function normalizeSearch(value = '') {
  return String(value).toLocaleLowerCase('zh-CN').replace(/\s+/g, ' ').trim();
}

function biliSearchUrl(keyword) {
  return `${BILI_SEARCH}${encodeURIComponent(keyword)}`;
}

function showToast(message, { duration = 2200 } = {}) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), duration);
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 继续尝试兼容剪贴板
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function syncRouteFromHash() {
  const raw = (window.location.hash || '#/home').replace(/^#\/?/, '');
  const page = (raw.split('?')[0].split('/')[0] || 'home').toLowerCase();
  const allowed = NAV.some((item) => item.id === page);
  state.route = allowed ? page : 'home';
  if (!allowed) {
    history.replaceState(null, '', `#/${state.route}`);
  }
}

function focusClipSearch() {
  const input = document.getElementById('clip-search');
  if (!input) return;
  try {
    input.scrollIntoView({ block: 'center', behavior: 'smooth' });
    input.focus({ preventScroll: true });
  } catch {
    input.focus();
  }
}

function openSearch() {
  state.clipMode = 'clips';
  state.focusSearch = true;
  if (state.route === 'clips') {
    if (document.getElementById('clip-search')) {
      state.focusSearch = false;
      focusClipSearch();
    } else {
      render({ preserveScroll: true });
      state.focusSearch = false;
      requestAnimationFrame(focusClipSearch);
    }
  } else {
    window.location.hash = '#/clips';
  }
}

/* ------------------------------------------------------------------ */
/* 数据加载与索引                                                      */
/* ------------------------------------------------------------------ */

async function loadData() {
  let cached = null;
  try {
    cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
  } catch {
    cached = null;
  }

  try {
    const snapshotUrl = STATIC ? './data/snapshot.json' : './api/snapshot';
    const response = await fetch(snapshotUrl, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`接口返回 ${response.status}`);
    const payload = await response.json();
    const data = payload?.data ?? payload;
    if (!data || !Array.isArray(data.clips)) throw new Error('快照格式异常');
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
      // 缓存失败不影响页面展示
    }
    return { data, fromCache: false };
  } catch (error) {
    if (cached && Array.isArray(cached.clips)) {
      return { data: cached, fromCache: true, error };
    }
    throw error;
  }
}

function normalizeData(data) {
  data.hotSearch = Array.isArray(data.hotSearch) ? data.hotSearch : [];
  data.trends = Array.isArray(data.trends) ? data.trends : [];
  data.memeVideos = Array.isArray(data.memeVideos) ? data.memeVideos : [];
  data.vtbsRising = Array.isArray(data.vtbsRising) ? data.vtbsRising : [];
  data.vtbsDropping = Array.isArray(data.vtbsDropping) ? data.vtbsDropping : [];
  data.news = Array.isArray(data.news) ? data.news : [];
  data.burst = data.burst || {};
  data.burst.windows = data.burst.windows || {};
  data.burst.windows['24h'] = Array.isArray(data.burst.windows['24h']) ? data.burst.windows['24h'] : [];
  data.burst.windows['7d'] = Array.isArray(data.burst.windows['7d']) ? data.burst.windows['7d'] : [];
  data.memes = Array.isArray(data.memes) ? data.memes : [];
  data.netMemes = Array.isArray(data.netMemes) ? data.netMemes : [];
  data.anime = data.anime || {};
  data.anime.windows = data.anime.windows || {};
  data.anime.windows['7d'] = Array.isArray(data.anime.windows['7d']) ? data.anime.windows['7d'] : [];
  data.anime.windows['30d'] = Array.isArray(data.anime.windows['30d']) ? data.anime.windows['30d'] : [];
  data.anime.hotSearch = Array.isArray(data.anime.hotSearch) ? data.anime.hotSearch : [];
  data.anime.trends = Array.isArray(data.anime.trends) ? data.anime.trends : [];
  data.liveTools = data.liveTools || {};
  data.liveTools.tools = Array.isArray(data.liveTools.tools) ? data.liveTools.tools : [];
  data.liveTools.assets = Array.isArray(data.liveTools.assets) ? data.liveTools.assets : [];
  data.liveTools.toolAuthors = Array.isArray(data.liveTools.toolAuthors) ? data.liveTools.toolAuthors : [];
  data.liveTools.assetAuthors = Array.isArray(data.liveTools.assetAuthors) ? data.liveTools.assetAuthors : [];
  data.topVtuber = Array.isArray(data.topVtuber) ? data.topVtuber : [];
  data.topVtuberByLikes = Array.isArray(data.topVtuberByLikes) ? data.topVtuberByLikes : [];
  data.remake = data.remake || {};
  data.remake.windows = data.remake.windows || {};
  data.remake.windows['7d'] = Array.isArray(data.remake.windows['7d']) ? data.remake.windows['7d'] : [];
  data.remake.windows['30d'] = Array.isArray(data.remake.windows['30d']) ? data.remake.windows['30d'] : [];
  data.remake.vtuberWindows = data.remake.vtuberWindows || {};
  data.remake.vtuberWindows['7d'] = Array.isArray(data.remake.vtuberWindows['7d']) ? data.remake.vtuberWindows['7d'] : [];
  data.remake.vtuberWindows['30d'] = Array.isArray(data.remake.vtuberWindows['30d']) ? data.remake.vtuberWindows['30d'] : [];
  data.covers = data.covers || {};
  data.covers.all = Array.isArray(data.covers.all) ? data.covers.all : [];
  data.covers.vtuber = Array.isArray(data.covers.vtuber) ? data.covers.vtuber : [];
  data.covers.genreStats = Array.isArray(data.covers.genreStats) ? data.covers.genreStats : [];
  data.covers.videos = Array.isArray(data.covers.videos) ? data.covers.videos : [];
  data.covers.vtuberVideos = Array.isArray(data.covers.vtuberVideos) ? data.covers.vtuberVideos : [];
  data.stats = data.stats || {};
  data.meta = data.meta || {};
  return data;
}

function buildIndexes() {
  const data = state.data;
  clipMap = new Map((data.clips || []).map((clip) => [clip.bvid, clip]));
  memeMap = new Map((data.memes || []).map((meme) => [meme.id, meme]));
  songMap = new Map();
  for (const [source, songs] of [
    ['all', data.covers?.all || []],
    ['vtuber', data.covers?.vtuber || []],
  ]) {
    for (const song of songs) songMap.set(`${source}:${song.key}`, song);
  }
}

function selectHomeClips(clips, limit = 6) {
  const sorted = [...clips].sort((a, b) => b.views - a.views);
  const picked = [];
  const seen = new Set();
  for (const clip of sorted) {
    const key = clip.streamer?.mid || clip.author?.mid || clip.author?.name;
    if (!seen.has(key)) {
      seen.add(key);
      picked.push(clip);
      if (picked.length === limit) break;
    }
  }
  if (picked.length < limit) {
    for (const clip of sorted) {
      if (!picked.includes(clip)) {
        picked.push(clip);
        if (picked.length === limit) break;
      }
    }
  }
  return picked;
}

function filterClips() {
  if (!state.data) return [];
  const filters = state.filters.clips;
  const nowSec = Date.now() / 1000;
  const cutoff =
    filters.range === '24h'
      ? nowSec - 86400
      : filters.range === '7d'
        ? nowSec - 7 * 86400
        : nowSec - 30 * 86400;
  const query = normalizeSearch(filters.q);
  let list = state.data.clips.filter((clip) => clip.pubdate >= cutoff && clip.views >= filters.minViews);
  if (query) {
    list = list.filter((clip) =>
      normalizeSearch(
        [clip.title, clip.author?.name, clip.streamer?.name, ...(clip.tags || [])].join(' '),
      ).includes(query),
    );
  }
  const sorted = [...list];
  if (filters.sort === 'new') {
    sorted.sort((a, b) => b.pubdate - a.pubdate);
  } else {
    sorted.sort((a, b) => b.views - a.views);
  }
  return sorted;
}

function burstListForRange(range = state.burstRange) {
  return state.data?.burst?.windows?.[range] || [];
}

function filterBurstVideos() {
  const tier = BURST_TIERS.find((item) => item.id === state.burstTier) || BURST_TIERS[0];
  return burstListForRange(state.burstRange).filter(
    (video) => video.views >= tier.min && video.views <= tier.max,
  );
}

function filterNews() {
  return (state.data?.news || []).filter(
    (item) => state.newsSource === 'all' || item.platform === state.newsSource,
  );
}

function filteredNetMemes() {
  const query = normalizeSearch(state.netMemeQuery);
  const list = state.data?.netMemes || [];
  if (!query) return list;
  return list.filter((video) =>
    normalizeSearch([video.title, video.author?.name, ...(video.tags || [])].join(' ')).includes(query),
  );
}

function animeList() {
  return state.data?.anime?.windows?.[state.animeRange] || [];
}

function animeHotSearch() {
  return state.data?.anime?.hotSearch || [];
}

function animeTrends() {
  return state.data?.anime?.trends || [];
}

function toolList() {
  const source = state.toolTab === 'assets' ? state.data?.liveTools?.assets || [] : state.data?.liveTools?.tools || [];
  const categories = TOOL_CATEGORIES[state.toolTab] || ['全部'];
  const category = categories.includes(state.toolCategory) ? state.toolCategory : '全部';
  const query = normalizeSearch(state.toolQuery);
  return source.filter((video) => {
    const inCategory = category === '全部' || video.category === category;
    if (!inCategory) return false;
    if (!query) return true;
    return normalizeSearch(
      [video.title, video.author?.name, video.category, ...(video.tags || [])].join(' '),
    ).includes(query);
  });
}

function topVtuberList() {
  if (state.topSort === 'likes') return state.data?.topVtuberByLikes || [];
  return state.data?.topVtuber || [];
}

function remakeList() {
  const data = state.data?.remake || {};
  const range = state.remakeRange;
  if (state.remakeFilter === 'vtuber') {
    const list = data.vtuberWindows?.[range] || [];
    if (list.length) return list;
    return (data.windows?.[range] || []).filter((video) => video.vtuberFriendly);
  }
  const list = data.windows?.[range] || [];
  if (state.remakeFilter === 'friendly') return list.filter((video) => video.remakeFriendly);
  return list;
}

function coverGenreStats() {
  const stats = state.data?.covers?.genreStats || [];
  if (stats.length) return stats;
  const groups = new Map();
  for (const song of state.data?.covers?.all || []) {
    const genre = song.genre || '其他';
    const current = groups.get(genre) || { genre, songs: 0, count: 0, views: 0 };
    current.songs += 1;
    current.count += Number(song.count) || 0;
    current.views += Number(song.views) || 0;
    groups.set(genre, current);
  }
  return [...groups.values()].sort((a, b) => b.songs - a.songs || b.views - a.views);
}

function coverList() {
  const source = state.coverTab === 'vtuber' ? state.data?.covers?.vtuber || [] : state.data?.covers?.all || [];
  if (state.coverTab !== 'all' || state.coverGenre === '全部') return source;
  return source.filter((song) => (song.genre || '其他') === state.coverGenre);
}

function toolAuthors() {
  const tools = state.data?.liveTools || {};
  return state.toolTab === 'assets' ? tools.assetAuthors || [] : tools.toolAuthors || [];
}

function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return `${hours}小时${minutes}分钟`;
  if (minutes) return `${minutes}分钟`;
  return `${total}秒`;
}

function formatClock(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const date = new Date(ms);
  return date.toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatHistoryStamp(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '';
  const date = new Date(ms);
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function clipResultText(list) {
  const filters = state.filters.clips;
  const range = RANGE_OPTIONS.find((option) => option.value === filters.range)?.full || '30天';
  const threshold = VIEW_OPTIONS.find((option) => option.value === filters.minViews)?.label || '1万+';
  let text = `共 ${list.length} 条 · 近${range}发布 · 播放≥${threshold}`;
  if (filters.q.trim()) text += ` · 搜索“${filters.q.trim()}”`;
  return text;
}

function filteredMemes() {
  if (!state.data) return [];
  const query = normalizeSearch(state.memeQuery);
  return (state.data.memes || []).filter((meme) => {
    const inCategory = state.memeCategory === '全部' || meme.category === state.memeCategory;
    if (!inCategory) return false;
    if (!query) return true;
    return normalizeSearch(
      [meme.term, meme.short, meme.detail, meme.tip, ...(meme.aliases || [])].join(' '),
    ).includes(query);
  });
}

function getMemeCategories() {
  return ['全部', ...new Set((state.data?.memes || []).map((meme) => meme.category).filter(Boolean))];
}

function pickClipTags(clip, limit = 2) {
  return (clip.tags || [])
    .filter((tag) => !GENERIC_DISPLAY_TAGS.has(String(tag).toLowerCase()))
    .filter((tag) => tag !== clip.streamer?.name)
    .slice(0, limit);
}

function clipTypeLabel(clip) {
  return clip.streamer?.isOfficial ? '本家切片' : '切片';
}

function songSubtitle(song) {
  if (song.artist) return `原唱 ${song.artist}`;
  if (song.kind === '整活') return '整活二创';
  return '近期高热翻唱';
}

function memeCategoryClass(category) {
  return MEME_CATEGORY_CLASS[category] || 'base';
}

function safeHref(value) {
  return safeUrl(value, '#/home');
}

/* ------------------------------------------------------------------ */
/* 组件                                                                */
/* ------------------------------------------------------------------ */

function emptyBlock({ iconName = 'radar', title, text, href = '', cta = '', action = '' }) {
  return `<div class="empty-card">
    <span class="empty-icon">${icon(iconName)}</span>
    <strong>${esc(title)}</strong>
    <p>${esc(text)}</p>
    ${
      action
        ? `<button class="btn btn-ghost btn-sm" type="button" data-action="${esc(action)}">${esc(cta)}</button>`
        : href
          ? `<a class="btn btn-ghost btn-sm" href="${esc(href)}">${esc(cta)}</a>`
          : ''
    }
  </div>`;
}

function clipRailCard(clip, index) {
  const saved = state.favorites.has(clip.bvid);
  return `<article class="rail-card" data-action="open-clip" data-bvid="${esc(clip.bvid)}" tabindex="0" aria-label="${esc(clip.title)}">
    <div class="cover media">
      ${imageTag(clip.cover, clip.title, 'cover-img', index < 2)}
      ${index === 0 ? '<span class="ribbon">TOP PICK</span>' : ''}
      <span class="badge play-badge">${icon('play', 'badge-icon', true)}${formatCount(clip.views)}</span>
      ${clip.duration ? `<span class="badge duration-badge">${esc(clip.duration)}</span>` : ''}
      <button class="fav-btn ${saved ? 'is-saved' : ''}" type="button" data-action="toggle-favorite" data-bvid="${esc(clip.bvid)}" aria-label="${saved ? '取消收藏' : '收藏切片'}" aria-pressed="${saved}">${icon('bookmark')}</button>
    </div>
    <div class="rail-body">
      <div class="rail-meta">
        <span class="rail-streamer">${esc(clip.streamer?.name || '虚拟主播')}</span>
        <span class="dot-sep"></span>
        <span>${timeAgo(clip.pubdate)}</span>
      </div>
      <h3>${esc(clip.title)}</h3>
      <div class="rail-author">${avatar(clip.author?.face, clip.author?.name)}<span>${esc(clip.author?.name || '未知UP主')}</span>${clip.streamer?.isOfficial ? '<span class="mini-chip soft">本家</span>' : ''}</div>
    </div>
  </article>`;
}

function clipCard(clip, index) {
  const saved = state.favorites.has(clip.bvid);
  const extraTags = pickClipTags(clip, 2);
  return `<article class="clip-card" data-action="open-clip" data-bvid="${esc(clip.bvid)}" tabindex="0" aria-label="${esc(clip.title)}">
    <div class="cover media">
      ${imageTag(clip.cover, clip.title, 'cover-img', index < 2)}
      ${index < 3 ? `<span class="rank-badge">${String(index + 1).padStart(2, '0')}</span>` : ''}
      <span class="badge play-badge">${icon('play', 'badge-icon', true)}${formatCount(clip.views)}</span>
      ${clip.duration ? `<span class="badge duration-badge">${esc(clip.duration)}</span>` : ''}
      <button class="fav-btn ${saved ? 'is-saved' : ''}" type="button" data-action="toggle-favorite" data-bvid="${esc(clip.bvid)}" aria-label="${saved ? '取消收藏' : '收藏切片'}" aria-pressed="${saved}">${icon('bookmark')}</button>
    </div>
    <div class="clip-body">
      <div class="clip-tag-row">
        <span class="mini-chip lime">${clipTypeLabel(clip)}</span>
        ${extraTags.map((tag) => `<span class="mini-chip">#${esc(tag)}</span>`).join('')}
      </div>
      <h3 class="clip-title">${esc(clip.title)}</h3>
      <div class="clip-author">
        ${avatar(clip.author?.face, clip.author?.name)}
        <span class="clip-author-name">${esc(clip.author?.name || '未知UP主')}</span>
        <span class="dot-sep"></span>
        <span>${timeAgo(clip.pubdate)}</span>
        <span class="dot-sep"></span>
        <span>${clip.danmaku ? `${formatCount(clip.danmaku)} 弹幕` : '暂无弹幕'}</span>
      </div>
      ${
        clip.streamer
          ? `<div class="clip-streamer-row">
              ${avatar(clip.streamer.face, clip.streamer.name, 'xs')}
              <span class="muted">出镜</span>
              <strong>${esc(clip.streamer.name)}</strong>
              ${clip.streamer.rise > 0 ? `<span class="rise-inline">${icon('arrowUp', 'tiny-icon')}${formatCount(clip.streamer.rise)}</span>` : ''}
            </div>`
          : ''
      }
    </div>
  </article>`;
}

function clipsListHtml(list) {
  if (!list.length) {
    return emptyBlock({
      iconName: 'clips',
      title: '这个筛选下还没有切片',
      text: '试试放宽到 30 天或 1万+，或者清空搜索词。',
      action: 'reset-clip-filters',
      cta: '重置筛选',
    });
  }
  return list.map((clip, index) => clipCard(clip, index)).join('');
}

function hotRow(item) {
  return `<a class="hot-row" href="${esc(safeHref(item.url))}" target="_blank" rel="noopener noreferrer">
    <span class="hot-rank ${item.rank <= 3 ? 'is-top' : ''}">${String(item.rank).padStart(2, '0')}</span>
    <span class="hot-keyword">${esc(item.keyword)}</span>
    <span class="hot-heat">${formatCount(item.heat)}</span>
    ${icon('chevron', 'hot-chevron')}
  </a>`;
}

function songRow(song, index, source) {
  const subtitle = song.artist ? `原唱 ${song.artist}` : song.kind === '整活' ? '整活二创' : '近期高热翻唱';
  return `<button class="song-row" type="button" data-action="open-song" data-song-key="${esc(song.key)}" data-song-source="${source}" aria-label="查看歌曲：${esc(song.song)}">
    <span class="song-rank ${index < 3 ? 'is-top' : ''}">${String(index + 1).padStart(2, '0')}</span>
    <span class="song-thumb media">${imageTag(song.topVideo?.cover, song.song, 'cover-img')}</span>
    <span class="song-info">
      <strong>${esc(song.song)}</strong>
      <small>${esc(subtitle)} · ${esc(song.genre || '流行')} · ${song.count} 条 · ${formatCount(song.views)} 播放</small>
    </span>
    <span class="song-tail">
      <span class="song-kind ${song.kind === '整活' ? 'kind-fun' : ''}">${esc(song.kind || '翻唱')}</span>
      ${icon('chevron', 'row-chevron')}
    </span>
  </button>`;
}

function songHero(song, source) {
  return `<button class="song-hero media" type="button" data-action="open-song" data-song-key="${esc(song.key)}" data-song-source="${source}" aria-label="查看歌曲：${esc(song.song)}">
    ${imageTag(song.topVideo?.cover, song.song, 'cover-img', true)}
    <span class="song-hero-shade" aria-hidden="true"></span>
    <span class="song-hero-body">
      <span class="song-hero-kicker">NO.1 · ${source === 'vtuber' ? 'V圈歌回' : '全站热歌'} · ${esc(song.genre || '流行')} · ${esc(song.kind || '翻唱')}</span>
      <strong class="song-hero-title">${esc(song.song)}</strong>
      <span class="song-hero-meta">${song.artist ? `原唱 ${esc(song.artist)}` : '原唱信息待补充'}</span>
      <span class="song-hero-stats"><span>${song.count} 条视频</span><span>${formatCount(song.views)} 播放</span></span>
    </span>
    <span class="song-hero-play">${icon('play', '', true)}</span>
  </button>`;
}

function videoRow(video, index) {
  return `<a class="video-row" href="${esc(safeHref(video.url))}" target="_blank" rel="noopener noreferrer">
    <span class="video-index">${String(index + 1).padStart(2, '0')}</span>
    <span class="video-thumb media">
      ${imageTag(video.cover, video.title, 'cover-img')}
      ${video.duration ? `<span class="video-duration">${esc(video.duration)}</span>` : ''}
    </span>
    <span class="video-info">
      <strong>${esc(video.title)}</strong>
      <small>${esc(video.author?.name || '未知UP主')} · ${formatCount(video.views)} 播放 · ${timeAgo(video.pubdate)}</small>
    </span>
  </a>`;
}

function topVtuberRow(video, index) {
  return `<a class="video-row top-row" href="${esc(safeHref(video.url))}" target="_blank" rel="noopener noreferrer">
    <span class="video-index">${String(index + 1).padStart(2, '0')}</span>
    <span class="video-thumb media">
      ${imageTag(video.cover, video.title, 'cover-img')}
      ${video.duration ? `<span class="video-duration">${esc(video.duration)}</span>` : ''}
    </span>
    <span class="video-info">
      <span class="video-tags">
        <span class="mini-chip lime">主播账号</span>
        <span class="mini-chip soft">${state.topSort === 'likes' ? '按点赞' : '按播放'}</span>
      </span>
      <strong>${esc(video.title)}</strong>
      <small>${esc(video.author?.name || '未知UP主')} · ${formatCount(video.views)} 播放 · ${formatCount(video.likes)} 点赞 · ${timeAgo(video.pubdate)}</small>
    </span>
  </a>`;
}

function toolRow(video, index) {
  return `<a class="video-row tool-row" href="${esc(safeHref(video.url))}" target="_blank" rel="noopener noreferrer">
    <span class="video-index">${String(index + 1).padStart(2, '0')}</span>
    <span class="video-thumb media">
      ${imageTag(video.cover, video.title, 'cover-img')}
      ${video.duration ? `<span class="video-duration">${esc(video.duration)}</span>` : ''}
    </span>
    <span class="video-info">
      <span class="video-tags">
        <span class="mini-chip lime">${esc(video.category || '直播工具')}</span>
        <span class="mini-chip soft">${video.kind === 'asset' ? '直播素材' : '直播工具'}</span>
      </span>
      <strong>${esc(video.title)}</strong>
      <small>${esc(video.author?.name || '未知UP主')} · ${formatCount(video.views)} 播放 · ${timeAgo(video.pubdate)}</small>
    </span>
  </a>`;
}

function toolAuthorCard(author) {
  return `<a class="author-card" href="${esc(safeHref(author.url))}" target="_blank" rel="noopener noreferrer">
    ${avatar(author.face, author.name, 'md')}
    <span class="author-info">
      <strong>${esc(author.name || '未知UP主')}</strong>
      <small>${Number(author.count) || 0} 条 · ${formatCount(author.views)} 播放</small>
      <span class="author-cats">${(author.categories || []).map((category) => `<span class="mini-chip soft">${esc(category)}</span>`).join('')}</span>
    </span>
    ${icon('chevron', 'row-chevron')}
  </a>`;
}

function remakeRow(video, index) {
  return `<a class="video-row remake-row" href="${esc(safeHref(video.url))}" target="_blank" rel="noopener noreferrer">
    <span class="video-index">${String(index + 1).padStart(2, '0')}</span>
    <span class="video-thumb media">
      ${imageTag(video.cover, video.title, 'cover-img')}
      ${video.duration ? `<span class="video-duration">${esc(video.duration)}</span>` : ''}
    </span>
    <span class="video-info">
      <span class="video-tags">
        <span class="mini-chip lime">${esc(video.category || '短视频')}</span>
        ${video.vtuberFriendly ? '<span class="mini-chip lime">翻拍适配</span>' : ''}
        ${video.remakeFriendly ? '<span class="mini-chip soft">≤90秒</span>' : ''}
        ${video.spreadFriendly ? '<span class="mini-chip soft">高传播</span>' : ''}
        ${video.source && !['B站搜索', 'B站热门'].includes(video.source) ? `<span class="mini-chip">${esc(video.source)}</span>` : ''}
      </span>
      <strong>${esc(video.title)}</strong>
      <small>${esc(video.author?.name || '未知UP主')} · ${formatCount(video.views)} 播放 · ${timeAgo(video.pubdate)}${video.source === 'B站热门' ? ' · B站热门' : ''}</small>
      ${video.vtuberReason ? `<small class="remake-reason">${esc(video.vtuberReason)}</small>` : ''}
    </span>
  </a>`;
}

function risingRow(item, index) {
  return `<a class="rising-row" href="${esc(safeHref(item.vtbsUrl || item.url))}" target="_blank" rel="noopener noreferrer" aria-label="查看 ${esc(item.uname)} 的 vtbs 详情">
    <span class="rising-rank">${String(index + 1).padStart(2, '0')}</span>
    ${avatar(item.face, item.uname, 'md')}
    <span class="rising-info">
      <strong>${esc(item.uname)}</strong>
      <small>${formatCount(item.follower)} 粉丝${item.liveStatus === 1 ? ' · 直播中' : ''}</small>
    </span>
    <span class="rising-change">${icon('arrowUp', 'tiny-icon')}${formatRise(item.rise)}</span>
  </a>`;
}

function dropRow(item, index) {
  return `<a class="rising-row drop-row" href="${esc(safeHref(item.vtbsUrl || item.url))}" target="_blank" rel="noopener noreferrer" aria-label="查看 ${esc(item.uname)} 的 vtbs 详情">
    <span class="rising-rank">${String(index + 1).padStart(2, '0')}</span>
    ${avatar(item.face, item.uname, 'md')}
    <span class="rising-info">
      <strong>${esc(item.uname)}</strong>
      <small>${formatCount(item.follower)} 粉丝${item.liveStatus === 1 ? ' · 直播中' : ''}</small>
    </span>
    <span class="rising-change is-down">${icon('arrowDown', 'tiny-icon')}${formatRise(item.rise)}</span>
  </a>`;
}

function burstRow(video) {
  const tierLabel = video.views >= 500000 ? '50w+' : '10w–50w';
  return `<a class="burst-row" href="${esc(safeHref(video.url))}" target="_blank" rel="noopener noreferrer">
    <span class="burst-thumb media">
      ${imageTag(video.cover, video.title, 'cover-img')}
      ${video.duration ? `<span class="video-duration">${esc(video.duration)}</span>` : ''}
    </span>
    <span class="burst-info">
      <span class="burst-badges">
        <span class="mini-chip ${video.isOfficial ? 'lime' : ''}">${esc(video.matchLabel || (video.isOfficial ? '主播账号发布' : 'V圈相关'))}</span>
        <span class="mini-chip soft">${tierLabel}</span>
      </span>
      <strong>${esc(video.title)}</strong>
      <small>${esc(video.author?.name || '未知UP主')} · ${formatCount(video.views)} 当前播放 · ${timeAgo(video.pubdate)}</small>
    </span>
  </a>`;
}

function newsRow(item) {
  const platform = item.platform === 'nga' ? 'nga' : 'tieba';
  const viewText = item.views ? `<span>${icon('eye', 'tiny-icon')}${formatCount(item.views)} 浏览</span>` : '';
  const rank = Number(item.rank) || 0;
  return `<article class="news-row ${rank && rank <= 3 ? 'is-hot' : ''}">
    <div class="news-layout">
      <span class="news-rank ${rank && rank <= 3 ? 'is-top' : ''}">${rank ? String(rank).padStart(2, '0') : '--'}</span>
      <div class="news-main">
        <div class="news-top">
          <a class="news-source ${platform}" href="${esc(safeHref(item.sourceUrl))}" target="_blank" rel="noopener noreferrer">
            <span class="news-source-mark">${platform === 'nga' ? 'N' : '贴'}</span>
            <span>来源：${esc(item.sourceLabel || item.source || '社区')}</span>
          </a>
          <span class="news-time">${timeAgo(item.lastActiveAt)}</span>
        </div>
        <a class="news-title" href="${esc(safeHref(item.url))}" target="_blank" rel="noopener noreferrer">${esc(item.title)}${icon('external', 'news-link-icon')}</a>
        ${
          item.summary
            ? `<p class="news-summary"><span class="news-summary-label">帖子在聊</span>${esc(item.summary)}</p>`
            : `<p class="news-summary news-summary-empty"><span class="news-summary-label">首帖</span>暂无文字摘要，点开原帖查看</p>`
        }
        <div class="news-meta">
          <span>${icon('message', 'tiny-icon')}${formatCount(item.replies)} 回复</span>
          ${viewText}
          <span>发于 ${timeAgo(item.postedAt)}</span>
        </div>
      </div>
    </div>
  </article>`;
}

function liveCardHtml(result) {
  const live = result.live;
  if (!live) {
    return `<section class="live-card is-offline">
      <div class="live-head"><span class="live-dot is-off"></span><strong>未找到直播间</strong></div>
      <p class="live-sub">这个 UID 暂无公开直播间，或直播间已注销。</p>
    </section>`;
  }
  const isLive = live.isLive;
  const vtbs = result.vtbs;
  const area = [live.parentArea, live.area].filter(Boolean).join(' · ') || '分区信息暂缺';
  return `<section class="live-card ${isLive ? 'is-live' : 'is-offline'}">
    <div class="live-head">
      <span class="live-dot ${isLive ? 'is-on' : 'is-off'}"></span>
      <strong>${esc(live.statusLabel || (isLive ? '直播中' : '未开播'))}</strong>
      ${isLive && live.durationSeconds ? `<span class="live-duration">已播 ${formatDuration(live.durationSeconds)}</span>` : ''}
      <span class="live-room">房间 ${esc(live.roomId)}</span>
    </div>
    <p class="live-kicker">${isLive ? '当前直播' : '上次直播'} · ${esc(area)}</p>
    <h3 class="live-title">${esc(live.title || '暂无直播标题')}</h3>
    ${!isLive && vtbs?.lastLiveAt ? `<p class="live-sub">最近开播 ${formatDateTime(vtbs.lastLiveAt)}</p>` : ''}
    <div class="stat-grid">
      <div><strong>${formatCount(live.online)}</strong><span>在线人气</span></div>
      <div><strong>${formatCount(live.watched)}</strong><span>${isLive ? '本场看过' : '上次看过'}</span></div>
      <div><strong>${formatCount(live.likes)}</strong><span>${isLive ? '本场点赞' : '上次点赞'}</span></div>
      <div><strong>${formatCount(live.guardCount)}</strong><span>大航海</span></div>
    </div>
    <div class="live-actions">
      <a class="btn btn-primary btn-sm" href="${esc(safeHref(live.url))}" target="_blank" rel="noopener noreferrer">${isLive ? '进入直播间' : '打开直播间'} ${icon('external', 'tiny-icon')}</a>
      ${vtbs ? `<a class="btn btn-ghost btn-sm" href="${esc(safeHref(vtbs.url))}" target="_blank" rel="noopener noreferrer">vtbs 详情 ${icon('external', 'tiny-icon')}</a>` : ''}
    </div>
    ${!isLive ? '<p class="section-note">未开播时展示最近一场的公开数据，可能不是当前状态。</p>' : ''}
  </section>`;
}

function vtbsCardHtml(result) {
  const vtbs = result.vtbs;
  if (!vtbs) {
    return `<section class="uid-section">
      <div class="section-head compact"><div><span class="kicker">VTBS.MOE</span><h2>VTuber 档案</h2></div><span class="section-hint">未收录</span></div>
      <div class="note-card"><strong>${icon('info')} vtbs.moe 暂未收录</strong><p>这个 UID 可能不是虚拟主播，或尚未进入 vtbs 名单。B站资料仍可正常查看。</p></div>
    </section>`;
  }
  const recentLiveAt =
    result.live?.isLive && result.live.liveStartTime
      ? result.live.liveStartTime
      : vtbs.lastLiveAt;
  const recentLiveLabel = result.live?.isLive && result.live.liveStartTime ? '本次开播' : 'vtbs 最近开播';
  return `<section class="uid-section">
    <div class="section-head compact"><div><span class="kicker">VTBS.MOE</span><h2>VTuber 档案</h2></div><span class="section-hint">24小时变化</span></div>
    <div class="info-card">
      <div class="info-row"><span>24小时粉丝变化</span><strong class="${vtbs.rise >= 0 ? 'is-up' : 'is-down'}">${formatRise(vtbs.rise)}</strong></div>
      <div class="info-row"><span>粉丝</span><strong>${formatCount(vtbs.follower)}</strong></div>
      <div class="info-row"><span>录播数</span><strong>${formatCount(vtbs.recordNum)}</strong></div>
      <div class="info-row"><span>大航海数</span><strong>${formatCount(vtbs.guardNum)}</strong></div>
      <div class="info-row"><span>${recentLiveLabel}</span><strong>${recentLiveAt ? formatDateTime(recentLiveAt) : '暂无记录'}</strong></div>
    </div>
    <a class="source-btn uid-vtbs-link" href="${esc(safeHref(vtbs.url))}" target="_blank" rel="noopener noreferrer">打开 vtbs 详情 ${icon('external', 'tiny-icon')}</a>
  </section>`;
}

function historyCardHtml(result) {
  const dm = result.danmaku || {};
  const history = dm.history || {};
  const messages = Array.isArray(history.messages) ? history.messages : [];
  const scanned = Number(history.scannedVideos) || 0;
  const matched = Number(history.matched) || 0;
  const videos = Array.isArray(history.videos) ? history.videos : [];
  return `<section class="uid-section">
    <div class="section-head compact"><div><span class="kicker">DANMAKU HISTORY</span><h2>历史弹幕检索</h2></div><span class="section-hint">${scanned ? `${matched} 条 / 扫描 ${scanned} 个` : '未扫描'}</span></div>
    <p class="section-note">${esc(history.note || dm.historyNote || 'B站不公开按 UID 查询全站历史弹幕；这里只扫描 TA 最近公开的直播回放/投稿视频。')}</p>
    ${
      videos.length
        ? `<div class="history-scope">${videos
            .map(
              (video) => `<a class="source-pill" href="${esc(safeHref(video.url))}" target="_blank" rel="noopener noreferrer">${esc(video.bvid)}${video.ok ? ` · ${Number(video.matched) || 0} 条` : ' · 失败'}</a>`,
            )
            .join('')}</div>`
        : ''
    }
    ${
      messages.length
        ? `<div class="dm-list">${messages
            .map(
              (message) => `<div class="dm-row dm-history-row">
                <span class="dm-time">${esc(formatHistoryStamp(message.at))}</span>
                <span class="dm-user">TA</span>
                <span class="dm-text">${esc(message.text)}<a class="dm-video" href="${esc(safeHref(message.url))}" target="_blank" rel="noopener noreferrer">${esc(message.title || message.bvid || '公开视频')}</a></span>
              </div>`,
            )
            .join('')}</div>`
        : `<div class="note-card"><strong>${icon('info')} 这批公开视频里没有命中 TA 的弹幕</strong><p>这不代表 TA 没发过。B站不公开全站历史弹幕，只能检索公开视频/回放；可在上方输入一个 BVID 再试。</p></div>`
    }
  </section>`;
}

function danmakuCardHtml(result) {
  const dm = result.danmaku || {};
  const live = result.live;
  const messages = Array.isArray(dm.messages) ? dm.messages : [];
  const liveSection = !live?.isLive
    ? `<section class="uid-section">
        <div class="section-head compact"><div><span class="kicker">DANMAKU SAMPLE</span><h2>实时弹幕抽样</h2></div><span class="section-hint">未开播</span></div>
        <div class="note-card"><strong>${icon('info')} 当前未开播</strong><p>${esc(dm.note || '无法采样实时弹幕。')}</p></div>
      </section>`
    : `<section class="uid-section">
        <div class="section-head compact"><div><span class="kicker">DANMAKU SAMPLE</span><h2>实时弹幕抽样</h2></div><span class="section-hint">${dm.count || 0} 条 / ${dm.sampleSeconds || 0} 秒${dm.selfCount ? ` · TA ${dm.selfCount} 条` : ''}</span></div>
        ${
          messages.length
            ? `<div class="dm-list">${messages
                .map(
                  (message) => `<div class="dm-row ${message.self ? 'is-self' : ''}"><span class="dm-time">${esc(formatClock(message.at))}</span><span class="dm-user">${esc(message.self ? 'TA' : message.user || '匿名')}</span><span class="dm-text">${esc(message.text)}</span></div>`,
                )
                .join('')}</div>`
            : `<div class="note-card"><strong>${icon('info')} 这段时间没有抽到弹幕</strong><p>${esc(dm.note || '当前直播间可能较安静，或弹幕通道未返回消息。')}</p></div>`
        }
        <p class="section-note">${esc(dm.note || '仅展示当前短时抽样，非整场或历史累计。')}</p>
      </section>`;
  return `${liveSection}${historyCardHtml(result)}`;
}

function uidResultHtml(result) {
  const profile = result.profile || {};
  const vtbs = result.vtbs;
  const links = result.links || {};
  const sources = Array.isArray(result.sources) ? result.sources : [];
  return `<div class="uid-result">
    <section class="uid-profile-card">
      <div class="uid-profile-head">
        ${avatar(profile.face, profile.name, 'lg')}
        <div class="uid-profile-copy">
          <span class="kicker">UID ${esc(result.uid)}</span>
          <h2>${esc(profile.name || '未知主播')}</h2>
          <p>${esc(profile.sign || '暂无签名')}</p>
          <div class="uid-profile-tags">
            ${profile.level ? `<span class="mini-chip">LV${esc(profile.level)}</span>` : ''}
            ${profile.officialTitle ? `<span class="mini-chip lime">${esc(profile.officialTitle)}</span>` : ''}
            ${vtbs ? '<span class="mini-chip soft">vtbs 已收录</span>' : ''}
          </div>
        </div>
      </div>
      <div class="uid-stats">
        <div><strong>${formatCount(profile.fans)}</strong><span>粉丝</span></div>
        <div><strong>${formatCount(profile.archiveCount)}</strong><span>投稿</span></div>
        <div><strong>${formatCount(profile.likeCount)}</strong><span>获赞</span></div>
      </div>
      <div class="uid-actions">
        <a class="btn btn-primary btn-sm" href="${esc(safeHref(links.space || `https://space.bilibili.com/${result.uid}`))}" target="_blank" rel="noopener noreferrer">B站空间 ${icon('external', 'tiny-icon')}</a>
        ${links.live ? `<a class="btn btn-ghost btn-sm" href="${esc(safeHref(links.live))}" target="_blank" rel="noopener noreferrer">直播间 ${icon('external', 'tiny-icon')}</a>` : ''}
      </div>
    </section>
    ${liveCardHtml(result)}
    ${vtbsCardHtml(result)}
    ${danmakuCardHtml(result)}
    <section class="uid-section">
      <div class="section-head compact"><div><span class="kicker">SOURCES</span><h2>数据来源</h2></div></div>
      <div class="uid-source-list">
        ${sources
          .map(
            (source) => `<a class="source-pill" href="${esc(safeHref(source.url))}" target="_blank" rel="noopener noreferrer">${esc(source.name)} ${icon('external', 'tiny-icon')}</a>`,
          )
          .join('')}
      </div>
      <div class="note-card">
        <strong>${icon('info')} 关于历史弹幕 / 直播时长</strong>
        <p>${esc(result.laplace?.note || 'Laplace 统计接口当前不可用。')} 实时弹幕只反映当前短时抽样；历史弹幕只覆盖扫描到的公开视频/回放，不是全站历史，也不能代表整场弹幕总数。</p>
      </div>
      <div class="source-buttons">
        <a class="source-btn ${result.laplace?.available ? '' : 'is-unavailable'}" href="${esc(safeHref(links.laplace || 'https://laplace.live/'))}" target="_blank" rel="noopener noreferrer">Laplace 统计页${result.laplace?.available ? '' : '（当前不可用）'} ${icon('external', 'tiny-icon')}</a>
        <a class="source-btn is-unavailable" href="${esc(safeHref(links.danmakus || 'https://danmakus.com/'))}" target="_blank" rel="noopener noreferrer">Danmakus 弹幕页（当前不可用） ${icon('external', 'tiny-icon')}</a>
      </div>
      <p class="section-note">查询时间：${formatDateTime(Date.parse(result.generatedAt) || Date.now())} · 数据来自 B站公开接口，可能随时间变化。</p>
    </section>
  </div>`;
}

function uidResultBody() {
  if (state.uidLoading) {
    return `<div class="uid-state is-loading"><span class="loading-spinner"></span><strong>正在查询 UID ${esc(state.uidInput)}</strong><p>读取 B站公开资料与直播间数据；如果正在开播，会做短时弹幕抽样，同时扫描 TA 最近公开视频/回放里的弹幕，通常需要几秒到十几秒。</p></div>`;
  }
  if (state.uidError) {
    return `<div class="uid-state is-error">${icon('info')}<strong>查询失败</strong><p>${esc(state.uidError)}</p></div>`;
  }
  if (state.uidResult) return uidResultHtml(state.uidResult);
  return `<div class="note-card uid-intro-note">
    <strong>${icon('info')} 查主播能查到什么</strong>
    <p>当前直播状态、在线人气、本场看过/点赞、大航海数、vtbs 档案，以及开播中直播间的短时弹幕抽样。</p>
    <p>还能扫描 TA 最近公开的直播回放/投稿视频，按 UID 哈希找 TA 发过的弹幕；也可以在上方输入一个 BVID，指定扫描某场视频。B站不公开全站历史弹幕，所以不能保证覆盖全部历史；整场弹幕总数和直播时长也不可得。</p>
  </div>`;
}

function memeCard(meme) {
  return `<button class="meme-card" type="button" data-action="open-meme" data-id="${esc(meme.id)}" aria-label="查看词条：${esc(meme.term)}">
    <span class="meme-card-top">
      <span class="meme-cat cat-${memeCategoryClass(meme.category)}">${esc(meme.category)}</span>
      ${icon('chevron', 'meme-chevron')}
    </span>
    <strong class="meme-term">${esc(meme.term)}</strong>
    <span class="meme-short">${esc(meme.short)}</span>
  </button>`;
}

function memeListHtml(list) {
  if (!list.length) {
    return emptyBlock({
      iconName: 'search',
      title: '没有找到这个词',
      text: '换个关键词，或者看看全部词条。',
      action: 'reset-meme-filters',
      cta: '清空筛选',
    });
  }
  return list.map((meme) => memeCard(meme)).join('');
}

function pageHead(kicker, title, subtitle, extra = '') {
  return `<header class="page-head">
    <div>
      <span class="kicker">${esc(kicker)}</span>
      <h1>${esc(title)}</h1>
      <p>${esc(subtitle)}</p>
    </div>
    ${extra}
  </header>`;
}

function footerHtml() {
  return `<footer class="app-footer">
    <span class="footer-line" aria-hidden="true"></span>
    <p>数据来自 <a href="https://www.bilibili.com/" target="_blank" rel="noopener noreferrer">Bilibili</a>、<a href="https://vtbs.moe/dd" target="_blank" rel="noopener noreferrer">vtbs.moe</a>、<a href="https://nga.178.com/thread.php?fid=-60204499" target="_blank" rel="noopener noreferrer">NGA</a> 与 <a href="https://tieba.baidu.com/f?kw=v" target="_blank" rel="noopener noreferrer">百度贴吧</a> 公开页面</p>
    <p class="footer-links"><a href="./privacy.html">隐私政策</a> · <a href="./terms.html">使用条款与免责声明</a></p>
    <small>来源逐条标注 · 非官方工具 · 仅作运营选题参考</small>
  </footer>`;
}

/* ------------------------------------------------------------------ */
/* 页面渲染                                                            */
/* ------------------------------------------------------------------ */

function topbarHtml() {
  return `<header class="topbar">
    <a class="brand" href="#/home" aria-label="返回首页">
      ${brandMark()}
      <span class="brand-text"><strong>V圈雷达</strong><small>VTUBER OPS INTEL</small></span>
    </a>
    <div class="topbar-actions">
      ${state.fromCache ? '<span class="cache-chip">离线缓存</span>' : ''}
      <button class="icon-btn" type="button" data-action="toggle-theme" aria-label="${state.theme === 'light' ? '切换到黑暗模式' : '切换到白天模式'}" title="${state.theme === 'light' ? '切换到黑暗模式' : '切换到白天模式'}">${icon(state.theme === 'light' ? 'moon' : 'sun')}</button>
      <button class="icon-btn" type="button" data-action="open-search" aria-label="搜索切片">${icon('search')}</button>
    </div>
  </header>`;
}

function bottomNavHtml() {
  return `<nav class="bottom-nav" aria-label="主导航">
    ${NAV.map(
      (item) => `<a class="nav-item ${state.route === item.id ? 'is-active' : ''}" href="#/${item.id}" ${state.route === item.id ? 'aria-current="page"' : ''}>
        ${icon(item.icon, 'nav-icon')}
        <span>${item.label}</span>
      </a>`,
    ).join('')}
  </nav>`;
}

function viewHome() {
  const data = state.data;
  const stats = data.stats || {};
  const clips = selectHomeClips(data.clips.slice(0, 60), 6);
  const trends = (data.trends || []).slice(0, 8);
  const topHot = (data.hotSearch || []).slice(0, 5);
  const songs = (data.covers?.all || []).slice(0, 4);
  const risingAll = data.vtbsRising || [];
  const rising = risingAll.slice(0, 4);
  const drops = data.vtbsDropping || [];
  const burst24h = data.burst?.windows?.['24h'] || [];
  const news = data.news || [];
  const stale = ageInHours(data.meta?.generatedAt) > 1;
  const vtbsStale = data.vtbsStats?.fresh === false;

  return `
    <section class="hero">
      <div class="hero-copy">
        <div class="eyebrow"><span class="pulse ${stale ? 'is-stale' : ''}"></span> DAILY SIGNAL · ${esc(todayLabel())}</div>
        <h1>今天，V圈<br /><em>在聊什么？</em></h1>
        <p class="hero-desc">切片、Top100（播放/点赞）、二次元、热梗、工具素材、爆款、急上升/急下降与社区热帖，一屏扫完。</p>
        <div class="hero-updated"><span class="mini-dot"></span>数据更新 ${esc(data.meta?.generatedAtLabel || '未知')}${state.fromCache ? ' · 离线缓存' : ''}${stale ? ' · 稍旧' : ''}</div>
      </div>
      <div class="radar-art" aria-hidden="true">
        <span class="radar-ring ring-1"></span>
        <span class="radar-ring ring-2"></span>
        <span class="radar-ring ring-3"></span>
        <span class="radar-sweep"></span>
        <span class="radar-blip blip-1"></span>
        <span class="radar-blip blip-2"></span>
        <span class="radar-blip blip-3"></span>
      </div>
      <div class="hero-stats">
        <a class="hero-stat" href="#/clips" data-action="open-clips">
          <strong>${Number(stats.clips) || 0}</strong>
          <span>破万切片</span>
        </a>
        <a class="hero-stat" href="#/clips" data-action="open-top100">
          <strong>${Number(stats.topVtuber) || 0}</strong>
          <span>主播 Top100</span>
        </a>
        <a class="hero-stat" href="#/tools">
          <strong>${(Number(stats.toolVideos) || 0) + (Number(stats.toolAssets) || 0)}</strong>
          <span>工具 + 素材</span>
        </a>
      </div>
    </section>

    <section class="wind-teaser">
      <div class="wind-teaser-copy">
        <span class="kicker">WIND VANE</span>
        <h2>V圈风向</h2>
        <p>急上升 ${risingAll.length} 位 · 急下降 ${drops.length} 位 · 24h爆款 ${burst24h.length} 条 · 社区资讯 ${news.length} 条</p>
      </div>
      <div class="wind-teaser-actions">
        <a class="btn btn-primary btn-sm" href="#/wind">打开风向 ${icon('wind', 'tiny-icon')}</a>
        ${STATIC ? '' : `<button class="btn btn-ghost btn-sm" type="button" data-action="open-uid">查主播 UID</button>`}
      </div>
    </section>

    <section class="wind-teaser tool-teaser">
      <div class="wind-teaser-copy">
        <span class="kicker">LIVE TOOLKIT</span>
        <h2>直播工具箱</h2>
        <p>工具 ${Number(stats.toolVideos) || 0} 条 · 素材 ${Number(stats.toolAssets) || 0} 条 · 常发UP主 ${(Number(stats.toolAuthors) || 0) + (Number(stats.assetAuthors) || 0)} 位 · B站近3个月</p>
      </div>
      <div class="wind-teaser-actions">
        <a class="btn btn-primary btn-sm" href="#/tools">打开工具箱 ${icon('tools', 'tiny-icon')}</a>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="kicker">RADAR PICKS</span><h2>30天破万切片</h2></div>
        <a class="more" href="#/clips" data-action="open-clips">全部 ${icon('chevron', 'more-icon')}</a>
      </div>
      ${
        clips.length
          ? `<div class="clip-rail">${clips.map((clip, index) => clipRailCard(clip, index)).join('')}</div>`
          : emptyBlock({
              iconName: 'clips',
              title: '暂时没有切片',
              text: '稍后再来看，或前往切片页刷新筛选。',
              href: '#/clips',
              cta: '打开切片雷达',
            })
      }
      <p class="section-note">按近30天发布、当前播放≥1万筛选 · 当前共 ${Number(stats.clips) || 0} 条</p>
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="kicker">WHAT'S HOT</span><h2>正在热</h2></div>
        <a class="more" href="#/hot">热点 &amp; 梗 ${icon('chevron', 'more-icon')}</a>
      </div>
      ${
        trends.length
          ? `<div class="trend-panel">
              <div class="panel-top"><span class="panel-label">V圈标签雷达</span><span class="panel-hint">标签共现 · 近30天</span></div>
              <div class="trend-chips">
                ${trends
                  .map(
                    (trend) => `<a class="trend-chip" href="${esc(safeHref(trend.url))}" target="_blank" rel="noopener noreferrer"><span>#${esc(trend.term)}</span><small>${trend.count}</small></a>`,
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
      ${
        topHot.length
          ? `<div class="hot-mini">
              <div class="panel-top"><span class="panel-label">B站热搜</span><span class="panel-hint">全站话题</span></div>
              ${topHot.map((item) => hotRow(item)).join('')}
            </div>`
          : ''
      }
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="kicker">COVER WAVE</span><h2>翻唱雷达</h2></div>
        <a class="more" href="#/covers">全部 ${icon('chevron', 'more-icon')}</a>
      </div>
      ${songs.length ? `<div class="song-list">${songs.map((song, index) => songRow(song, index, 'all')).join('')}</div>` : emptyBlock({ iconName: 'covers', title: '还没有翻唱数据', text: '稍后再来看看。' })}
      <p class="section-note">近30天高热翻唱 · 当前共 ${Number(stats.coverSongs) || 0} 首 · 支持按歌风分类与统计</p>
    </section>

    <section class="wind-teaser remake-teaser">
      <div class="wind-teaser-copy">
        <span class="kicker">REMAKE RADAR</span>
        <h2>翻拍潜力</h2>
        <p>翻拍适配 ${Number(stats.remakeVtuber7d) || 0} 条（近7天） · 高传播 / ≤90秒 / 低动作</p>
      </div>
      <div class="wind-teaser-actions">
        <a class="btn btn-primary btn-sm" href="#/remake">打开翻拍 ${icon('sparkle', 'tiny-icon')}</a>
      </div>
    </section>

    ${
      rising.length
        ? `<section class="section">
            <div class="section-head">
              <div><span class="kicker">VTBS.MOE</span><h2>急上升主播</h2></div>
              <a class="more" href="https://vtbs.moe/dd" target="_blank" rel="noopener noreferrer">vtbs.moe ${icon('external', 'more-icon')}</a>
            </div>
            <div class="rising-panel">${rising.map((item, index) => risingRow(item, index)).join('')}</div>
            <p class="section-note">24小时粉丝变化${vtbsStale ? '（沿用上次快照）' : ''} · 数据来自 vtbs.moe 开放 API</p>
          </section>`
        : ''
    }

    ${footerHtml()}
  `;
}

function viewClips() {
  const data = state.data;
  const filters = state.filters.clips;
  const list = filterClips();
  const modeSwitch = `<div class="segmented wide mode-seg" role="group" aria-label="切片榜单">
    ${CLIP_MODES.map(
      (mode) => `<button class="seg-btn ${state.clipMode === mode.id ? 'is-active' : ''}" type="button" data-action="set-clip-mode" data-value="${mode.id}" aria-pressed="${state.clipMode === mode.id}">${mode.label}<small>${mode.id === 'top100' ? (data.topVtuber || []).length : (data.clips || []).length}</small></button>`,
    ).join('')}
  </div>`;
  if (state.clipMode === 'top100') {
    const top = topVtuberList();
    const sortLabel = TOP_SORTS.find((item) => item.id === state.topSort)?.label || '按播放';
    return `
      ${pageHead('VTUBER TOP 100', '主播投稿 Top100', `近30天 · 不限于切片 · 当前${sortLabel}排序`, `<span class="count-chip">${top.length}</span>`)}
      ${modeSwitch}
      <div class="segmented wide top-sort-seg" role="group" aria-label="Top100 榜单排序">
        ${TOP_SORTS.map(
          (sort) => `<button class="seg-btn ${state.topSort === sort.id ? 'is-active' : ''}" type="button" data-action="set-top-sort" data-value="${sort.id}" aria-pressed="${state.topSort === sort.id}">${sort.label}<small>${sort.id === 'likes' ? (data.topVtuberByLikes || []).length : (data.topVtuber || []).length}</small></button>`,
        ).join('')}
      </div>
      <div class="tip-banner">${icon('shield')}<div><strong>仅主播账号投稿</strong><p>上传者必须匹配 vtbs 主播库；排除纯切片搬运号，但主播自己发的切片/回放/歌回/游戏/杂谈都会进入。榜单可在“按播放 / 按点赞”之间自由切换。</p></div></div>
      ${
        top.length
          ? `<div class="video-list top-list">${top.map((video, index) => topVtuberRow(video, index)).join('')}</div>`
          : emptyBlock({ iconName: 'clips', title: '暂时没有 Top100 数据', text: '等下一轮快照刷新。' })
      }
      <p class="page-note">${esc(data.meta?.topVtuberNote || '仅统计上传者匹配 vtbs 主播库的近30天视频；可切换按当前总播放/按当前点赞排序；不限于切片。')}</p>
    `;
  }
  return `
    ${pageHead('CLIP RADAR', '切片雷达', '近30天发布 · 播放破万', `<span class="count-chip">${data.clips.length}</span>`)}
    ${modeSwitch}
    <div class="filter-panel">
      <label class="search-box">
        <span class="search-icon">${icon('search')}</span>
        <input id="clip-search" type="search" value="${esc(filters.q)}" placeholder="搜出镜主播、标题、标签" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="搜索切片" />
      </label>
      <div class="filter-group">
        <span class="filter-label">发布时间</span>
        <div class="segmented" role="group" aria-label="发布时间">
          ${RANGE_OPTIONS.map(
            (option) => `<button class="seg-btn ${filters.range === option.value ? 'is-active' : ''}" type="button" data-action="set-clip-range" data-value="${option.value}" aria-pressed="${filters.range === option.value}">${option.label}</button>`,
          ).join('')}
        </div>
      </div>
      <div class="filter-group filter-split">
        <div>
          <span class="filter-label">播放量</span>
          <div class="chip-row">
            ${VIEW_OPTIONS.map(
              (option) => `<button class="chip ${filters.minViews === option.value ? 'is-active' : ''}" type="button" data-action="set-clip-views" data-value="${option.value}" aria-pressed="${filters.minViews === option.value}">${option.label}</button>`,
            ).join('')}
          </div>
        </div>
        <div>
          <span class="filter-label">排序</span>
          <div class="chip-row">
            ${SORT_OPTIONS.map(
              (option) => `<button class="chip ${filters.sort === option.value ? 'is-active' : ''}" type="button" data-action="set-clip-sort" data-value="${option.value}" aria-pressed="${filters.sort === option.value}">${option.label}</button>`,
            ).join('')}
          </div>
        </div>
      </div>
    </div>
    <div class="result-bar">
      <span id="clip-count">${esc(clipResultText(list))}</span>
      <span class="result-hint">${icon('info', 'tiny-icon')}按当前总播放筛选</span>
    </div>
    <div id="clip-list" class="clip-list">${clipsListHtml(list)}</div>
    <p class="page-note">B站公开接口只提供当前总播放量。本页筛选的是「近30天发布、当前总播放≥1万」的虚拟主播切片，不等同于「近30天新增播放量」。</p>
  `;
}

function hotTabContent() {
  const data = state.data;
  if (state.hotTab === 'anime') {
    const list = animeList();
    const hot = animeHotSearch();
    const trends = animeTrends();
    const rangeLabel = state.animeRange === '7d' ? '近7天' : '近30天';
    return `
      <div class="section-head compact">
        <div><span class="kicker">ANIME RADAR</span><h2>二次元最近热点</h2></div>
        <span class="section-hint">${list.length} 条 · ${rangeLabel}</span>
      </div>
      <div class="segmented" role="group" aria-label="二次元时间范围">
        ${ANIME_RANGES.map(
          (range) => `<button class="seg-btn ${state.animeRange === range.id ? 'is-active' : ''}" type="button" data-action="set-anime-range" data-value="${range.id}" aria-pressed="${state.animeRange === range.id}">${range.label}</button>`,
        ).join('')}
      </div>
      <div class="section-head compact">
        <div><span class="kicker">HOT SEARCH</span><h2>二次元热搜</h2></div>
        <span class="section-hint">B站全站热搜筛选</span>
      </div>
      ${
        hot.length
          ? `<div class="trend-panel"><div class="trend-chips full">${hot
              .map(
                (item) => `<a class="trend-chip" href="${esc(safeHref(item.url))}" target="_blank" rel="noopener noreferrer"><span>#${esc(item.keyword)}</span><small>${formatCount(item.heat)}</small></a>`,
              )
              .join('')}</div></div>`
          : `<p class="section-note">当前 B站热搜前 20 里没有筛到二次元话题，先看下面的标签雷达和视频热点。</p>`
      }
      ${
        trends.length
          ? `<div class="section-head compact">
              <div><span class="kicker">TAG RADAR</span><h2>二次元标签雷达</h2></div>
              <span class="section-hint">近30天出现次数</span>
            </div>
            <div class="trend-panel"><div class="trend-chips full">${trends
              .map(
                (item) => `<a class="trend-chip" href="${esc(safeHref(item.url))}" target="_blank" rel="noopener noreferrer"><span>#${esc(item.term)}</span><small>${item.count} 条</small></a>`,
              )
              .join('')}</div></div>`
          : ''
      }
      <div class="section-head compact">
        <div><span class="kicker">ANIME VIDEOS</span><h2>高播放二次元内容</h2></div>
        <span class="section-hint">按当前总播放</span>
      </div>
      ${
        list.length
          ? `<div class="video-list">${list.map((video, index) => videoRow(video, index)).join('')}</div>`
          : emptyBlock({ iconName: 'hot', title: '暂时没有二次元热点', text: '等下一轮快照刷新。' })
      }
      <p class="section-note">${esc(data.meta?.animeNote || data.anime?.note || '来自 B站近7天/30天高播放的二次元、动漫、新番相关视频；不是官方榜单。')}</p>
    `;
  }

  if (state.hotTab === 'hotsearch') {
    const list = data.hotSearch || [];
    return `
      <div class="section-head compact">
        <div><span class="kicker">BILIBILI TRENDING</span><h2>B站热搜</h2></div>
        <span class="section-hint">全站话题</span>
      </div>
      ${
        list.length
          ? `<div class="hot-list-card">${list.map((item) => hotRow(item)).join('')}</div>`
          : emptyBlock({ iconName: 'hot', title: '暂时没有热搜', text: '稍后再来看看。' })
      }
      <p class="section-note">热搜为 B站全站话题，不限于 V圈；排序与热度以接口返回为准。</p>
    `;
  }

  if (state.hotTab === 'memes') {
    const memes = filteredMemes();
    const categories = getMemeCategories();
    const filtered = state.memeQuery.trim() || state.memeCategory !== '全部';
    const scopeSwitch = `<div class="segmented wide meme-scope-seg" role="group" aria-label="梗百科范围">
      ${MEME_SCOPES.map(
        (scope) => `<button class="seg-btn ${state.memeScope === scope.id ? 'is-active' : ''}" type="button" data-action="set-meme-scope" data-value="${scope.id}" aria-pressed="${state.memeScope === scope.id}">${scope.label}<small>${scope.id === 'net' ? (data.netMemes || []).length : (data.memes || []).length}</small></button>`,
      ).join('')}
    </div>`;

    if (state.memeScope === 'net') {
      const netList = filteredNetMemes();
      const netQuery = state.netMemeQuery.trim();
      const hot = (data.hotSearch || []).slice(0, 10);
      return `
        ${scopeSwitch}
        <div class="tip-banner">${icon('sparkle')}<div><strong>网络热梗雷达</strong><p>来自 B站近30天高播放的“网络热梗 / 热梗科普”视频；点开原视频看梗的用法、出处和评论区。</p></div></div>
        <label class="search-box">
          <span class="search-icon">${icon('search')}</span>
          <input id="net-meme-search" type="search" value="${esc(state.netMemeQuery)}" placeholder="搜热梗、视频标题、UP主" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="搜索网络热梗" />
        </label>
        ${
          hot.length
            ? `<div class="section-head compact">
                <div><span class="kicker">BILIBILI TRENDING</span><h2>全站热词</h2></div>
                <span class="section-hint">B站热搜前10</span>
              </div>
              <div class="trend-panel"><div class="trend-chips full">${hot
                .map(
                  (item) => `<a class="trend-chip" href="${esc(safeHref(item.url))}" target="_blank" rel="noopener noreferrer"><span>#${esc(item.keyword)}</span><small>${formatCount(item.heat)}</small></a>`,
                )
                .join('')}</div></div>`
            : ''
        }
        <div class="section-head compact">
          <div><span class="kicker">NET MEME RADAR</span><h2>最近网络热梗</h2></div>
          <span class="section-hint">${netList.length} 条</span>
        </div>
        <div class="result-bar">
          <span id="net-meme-count">${netQuery ? `找到 ${netList.length} 条` : `共 ${netList.length} 条`}</span>
          <span class="result-hint">近30天 · 当前总播放</span>
        </div>
        <div id="net-meme-list" class="video-list">${
          netList.length
            ? netList.map((video, index) => videoRow(video, index)).join('')
            : emptyBlock({ iconName: 'search', title: '没有找到这个热梗', text: '换个关键词，或切到 V圈黑话 看看。' })
        }</div>
        <p class="page-note">${esc(data.meta?.netMemeNote || '来自 B站近30天高播放的“网络热梗/热梗科普”视频，是内容雷达，不是全网完整梗词典。')}</p>
      `;
    }

    return `
      ${scopeSwitch}
      <div class="tip-banner">${icon('shield')}<div><strong>运营红线</strong><p>中之人、开盒、恶意剪辑：不玩梗、不转发、留证上报。</p></div></div>
      <label class="search-box">
        <span class="search-icon">${icon('search')}</span>
        <input id="meme-search" type="search" value="${esc(state.memeQuery)}" placeholder="搜梗、黑话、用法" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="搜索梗百科" />
      </label>
      <div class="chip-row meme-cats">
        ${categories
          .map(
            (category) => `<button class="chip ${state.memeCategory === category ? 'is-active' : ''}" type="button" data-action="set-meme-category" data-value="${esc(category)}" aria-pressed="${state.memeCategory === category}">${esc(category)}</button>`,
          )
          .join('')}
      </div>
      <div class="result-bar">
        <span id="meme-count">${filtered ? `找到 ${memes.length} 个词条` : `共 ${memes.length} 个词条`}</span>
        <span class="result-hint">编辑精选 · 非实时</span>
      </div>
      <div id="meme-list" class="meme-list">${memeListHtml(memes)}</div>
      <p class="page-note">词条为运营速查整理，定义来自社区通用用法，不代表官方解释。涉及隐私和人身攻击的内容已单独标注为红线。</p>
    `;
  }

  const trends = data.trends || [];
  const videos = data.memeVideos || [];
  return `
    <div class="section-head compact">
      <div><span class="kicker">TREND SIGNAL</span><h2>正在刷屏</h2></div>
      <span class="section-hint">${trends.length} 个标签</span>
    </div>
    ${
      trends.length
        ? `<div class="trend-panel">
            <div class="trend-chips full">
              ${trends
                .map(
                  (trend) => `<a class="trend-chip" href="${esc(safeHref(trend.url))}" target="_blank" rel="noopener noreferrer"><span>#${esc(trend.term)}</span><small>${trend.count}</small></a>`,
                )
                .join('')}
            </div>
          </div>`
        : emptyBlock({ iconName: 'hot', title: '暂时没有热词', text: '等下一轮切片数据刷新。' })
    }
    <div class="section-head compact">
      <div><span class="kicker">MEME ON STREAM</span><h2>热梗现场</h2></div>
      <span class="section-hint">${videos.length} 条视频</span>
    </div>
    <div class="video-list">
      ${videos.length ? videos.map((video, index) => videoRow(video, index)).join('') : emptyBlock({ iconName: 'hot', title: '还没有热梗现场', text: '稍后再来看。' })}
    </div>
    <p class="section-note">热词来自近30天切片与热梗视频的标签共现；热梗现场为 B站近30天高播放相关内容，不是实时榜。</p>
  `;
}

function viewHot() {
  const data = state.data;
  return `
    ${pageHead('HOT & MEMES', '热点与梗', '二次元热点、全网热梗、站内热搜与运营梗百科')}
    <div class="wind-meta-line">
      <span>${icon('clock', 'tiny-icon')}快照 ${esc(data.meta?.generatedAtLabel || '未知')} · ${STATIC ? 'Actions 定时更新' : '30分钟/轮'}</span>
      <span>视频按当前总播放</span>
    </div>
    <div class="tabs" role="tablist" aria-label="热点与梗分类">
      ${HOT_TABS.map(
        (tab) => `<button class="tab-btn ${state.hotTab === tab.id ? 'is-active' : ''}" type="button" role="tab" aria-selected="${state.hotTab === tab.id}" data-action="set-hot-tab" data-value="${tab.id}">${tab.label}</button>`,
      ).join('')}
    </div>
    <div class="tab-panel">${hotTabContent()}</div>
  `;
}

function risingTabContent() {
  const data = state.data;
  const rising = data.vtbsRising || [];
  const vtbsStale = data.vtbsStats?.fresh === false;
  return `
    <div class="section-head compact">
      <div><span class="kicker">24H FAN RISE</span><h2>24小时粉丝急上升</h2></div>
      <span class="section-hint">${rising.length} 位</span>
    </div>
    ${vtbsStale ? `<div class="tip-banner">${icon('info')}<div><strong>vtbs 本次刷新失败</strong><p>正在展示上一轮缓存的急上升数据。</p></div></div>` : ''}
    ${
      rising.length
        ? `<div class="rising-panel">${rising.map(risingRow).join('')}</div>`
        : emptyBlock({ iconName: 'radar', title: '暂时没有急上升数据', text: '等待下一轮 vtbs 数据刷新。' })
    }
    <p class="section-note">按 vtbs.moe 的 24 小时粉丝净变化排序；正数表示净增加，不等同于“24小时涨粉总量”。点击条目查看 vtbs 详情。</p>
    <div class="source-buttons">
      <a class="source-btn" href="https://vtbs.moe/rise" target="_blank" rel="noopener noreferrer">vtbs 急上升页 ${icon('external', 'tiny-icon')}</a>
      <a class="source-btn" href="https://vtbs.moe/dd" target="_blank" rel="noopener noreferrer">vtbs DD 风云榜 ${icon('external', 'tiny-icon')}</a>
    </div>
  `;
}

function dropsTabContent() {
  const data = state.data;
  const drops = data.vtbsDropping || [];
  const vtbsStale = data.vtbsStats?.fresh === false;
  return `
    <div class="section-head compact">
      <div><span class="kicker">24H FAN DROP</span><h2>24小时粉丝急下降</h2></div>
      <span class="section-hint">${drops.length} 位</span>
    </div>
    ${vtbsStale ? `<div class="tip-banner">${icon('info')}<div><strong>vtbs 本次刷新失败</strong><p>正在展示上一轮缓存的急下降数据。</p></div></div>` : ''}
    ${
      drops.length
        ? `<div class="rising-panel">${drops.map(dropRow).join('')}</div>`
        : emptyBlock({ iconName: 'radar', title: '暂时没有急下降数据', text: '等待下一轮 vtbs 数据刷新。' })
    }
    <p class="section-note">按 vtbs.moe 的 24 小时粉丝净变化排序；负数表示净减少，不等同于“24小时掉粉总量”。点击条目查看 vtbs 详情。</p>
    <div class="source-buttons">
      <a class="source-btn" href="https://vtbs.moe/drop" target="_blank" rel="noopener noreferrer">vtbs 急下降页 ${icon('external', 'tiny-icon')}</a>
      <a class="source-btn" href="https://vtbs.moe/dd" target="_blank" rel="noopener noreferrer">vtbs DD 风云榜 ${icon('external', 'tiny-icon')}</a>
    </div>
  `;
}

function burstsTabContent() {
  const data = state.data;
  const meta = data.meta || {};
  const range = BURST_RANGES.find((item) => item.id === state.burstRange) || BURST_RANGES[0];
  const tier = BURST_TIERS.find((item) => item.id === state.burstTier) || BURST_TIERS[0];
  const rangeList = burstListForRange(state.burstRange);
  const list = filterBurstVideos();
  const tierCount = (item) =>
    rangeList.filter((video) => video.views >= item.min && video.views <= item.max).length;
  return `
    <div class="section-head compact">
      <div><span class="kicker">BURST RADAR</span><h2>破十万爆款</h2></div>
      <span class="section-hint">当前总播放</span>
    </div>
    <div class="segmented wide" role="group" aria-label="爆款时间范围">
      ${BURST_RANGES.map(
        (item) => `<button class="seg-btn ${state.burstRange === item.id ? 'is-active' : ''}" type="button" data-action="set-burst-range" data-value="${item.id}" aria-pressed="${state.burstRange === item.id}">${item.label}<small>${burstListForRange(item.id).length}</small></button>`,
      ).join('')}
    </div>
    <div class="segmented tier-seg" role="group" aria-label="爆款播放区间">
      ${BURST_TIERS.map(
        (item) => `<button class="seg-btn ${state.burstTier === item.id ? 'is-active' : ''}" type="button" data-action="set-burst-tier" data-value="${item.id}" aria-pressed="${state.burstTier === item.id}">${item.label}<small>${tierCount(item)}</small></button>`,
      ).join('')}
    </div>
    <div class="result-bar">
      <span>共 ${list.length} 条 · ${range.full}发布 · ${tier.id === 'all' ? '当前总播放≥10万' : tier.label}</span>
      <span>按当前总播放排序</span>
    </div>
    ${
      list.length
        ? `<div class="burst-list">${list.map((video) => burstRow(video)).join('')}</div>`
        : emptyBlock({ iconName: 'bolt', title: '这个区间暂时没有破十万的视频', text: '切换时间范围或播放区间看看。' })
    }
    <p class="section-note">${esc(meta.burstNote || '爆款榜含主播账号发布、切片与二创；当前总播放来自 B站搜索接口，不是实时新增播放。')}</p>
    <p class="section-note">B站搜索只返回当前总播放量，无法拆分“这 24 小时 / 7 天新增播放”；榜单按当前总播放排序。</p>
  `;
}

function newsTabContent() {
  const data = state.data;
  const meta = data.meta || {};
  const list = filterNews();
  const count = (source) =>
    source === 'all'
      ? data.news.length
      : data.news.filter((item) => item.platform === source).length;
  return `
    <div class="section-head compact">
      <div><span class="kicker">COMMUNITY WIRE</span><h2>V圈社区资讯</h2></div>
      <span class="section-hint">${list.length} 条</span>
    </div>
    <div class="segmented wide" role="group" aria-label="资讯来源">
      ${NEWS_FILTERS.map(
        (item) => `<button class="seg-btn ${state.newsSource === item.id ? 'is-active' : ''}" type="button" data-action="set-news-source" data-value="${item.id}" aria-pressed="${state.newsSource === item.id}">${item.label}<small>${count(item.id)}</small></button>`,
      ).join('')}
    </div>
    ${
      list.length
        ? `<div class="news-list">${list.map((item) => newsRow(item)).join('')}</div>`
        : emptyBlock({ iconName: 'message', title: '这个来源暂时没有新帖', text: '切换来源看看，或稍后等待下一轮刷新。' })
    }
    <p class="section-note">${esc(meta.newsNote || '资讯为 NGA / 百度贴吧 公开帖子标题索引，来源已逐条标注；不代表本工具证实内容。')}</p>
    <div class="source-buttons">
      <a class="source-btn" href="https://nga.178.com/thread.php?fid=-60204499" target="_blank" rel="noopener noreferrer">NGA · Vtuber综合讨论区 ${icon('external', 'tiny-icon')}</a>
      <a class="source-btn" href="https://tieba.baidu.com/f?kw=v" target="_blank" rel="noopener noreferrer">百度贴吧 · V吧 ${icon('external', 'tiny-icon')}</a>
      <a class="source-btn" href="https://tieba.baidu.com/f?kw=${encodeURIComponent('虚拟主播')}" target="_blank" rel="noopener noreferrer">百度贴吧 · 虚拟主播吧 ${icon('external', 'tiny-icon')}</a>
    </div>
    <p class="section-note">论坛帖子仅作选题与舆情参考，请点进原帖核对上下文；本工具不转载正文。</p>
  `;
}

function uidTabContent() {
  return `
    <div class="section-head compact">
      <div><span class="kicker">UID LOOKUP</span><h2>查主播</h2></div>
      <span class="section-hint">B站公开数据</span>
    </div>
    <p class="wind-intro">输入 B站 UID（最多 20 位），查当前直播状态、人气/本场数据、vtbs 档案，并对开播中的直播间做短时弹幕抽样；同时扫描 TA 最近公开的直播回放/投稿视频弹幕，找 TA 发过的弹幕。查询按需请求，服务端结果最多缓存约 2 分钟。</p>
    <form class="uid-form" data-uid-form novalidate>
      <label class="search-box" for="uid-input">
        <span class="search-icon">${icon('search')}</span>
        <input id="uid-input" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="20" autocomplete="off" placeholder="输入 B站 UID，例如 3546569288714792" value="${esc(state.uidInput)}" aria-label="B站 UID" />
      </label>
      <button class="btn btn-primary uid-submit" type="submit" ${state.uidLoading ? 'disabled' : ''}>${state.uidLoading ? '查询中…' : `${icon('search')} 查询`}</button>
    </form>
    <div class="uid-examples">
      <span>示例</span>
      <button class="filter-chip" type="button" data-action="lookup-uid" data-uid="2132180406" ${state.uidLoading ? 'disabled' : ''}>明前奶绿 · 2132180406</button>
      <button class="filter-chip" type="button" data-action="lookup-uid" data-uid="672328094" ${state.uidLoading ? 'disabled' : ''}>嘉然今天吃什么 · 672328094</button>
      <button class="filter-chip" type="button" data-action="lookup-uid" data-uid="3546569288714792" ${state.uidLoading ? 'disabled' : ''}>果宝Official · 16位UID</button>
    </div>
    <form class="uid-form uid-video-form" data-uid-video-form novalidate>
      <label class="search-box" for="uid-bvid-input">
        <span class="search-icon">${icon('search')}</span>
        <input id="uid-bvid-input" type="text" maxlength="20" autocomplete="off" placeholder="可选：输入 BVID，扫描该视频里 TA 发过的弹幕" value="${esc(state.uidBvidInput)}" aria-label="可选 BVID" />
      </label>
      <button class="btn btn-ghost btn-sm uid-scan-submit" type="submit" ${state.uidLoading ? 'disabled' : ''}>${state.uidLoading ? '查询中…' : '扫描BVID'}</button>
    </form>
    <div id="uid-result" aria-live="polite">${uidResultBody()}</div>
  `;
}

function windTabContent() {
  switch (state.windTab) {
    case 'rising':
      return risingTabContent();
    case 'bursts':
      return burstsTabContent();
    case 'news':
      return newsTabContent();
    case 'uid':
      return STATIC ? risingTabContent() : uidTabContent();
    case 'drops':
    default:
      return dropsTabContent();
  }
}

function viewWind() {
  const data = state.data;
  if (STATIC && state.windTab === 'uid') state.windTab = 'rising';
  return `
    ${pageHead('WIND VANE', 'V圈风向', STATIC ? '急上升、急下降、24h/7天爆款与社区资讯' : '急上升、急下降、24h/7天爆款、社区资讯与主播查询')}
    <div class="wind-meta-line">
      <span>${icon('clock', 'tiny-icon')}快照 ${esc(data.meta?.generatedAtLabel || '未知')} · ${STATIC ? 'Actions 定时更新' : '30分钟/轮'}</span>
      <span>${STATIC ? 'GitHub Pages 静态版' : 'UID 按需查询'}</span>
    </div>
    ${STATIC ? `<p class="section-note wind-static-note">GitHub Pages 静态版：快照由 GitHub Actions 定时更新；UID/BVID 查询、历史弹幕检索需要独立 Node 后端，当前未启用。</p>` : ''}
    <div class="tabs wind-tabs" role="tablist" aria-label="风向分类">
      ${WIND_TABS.map(
        (tab) => `<button class="tab-btn ${state.windTab === tab.id ? 'is-active' : ''}" type="button" role="tab" aria-selected="${state.windTab === tab.id}" data-action="set-wind-tab" data-value="${tab.id}">${tab.label}</button>`,
      ).join('')}
    </div>
    <div class="tab-panel">${windTabContent()}</div>
  `;
}

function viewRemake() {
  const data = state.data;
  const list = remakeList();
  const range = state.remakeRange;
  const rangeLabel = range === '7d' ? '近7天' : '近30天';
  const all = data.remake?.windows?.[range] || [];
  const adapted = data.remake?.vtuberWindows?.[range] || [];
  const filterCounts = {
    vtuber: adapted.length,
    friendly: all.filter((video) => video.remakeFriendly).length,
    all: all.length,
  };
  const douyinWords = Array.isArray(data.remake?.douyinQueries) ? data.remake.douyinQueries : [];
  return `
    ${pageHead('REMAKE RADAR', '翻拍潜力', '高传播 · ≤90秒 · 低动作 · 真人小剧场也收', `<span class="count-chip">${list.length}</span>`)}
    <div class="segmented wide" role="group" aria-label="翻拍时间范围">
      ${REMAKE_RANGES.map(
        (item) => `<button class="seg-btn ${range === item.id ? 'is-active' : ''}" type="button" data-action="set-remake-range" data-value="${item.id}" aria-pressed="${range === item.id}">${item.label}<small>${(data.remake?.windows?.[item.id] || []).length}</small></button>`,
      ).join('')}
    </div>
    <div class="chip-row">
      ${REMAKE_FILTERS.map(
        (filter) => `<button class="chip ${state.remakeFilter === filter.id ? 'is-active' : ''}" type="button" data-action="set-remake-filter" data-value="${filter.id}" aria-pressed="${state.remakeFilter === filter.id}">${filter.label}<small>${filterCounts[filter.id] || 0}</small></button>`,
      ).join('')}
    </div>
    <div class="result-bar">
      <span>${state.remakeFilter === 'vtuber' ? `翻拍适配 ${list.length} 条` : state.remakeFilter === 'friendly' ? `≤90秒 ${list.length} 条` : `全部候选 ${list.length} 条`}</span>
      <span class="result-hint">${rangeLabel} · 当前总播放排序</span>
    </div>
    <div class="tip-banner">${icon('sparkle')}<div><strong>硬条件已在默认列表执行</strong><p>7天≥30万 / 30天≥100万播放，时长≤90秒，排除舞蹈、变装、卡点、翻跳、大动作；允许真人小剧场、剧情、整活、全网梗、猫meme、动画等。默认是“翻拍适配”，全部候选会保留更长或传播较低的内容供参考。</p></div></div>
    ${douyinWords.length ? `<p class="section-note remake-douyin-note"><strong>抖音热榜热词（用作 B站检索词）：</strong>${esc(douyinWords.join(' · '))}</p>` : ''}
    ${
      list.length
        ? `<div class="video-list">${list.map((video, index) => remakeRow(video, index)).join('')}</div>`
        : emptyBlock({ iconName: 'sparkle', title: '这个范围暂时没有内容', text: '切换到 30 天，或等下一轮快照刷新。' })
    }
    <p class="page-note">${esc(data.meta?.remakeNote || '来自 B站近7天/30天高播放短视频搜索 + B站热门 + 抖音热榜热词；默认展示高传播、≤90秒、低动作、真人小剧场/剧情/整活/全网梗等选题；不代表平台推荐。')}</p>
  `;
}

function viewCovers() {
  const data = state.data;
  const genres = coverGenreStats();
  if (state.coverGenre !== '全部' && !genres.some((item) => item.genre === state.coverGenre)) {
    state.coverGenre = '全部';
  }
  const songs = coverList();
  const count = songs.length;
  const hero = songs[0];
  const rest = songs.slice(1);
  const isAll = state.coverTab !== 'vtuber';
  const videos = isAll ? data.covers.videos : data.covers.vtuberVideos;
  const totalViews = genres.reduce((total, item) => total + (Number(item.views) || 0), 0);
  const tabCount = (tab) => (tab.id === 'vtuber' ? data.covers.vtuber.length : data.covers.all.length);
  return `
    ${pageHead(
      'COVER RADAR',
      '翻唱雷达',
      '近30天 · 全站热歌与V圈歌回 · 歌风分类统计',
      `<span class="count-chip">${count}</span>`,
    )}
    <div class="segmented wide" role="group" aria-label="翻唱范围">
      ${COVER_TABS.map(
        (tab) => `<button class="seg-btn ${state.coverTab === tab.id ? 'is-active' : ''}" type="button" data-action="set-cover-tab" data-value="${tab.id}" aria-pressed="${state.coverTab === tab.id}">${tab.label}<small>${tabCount(tab)}</small></button>`,
      ).join('')}
    </div>
    ${
      isAll && genres.length
        ? `<div class="section-head compact">
             <div><span class="kicker">GENRE MAP</span><h2>按歌风分类统计</h2></div>
             <span class="section-hint">${data.covers.all.length} 首 · ${formatCount(totalViews)} 播放</span>
           </div>
           <div class="genre-grid">
             <button class="genre-stat ${state.coverGenre === '全部' ? 'is-active' : ''}" type="button" data-action="set-cover-genre" data-value="全部" aria-pressed="${state.coverGenre === '全部'}">
               <strong>全部</strong>
               <span>${data.covers.all.length} 首</span>
               <small>${formatCount(totalViews)} 播放</small>
             </button>
             ${genres
               .map(
                 (item) => `<button class="genre-stat ${state.coverGenre === item.genre ? 'is-active' : ''}" type="button" data-action="set-cover-genre" data-value="${esc(item.genre)}" aria-pressed="${state.coverGenre === item.genre}">
                   <strong>${esc(item.genre)}</strong>
                   <span>${item.songs} 首</span>
                   <small>${formatCount(item.views)} 播放</small>
                 </button>`,
               )
               .join('')}
           </div>
           <p class="section-note">歌风由标题、标签与检索词启发式归类，用于选题分布参考，不是官方音乐分类。</p>`
        : ''
    }
    ${
      count
        ? `${songHero(hero, state.coverTab)}
           ${
             rest.length
               ? `<div class="song-list">${rest.map((song, index) => songRow(song, index + 1, state.coverTab)).join('')}</div>`
               : ''
           }
           <div class="section-head compact instance-head">
             <div><span class="kicker">LIVE COVERS</span><h2>${isAll ? '近期翻唱实例' : '近期V圈歌回实例'}</h2></div>
             <span class="section-hint">${Math.min(videos.length, 30)} 条</span>
           </div>
           <div class="video-list">
             ${videos.length ? videos.slice(0, 30).map((video, index) => videoRow(video, index)).join('') : emptyBlock({ iconName: 'covers', title: '暂时没有实例视频', text: '稍后再来看。' })}
           </div>
           <p class="page-note">${esc(data.meta?.coverNote || '按近30天发布视频的当前总播放量聚合，同一歌曲可能包含翻唱、歌回和二创版本；原唱信息不明确的条目不做猜测。')}</p>`
        : `${emptyBlock({ iconName: 'covers', title: '暂时没有翻唱数据', text: '稍后再来看。' })}
           <p class="page-note">${esc(data.meta?.coverNote || '按近30天发布视频的当前总播放量聚合，同一歌曲可能包含翻唱、歌回和二创版本；原唱信息不明确的条目不做猜测。')}</p>`
    }
  `;
}

function viewTools() {
  const data = state.data;
  const tools = data.liveTools || {};
  const list = toolList();
  const all = state.toolTab === 'assets' ? tools.assets || [] : tools.tools || [];
  const categories = TOOL_CATEGORIES[state.toolTab] || ['全部'];
  const activeCategory = categories.includes(state.toolCategory) ? state.toolCategory : '全部';
  const query = state.toolQuery.trim();
  const authors = toolAuthors();
  const authorLabel = state.toolTab === 'assets' ? '素材' : '工具';
  return `
    ${pageHead('LIVE TOOLKIT', '直播工具箱', 'B站检索 · 近3个月（90天）高播放工具与素材', `<span class="count-chip">${all.length}</span>`)}
    <div class="segmented wide" role="group" aria-label="直播工具与素材">
      ${TOOL_TABS.map(
        (tab) => `<button class="seg-btn ${state.toolTab === tab.id ? 'is-active' : ''}" type="button" data-action="set-tool-tab" data-value="${tab.id}" aria-pressed="${state.toolTab === tab.id}">${tab.label}<small>${tab.id === 'assets' ? (tools.assets || []).length : (tools.tools || []).length}</small></button>`,
      ).join('')}
    </div>
    ${
      authors.length
        ? `<div class="section-head compact author-head">
             <div><span class="kicker">FREQUENT UPLOADERS</span><h2>常发${authorLabel}UP主</h2></div>
             <span class="section-hint">近3个月 · ${authors.length} 位</span>
           </div>
           <div class="author-grid">
             ${authors.map((author) => toolAuthorCard(author)).join('')}
           </div>`
        : ''
    }
    <label class="search-box">
      <span class="search-icon">${icon('search')}</span>
      <input id="tool-search" type="search" value="${esc(state.toolQuery)}" placeholder="搜工具、素材、UP主" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="搜索直播工具与素材" />
    </label>
    <div class="tip-banner">${icon('info')}<div><strong>来自 B站检索</strong><p>按近3个月（90天）相关视频的当前总播放排序；常发UP主按近3个月命中条数统计。第三方插件、链接和下载请自行确认安全与授权。</p></div></div>
    <div class="chip-row">
      ${categories
        .map(
          (category) => `<button class="chip ${activeCategory === category ? 'is-active' : ''}" type="button" data-action="set-tool-category" data-value="${esc(category)}" aria-pressed="${activeCategory === category}">${esc(category)}</button>`,
        )
        .join('')}
    </div>
    <div class="result-bar">
      <span id="tool-count">${query ? `找到 ${list.length} 条` : `共 ${list.length} 条`}</span>
      <span class="result-hint">近3个月（90天） · B站检索</span>
    </div>
    <div id="tool-list" class="video-list">${
      list.length
        ? list.map((video, index) => toolRow(video, index)).join('')
        : emptyBlock({ iconName: 'tools', title: '没有找到相关工具或素材', text: '换个关键词，或切到另一个分类。' })
    }</div>
    <p class="page-note">${esc(data.meta?.toolsNote || '直播工具/素材来自 B站近3个月（90天）相关教程与展示视频，按当前播放排序；并统计近3个月常发工具/素材UP主；第三方插件与下载请自行确认安全。')}</p>
  `;
}

function favoriteRow(clip) {
  return `<article class="fav-row" data-action="open-clip" data-bvid="${esc(clip.bvid)}" tabindex="0" aria-label="${esc(clip.title)}">
    <span class="fav-thumb media">${imageTag(clip.cover, clip.title, 'cover-img')}</span>
    <span class="fav-info">
      <strong>${esc(clip.title)}</strong>
      <small>${esc(clip.streamer?.name || clip.author?.name || '虚拟主播')} · ${formatCount(clip.views)} 播放 · ${timeAgo(clip.pubdate)}</small>
    </span>
    <button class="icon-btn small fav-remove" type="button" data-action="toggle-favorite" data-bvid="${esc(clip.bvid)}" aria-label="移除收藏">${icon('trash')}</button>
  </article>`;
}

function viewMe() {
  const data = state.data;
  const stats = data.stats || {};
  const meta = data.meta || {};
  const favoriteClips = [...state.favorites].map((bvid) => clipMap.get(bvid)).filter(Boolean);
  const shell = typeof window !== 'undefined' && window.VRadarShell ? window.VRadarShell : null;
  const hasShell = Boolean(shell);
  let shellServer = '';
  if (shell && typeof shell.getServerUrl === 'function') {
    try {
      shellServer = shell.getServerUrl() || '';
    } catch {
      shellServer = '';
    }
  }
  const installed = isStandalone();
  const vtbsStale = data.vtbsStats?.fresh === false;
  const stale = ageInHours(meta.generatedAt) > (STATIC ? 3 : 1);
  return `
    <section class="profile-card">
      <div class="profile-top">
        <span class="profile-logo">${brandMark('profile-mark')}</span>
        <div>
          <span class="kicker">OPERATIONS DESK</span>
          <h1>我的运营台</h1>
          <p>收藏、数据口径和安装入口。</p>
        </div>
      </div>
      <div class="profile-stats">
        <div><strong>${favoriteClips.length}</strong><span>我的收藏</span></div>
        <div><strong>${Number(stats.clips) || 0}</strong><span>快照切片</span></div>
        <div><strong>${formatCount(stats.vtbsTotal)}</strong><span>vtbs 主播</span></div>
        <div><strong>${Number(stats.news) || 0}</strong><span>社区资讯</span></div>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="kicker">APPEARANCE</span><h2>外观模式</h2></div>
        <span class="section-hint">自由切换 · 自动记住</span>
      </div>
      <div class="segmented wide theme-seg" role="group" aria-label="外观模式">
        <button class="seg-btn ${state.theme === 'dark' ? 'is-active' : ''}" type="button" data-action="set-theme" data-value="dark" aria-pressed="${state.theme === 'dark'}">${icon('moon', 'tiny-icon')} 黑暗模式</button>
        <button class="seg-btn ${state.theme === 'light' ? 'is-active' : ''}" type="button" data-action="set-theme" data-value="light" aria-pressed="${state.theme === 'light'}">${icon('sun', 'tiny-icon')} 白天模式</button>
      </div>
      <p class="section-note">也可以点顶部栏右侧的太阳/月亮图标切换。</p>
    </section>

    ${
      hasShell
        ? `<section class="section">
            <div class="section-head">
              <div><span class="kicker">ANDROID SHELL</span><h2>App 服务器</h2></div>
              <span class="section-hint">时效性方案</span>
            </div>
            <div class="info-card">
              <div class="info-row"><span>当前服务器</span><strong>${esc(shellServer || '未设置')}</strong></div>
              <div class="info-row"><span>内容更新</span><strong>App 外壳 + 远程后端，内容不随安装包冻结</strong></div>
            </div>
            <button class="btn btn-primary btn-block" type="button" data-action="open-server-settings">切换服务器地址</button>
            <p class="section-note">改地址后会立即刷新；连不上服务器时，App 会显示本地设置页，不用重装。</p>
          </section>`
        : ''
    }

    <section class="section">
      <div class="section-head">
        <div><span class="kicker">SAVED CLIPS</span><h2>我的收藏</h2></div>
        <a class="more" href="#/clips">去发现 ${icon('chevron', 'more-icon')}</a>
      </div>
      ${
        favoriteClips.length
          ? `<div class="fav-list">${favoriteClips.map((clip) => favoriteRow(clip)).join('')}</div>`
          : emptyBlock({
              iconName: 'bookmark',
              title: '还没有收藏切片',
              text: '在切片卡片或详情里点书签，有用的选题就会集中在这里。',
              href: '#/clips',
              cta: '去切片雷达看看',
            })
      }
    </section>

    <section class="section">
      <div class="section-head">
        <div><span class="kicker">DATA NOTES</span><h2>数据与口径</h2></div>
      </div>
      <div class="info-card">
        <div class="info-row"><span>快照时间</span><strong>${esc(meta.generatedAtLabel || '未知')}${stale ? ' · 稍旧' : ''}</strong></div>
        <div class="info-row"><span>快照刷新</span><strong>${STATIC ? 'GitHub Actions 定时更新（约 2 小时/轮）' : '每 30 分钟尝试自动刷新'}</strong></div>
        <div class="info-row"><span>切片口径</span><strong>近30天发布 · 当前播放≥1万</strong></div>
        <div class="info-row"><span>爆款口径</span><strong>近24小时 / 7天发布 · 当前播放≥10万</strong></div>
        <div class="info-row"><span>翻唱口径</span><strong>近30天 · 全站当前播放≥5千 / V圈歌回≥2千</strong></div>
        <div class="info-row"><span>二次元热点</span><strong>B站近7天/30天高播放视频 + 热搜筛选</strong></div>
        <div class="info-row"><span>网络热梗</span><strong>B站近30天热梗/科普视频</strong></div>
        <div class="info-row"><span>VTuber Top100</span><strong>近30天 · 主播账号投稿 · 播放/点赞双榜</strong></div>
        <div class="info-row"><span>翻拍潜力</span><strong>近7天/30天 · 默认高传播 ≤90秒 · 已独立成页</strong></div>
        <div class="info-row"><span>直播工具/素材</span><strong>B站近3个月（90天） · 工具/素材/常发UP主</strong></div>
        <div class="info-row"><span>社区资讯</span><strong>NGA + 百度贴吧 · 标题 + 首帖摘要 + 来源</strong></div>
        <div class="info-row"><span>UID 查询</span><strong>${STATIC ? '静态版不提供（需独立 Node 后端）' : 'B站公开接口 · 按需请求'}</strong></div>
        <div class="info-row"><span>vtbs 数据</span><strong>24小时粉丝净变化 · 急上升/急下降${vtbsStale ? ' · 沿用旧值' : ''}</strong></div>
        <div class="info-row"><span>累计弹幕 / 时长</span><strong>Laplace 接口当前不可用（410）</strong></div>
      </div>
      <div class="note-card">
        <strong>${icon('info', 'tiny-icon')} 统计口径说明</strong>
        <p>${esc(meta.note || 'B站公开接口只提供当前总播放量，本应用按近30天发布与当前播放量筛选。')}</p>
      </div>
      <div class="note-card">
        <strong>${icon('info', 'tiny-icon')} ${STATIC ? 'GitHub Pages 静态版说明' : '主播查询与 Laplace'}</strong>
        <p>${STATIC ? '当前站点为 GitHub Pages 静态版，不提供 UID/BVID 查询与历史弹幕检索；快照由 GitHub Actions 定时生成。完整查询需要独立部署 Node 后端。' : esc(meta.uidNote || 'Laplace 累计统计接口当前不可用；UID 查询使用 B站公开直播接口与短时弹幕抽样。')}</p>
      </div>
      <div class="source-buttons">
        <a class="source-btn" href="https://vtbs.moe/dd" target="_blank" rel="noopener noreferrer">vtbs.moe ${icon('external', 'tiny-icon')}</a>
        <a class="source-btn" href="https://www.bilibili.com/" target="_blank" rel="noopener noreferrer">Bilibili ${icon('external', 'tiny-icon')}</a>
        <a class="source-btn" href="https://nga.178.com/thread.php?fid=-60204499" target="_blank" rel="noopener noreferrer">NGA · Vtuber ${icon('external', 'tiny-icon')}</a>
        <a class="source-btn" href="https://tieba.baidu.com/f?kw=v" target="_blank" rel="noopener noreferrer">百度贴吧 · V吧 ${icon('external', 'tiny-icon')}</a>
      </div>
      <p class="source-note">本工具只读取 vtbs.moe 的主播公开统计，不使用舰长/DD 明细等用户数据；社区资讯只索引公开帖子标题、首帖摘要与链接。</p>
      <button class="btn btn-ghost btn-block" type="button" data-action="reload-data">${icon('refresh')} 重新加载快照</button>
    </section>

    ${
      hasShell
        ? ''
        : `<section class="section">
            <button class="install-card" type="button" data-action="install-app">
              <span class="install-icon">${icon('install')}</span>
              <span class="install-text"><strong>${installed ? '已安装到主屏幕' : '安装到主屏幕'}</strong><small>${installed ? '正在以 App 模式运行' : '像 App 一样打开，离线也能看上次快照'}</small></span>
              ${icon('chevron', 'row-chevron')}
            </button>
          </section>`
    }

    ${
      hasShell || STATIC
        ? ''
        : `<section class="section">
            <div class="section-head">
              <div><span class="kicker">ANDROID APK</span><h2>下载 Android 版</h2></div>
              <span class="section-hint">WebView 壳 + 远程后端</span>
            </div>
            <a class="btn btn-primary btn-block" href="./download/app.apk">${icon('install')} 下载 V圈雷达 APK</a>
            <p class="section-note">安装后内容从当前服务器实时读取；服务器地址可在 App 内修改，断连时会显示本地设置页。</p>
          </section>`
    }

    <section class="section">
      <div class="about-card">
        <div class="about-brand">
          ${brandMark('about-mark')}
          <div><strong>V圈雷达</strong><small>v1.5.0 · ${hasShell ? 'Android App' : STATIC ? 'GitHub Pages' : 'PWA'}</small></div>
        </div>
        <p>非官方工具，与哔哩哔哩、vtbs.moe 无隶属关系。数据仅用于公会内部选题参考，请勿用于对主播或用户的隐私分析。</p>
      </div>
    </section>
    ${footerHtml()}
  `;
}

function routeView() {
  switch (state.route) {
    case 'clips':
      return viewClips();
    case 'hot':
      return viewHot();
    case 'wind':
      return viewWind();
    case 'covers':
      return viewCovers();
    case 'remake':
      return viewRemake();
    case 'tools':
      return viewTools();
    case 'me':
      return viewMe();
    case 'home':
    default:
      return viewHome();
  }
}

function render({ preserveScroll = false } = {}) {
  if (!state.data) return;
  const scrollY = window.scrollY;
  appRoot.innerHTML = `${topbarHtml()}<main class="view" id="view">${routeView()}</main>${bottomNavHtml()}`;
  document.title = PAGE_TITLES[state.route] || PAGE_TITLES.home;
  if (preserveScroll) {
    requestAnimationFrame(() => window.scrollTo(0, scrollY));
  }
}

function updateClipResults() {
  if (!state.data || !document.getElementById('clip-list')) return;
  const list = filterClips();
  const listBox = document.getElementById('clip-list');
  const countBox = document.getElementById('clip-count');
  if (listBox) listBox.innerHTML = clipsListHtml(list);
  if (countBox) countBox.textContent = clipResultText(list);
}

function updateMemeResults() {
  if (!state.data || !document.getElementById('meme-list')) return;
  const list = filteredMemes();
  const listBox = document.getElementById('meme-list');
  const countBox = document.getElementById('meme-count');
  if (listBox) listBox.innerHTML = memeListHtml(list);
  if (countBox) countBox.textContent = state.memeQuery.trim() || state.memeCategory !== '全部' ? `找到 ${list.length} 个词条` : `共 ${list.length} 个词条`;
}

function updateNetMemeResults() {
  if (!state.data || !document.getElementById('net-meme-list')) return;
  const list = filteredNetMemes();
  const listBox = document.getElementById('net-meme-list');
  const countBox = document.getElementById('net-meme-count');
  const query = state.netMemeQuery.trim();
  if (listBox) {
    listBox.innerHTML = list.length
      ? list.map((video, index) => videoRow(video, index)).join('')
      : emptyBlock({ iconName: 'search', title: '没有找到这个热梗', text: '换个关键词，或切到 V圈黑话 看看。' });
  }
  if (countBox) countBox.textContent = query ? `找到 ${list.length} 条` : `共 ${list.length} 条`;
}

function updateToolResults() {
  if (!state.data || !document.getElementById('tool-list')) return;
  const list = toolList();
  const listBox = document.getElementById('tool-list');
  const countBox = document.getElementById('tool-count');
  const query = state.toolQuery.trim();
  if (listBox) {
    listBox.innerHTML = list.length
      ? list.map((video, index) => toolRow(video, index)).join('')
      : emptyBlock({ iconName: 'tools', title: '没有找到相关工具或素材', text: '换个关键词，或切到另一个分类。' });
  }
  if (countBox) countBox.textContent = query ? `找到 ${list.length} 条` : `共 ${list.length} 条`;
}

/* ------------------------------------------------------------------ */
/* 底部弹层                                                            */
/* ------------------------------------------------------------------ */

function clipSheetHtml(clip) {
  const saved = state.favorites.has(clip.bvid);
  const tags = pickClipTags(clip, 12);
  return `
    <div class="sheet-cover media">
      ${imageTag(clip.cover, clip.title, 'cover-img', true)}
      ${clip.duration ? `<span class="badge duration-badge">${esc(clip.duration)}</span>` : ''}
    </div>
    <div class="sheet-head">
      <span class="mini-chip lime">${clipTypeLabel(clip)}</span>
      <span class="sheet-date">${formatDateTime(clip.pubdate)}</span>
    </div>
    <h2 class="sheet-title" id="sheet-title">${esc(clip.title)}</h2>
    <div class="sheet-author">
      ${avatar(clip.author?.face, clip.author?.name)}
      <span>${esc(clip.author?.name || '未知UP主')}</span>
      <span class="dot-sep"></span>
      <span>${timeAgo(clip.pubdate)}</span>
    </div>
    ${
      clip.streamer
        ? `<a class="sheet-streamer" href="${esc(BILI_SPACE + clip.streamer.mid)}" target="_blank" rel="noopener noreferrer">
            ${avatar(clip.streamer.face, clip.streamer.name, 'md')}
            <span><small>出镜主播</small><strong>${esc(clip.streamer.name)}</strong></span>
            ${icon('chevron', 'row-chevron')}
          </a>`
        : ''
    }
    <div class="stat-grid">
      <div><strong>${formatCount(clip.views)}</strong><span>播放</span></div>
      <div><strong>${formatCount(clip.danmaku)}</strong><span>弹幕</span></div>
      <div><strong>${formatCount(clip.likes)}</strong><span>点赞</span></div>
      <div><strong>${formatCount(clip.favorites)}</strong><span>收藏</span></div>
    </div>
    ${
      tags.length
        ? `<div class="tag-cloud">${tags.map((tag) => `<span class="mini-chip">#${esc(tag)}</span>`).join('')}</div>`
        : ''
    }
    <p class="sheet-desc">${esc(clip.description || 'B站公开信息暂未提供简介。')}</p>
    <p class="sheet-note">播放量为当前总播放，非近30天新增；本应用按“近30天发布”筛选。</p>
    <div class="sheet-actions">
      <a class="btn btn-primary" href="${esc(safeHref(clip.url))}" target="_blank" rel="noopener noreferrer">${icon('external')} 在 B站打开</a>
      <button class="btn btn-ghost ${saved ? 'is-saved' : ''}" type="button" data-action="toggle-favorite" data-bvid="${esc(clip.bvid)}" aria-pressed="${saved}">${icon('bookmark')}<span class="fav-label">${saved ? '已收藏' : '收藏'}</span></button>
      <button class="btn btn-ghost" type="button" data-action="copy-clip" data-bvid="${esc(clip.bvid)}">${icon('copy')} 复制选题</button>
    </div>
    <p class="sheet-footnote">来源：Bilibili 搜索公开接口 · 数据可能随时间变化</p>
  `;
}

function songSheetHtml(song, source) {
  return `
    <div class="sheet-song-head">
      <span class="sheet-song-cover media">${imageTag(song.topVideo?.cover, song.song, 'cover-img', true)}</span>
      <div class="sheet-song-meta">
        <span class="kicker">${source === 'vtuber' ? 'V圈歌回' : '全站热歌'} · ${esc(song.kind || '翻唱')}</span>
        <h2 class="sheet-title" id="sheet-title">${esc(song.song)}</h2>
        <p>${song.artist ? `原唱 / 原曲：${esc(song.artist)}` : '原唱信息待补充'}</p>
      </div>
    </div>
    <div class="stat-grid stat-grid-three">
      <div><strong>${song.count}</strong><span>条视频</span></div>
      <div><strong>${formatCount(song.views)}</strong><span>总播放</span></div>
      <div><strong>${formatCount(song.maxViews)}</strong><span>最高单条</span></div>
    </div>
    <h3 class="sheet-section-title">代表翻唱</h3>
    <div class="sample-list">
      ${(song.videos || [])
        .map(
          (video) => `<a class="sample-row" href="${esc(safeHref(video.url))}" target="_blank" rel="noopener noreferrer">
            <span class="sample-cover media">${imageTag(video.cover, video.title, 'cover-img')}</span>
            <span class="sample-info"><strong>${esc(video.title)}</strong><small>${esc(video.author?.name || '未知UP主')} · ${formatCount(video.views)} 播放 · ${timeAgo(video.pubdate)}</small></span>
            ${icon('external', 'sample-icon')}
          </a>`,
        )
        .join('')}
    </div>
    <div class="sheet-actions">
      <a class="btn btn-primary" href="${esc(biliSearchUrl(`${song.song} 翻唱`))}" target="_blank" rel="noopener noreferrer">${icon('search')} 在 B站看更多翻唱</a>
    </div>
    <p class="sheet-footnote">按近30天发布视频的当前总播放量聚合，可能包含翻唱、歌回和整活二创版本；原唱信息不猜测。</p>
  `;
}

function memeSheetHtml(meme) {
  return `
    <div class="meme-sheet-head">
      <span class="meme-cat cat-${memeCategoryClass(meme.category)}">${esc(meme.category)}</span>
      <h2 class="sheet-title" id="sheet-title">${esc(meme.term)}</h2>
      ${meme.aliases?.length ? `<p class="sheet-aliases">${meme.aliases.map((alias) => `「${esc(alias)}」`).join(' ')}</p>` : ''}
    </div>
    <p class="sheet-lead">${esc(meme.short)}</p>
    <div class="sheet-block"><h3>是什么意思</h3><p>${esc(meme.detail)}</p></div>
    <div class="sheet-quote">${esc(meme.useCase)}</div>
    <div class="sheet-tip">${icon('shield')}<div><strong>运营提示</strong><p>${esc(meme.tip)}</p></div></div>
    <div class="sheet-actions">
      <a class="btn btn-primary" href="${esc(biliSearchUrl(`${meme.term} 虚拟主播`))}" target="_blank" rel="noopener noreferrer">${icon('search')} 去 B站搜搜看</a>
    </div>
    <p class="sheet-footnote">${esc(meme.source || '社区通用用法')} · 编辑精选，非实时榜单</p>
  `;
}

function installSheetHtml() {
  let steps;
  if (isIOS()) {
    steps = ['点 Safari 底部的「分享」按钮', '在菜单里选择「添加到主屏幕」', '确认名称「V圈雷达」，点「添加」'];
  } else if (/Android/i.test(navigator.userAgent || '')) {
    steps = ['点浏览器右上角的菜单（⋮）', '选择「安装应用」或「添加到主屏幕」', '确认后从桌面图标打开'];
  } else {
    steps = ['看浏览器地址栏右侧的安装图标', '点击「安装 V圈雷达」', '确认后以独立窗口打开'];
  }
  return `
    <div class="install-sheet">
      <span class="kicker">INSTALL AS APP</span>
      <h2 class="sheet-title" id="sheet-title">安装到主屏幕</h2>
      <p class="sheet-lead">把它像 App 一样放在桌面，打开就是情报站。</p>
      <ol class="install-steps">${steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
      <div class="sheet-tip">${icon('shield')}<div><strong>提示</strong><p>手机通过局域网 HTTP 地址访问时，部分浏览器不会显示安装入口；要安装请使用 HTTPS 部署或本机 localhost。直接收藏当前网址也可以正常使用。</p></div></div>
      <p class="sheet-footnote">安装后仍需要联网刷新数据；离线时会显示上次成功缓存的快照。</p>
    </div>
  `;
}

function openSheet() {
  clearTimeout(sheetHideTimer);
  lastFocused = document.activeElement;
  sheetRoot.hidden = false;
  document.body.classList.add('sheet-open');
  requestAnimationFrame(() => sheetRoot.classList.add('is-open'));
  setTimeout(() => sheetRoot.querySelector('.sheet-close')?.focus(), 100);
}

function closeSheet({ immediate = false, refresh = true } = {}) {
  if (sheetRoot.hidden) return;
  const shouldRefresh = refresh && state.route === 'me' && Boolean(state.data);
  sheetRoot.classList.remove('is-open');
  document.body.classList.remove('sheet-open');
  state.sheet = null;
  clearTimeout(sheetHideTimer);
  const finish = () => {
    sheetRoot.hidden = true;
    sheetContent.innerHTML = '';
    if (shouldRefresh) render({ preserveScroll: true });
    if (lastFocused?.isConnected) lastFocused.focus({ preventScroll: true });
  };
  if (immediate) finish();
  else sheetHideTimer = setTimeout(finish, 220);
}

function openClipSheet(bvid) {
  const clip = clipMap.get(bvid);
  if (!clip) return;
  state.sheet = { type: 'clip', bvid };
  sheetContent.innerHTML = clipSheetHtml(clip);
  openSheet();
}

function openSongSheet(key, source) {
  const song = songMap.get(`${source}:${key}`) || songMap.get(`all:${key}`) || songMap.get(`vtuber:${key}`);
  if (!song) return;
  state.sheet = { type: 'song', key, source };
  sheetContent.innerHTML = songSheetHtml(song, source);
  openSheet();
}

function openMemeSheet(id) {
  const meme = memeMap.get(id);
  if (!meme) return;
  state.sheet = { type: 'meme', id };
  sheetContent.innerHTML = memeSheetHtml(meme);
  openSheet();
}

function openInstallSheet() {
  state.sheet = { type: 'install' };
  sheetContent.innerHTML = installSheetHtml();
  openSheet();
}

/* ------------------------------------------------------------------ */
/* 操作                                                                */
/* ------------------------------------------------------------------ */

async function copyClip(bvid) {
  const clip = clipMap.get(bvid);
  if (!clip) return;
  const streamer = clip.streamer?.name || '待确认';
  const text = `【切片选题】${clip.title}\n出镜主播：${streamer}\n播放：${formatCount(clip.views)}｜发布：${formatDate(clip.pubdate)}\n${clip.url}`;
  const ok = await copyText(text);
  showToast(ok ? '选题信息已复制' : '复制失败，请手动选择文字');
}

function toggleFavorite(bvid) {
  if (!bvid) return;
  const wasSaved = state.favorites.has(bvid);
  if (wasSaved) state.favorites.delete(bvid);
  else state.favorites.add(bvid);
  saveFavorites();
  const escaped = window.CSS?.escape ? CSS.escape(bvid) : bvid.replace(/"/g, '\\"');
  document.querySelectorAll(`[data-action="toggle-favorite"][data-bvid="${escaped}"]`).forEach((button) => {
    button.classList.toggle('is-saved', !wasSaved);
    button.setAttribute('aria-pressed', String(!wasSaved));
    if (button.classList.contains('fav-btn')) {
      button.setAttribute('aria-label', !wasSaved ? '取消收藏' : '收藏切片');
    }
    const label = button.querySelector('.fav-label');
    if (label) label.textContent = !wasSaved ? '已收藏' : '收藏';
  });
  if (state.route === 'me' && state.data) render({ preserveScroll: true });
  showToast(wasSaved ? '已取消收藏' : '已收藏，可在「我的」查看');
}

async function reloadSnapshot() {
  try {
    const result = await loadData();
    const offline = !navigator.onLine;
    state.data = normalizeData(result.data);
    state.fromCache = result.fromCache || offline;
    buildIndexes();
    render({ preserveScroll: true });
    showToast(result.fromCache ? '网络不可用，已加载本地缓存' : offline ? '当前离线，显示上次缓存' : '快照已重新加载');
  } catch (error) {
    showToast(`重新加载失败：${error.message}`);
  }
}

async function installApp() {
  if (isStandalone()) {
    showToast('已经在主屏幕运行了');
    return;
  }
  const promptEvent = state.installPrompt;
  const hasGesture = !navigator.userActivation || navigator.userActivation.isActive;
  if (promptEvent && hasGesture) {
    state.installPrompt = null;
    try {
      promptEvent.prompt();
      await promptEvent.userChoice;
      return;
    } catch {
      // 浏览器拒绝弹出安装框时，回退到手动安装说明
      openInstallSheet();
      return;
    }
  }
  openInstallSheet();
}

function focusUidInput() {
  const input = document.getElementById('uid-input');
  if (!input) return;
  try {
    input.scrollIntoView({ block: 'center', behavior: 'smooth' });
    input.focus({ preventScroll: true });
  } catch {
    input.focus();
  }
}

function openUidLookup() {
  if (STATIC) {
    state.windTab = 'rising';
    if (state.route !== 'wind') window.location.hash = '#/wind';
    else render({ preserveScroll: true });
    return;
  }
  state.windTab = 'uid';
  state.uidError = '';
  state.focusUid = true;
  if (state.route === 'wind') {
    render({ preserveScroll: true });
    requestAnimationFrame(() => {
      state.focusUid = false;
      focusUidInput();
    });
  } else {
    window.location.hash = '#/wind';
  }
}

async function lookupUid(rawUid, rawBvid = '') {
  if (state.uidLoading) return;
  if (STATIC) {
    state.windTab = 'rising';
    state.uidError = 'GitHub Pages 静态版不提供查主播功能';
    if (state.route === 'wind') render({ preserveScroll: true });
    else window.location.hash = '#/wind';
    return;
  }
  const raw = String(rawUid ?? '').trim();
  const uid = raw.replace(/\D/g, '');
  const bvidRaw = String(rawBvid ?? '').trim();
  const bvidMatch = bvidRaw.match(/BV[0-9A-Za-z]{10}/i);
  const bvid = bvidMatch ? `BV${bvidMatch[0].slice(2)}` : '';
  state.windTab = 'uid';
  state.uidInput = raw;
  state.uidBvidInput = bvidRaw;
  state.uidError = '';
  state.uidResult = null;
  state.focusUid = false;
  if (!uid || uid.length > 20) {
    state.uidError = raw ? 'UID 格式不正确（只能输入数字，最多 20 位）' : '请输入 B站 UID';
    if (state.route === 'wind') render({ preserveScroll: true });
    else window.location.hash = '#/wind';
    return;
  }
  if (bvidRaw && !bvid) {
    state.uidError = 'BVID 格式不正确';
    if (state.route === 'wind') render({ preserveScroll: true });
    else window.location.hash = '#/wind';
    return;
  }
  state.uidLoading = true;
  if (state.route !== 'wind') {
    window.location.hash = '#/wind';
  } else {
    render({ preserveScroll: true });
  }
  try {
    const query = `uid=${encodeURIComponent(uid)}${bvid ? `&bvid=${encodeURIComponent(bvid)}` : ''}`;
    const response = await fetch(`./api/uid?${query}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.ok === false) {
      throw new Error(payload.error || `查询失败（HTTP ${response.status}）`);
    }
    state.uidResult = payload;
  } catch (error) {
    state.uidError = error?.message || '查询失败，请稍后重试';
  } finally {
    state.uidLoading = false;
    if (state.route === 'wind' && state.windTab === 'uid') {
      render({ preserveScroll: true });
    }
  }
}

function resetClipFilters() {
  state.filters.clips = { range: '30d', minViews: 10000, q: '', sort: 'hot' };
  render({ preserveScroll: true });
}

function resetMemeFilters() {
  state.memeQuery = '';
  state.memeCategory = '全部';
  render({ preserveScroll: true });
}

/* ------------------------------------------------------------------ */
/* 事件                                                                */
/* ------------------------------------------------------------------ */

function handleClick(event) {
  const actionEl = event.target.closest?.('[data-action]');
  if (!actionEl) return;
  const { action } = actionEl.dataset;
  if (!action) return;
  switch (action) {
    case 'open-clip':
      event.preventDefault();
      openClipSheet(actionEl.dataset.bvid);
      break;
    case 'toggle-favorite':
      event.preventDefault();
      toggleFavorite(actionEl.dataset.bvid);
      break;
    case 'open-song':
      event.preventDefault();
      openSongSheet(actionEl.dataset.songKey, actionEl.dataset.songSource || 'all');
      break;
    case 'open-meme':
      event.preventDefault();
      openMemeSheet(actionEl.dataset.id);
      break;
    case 'close-sheet':
      event.preventDefault();
      closeSheet();
      break;
    case 'copy-clip':
      event.preventDefault();
      copyClip(actionEl.dataset.bvid);
      break;
    case 'open-search':
      event.preventDefault();
      openSearch();
      break;
    case 'open-clips':
      event.preventDefault();
      state.clipMode = 'clips';
      if (state.route === 'clips') render({ preserveScroll: true });
      else window.location.hash = '#/clips';
      break;
    case 'open-top100':
      event.preventDefault();
      state.clipMode = 'top100';
      if (state.route === 'clips') render({ preserveScroll: true });
      else window.location.hash = '#/clips';
      break;
    case 'set-clip-mode':
      event.preventDefault();
      state.clipMode = actionEl.dataset.value === 'top100' ? 'top100' : 'clips';
      render({ preserveScroll: true });
      break;
    case 'set-clip-range':
      event.preventDefault();
      state.filters.clips.range = actionEl.dataset.value || '30d';
      render({ preserveScroll: true });
      break;
    case 'set-clip-views':
      event.preventDefault();
      state.filters.clips.minViews = Number(actionEl.dataset.value) || 10000;
      render({ preserveScroll: true });
      break;
    case 'set-clip-sort':
      event.preventDefault();
      state.filters.clips.sort = actionEl.dataset.value === 'new' ? 'new' : 'hot';
      render({ preserveScroll: true });
      break;
    case 'set-top-sort':
      event.preventDefault();
      state.topSort = TOP_SORTS.some((item) => item.id === actionEl.dataset.value) ? actionEl.dataset.value : 'views';
      render({ preserveScroll: true });
      break;
    case 'reset-clip-filters':
      event.preventDefault();
      resetClipFilters();
      break;
    case 'set-cover-tab':
      event.preventDefault();
      state.coverTab = ['all', 'vtuber'].includes(actionEl.dataset.value) ? actionEl.dataset.value : 'all';
      render({ preserveScroll: true });
      break;
    case 'set-cover-genre':
      event.preventDefault();
      state.coverGenre = actionEl.dataset.value || '全部';
      render({ preserveScroll: true });
      break;
    case 'set-remake-range':
      event.preventDefault();
      state.remakeRange = REMAKE_RANGES.some((item) => item.id === actionEl.dataset.value) ? actionEl.dataset.value : '7d';
      render({ preserveScroll: true });
      break;
    case 'set-remake-filter':
      event.preventDefault();
      state.remakeFilter = REMAKE_FILTERS.some((item) => item.id === actionEl.dataset.value) ? actionEl.dataset.value : 'vtuber';
      render({ preserveScroll: true });
      break;
    case 'toggle-theme':
      event.preventDefault();
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      applyTheme(state.theme);
      render({ preserveScroll: true });
      break;
    case 'set-theme':
      event.preventDefault();
      state.theme = actionEl.dataset.value === 'light' ? 'light' : 'dark';
      applyTheme(state.theme);
      render({ preserveScroll: true });
      break;
    case 'set-anime-range':
      event.preventDefault();
      state.animeRange = ANIME_RANGES.some((item) => item.id === actionEl.dataset.value) ? actionEl.dataset.value : '7d';
      render({ preserveScroll: true });
      break;
    case 'set-tool-tab':
      event.preventDefault();
      state.toolTab = TOOL_TABS.some((tab) => tab.id === actionEl.dataset.value) ? actionEl.dataset.value : 'tools';
      state.toolCategory = '全部';
      state.toolQuery = '';
      render({ preserveScroll: true });
      break;
    case 'set-tool-category':
      event.preventDefault();
      state.toolCategory = actionEl.dataset.value || '全部';
      render({ preserveScroll: true });
      break;
    case 'set-meme-scope':
      event.preventDefault();
      state.memeScope = MEME_SCOPES.some((scope) => scope.id === actionEl.dataset.value) ? actionEl.dataset.value : 'vtuber';
      render({ preserveScroll: true });
      break;
    case 'set-hot-tab':
      event.preventDefault();
      state.hotTab = HOT_TABS.some((tab) => tab.id === actionEl.dataset.value) ? actionEl.dataset.value : 'trends';
      render({ preserveScroll: true });
      break;
    case 'set-wind-tab':
      event.preventDefault();
      state.windTab = WIND_TABS.some((tab) => tab.id === actionEl.dataset.value) ? actionEl.dataset.value : 'rising';
      render({ preserveScroll: true });
      break;
    case 'set-burst-range':
      event.preventDefault();
      state.burstRange = BURST_RANGES.some((item) => item.id === actionEl.dataset.value) ? actionEl.dataset.value : '24h';
      render({ preserveScroll: true });
      break;
    case 'set-burst-tier':
      event.preventDefault();
      state.burstTier = BURST_TIERS.some((item) => item.id === actionEl.dataset.value) ? actionEl.dataset.value : 'all';
      render({ preserveScroll: true });
      break;
    case 'set-news-source':
      event.preventDefault();
      state.newsSource = NEWS_FILTERS.some((item) => item.id === actionEl.dataset.value) ? actionEl.dataset.value : 'all';
      render({ preserveScroll: true });
      break;
    case 'open-uid':
      event.preventDefault();
      openUidLookup();
      break;
    case 'lookup-uid':
      event.preventDefault();
      lookupUid(actionEl.dataset.uid);
      break;
    case 'set-meme-category':
      event.preventDefault();
      state.memeCategory = actionEl.dataset.value || '全部';
      render({ preserveScroll: true });
      break;
    case 'reset-meme-filters':
      event.preventDefault();
      resetMemeFilters();
      break;
    case 'reload-data':
      event.preventDefault();
      reloadSnapshot();
      break;
    case 'retry-load':
      event.preventDefault();
      startApp();
      break;
    case 'install-app':
      event.preventDefault();
      installApp();
      break;
    case 'open-server-settings':
      event.preventDefault();
      if (window.VRadarShell?.openSettings) window.VRadarShell.openSettings();
      break;
    default:
      break;
  }
}

function handleInput(event) {
  if (event.target.id === 'clip-search') {
    state.filters.clips.q = event.target.value;
    clearTimeout(clipInputTimer);
    clipInputTimer = setTimeout(updateClipResults, 70);
  } else if (event.target.id === 'meme-search') {
    state.memeQuery = event.target.value;
    clearTimeout(memeInputTimer);
    memeInputTimer = setTimeout(updateMemeResults, 70);
  } else if (event.target.id === 'net-meme-search') {
    state.netMemeQuery = event.target.value;
    clearTimeout(netMemeInputTimer);
    netMemeInputTimer = setTimeout(updateNetMemeResults, 70);
  } else if (event.target.id === 'tool-search') {
    state.toolQuery = event.target.value;
    clearTimeout(toolInputTimer);
    toolInputTimer = setTimeout(updateToolResults, 70);
  } else if (event.target.id === 'uid-input') {
    state.uidInput = event.target.value;
  } else if (event.target.id === 'uid-bvid-input') {
    state.uidBvidInput = event.target.value;
  }
}

function handleSubmit(event) {
  const uidForm = event.target.closest?.('form[data-uid-form]');
  if (uidForm) {
    event.preventDefault();
    const input = uidForm.querySelector('#uid-input');
    const bvidInput = document.querySelector('#uid-bvid-input');
    lookupUid(input?.value ?? state.uidInput, bvidInput?.value ?? state.uidBvidInput);
    return;
  }
  const videoForm = event.target.closest?.('form[data-uid-video-form]');
  if (!videoForm) return;
  event.preventDefault();
  const uidInput = document.querySelector('#uid-input');
  const bvidInput = videoForm.querySelector('#uid-bvid-input');
  lookupUid(uidInput?.value ?? state.uidInput, bvidInput?.value ?? state.uidBvidInput);
}

function isTypingTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

function handleKeydown(event) {
  if (event.key === 'Escape' && !sheetRoot.hidden) {
    closeSheet();
    return;
  }

  if (event.key === 'Tab' && !sheetRoot.hidden) {
    const focusable = [...sheetRoot.querySelectorAll('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter(
      (element) => element.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
    return;
  }

  if (event.key === '/' && sheetRoot.hidden && !isTypingTarget(event.target) && state.data) {
    event.preventDefault();
    openSearch();
    return;
  }

  if ((event.key === 'Enter' || event.key === ' ') && sheetRoot.hidden) {
    const el = event.target.closest?.('[data-action="open-clip"]');
    if (el && event.target === el) {
      event.preventDefault();
      el.click();
    }
  }
}

function handleRouteChange() {
  if (!state.data) {
    syncRouteFromHash();
    return;
  }
  if (!sheetRoot.hidden) closeSheet({ immediate: true, refresh: false });
  syncRouteFromHash();
  render();
  window.scrollTo(0, 0);
  if (state.focusSearch && state.route === 'clips') {
    state.focusSearch = false;
    requestAnimationFrame(focusClipSearch);
  }
  if (state.focusUid && state.route === 'wind') {
    state.focusUid = false;
    requestAnimationFrame(focusUidInput);
  }
}

function handleImageError(event) {
  if (event.target instanceof HTMLImageElement) {
    event.target.classList.add('is-broken');
  }
}

function handleBeforeInstall(event) {
  event.preventDefault();
  state.installPrompt = event;
}

function handleAppInstalled() {
  state.installPrompt = null;
  if (state.route === 'me' && state.data) render({ preserveScroll: true });
  showToast('已添加到主屏幕');
}

function bindEvents() {
  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('submit', handleSubmit);
  document.addEventListener('keydown', handleKeydown);
  document.addEventListener('error', handleImageError, true);
  window.addEventListener('hashchange', handleRouteChange);
  window.addEventListener('beforeinstallprompt', handleBeforeInstall);
  window.addEventListener('appinstalled', handleAppInstalled);
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const secure = window.location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (!secure) return;
  const register = () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // 某些内嵌浏览器或隐私模式不允许注册，忽略即可
    });
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

/* ------------------------------------------------------------------ */
/* 启动                                                                */
/* ------------------------------------------------------------------ */

function bootHtml() {
  return `<div class="boot">
    <div class="boot-mark">
      <svg viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <circle cx="44" cy="44" r="37" stroke="currentColor" stroke-opacity=".18"></circle>
        <circle cx="44" cy="44" r="27" stroke="currentColor" stroke-opacity=".12"></circle>
        <path d="M30 27 43 63" stroke="#d7ff62" stroke-width="8" stroke-linecap="round"></path>
        <path d="M58 27 45 63" stroke="#f5f7fb" stroke-width="8" stroke-linecap="round"></path>
        <circle cx="63" cy="28" r="4" fill="#ff6fb7"></circle>
      </svg>
      <span class="boot-sweep"></span>
    </div>
    <div class="boot-brand">V圈雷达</div>
    <div class="boot-line">正在扫描 V 圈信号<span class="boot-dots">···</span></div>
  </div>`;
}

function bootErrorHtml(error) {
  return `<div class="boot boot-error">
    <div class="boot-mark">
      <svg viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <circle cx="44" cy="44" r="37" stroke="currentColor" stroke-opacity=".18"></circle>
        <circle cx="44" cy="44" r="27" stroke="currentColor" stroke-opacity=".12"></circle>
        <path d="M30 27 43 63" stroke="#d7ff62" stroke-width="8" stroke-linecap="round"></path>
        <path d="M58 27 45 63" stroke="#f5f7fb" stroke-width="8" stroke-linecap="round"></path>
        <circle cx="63" cy="28" r="4" fill="#ff6fb7"></circle>
      </svg>
    </div>
    <div class="boot-brand">信号丢失</div>
    <div class="boot-line">没能连接上情报服务</div>
    <p class="boot-error-text">${esc(error?.message || '请确认本地服务已启动')}</p>
    <button class="btn btn-primary btn-sm" type="button" data-action="retry-load">重新连接</button>
  </div>`;
}

async function startApp() {
  appRoot.innerHTML = bootHtml();
  try {
    const result = await loadData();
    const offline = !navigator.onLine;
    state.data = normalizeData(result.data);
    state.fromCache = result.fromCache || offline;
    buildIndexes();
    syncRouteFromHash();
    render();
    if (state.focusSearch && state.route === 'clips') {
      state.focusSearch = false;
      requestAnimationFrame(focusClipSearch);
    }
    if (result.fromCache) showToast('网络数据未更新，正在使用上次快照', { duration: 3200 });
    else if (offline) showToast('当前离线，显示上次缓存的快照', { duration: 3200 });
  } catch (error) {
    appRoot.innerHTML = bootErrorHtml(error);
  }
}

applyTheme(state.theme, { persist: false });
bindEvents();
registerServiceWorker();
syncRouteFromHash();
startApp();
