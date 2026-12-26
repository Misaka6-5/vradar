#!/usr/bin/env node
/**
 * 从 Bilibili 公开接口与 vtbs.moe 开放 API 生成「V圈雷达」快照。
 *
 * 口径说明：
 * - B 站公开搜索接口只能拿到「当前总播放量」，拿不到「近 30 天新增播放量」。
 * - 因此本脚本筛选「近 30 天发布、当前播放量 ≥ 1 万」的虚拟主播切片，
 *   并在应用内明确标注这一口径。
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');
const SNAPSHOT_PATH = path.join(DATA_DIR, 'snapshot.json');
const MEMES_PATH = path.join(DATA_DIR, 'memes.json');

const WINDOW_DAYS = 30;
const MIN_CLIP_VIEWS = 10_000;
const MIN_COVER_VIEWS = 5_000;
const MIN_VTUBER_COVER_VIEWS = 2_000;
const BILI_ORIGIN = 'https://api.bilibili.com';
const BILI_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const REQUEST_GAP_MS = 3600;
const MAX_SEARCH_PAGES = 3;
const COVER_SONG_LIMIT = 36;
const VTUBER_COVER_SONG_LIMIT = 24;
const COVER_VIDEO_LIMIT = 80;
const VTUBER_COVER_VIDEO_LIMIT = 60;
const COVER_SONG_VIDEO_SAMPLES = 10;
const COVER_GENRES = [
  '流行',
  '二次元/日语',
  '欧美/英文',
  '古风/国风',
  '说唱',
  '摇滚/乐队',
  '民谣/治愈',
  '电子/舞曲',
  '其他',
];
const COVER_GENRE_QUERY_PLAN = [
  { keyword: '翻唱', pages: 2 },
  { keyword: '翻唱 热门', pages: 2 },
  { keyword: '歌曲 翻唱', pages: 1 },
  { keyword: '华语 翻唱', pages: 1 },
  { keyword: '日语 翻唱', pages: 1 },
  { keyword: '英文 翻唱', pages: 1 },
  { keyword: '古风 翻唱', pages: 1 },
  { keyword: '说唱 翻唱', pages: 1 },
  { keyword: '摇滚 翻唱', pages: 1 },
  { keyword: '民谣 翻唱', pages: 1 },
  { keyword: '电子 翻唱', pages: 1 },
];
const VTUBER_COVER_QUERY_PLAN = [
  { keyword: '虚拟主播 歌回', pages: 3 },
  { keyword: '虚拟主播 翻唱', pages: 2 },
  { keyword: 'VUP 歌回', pages: 2 },
  { keyword: 'VTuber 歌回', pages: 2 },
];
const MIN_BURST_VIEWS = 100_000;
const NEWS_MAX_AGE_DAYS = 14;
const NEWS_TIEBA_AGE_DAYS = 7;
const NEWS_NOISE_PATTERN =
  /专楼|专贴|合集|水楼|水贴|水经验|综合讨论|讨论楼|吧规|公告|申诉|建议专用|申请说明|新来的朋友|版务|版头|导航|索引|提问|求助|新人报到|招募|QQ群|Q群|交流群|群号|不敢谈|有点扫|求一个|求同款|盗版|同款|在哪看|怎么看|求推荐|难受了|蹭到|正式成为/i;
const NEWS_PRIVACY_PATTERN =
  /中之人|开盒|塔照|真实身份|人肉|盒照|私生|户籍|身份证|住址|手机号|下地狱|去死|开挂|外挂|开宏|720宏|宏孩儿|封号|家属|女友|男友|恋情|私生活|风评|孝子|坏种|扫把星|脑残|傻逼|傻卵|畜生|求瓜|吃瓜|爆瓜|黑料|爆雷|塌房/i;
const BURST_WINDOWS = [
  { id: '24h', label: '近24小时', seconds: 24 * 60 * 60 },
  { id: '7d', label: '近7天', seconds: 7 * 24 * 60 * 60 },
];
const BURST_QUERY_PLAN = [
  { window: '24h', keyword: '虚拟主播', pages: 1 },
  { window: '24h', keyword: '虚拟UP主', pages: 1 },
  { window: '7d', keyword: '虚拟主播', pages: 1 },
  { window: '7d', keyword: '虚拟UP主', pages: 1 },
  { window: '7d', keyword: 'VTuber', pages: 1 },
];

const NET_MEME_WINDOW_DAYS = 30;
const NET_MEME_MIN_VIEWS = 20_000;
const NET_MEME_QUERY_PLAN = [
  { keyword: '网络热梗', pages: 1 },
  { keyword: '最新热梗', pages: 1 },
  { keyword: '热梗 盘点', pages: 1 },
  { keyword: '梗 科普', pages: 1 },
];

const ANIME_MAX_AGE_DAYS = 30;
const ANIME_MIN_VIEWS = 30_000;
const ANIME_WINDOWS = [
  { id: '7d', label: '近7天', seconds: 7 * 24 * 60 * 60 },
  { id: '30d', label: '近30天', seconds: 30 * 24 * 60 * 60 },
];
const ANIME_QUERY_PLAN = [
  { window: '7d', keyword: '二次元 热点', pages: 1 },
  { window: '7d', keyword: '动漫 新番', pages: 1 },
  { window: '30d', keyword: '二次元 热点', pages: 1 },
  { window: '30d', keyword: '动漫 新番', pages: 1 },
];

const TOOL_WINDOW_DAYS = 90;
const TOOL_MIN_VIEWS = 100;
const TOOL_NOISE = /直播回放|直播录像|直播切片|切片|录播|新闻|吃瓜|明星|演员|外挂|作弊|实锤|曝光|熟切/;
const TOOL_QUERY_PLAN = [
  {
    keyword: '弹幕姬 教程',
    kind: 'tool',
    category: '弹幕姬',
    accept: /弹幕姬/,
    require: /教程|插件|工具|软件|开源|使用|设置|下载|分享|更新|发布|修复|直播姬|直播桥|客户端/,
    reject: /直播回放|直播录像|切片|录播|以撒|游戏实况/,
  },
  {
    keyword: '直播 点歌 插件',
    kind: 'tool',
    category: '点歌姬',
    accept: /点歌姬|点歌机|点歌板|点歌/,
    require: /直播|B站|OBS|主播|虚拟主播|VUP|弹幕|直播桥/,
    reject: /Minecraft|我的世界|Astrbot|KOOK|跑团|游戏实况|游戏解说|无损音质|AMP/,
  },
  {
    keyword: 'OBS 弹幕 插件',
    kind: 'tool',
    category: '弹幕姬',
    accept: /OBS/,
    require: /插件|弹幕|直播/,
    reject: /直播回放|直播录像|切片|录播|游戏实况/,
  },
  {
    keyword: '直播互动 插件',
    kind: 'tool',
    category: '互动玩法',
    accept: /直播|VUP|虚拟主播/,
    require: /插件|互动|玩法/,
    reject: /直播回放|直播录像|切片|录播|新闻|吃瓜|明星|演员/,
  },
  {
    keyword: '直播抽奖 插件',
    kind: 'tool',
    category: '互动玩法',
    accept: /直播|VUP|虚拟主播/,
    require: /抽奖|转盘|盲盒/,
    reject: /直播回放|直播录像|切片|录播|新闻|吃瓜|明星|演员/,
  },
  {
    keyword: 'VTube Studio 教程',
    kind: 'tool',
    category: '直播软件',
    accept: /VTube Studio|VTS/i,
    require: /教程|工具|软件|插件|使用|设置|发布|面捕|挂件/,
    reject: /直播回放|直播录像|切片|录播/,
  },
  {
    keyword: '直播UI 模板',
    kind: 'asset',
    category: '直播UI',
    accept: /直播UI|直播间UI|VUP|虚拟主播|虚拟偶像/,
    require: /UI|模板|浮窗|素材|美化|预设/,
    reject: /直播回放|直播录像|切片|录播|新闻|吃瓜|明星|演员|直播时/,
  },
  {
    keyword: '虚拟主播 直播背景',
    kind: 'asset',
    category: '直播背景',
    accept: /直播背景|动态背景|背景素材|场景搭建|直播套餐|直播间背景/,
    require: /虚拟主播|VUP|直播|背景|场景|滤镜|套餐|Shoost/,
    reject: /直播回放|直播录像|切片|录播|新闻|吃瓜|明星|演员/,
  },
  {
    keyword: '直播滤镜 教程',
    kind: 'asset',
    category: '直播滤镜',
    accept: /滤镜/,
    require: /教程|预设|设置|参数|分享|OBS|Shoost|虚拟主播|VUP/,
    reject: /直播回放|直播录像|切片|录播|新闻|吃瓜|明星|演员/,
  },
  {
    keyword: '直播 素材包',
    kind: 'asset',
    category: '直播素材',
    accept: /直播素材|VUP直播工具|虚拟直播素材|直播桥|直播背景|直播UI|贴图|挂件|素材包|特效/i,
    require: /素材|模板|预设|滤镜|组件|UI|挂件|贴图|特效|资源/i,
    reject: /打野|婉儿|王者|上分|段位|残局|无畏契约|VALORANT|游戏|工作室|网页工具|一键开播|软件/,
  },
  {
    keyword: 'VUP 素材',
    kind: 'asset',
    category: '直播素材',
    accept: /素材|背景|UI|模板|滤镜|挂件|贴图|模型|立绘|特效|预设|物料/i,
    require: /VUP|虚拟主播|虚拟偶像|直播/i,
    reject: /一键开播|软件|工具|插件|工作室|游戏|新闻|吃瓜|明星|演员/,
  },
  {
    keyword: '直播 贴图 素材',
    kind: 'asset',
    category: '直播素材',
    accept: /贴图|挂件|素材|特效|立绘|模型/i,
    require: /VTS|VUP|虚拟主播|直播/i,
    reject: /崩铁|崩坏|原神|游戏|战斗|实况|直播回放|直播录像|切片|录播|新闻|吃瓜|明星|演员/,
  },
  {
    keyword: '直播浮窗 模板',
    kind: 'asset',
    category: '直播UI',
    accept: /浮窗|挂件|贴图|overlay/i,
    require: /直播|VUP|虚拟主播/,
    reject: /直播回放|直播录像|切片|录播|新闻|吃瓜|明星|演员/,
  },
];

const TOP_VTUBER_WINDOW_DAYS = 30;
const TOP_VTUBER_MIN_VIEWS = 10_000;
const TOP_VTUBER_LIMIT = 100;
const TOP_VTUBER_QUERY_PLAN = [
  { keyword: '虚拟主播', pages: 2 },
  { keyword: '虚拟UP主', pages: 2 },
  { keyword: 'VTuber', pages: 2 },
];

const REMAKE_MAX_AGE_DAYS = 30;
const REMAKE_ALL_LIMIT = 60;
const REMAKE_VTUBER_LIMIT = 40;
const REMAKE_WINDOWS = [
  { id: '7d', label: '近7天', seconds: 7 * 24 * 60 * 60, minViews: 30_000, spreadViews: 300_000 },
  { id: '30d', label: '近30天', seconds: 30 * 24 * 60 * 60, minViews: 50_000, spreadViews: 1_000_000 },
];
const REMAKE_MAX_DURATION_SECONDS = 90;
const REMAKE_QUERY_PLAN = [
  { window: '7d', keyword: '真人 小剧场', pages: 1 },
  { window: '7d', keyword: '搞笑 短剧', pages: 1 },
  { window: '7d', keyword: '全网 热梗', pages: 1 },
  { window: '7d', keyword: '整活 短视频', pages: 1 },
  { window: '7d', keyword: '爆火 短视频', pages: 1 },
  { window: '7d', keyword: '剧情 短视频', pages: 1 },
  { window: '7d', keyword: '搞笑 短视频', pages: 1 },
  { window: '7d', keyword: '猫meme', pages: 1 },
  { window: '7d', keyword: '二次元 整活', pages: 1 },
  { window: '7d', keyword: '动画 短剧', pages: 1 },
  { window: '7d', keyword: '配音 搞笑', pages: 1 },
  { window: '7d', keyword: '剧情 反转', pages: 1 },
  { window: '7d', keyword: '模仿 挑战', pages: 1 },
  { window: '7d', keyword: '沙雕 动画', pages: 1 },
  { window: '7d', keyword: '虚拟主播 整活', pages: 1 },
  { window: '30d', keyword: '真人 小剧场', pages: 1 },
  { window: '30d', keyword: '搞笑 短剧', pages: 1 },
  { window: '30d', keyword: '全网 热梗', pages: 1 },
  { window: '30d', keyword: '整活 短视频', pages: 1 },
  { window: '30d', keyword: '爆火 短视频', pages: 1 },
  { window: '30d', keyword: '剧情 短视频', pages: 1 },
  { window: '30d', keyword: '搞笑 短视频', pages: 1 },
  { window: '30d', keyword: '猫meme', pages: 1 },
  { window: '30d', keyword: '二次元 整活', pages: 1 },
  { window: '30d', keyword: '动画 短剧', pages: 1 },
  { window: '30d', keyword: '配音 搞笑', pages: 1 },
  { window: '30d', keyword: '剧情 反转', pages: 1 },
  { window: '30d', keyword: '模仿 挑战', pages: 1 },
  { window: '30d', keyword: '沙雕 动画', pages: 1 },
  { window: '30d', keyword: '虚拟主播 整活', pages: 1 },
];

const BASE_HEADERS = {
  'User-Agent': BILI_UA,
  'Referer': 'https://search.bilibili.com/',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
};

let cookie = '';
const log = (message) => console.log(`[refresh] ${message}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const nowMs = Date.now();
const cutoffSec = Math.floor(nowMs / 1000) - WINDOW_DAYS * 86400;
const endSec = Math.floor(nowMs / 1000);

function stripHtml(value = '') {
  return String(value)
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return '';
      }
    })
    .replace(/&#(\d+);/g, (_, code) => {
      try {
        return String.fromCodePoint(Number(code));
      } catch {
        return '';
      }
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeUrl(value = '') {
  if (!value) return '';
  if (value.startsWith('//')) return `https:${value}`;
  if (value.startsWith('http://')) return value.replace('http://', 'https://');
  return value;
}

function parseDurationSeconds(value = '') {
  const raw = String(value || '').trim();
  if (/^\d+$/.test(raw)) return Number(raw);
  const parts = raw.split(':').map((part) => Number(part));
  if (parts.some((part) => !Number.isFinite(part))) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

function formatDurationSeconds(value = 0) {
  const total = Math.max(0, Math.round(Number(value) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`;
}

function cleanForumText(value = '') {
  const withoutMedia = String(value)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/\[img\][\s\S]*?\[\/img\]/gi, ' ')
    .replace(/\[quote\][\s\S]*?\[\/quote\]/gi, ' ')
    .replace(/\[url=[^\]]*\]([\s\S]*?)\[\/url\]/gi, '$1')
    .replace(/\[url\][\s\S]*?\[\/url\]/gi, ' ')
    .replace(/\[attach\][\s\S]*?\[\/attach\]/gi, ' ');
  return stripHtml(withoutMedia)
    .replace(/\[[^\]]{1,40}\]/g, ' ')
    .replace(/[\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

function imageUrl(value = '', suffix = '') {
  const url = normalizeUrl(value);
  if (!url) return '';
  if (!suffix) return url;
  // 去掉旧查询参数，避免在 `?` 后拼接图片处理参数失效。
  const base = url.split('?')[0];
  return `${base}${suffix}`;
}

function cleanTags(value = '', limit = 12) {
  const raw = Array.isArray(value) ? value : String(value).split(',');
  return [...new Set(raw.map((tag) => stripHtml(tag)).filter(Boolean))].slice(0, limit);
}

function formatGeneratedLabel(date) {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value || '';
  return `${get('month')}月${get('day')}日 ${get('hour')}:${get('minute')}`;
}

async function initSession() {
  try {
    const response = await fetch(`${BILI_ORIGIN}/x/frontend/finger/spi`, {
      headers: { ...BASE_HEADERS, Referer: 'https://www.bilibili.com/' },
      signal: AbortSignal.timeout(15_000),
    });
    const payload = await response.json();
    if (payload?.code === 0 && payload.data?.b_3) {
      cookie = `buvid3=${payload.data.b_3}; buvid4=${encodeURIComponent(payload.data.b_4 || '')}`;
      log('已初始化 Bilibili 访客 Cookie');
    }
  } catch (error) {
    log(`访客 Cookie 初始化失败，将匿名请求：${error.message}`);
  }
}

async function requestJson(url, options = {}) {
  const { retries = 3, useCookie = true, timeout = 25_000 } = options;
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          ...BASE_HEADERS,
          ...(useCookie && cookie ? { Cookie: cookie } : {}),
        },
        signal: AbortSignal.timeout(timeout),
      });
      const text = await response.text();
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}`);
        error.status = response.status;
        error.body = text.slice(0, 160);
        throw error;
      }
      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error(`响应不是 JSON：${text.slice(0, 80)}`);
      }
      // Bilibili 有时以 HTTP 200 返回风控/限流业务码，需要按风控错误重试。
      if (payload && [-412, -509, -799].includes(Number(payload.code))) {
        const error = new Error(`Bilibili 风控/限流 code=${payload.code}：${payload.message || ''}`);
        error.status = 412;
        throw error;
      }
      return payload;
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        const wait = error.status === 412 || error.status === 429 ? 14_000 * (attempt + 1) : 4_000 * (attempt + 1);
        log(`请求失败（${error.message}），${Math.round(wait / 1000)} 秒后第 ${attempt + 1} 次重试…`);
        await sleep(wait);
      }
    }
  }
  throw lastError;
}

async function biliSearch(keyword, page = 1, windowOptions = {}) {
  const beginSec = Number.isFinite(Number(windowOptions.beginSec))
    ? Number(windowOptions.beginSec)
    : cutoffSec;
  const windowEndSec = Number.isFinite(Number(windowOptions.endSec))
    ? Number(windowOptions.endSec)
    : endSec;
  const params = new URLSearchParams({
    search_type: 'video',
    keyword,
    order: 'click',
    page: String(page),
    page_size: '50',
    pubtime_begin_s: String(beginSec),
    pubtime_end_s: String(windowEndSec),
  });
  const url = `${BILI_ORIGIN}/x/web-interface/search/type?${params.toString()}`;
  const payload = await requestJson(url);
  if (payload?.code !== 0) {
    throw new Error(`Bilibili 搜索返回 ${payload?.code}：${payload?.message || '未知错误'}`);
  }
  return payload.data?.result || [];
}

async function searchMany(keyword, pages = 1, windowOptions = {}) {
  const results = [];
  const count = Math.min(pages, MAX_SEARCH_PAGES);
  for (let page = 1; page <= count; page += 1) {
    const items = await biliSearch(keyword, page, windowOptions);
    results.push(...items);
    log(`搜索「${keyword}」第 ${page} 页：${items.length} 条`);
    if (items.length < 50) break;
    if (page < count) await sleep(REQUEST_GAP_MS);
  }
  return results;
}

async function fetchHotSearch() {
  const payload = await requestJson(`${BILI_ORIGIN}/x/web-interface/search/square?limit=20`);
  if (payload?.code !== 0) throw new Error(`热搜接口返回 ${payload?.code}`);
  const list = payload.data?.trending?.list || [];
  return list.slice(0, 20).map((item, index) => ({
    rank: index + 1,
    keyword: stripHtml(item.keyword || item.show_name || ''),
    heat: Number(item.heat_score) || 0,
    url: `https://search.bilibili.com/all?keyword=${encodeURIComponent(item.keyword || '')}`,
  }));
}

async function fetchBiliPopular() {
  const items = [];
  for (const page of [1, 2]) {
    const payload = await requestJson(`${BILI_ORIGIN}/x/web-interface/popular?ps=50&pn=${page}`, {
      referer: 'https://www.bilibili.com/v/popular/all',
    });
    if (payload?.code !== 0) throw new Error(`B站热门接口返回 ${payload?.code}`);
    for (const item of payload.data?.list || []) {
      if (!item?.bvid) continue;
      items.push({
        bvid: item.bvid,
        aid: Number(item.aid) || 0,
        title: item.title || '',
        pic: item.pic || '',
        author: item.owner?.name || '',
        mid: Number(item.owner?.mid) || 0,
        upic: item.owner?.face || '',
        play: Number(item.stat?.view) || 0,
        like: Number(item.stat?.like) || 0,
        danmaku: Number(item.stat?.danmaku) || 0,
        favorites: Number(item.stat?.favorite) || 0,
        pubdate: Number(item.pubdate) || 0,
        duration: formatDurationSeconds(item.duration),
        tag: item.tname || '',
        description: item.desc || '',
      });
    }
    await sleep(REQUEST_GAP_MS);
  }
  return items;
}

async function fetchDouyinHot() {
  const response = await fetch('https://www.iesdouyin.com/web/api/v2/hotsearch/billboard/word/', {
    headers: {
      'User-Agent': BILI_UA,
      'Referer': 'https://www.douyin.com/hot',
      'Accept': 'application/json, text/plain, */*',
    },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`抖音热榜 HTTP ${response.status}`);
  const payload = await response.json();
  const list = Array.isArray(payload?.word_list) ? payload.word_list : [];
  return list
    .map((item, index) => ({
      rank: index + 1,
      word: stripHtml(item.word || ''),
      hot: Number(item.hot_value) || 0,
      label: Number(item.label) || 0,
      url: `https://www.douyin.com/search/${encodeURIComponent(item.word || '')}`,
    }))
    .filter((item) => item.word);
}

const DOUYIN_HOT_KEEP =
  /梗|搞笑|短剧|小剧场|剧情|反转|模仿|沙雕|抽象|整活|日常|上班|打工|大学|校园|家庭|情侣|宠物|猫|回忆|名场面|二创|段子|这日子|思想|等待|保护|坏|没和好/i;
const DOUYIN_HOT_BLOCK =
  /央行|俄乌|特朗普|芯片|天气|外交部|尼克斯|古巴|养老金|吴克群|许飞|厉娜|沈腾|马天宇|张萌|虞书欣|陈奕恒|德罗赞|刘浩存|黄轩|林俊杰|王昭君|娄艺潇|高海宝|韩系御姐|cos|穿搭|新剧|年番|赛季|游戏|王者|鸣潮|燕云|大主宰|林冲|新聊斋|中华郡|洛洛历险记|哈尔滨|村驴|零食|手机|年度回忆|长文回顾/i;

function selectDouyinHotQueries(douyinHot, limit = 4) {
  const selected = [];
  for (const item of douyinHot || []) {
    if (!DOUYIN_HOT_KEEP.test(item.word) || DOUYIN_HOT_BLOCK.test(item.word)) continue;
    if (!selected.some((entry) => entry.word === item.word)) selected.push(item);
    if (selected.length >= limit) break;
  }
  return selected;
}

async function fetchVtbsInfo() {
  const payload = await requestJson('https://api.vtbs.moe/v1/info', {
    useCookie: false,
    retries: 2,
    timeout: 30_000,
  });
  if (!Array.isArray(payload)) throw new Error('vtbs.moe /v1/info 返回格式异常');
  return payload;
}

function isNewsTitleUsable(title) {
  return (
    title.length >= 4 &&
    !NEWS_NOISE_PATTERN.test(title) &&
    !NEWS_PRIVACY_PATTERN.test(title)
  );
}

function newsScore(replies, ageHours) {
  return (Number(replies) || 0) / Math.sqrt(Math.max(1, Number(ageHours) || 1));
}

async function fetchNgaThreadSummary(tid) {
  const nowSec = Math.floor(Date.now() / 1000);
  const urls = [`https://ngabbs.com/read.php?tid=${tid}`, `https://nga.178.com/read.php?tid=${tid}`];
  let lastError = null;
  for (const url of urls) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': BILI_UA,
          'X-User-Agent': 'NGA_skull/6.0.5(iPhone10,3;iOS 12.0.1)',
          'Cookie': `guestJs=${nowSec};`,
          'Accept': 'text/html,application/xhtml+xml',
          'Referer': 'https://nga.178.com/',
        },
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error(`NGA detail HTTP ${response.status}`);
      const html = new TextDecoder('gbk').decode(Buffer.from(await response.arrayBuffer()));
      const match =
        html.match(/<p[^>]*id=['"]postcontent0['"][^>]*>([\s\S]*?)<\/p>/i) ||
        html.match(/<p[^>]*id=['"]postcontent\d+['"][^>]*>([\s\S]*?)<\/p>/i) ||
        html.match(/<p[^>]*class=['"][^'"]*postcontent[^'"]*['"][^>]*>([\s\S]*?)<\/p>/i);
      const summary = cleanForumText(match?.[1] || '');
      if (summary) return summary;
    } catch (error) {
      lastError = error;
    }
  }
  if (lastError) throw lastError;
  return '';
}

async function fetchNgaNews(limit = 8) {
  const nowSec = Math.floor(Date.now() / 1000);
  const response = await fetch('https://ngabbs.com/app_api.php?__lib=subject&__act=list', {
    method: 'POST',
    headers: {
      'User-Agent': BILI_UA,
      'X-User-Agent': 'NGA_skull/6.0.5(iPhone10,3;iOS 12.0.1)',
      'Cookie': `guestJs=${nowSec};`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json, text/plain, */*',
    },
    body: new URLSearchParams({ fid: '-60204499', recommend: '0', page: '1' }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`NGA HTTP ${response.status}`);
  const payload = await response.json();
  if (payload?.code !== 0) throw new Error(`NGA code=${payload?.code} ${payload?.msg || ''}`);
  const rows = Array.isArray(payload.result?.data) ? payload.result.data : [];
  const items = [];
  for (const row of rows) {
    const title = stripHtml(row.subject || '');
    if (!row.tid || !isNewsTitleUsable(title)) continue;
    const postdate = Number(row.postdate) || 0;
    const lastpost = Number(row.lastpost) || 0;
    if (!postdate || !lastpost) continue;
    if (nowSec - postdate > NEWS_MAX_AGE_DAYS * 86400) continue;
    if (nowSec - lastpost > NEWS_MAX_AGE_DAYS * 86400) continue;
    const replies = Number(row.replies) || 0;
    if (replies > 5000) continue;
    items.push({
      id: `nga-${row.tid}`,
      tid: Number(row.tid),
      platform: 'nga',
      source: 'NGA',
      sourceLabel: 'NGA · Vtuber综合讨论区',
      sourceUrl: 'https://nga.178.com/thread.php?fid=-60204499',
      board: 'Vtuber综合讨论区',
      title,
      summary: '',
      url: `https://nga.178.com/read.php?tid=${row.tid}`,
      replies,
      views: null,
      postedAt: postdate,
      lastActiveAt: lastpost,
      heat: replies,
      score: newsScore(replies, (nowSec - postdate) / 3600),
      kind: 'forum',
    });
  }
  items.sort((a, b) => b.score - a.score || b.replies - a.replies);
  const selected = items.slice(0, limit);
  await Promise.all(
    selected.map(async (item) => {
      try {
        item.summary = await fetchNgaThreadSummary(item.tid);
      } catch (error) {
        log(`NGA 帖子 ${item.tid} 摘要读取失败：${error.message}`);
      }
    }),
  );
  log(`NGA 资讯候选 ${items.length} 条，已补 ${selected.filter((item) => item.summary).length} 条首帖摘要`);
  return selected;
}

function signTieba(params) {
  const query = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('');
  return crypto.createHash('md5').update(`${query}tiebaclient!!!`).digest('hex');
}

async function fetchTiebaNews(keyword, board, limit = 6) {
  const nowSec = Math.floor(Date.now() / 1000);
  const params = {
    _client_id: `wappc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    _client_type: '2',
    _client_version: '12.20.1.0',
    _phone_imei: '000000000000000',
    from: 'tieba',
    kw: keyword,
    rn: '30',
    pn: '1',
    tab_id: '1',
  };
  params.sign = signTieba(params);
  const response = await fetch('https://tieba.baidu.com/c/f/frs/page', {
    method: 'POST',
    headers: {
      'User-Agent': BILI_UA,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json, text/plain, */*',
    },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`贴吧 HTTP ${response.status}`);
  const payload = await response.json();
  if (payload?.error_code !== 0) {
    throw new Error(`贴吧 error_code=${payload?.error_code} ${payload?.error_msg || ''}`);
  }
  const rows = Array.isArray(payload.thread_list) ? payload.thread_list : [];
  const items = [];
  for (const row of rows) {
    if (row.is_top || row.is_membertop) continue;
    const title = stripHtml(row.title || '');
    if (!row.tid || !isNewsTitleUsable(title)) continue;
    const lastActive = Number(row.last_time_int) || 0;
    const posted = Number(row.create_time) || lastActive;
    if (!lastActive || !posted) continue;
    if (nowSec - lastActive > NEWS_TIEBA_AGE_DAYS * 86400) continue;
    if (nowSec - posted > NEWS_MAX_AGE_DAYS * 86400) continue;
    const replies = Number(row.reply_num) || 0;
    if (!replies || replies > 5000) continue;
    const summaryText = Array.isArray(row.abstract)
      ? row.abstract.map((part) => part?.text || '').join(' ')
      : row.first_post_content || '';
    items.push({
      id: `tieba-${row.tid}`,
      tid: Number(row.tid),
      platform: 'tieba',
      source: '百度贴吧',
      sourceLabel: `百度贴吧 · ${board}`,
      sourceUrl: `https://tieba.baidu.com/f?kw=${encodeURIComponent(keyword)}`,
      board,
      title,
      summary: cleanForumText(summaryText),
      url: `https://tieba.baidu.com/p/${row.tid}`,
      replies,
      views: Number(row.view_num) || 0,
      postedAt: posted,
      lastActiveAt: lastActive,
      heat: replies,
      score: newsScore(replies, (nowSec - posted) / 3600),
      kind: 'forum',
    });
  }
  items.sort((a, b) => b.score - a.score || b.replies - a.replies);
  log(`贴吧「${board}」资讯候选 ${items.length} 条`);
  return items.slice(0, limit);
}

async function fetchAllNews() {
  const [ngaResult, tiebaVResult, tiebaVtuberResult] = await Promise.allSettled([
    fetchNgaNews(8),
    fetchTiebaNews('v', 'V吧', 6),
    fetchTiebaNews('虚拟主播', '虚拟主播吧', 6),
  ]);
  const sourceWarnings = [];
  const pick = (result, label) => {
    if (result.status === 'fulfilled') return result.value;
    sourceWarnings.push(`${label}：${result.reason?.message || '获取失败'}`);
    return [];
  };
  const nga = pick(ngaResult, 'NGA');
  const tiebaV = pick(tiebaVResult, '贴吧 V吧');
  const tiebaVtuber = pick(tiebaVtuberResult, '贴吧 虚拟主播吧');
  const tiebaById = new Map();
  for (const item of [...tiebaV, ...tiebaVtuber]) {
    const existing = tiebaById.get(item.id);
    if (!existing || item.score > existing.score) tiebaById.set(item.id, item);
  }
  const tieba = [...tiebaById.values()].sort((a, b) => b.score - a.score).slice(0, 8);
  const merged = [];
  const max = Math.max(nga.length, tieba.length);
  for (let index = 0; index < max; index += 1) {
    if (nga[index]) merged.push(nga[index]);
    if (tieba[index]) merged.push(tieba[index]);
  }
  merged.forEach((item, index) => {
    item.rank = index + 1;
  });
  log(`社区资讯：NGA ${nga.length} 条 / 贴吧 ${tieba.length} 条${sourceWarnings.length ? `（异常：${sourceWarnings.join('；')}）` : ''}`);
  return merged;
}

const JUNK_VTB_NAMES = new Set([
  '虚环',
  '全棉时代',
  '哔哩哔哩',
  'bilibili',
  'B站',
  '抖音',
  '快手',
  '微博',
  '小红书',
  '虚拟主播',
  '虚拟UP主',
  'VTuber',
  'VUP',
]);

function isUsableVtb(item) {
  if (!item?.uname || !item?.mid) return false;
  const name = stripHtml(item.uname);
  if (name.length < 2) return false;
  if (JUNK_VTB_NAMES.has(name)) return false;
  if (/官方账号|官方|直播|游戏|电商|商城/.test(name) && !/Official|official|ちゃん|チャン|丸|社|组/.test(name)) {
    // 只排除明显不是个人主播的营销/机构账号；保留带 Official 的主播名。
    if (/全棉|电商|商城|旗舰店|专卖店/.test(name)) return false;
  }
  return true;
}

function buildVtbsLookup(info) {
  const usable = info.filter(isUsableVtb).map((item) => ({
    mid: Number(item.mid),
    uname: stripHtml(item.uname),
    face: imageUrl(item.face, '@128w_128h_1c.webp'),
    follower: Number(item.follower) || 0,
    rise: Number(item.rise) || 0,
    liveStatus: Number(item.liveStatus) || 0,
    roomid: Number(item.roomid) || 0,
    sign: stripHtml(item.sign || '').slice(0, 110),
  }));
  const byName = new Map();
  for (const item of usable) byName.set(item.uname.toLowerCase(), item);
  const names = usable
    .filter((item) => item.uname.length >= 2)
    .map((item) => ({ ...item, unameLower: item.uname.toLowerCase() }))
    .sort((a, b) => b.uname.length - a.uname.length);
  return { usable, byName, names };
}

function findStreamer(item, lookup) {
  const title = stripHtml(item.title);
  const tags = cleanTags(item.tag);
  const author = stripHtml(item.author || '');
  const authorLower = author.toLowerCase();
  const authorMatch = lookup.byName.get(authorLower);
  if (authorMatch) {
    return { ...authorMatch, match: 'uploader', isOfficial: true };
  }
  const haystack = `${title} ${tags.join(' ')}`.toLowerCase();
  for (const candidate of lookup.names) {
    if (candidate.uname.length >= 3 && haystack.includes(candidate.unameLower)) {
      return { ...candidate, match: 'title_or_tag', isOfficial: false };
    }
  }
  return null;
}

function normalizeVideo(item, lookup, options = {}) {
  const { query = '', requireCover = false } = options;
  const rawTitle = stripHtml(item.title || '');
  const title = rawTitle.replace(/^【直播回放】\s*/, '');
  const tags = cleanTags(item.tag, 14);
  const author = stripHtml(item.author || '');
  const streamer = findStreamer(item, lookup);
  const pubdate = Number(item.pubdate) || 0;
  const views = Number(item.play) || 0;
  const cover = imageUrl(item.pic, '@640w_360h_1c.webp');
  const authorFace = imageUrl(item.upic, '@96w_96h_1c.webp');
  const url = `https://www.bilibili.com/video/${item.bvid || `av${item.aid}`}`;
  return {
    bvid: item.bvid || `av${item.aid}`,
    aid: Number(item.aid) || 0,
    title,
    cover,
    author: {
      name: author,
      mid: Number(item.mid) || 0,
      face: authorFace,
    },
    streamer: streamer
      ? {
          mid: streamer.mid,
          name: streamer.uname,
          face: streamer.face,
          follower: streamer.follower,
          rise: streamer.rise,
          match: streamer.match,
          isOfficial: streamer.isOfficial,
        }
      : null,
    views,
    danmaku: Number(item.danmaku ?? item.video_review) || 0,
    likes: Number(item.like) || 0,
    favorites: Number(item.favorites) || 0,
    pubdate,
    duration: item.duration || '',
    tags,
    description: stripHtml(item.description || '').slice(0, 200),
    url,
    query,
    requireCover,
  };
}

function isVirtualText(text) {
  return /虚拟主播|虚拟UP主|虚拟偶像|VTuber|VTuber|VUP|VirtuaReal|V圈|虚拟UP|虚拟主播切片|vup/i.test(text);
}

function isClipText(text) {
  return /切片|歌切|直播精切|精切|slice|cut/i.test(text);
}

function isCoverText(text) {
  return /翻唱|歌切|歌回|填词|二创|cover/i.test(text);
}

function isParodyText(text) {
  return /填词|二创|鬼畜|整活|抽象|恶搞|改词|AI|DJ|兄贵|鬼畜调教/i.test(text);
}

function uniqueVideos(items) {
  const byBvid = new Map();
  for (const item of items) {
    if (!item?.bvid) continue;
    const existing = byBvid.get(item.bvid);
    if (!existing || item.views > existing.views) byBvid.set(item.bvid, item);
  }
  return [...byBvid.values()];
}

function buildClips(searchResults, lookup) {
  const raw = [];
  for (const result of searchResults) {
    for (const item of result.items) {
      const pubdate = Number(item.pubdate) || 0;
      const views = Number(item.play) || 0;
      if (!item.bvid || pubdate < cutoffSec || pubdate > endSec + 300) continue;
      if (views < MIN_CLIP_VIEWS) continue;
      const text = `${stripHtml(item.title)} ${cleanTags(item.tag).join(' ')} ${stripHtml(item.description || '')}`;
      const clip = isClipText(text);
      const virtual = isVirtualText(text) || Boolean(findStreamer(item, lookup));
      if (!clip || !virtual) continue;
      const video = normalizeVideo(item, lookup, { query: result.keyword });
      raw.push(video);
    }
  }
  const clips = uniqueVideos(raw)
    .filter((clip) => clip.views >= MIN_CLIP_VIEWS)
    .sort((a, b) => b.views - a.views);
  log(`切片候选 ${raw.length} 条，去重并筛选后 ${clips.length} 条`);
  return clips;
}

function buildBurstVideos(searchResults, lookup, windowId, range) {
  const raw = [];
  for (const result of searchResults) {
    for (const item of result.items) {
      const pubdate = Number(item.pubdate) || 0;
      const views = Number(item.play) || 0;
      if (!item.bvid || views < MIN_BURST_VIEWS) continue;
      if (!pubdate || pubdate < range.beginSec || pubdate > range.endSec + 300) continue;
      const text = `${stripHtml(item.title)} ${cleanTags(item.tag).join(' ')} ${stripHtml(item.description || '')}`;
      const video = normalizeVideo(item, lookup, { query: result.keyword });
      if (!video.streamer && !isVirtualText(text)) continue;
      video.window = windowId;
      video.matchLabel = video.streamer?.isOfficial
        ? '主播账号发布'
        : video.streamer
          ? '相关视频'
          : 'V圈相关';
      video.isOfficial = Boolean(video.streamer?.isOfficial);
      video.tier = video.views >= 500_000 ? '50w' : '10w';
      raw.push(video);
    }
  }
  const videos = uniqueVideos(raw)
    .filter((video) => video.views >= MIN_BURST_VIEWS)
    .sort((a, b) => b.views - a.views)
    .slice(0, 30);
  log(`爆款 ${windowId} 候选 ${raw.length} 条，去重后 ${videos.length} 条`);
  return videos;
}

function buildMemeVideos(items, lookup) {
  const raw = [];
  for (const item of items) {
    const pubdate = Number(item.pubdate) || 0;
    const views = Number(item.play) || 0;
    if (!item.bvid || pubdate < cutoffSec || views < 5_000) continue;
    const text = `${stripHtml(item.title)} ${cleanTags(item.tag).join(' ')}`;
    if (!isVirtualText(text) && !findStreamer(item, lookup)) continue;
    raw.push(normalizeVideo(item, lookup, { query: '虚拟主播 梗' }));
  }
  return uniqueVideos(raw)
    .sort((a, b) => b.views - a.views)
    .slice(0, 8);
}

const ANIME_HOT_PATTERN =
  /动漫|二次元|番剧|新番|漫画|漫展|cos|手办|谷子|原神|崩坏|星穹|绝区零|鸣潮|明日方舟|FGO|初音|EVA|鬼灭|咒术|海贼|火影|柯南|龙珠|宝可梦|痛车/i;

function buildAnime(resultsByWindow, lookup, hotSearch) {
  const windows = {};
  for (const window of ANIME_WINDOWS) {
    const beginSec = Math.floor(Date.now() / 1000) - window.seconds;
    const raw = [];
    for (const result of resultsByWindow[window.id] || []) {
      for (const item of result.items) {
        const pubdate = Number(item.pubdate) || 0;
        const views = Number(item.play) || 0;
        if (!item.bvid || views < ANIME_MIN_VIEWS) continue;
        if (pubdate < beginSec || pubdate > endSec + 300) continue;
        const text = `${stripHtml(item.title)} ${cleanTags(item.tag).join(' ')}`;
        if (/直播回放|直播录像|直播切片|录播/.test(text)) continue;
        const video = normalizeVideo(item, lookup, { query: result.keyword });
        video.window = window.id;
        raw.push(video);
      }
    }
    windows[window.id] = uniqueVideos(raw)
      .sort((a, b) => b.views - a.views)
      .slice(0, 20);
    log(`二次元热点 ${window.id}：候选 ${raw.length} 条，取 ${windows[window.id].length} 条`);
  }
  return {
    windows,
    hotSearch: hotSearch.filter((item) => ANIME_HOT_PATTERN.test(item.keyword)).slice(0, 8),
    trends: buildTrends(windows['30d'] || [], []),
    note: '二次元相关视频来自 B站近7天/30天高播放结果；热搜为 B站全站热搜中筛出的二次元话题；标签雷达由近30天视频标签统计。按当前播放排序，不是榜单官方排名。',
  };
}

function buildNetMemes(items, lookup) {
  const beginSec = endSec - NET_MEME_WINDOW_DAYS * 86400;
  const raw = [];
  for (const item of items) {
    const pubdate = Number(item.pubdate) || 0;
    const views = Number(item.play) || 0;
    if (!item.bvid || views < NET_MEME_MIN_VIEWS) continue;
    if (pubdate < beginSec || pubdate > endSec + 300) continue;
    const text = `${stripHtml(item.title)} ${cleanTags(item.tag).join(' ')} ${stripHtml(item.description || '')}`;
    if (!/网络热梗|最新热梗|热梗|梗百科|梗科普|新梗|烂梗|抽象|名场面|万恶之源|流行语|互联网黑话/i.test(text)) continue;
    if (/直播回放|直播录像|直播切片|录播/.test(text) && !/网络热梗|热梗|梗百科|梗科普/i.test(text)) continue;
    const video = normalizeVideo(item, lookup, { query: '网络热梗' });
    video.window = '30d';
    raw.push(video);
  }
  const videos = uniqueVideos(raw)
    .sort((a, b) => b.views - a.views)
    .slice(0, 12);
  log(`网络热梗：候选 ${raw.length} 条，取 ${videos.length} 条`);
  return videos;
}

function buildTools(results, lookup) {
  const beginSec = endSec - TOOL_WINDOW_DAYS * 86400;
  const raw = [];
  for (const result of results) {
    for (const item of result.items) {
      const pubdate = Number(item.pubdate) || 0;
      const views = Number(item.play) || 0;
      if (!item.bvid || views < TOOL_MIN_VIEWS) continue;
      if (pubdate < beginSec || pubdate > endSec + 300) continue;
      const text = `${stripHtml(item.title)} ${cleanTags(item.tag).join(' ')}`;
      if (TOOL_NOISE.test(text)) continue;
      if (!result.query.accept.test(text) || !result.query.require.test(text) || result.query.reject.test(text)) continue;
      const video = normalizeVideo(item, lookup, { query: result.query.keyword });
      video.kind = result.query.kind;
      video.category = result.query.category;
      video.window = '90d';
      raw.push(video);
    }
  }
  const videos = uniqueVideos(raw).sort((a, b) => b.views - a.views);
  const pickByCategory = (kind, quotas) => {
    const picked = [];
    for (const [category, limit] of quotas) {
      picked.push(...videos.filter((video) => video.kind === kind && video.category === category).slice(0, limit));
    }
    return picked.sort((a, b) => b.views - a.views);
  };
  const tools = pickByCategory('tool', [
    ['互动玩法', 8],
    ['弹幕姬', 8],
    ['点歌姬', 7],
    ['直播软件', 7],
  ]);
  const assets = pickByCategory('asset', [
    ['直播UI', 8],
    ['直播背景', 10],
    ['直播滤镜', 6],
    ['直播素材', 6],
  ]);
  const summarizeAuthors = (kind) => {
    const map = new Map();
    for (const video of videos.filter((item) => item.kind === kind)) {
      const key = video.author?.mid || video.author?.name;
      if (!key) continue;
      const current = map.get(key) || {
        name: video.author?.name || '未知UP主',
        mid: video.author?.mid || 0,
        face: video.author?.face || '',
        count: 0,
        views: 0,
        latest: 0,
        categories: new Set(),
        samples: [],
      };
      current.count += 1;
      current.views += video.views;
      current.latest = Math.max(current.latest, video.pubdate || 0);
      if (video.category) current.categories.add(video.category);
      if (current.samples.length < 3) {
        current.samples.push({
          bvid: video.bvid,
          title: video.title,
          url: video.url,
          views: video.views,
        });
      }
      map.set(key, current);
    }
    const sorted = [...map.values()].sort((a, b) => b.count - a.count || b.views - a.views);
    const frequent = sorted.filter((author) => author.count >= 2);
    const picked = (frequent.length >= 4 ? frequent : sorted).slice(0, 8);
    return picked.map((author) => ({
      name: author.name,
      mid: author.mid,
      face: author.face,
      count: author.count,
      views: author.views,
      latest: author.latest,
      categories: [...author.categories],
      samples: author.samples,
      url: author.mid
        ? `https://space.bilibili.com/${author.mid}`
        : `https://search.bilibili.com/upuser?keyword=${encodeURIComponent(author.name)}`,
    }));
  };
  const toolAuthors = summarizeAuthors('tool');
  const assetAuthors = summarizeAuthors('asset');
  log(`直播工具/素材：候选 ${raw.length} 条，工具 ${tools.length} 条，素材 ${assets.length} 条`);
  return {
    windowDays: TOOL_WINDOW_DAYS,
    minViews: TOOL_MIN_VIEWS,
    tools,
    assets,
    toolAuthors,
    assetAuthors,
    note: '来自 B站近3个月（90天）“直播工具/直播素材”相关视频；每个分类保留头部内容，按当前播放排序；常发UP主按近3个月命中条数排序。第三方插件与下载请自行确认安全和授权。',
  };
}

function buildTopVtuber(results, lookup) {
  const beginSec = endSec - TOP_VTUBER_WINDOW_DAYS * 86400;
  const raw = [];
  for (const result of results) {
    for (const item of result.items) {
      const pubdate = Number(item.pubdate) || 0;
      const views = Number(item.play) || 0;
      if (!item.bvid || views < TOP_VTUBER_MIN_VIEWS) continue;
      if (pubdate < beginSec || pubdate > endSec + 300) continue;
      const video = normalizeVideo(item, lookup, { query: result.keyword });
      if (!video.streamer?.isOfficial) continue;
      video.window = '30d';
      video.matchLabel = '主播账号发布';
      video.isOfficial = true;
      raw.push(video);
    }
  }
  const candidates = uniqueVideos(raw);
  const byViews = [...candidates]
    .sort((a, b) => b.views - a.views || b.likes - a.likes)
    .slice(0, TOP_VTUBER_LIMIT)
    .map((video, index) => ({ ...video, rank: index + 1 }));
  const byLikes = [...candidates]
    .sort((a, b) => b.likes - a.likes || b.views - a.views)
    .slice(0, TOP_VTUBER_LIMIT)
    .map((video, index) => ({ ...video, rank: index + 1 }));
  log(`VTuber 爆火 Top100：候选 ${raw.length} 条，按播放 ${byViews.length} 条，按点赞 ${byLikes.length} 条`);
  return { byViews, byLikes };
}

const REMAKE_NOISE =
  /直播回放|直播录像|直播切片|录播|新闻|吃瓜|明星|演员|电影|电视剧|预告|广告|赛事|比赛|手游|游戏实况|游戏解说|评测|开箱|速通|通关|实况|电竞|暗区|突围|无畏契约|VALORANT|原神|崩坏|崩铁|王者|英雄联盟|LOL|DOTA|CSGO|CS2|吃鸡|和平精英|DNF|地下城|永劫|我的世界|Minecraft|R6|彩虹六号|刀皮|抽卡|攻略|解析|解说|复盘|教程|剪辑|燃剪|混剪|颜值|美女|帅哥|小姐姐|身材|腹肌|大长腿|穿搭|街拍|写真|氛围感|健身|减肥|翻跳|韩舞|爵士|街舞|女团|男团|舞蹈教学|cosplay|cos|变装|换装|卡点|转场|舞蹈|手势舞|宅舞|大动作|运动|跑酷|武术|体操|健身操/i;
const REMAKE_AUTHOR_NOISE = /燃剪|混剪|剪辑|R6|电竞|游戏|速通|暗区|攻略|解说/i;
const REMAKE_VT_CORE =
  /虚拟主播|虚拟UP主|VUP|VTuber|虚拟形象|皮套|模型|二次元|动漫|动画|猫meme|meme|表情包|手书|MMD|OC|原创角色|鬼畜|音源|调教|AI动画|AI视频|沙雕|抽象|短剧|小剧场|剧情|反转|演绎|模仿|填词|二创|吐槽|梗|真人|搞笑|段子|情景|日常|名场面|社死|职场|校园|家庭|情侣|上班|打工|大学生|室友|小孩|萌宠|动物/i;
const REMAKE_VT_BAD =
  /颜值|美女|帅哥|小姐姐|身材|腹肌|大长腿|穿搭|街拍|写真|氛围感|健身|减肥|翻跳|韩舞|爵士|街舞|女团|男团|舞蹈教学|cosplay|cos|变装|换装|卡点|转场|舞蹈|手势舞|宅舞|大动作|运动|跑酷|武术|体操|健身操|做菜|美食|旅游|vlog|手工|解压|捏捏|声控/i;

function classifyRemake(text) {
  if (/变装|换装|cosplay|cos/i.test(text)) return '变装';
  if (/舞蹈|卡点|手势舞|翻跳|宅舞|舞/i.test(text)) return '舞蹈/卡点';
  if (/真人.*(小剧场|短剧|剧情|演绎|搞笑)|真人小剧场|真人短剧|真人剧情/i.test(text)) return '真人小剧场';
  if (/婚礼|婚纱|结婚|婚姻/.test(text)) return '真人小剧场';
  if (/小剧场|短剧|情景|段子/i.test(text)) return '剧情';
  if (/整活|搞笑|沙雕|抽象|恶搞|鬼畜|反差|猫meme|meme|表情包|梗图/i.test(text)) return '整活';
  if (/剧情|演绎|反转/i.test(text)) return '剧情';
  if (/全网|爆梗|热梗|梗/i.test(text)) return '全网梗';
  if (/翻拍|模仿|挑战|合拍|copy/i.test(text)) return '翻拍/模仿';
  if (/翻唱|歌曲|音乐|神曲|DJ/i.test(text)) return '音乐';
  return '其他';
}

function isVtuberFriendlyRemake(category, text) {
  if (REMAKE_VT_BAD.test(text)) return false;
  return REMAKE_VT_CORE.test(text);
}

function remakeVtuberReason(category, text) {
  if (category === '真人小剧场') return '真人小剧场/台词剧情，低动作，虚拟形象可翻拍';
  if (category === '全网梗') return '全网爆梗/热梗，节奏短，适合快速二创';
  if (['剧情', '整活', '翻拍/模仿'].includes(category)) {
    return '台词/剧情/整活类，低动作，虚拟形象可翻拍';
  }
  if (category === '音乐') return '音乐/歌回类，适合虚拟主播翻唱';
  if (/猫meme|meme|表情包|动画|二次元|鬼畜|AI/i.test(text)) {
    return '二次元/动画/猫meme类，适合二创';
  }
  return '台词/剧情/整活类，低动作，V圈可做';
}

function remakeReason(category, durationSeconds) {
  switch (category) {
    case '真人小剧场':
      return '真人小剧场/短剧情，可改编为虚拟形象版本';
    case '整活':
      return '整活/反差梗，适合主播二创';
    case '剧情':
      return '短剧情/反转模板，适合改编';
    case '全网梗':
      return '全网热梗，适合快速跟拍';
    case '翻拍/模仿':
      return '模仿/翻拍模板，可直接跟拍';
    case '变装':
      return '变装转场模板，适合合拍或二创';
    case '舞蹈/卡点':
      return '动作/卡点模板明确，适合翻跳或合拍';
    case '音乐':
      return '音乐/翻唱模板，适合歌回或二创';
    default:
      return durationSeconds > 0 && durationSeconds <= 90 ? '时长短、节奏点明确' : '近期高播放，适合选题参考';
  }
}

function buildRemake(resultsByWindow, lookup) {
  const windows = {};
  const vtuberWindows = {};
  for (const window of REMAKE_WINDOWS) {
    const beginSec = Math.floor(Date.now() / 1000) - window.seconds;
    const raw = [];
    for (const result of resultsByWindow[window.id] || []) {
      for (const item of result.items) {
        const pubdate = Number(item.pubdate) || 0;
        const views = Number(item.play) || 0;
        if (!item.bvid || views < window.minViews) continue;
        if (pubdate < beginSec || pubdate > endSec + 300) continue;
        const text = `${stripHtml(item.title)} ${cleanTags(item.tag).join(' ')}`;
        if (REMAKE_NOISE.test(text) || REMAKE_AUTHOR_NOISE.test(stripHtml(item.author || ''))) continue;
        const video = normalizeVideo(item, lookup, { query: result.keyword });
        const durationSeconds = parseDurationSeconds(video.duration);
        if (durationSeconds > 600) continue;
        const category = classifyRemake(text);
        const noDance = !REMAKE_VT_BAD.test(text);
        const contentFit = isVtuberFriendlyRemake(category, text);
        const shortFriendly = durationSeconds > 0 && durationSeconds <= REMAKE_MAX_DURATION_SECONDS;
        const spreadFriendly = views >= window.spreadViews;
        video.durationSeconds = durationSeconds;
        video.category = category;
        video.remakeFriendly = shortFriendly && noDance;
        video.shortFriendly = shortFriendly;
        video.noDanceFriendly = noDance;
        video.spreadFriendly = spreadFriendly;
        video.remakeReason = remakeReason(category, durationSeconds);
        video.vtuberFriendly = contentFit && shortFriendly && noDance && spreadFriendly;
        video.vtuberReason = video.vtuberFriendly
          ? remakeVtuberReason(category, text)
          : !contentFit
            ? '未命中真人小剧场/剧情/整活/全网梗等内容信号'
            : !shortFriendly
              ? `时长超过 ${REMAKE_MAX_DURATION_SECONDS} 秒，不适合作为快速翻拍模板`
              : !spreadFriendly
                ? `播放未达到本窗口高传播线（${window.spreadViews / 10000}万）`
                : '含舞蹈/大动作/穿搭等信号，不适合虚拟形象翻拍';
        video.source = result.source || 'B站搜索';
        video.window = window.id;
        raw.push(video);
      }
    }
    const allVideos = uniqueVideos(raw).sort((a, b) => b.views - a.views || b.likes - a.likes);
    windows[window.id] = allVideos.slice(0, REMAKE_ALL_LIMIT);
    vtuberWindows[window.id] = allVideos
      .filter((video) => video.vtuberFriendly)
      .slice(0, REMAKE_VTUBER_LIMIT);
    log(
      `翻拍潜力 ${window.id}：候选 ${raw.length} 条，全部 ${windows[window.id].length} 条，高传播/≤${REMAKE_MAX_DURATION_SECONDS}秒/低动作适配 ${vtuberWindows[window.id].length} 条`,
    );
  }
  return {
    windows,
    vtuberWindows,
    note: `来自 B站近7天/30天高播放短视频的搜索 + B站热门 + 抖音热榜热词；默认只展示播放达到高传播线（7天≥30万、30天≥100万）、时长≤${REMAKE_MAX_DURATION_SECONDS}秒、无舞蹈/大动作，且命中真人小剧场/剧情/整活/全网梗等信号的选题；允许真人小剧场，不代表平台推荐。`,
  };
}

const GENERIC_TAGS = new Set([
  '虚拟主播',
  '虚拟up主',
  '虚拟偶像',
  'vtuber',
  'vup',
  'virtuareal',
  'v圈',
  '切片',
  '直播切片',
  '歌切',
  '虚拟主播切片',
  '虚拟up主日常和虚拟主播切片',
  '翻唱',
  '歌回',
  '直播',
  '直播回放',
  '日常',
  '娱乐',
  '搞笑',
  '可爱',
  '萌',
  '萌宠',
  '舞蹈',
  '虚拟',
  '二次元',
  '音乐',
  '歌曲',
  '唱歌',
  '音乐区',
  '游戏',
  '实况',
  '整活',
  '抽象',
  '原创',
  '动画',
  '主播',
  '虚拟主播日常',
]);

function buildTrends(clips, memeVideos) {
  const score = new Map();
  for (const video of [...clips, ...memeVideos]) {
    for (const tag of video.tags) {
      if (!tag || tag.length < 2 || tag.length > 18) continue;
      if (GENERIC_TAGS.has(tag.toLowerCase())) continue;
      if (/^\d+$/.test(tag)) continue;
      if (/虚拟主播|虚拟UP主|直播切片|歌切|翻唱$/.test(tag)) continue;
      const current = score.get(tag) || { term: tag, count: 0, views: 0, videoIds: new Set() };
      current.count += 1;
      current.views += video.views;
      current.videoIds.add(video.bvid);
      score.set(tag, current);
    }
  }
  return [...score.values()]
    .map((item) => ({
      term: item.term,
      count: item.count,
      views: item.views,
      url: `https://search.bilibili.com/all?keyword=${encodeURIComponent(item.term)}`,
    }))
    .sort((a, b) => b.count - a.count || b.views - a.views)
    .slice(0, 14);
}

const SONG_NAME_REJECT =
  /切片|直播|翻唱|歌回|完整版|合集|现场|高能|纯享|名场面|音乐|剪辑|原声|MV|挑战|教程|教学|伴奏|纯音乐|串烧|歌单|连麦|杂谈|聊天|日常|投稿|视频|整活|鬼畜|用.*唱|翻译唱|日语歌|中文歌|英文歌|这首歌|能不能|为什么|怎么|什么|如何|早期|往期|录播|回放|第.*次|生日|周年|纪念|精选|推荐|热门|每日|更新|直播回放|高能片段|bilibili|B站|次元干杯|初投稿|生日回|歌势|翻唱总动员|翻唱挑战赛|翻唱征集计划|全能音乐挑战赛|音乐分享官|音乐推荐|音乐小剧场|男v合唱|男声翻唱|女声翻唱|日语翻唱|英文翻唱|中文翻唱|古风翻唱|粤语翻唱|韩语翻唱|直播翻唱|人声|最像|前三秒|全角色|村民|西班牙语|演唱会|不要再唱|很简单|对吧|TV|便便|外语|改词/i;
const SONG_NAME_GENERIC =
  /^(?:歌曲|音乐|翻唱|cover|歌回|直播|切片|杂谈|聊天|日常|开心|快乐|随便|好听|好听吗|开口跪|高能|完整版|纯享|名场面|现场|合集|串烧|歌单|曲目|点歌|连麦|投稿|视频|歌|歌回合集|精选|热门|推荐|每日|更新|早期|往期|生日|周年|纪念|初投稿|生日回|歌势|翻唱总动员|翻唱挑战赛|翻唱征集计划|全能音乐挑战赛|音乐分享官|音乐推荐|音乐小剧场|男v合唱|男声翻唱|女声翻唱|日语翻唱|英文翻唱|中文翻唱|古风翻唱|粤语翻唱|韩语翻唱|直播翻唱|古风|国风|日语|英文|英语|中文|华语|粤语|韩语|女声|男声|童声|合唱|清唱|戏腔|弹唱|吉他|钢琴|无声卡|车内|ktv|live|原创|翻唱|二次元|欧美|流行|说唱|摇滚|民谣|电子|舞曲|原唱|伴奏|纯音乐|AI|MV|PV|TV|男生|女生)$/i;
const COVER_TAG_REJECT =
  /填词|歌词改编|MC二创|音乐小剧场|搞笑配音|我的世界|混剪|剪辑|AI音乐宇宙|动画短片|斗虫|三角洲行动|鬼畜|恶搞|音MAD|音mad|演唱会|串烧/i;

function looksLikeSongName(value, allowShort = false) {
  const name = stripHtml(value)
    .replace(/^[-—\s]+|[-—\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (name.length < (allowShort ? 1 : 2) || name.length > 30) return false;
  if (SONG_NAME_REJECT.test(name) || SONG_NAME_GENERIC.test(name)) return false;
  if (/^[\d\s.]+$/.test(name)) return false;
  if (/^\d+[月日号]$/.test(name)) return false;
  if (/^\d{4}年\d{1,2}月\d{1,2}日$/.test(name)) return false;
  if (!/[\p{L}\p{N}]/u.test(name)) return false;
  return true;
}

function extractSongNames(title, query = '', tags = [], lookup = null) {
  const text = stripHtml(title);
  const tagList = (Array.isArray(tags) ? tags : []).map(stripHtml).filter(Boolean);
  const isStreamerName = (value) => Boolean(lookup?.byName?.has(String(value).trim().toLowerCase()));
  const cleanName = (value) =>
    stripHtml(value)
      .replace(/^[-—\s]+|[-—\s]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const firstBracketName = (content, split = false, allowShort = false) => {
    const parts = split ? content.split(/[\/｜|]/) : [content];
    for (const part of parts) {
      const name = cleanName(part);
      if (looksLikeSongName(name, allowShort)) return name;
    }
    return null;
  };
  const bracketNames = (pattern, split = false, allowShort = false) => {
    const names = [];
    for (const match of text.matchAll(pattern)) {
      const name = firstBracketName(match[1], split, allowShort);
      if (name) names.push(name);
    }
    return [...new Set(names)];
  };

  // 1. “翻唱《歌名》/ cover「歌名」”优先，避免把后面的作品名/企划名当歌名。
  const cue = text.match(/(?:翻唱|cover)\s*[：:]?\s*([《「『“"])([^》」』”"]{1,30})[》」』”"]/i);
  if (cue) {
    const name = firstBracketName(cue[2], false, true);
    if (name) return [name];
  }

  // 2. 标题里的《》/「」/『』通常是歌名；引号只在没有书名号时兜底。
  const angleNames = bracketNames(/[《「『]([^》」』]{1,30})[》」』]/g, false, true);
  if (angleNames.length) return angleNames;
  const quoteNames = bracketNames(/[“"]([^”"]{1,30})[”"]/g);
  if (quoteNames.length && text.length <= 24) return quoteNames;

  // 3. 【】经常是活动/主播标签，只在明确是翻唱、且不是合集、且在“翻唱”前出现时兜底。
  const compilation = /合集|歌回合集|歌曲连唱|串烧/i.test(text);
  if (!compilation && /翻唱|cover/i.test(text)) {
    for (const match of text.matchAll(/【([^】]{1,40})】/g)) {
      if (match.index !== 0) continue;
      const name = firstBracketName(match[1], true);
      if (name) return [name];
    }
  }

  // 4. “【翻唱】歌名【主播】”这类标签式标题。
  const labeled = text.match(/^【(?:翻唱|cover)】\s*([^【]{2,30})/i);
  if (labeled) {
    const name = cleanName(labeled[1]);
    if (looksLikeSongName(name)) return [name];
  }

  // 5. “【主播/歌手】歌名”这类标题，去掉开头标签后取歌名。
  const lead = text.match(/^【([^】]{1,20})】\s*(.+)$/);
  if (lead) {
    const rest = cleanName(lead[2]);
    if (!/唱/.test(rest) && looksLikeSongName(rest)) return [rest];
  }

  // 6. 标题没有歌名时，先从“现场版/ live + 歌名”这种明确句式里取。
  const cleaned = text
    .replace(/【[^】]*】|\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const live = cleaned.match(/(?:现场版|live)\s*([^，,。!！?？|｜【】]{2,30})/i);
  if (live) {
    const name = cleanName(live[1]);
    if (looksLikeSongName(name)) return [name];
  }

  // 7. 再从 tag 里找“标题同名”“X翻唱”或标题前缀。
  const titleKey = songKey(text);
  const tagCandidates = tagList.filter((tag) => looksLikeSongName(tag) && !isStreamerName(tag));
  for (const tag of tagCandidates) {
    if (songKey(tag) === titleKey) return [tag];
  }
  for (const tag of tagList) {
    const match = tag.match(/^(.+?)翻唱$/i);
    if (match && looksLikeSongName(match[1]) && !isStreamerName(match[1])) return [match[1]];
  }
  for (const tag of tagCandidates) {
    const key = songKey(tag);
    const rest = titleKey.slice(key.length);
    if (
      key.length >= 3 &&
      /^[\u4e00-\u9fff]{2,}$/.test(tag) &&
      titleKey.startsWith(key) &&
      !compilation &&
      rest.length <= 12 &&
      !/[？?]|为什么|怎么|如何|什么/.test(text)
    ) {
      return [tag];
    }
  }

  // 8. “试着唱了 xxx”这类明确句式。
  const sung = cleaned.match(/唱了\s*([^，,。!！?？|｜【】]{2,30})/);
  if (sung) {
    const name = cleanName(sung[1]);
    if (looksLikeSongName(name)) return [name];
  }
  return [];
}

function songKey(name) {
  const key = name
    .toLowerCase()
    .replace(/[（(【\[].*?[)）】\]]/g, '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/[·・\s\u3000\-—_~～!！?？,，.。:：'"]/g, '');
  return key.length > 2 && key.endsWith('dj') ? key.slice(0, -2) : key;
}

const ARTIST_BY_SONG_KEY = new Map([
  ['晚婚', '李宗盛'],
  ['pokerface', 'Lady Gaga'],
  ['戒烟', '李荣浩'],
  ['whitealbum', '水树奈奈'],
  ['17さいのうた', 'ユイカ'],
  ['心恋', '崔萍'],
  ['雨爱', '杨丞琳'],
  ['baby', 'Justin Bieber'],
  ['盛夏光年', '五月天'],
  ['becauseofyou', 'Kelly Clarkson'],
  ['copines', 'Aya Nakamura'],
  ['破晓', '陈致逸 / 白银之城主题曲'],
  ['badapple', 'nomico / 东方Project'],
  ['comeandgetyourlove', 'Redbone'],
  ['只对你有感觉', '飞轮海 / 田馥甄'],
  ['alwaysonline', '林俊杰'],
  ['朋友的酒', '李晓杰'],
  ['你大爷还是你大爷', '填词二创 / 原曲《难念的经》'],
  ['幻彩国', ''],
  ['非凡之爱', ''],
  ['我乘着风飞过来', ''],
]);

function canonicalSongName(name) {
  const cleaned = name
    .replace(/\s*[（(].*?[)）]\s*/g, '')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const withoutDj = cleaned.replace(/dj$/i, '').trim();
  return withoutDj.length >= 2 ? withoutDj : cleaned;
}

const COVER_GENRE_RULES = [
  {
    genre: '二次元/日语',
    pattern:
      /日语|日文|动漫|动画|二次元|VOCALOID|V家|初音|东方Project|ACG|番剧|OP|ED|ゲーム|アニメ|原神|崩坏|崩铁|明日方舟|蔚蓝档案|绝区零/i,
    query: /日语|日文|二次元|动漫/i,
  },
  {
    genre: '欧美/英文',
    pattern:
      /英文|英语|欧美|English|Taylor Swift|Adele|Billie Eilish|Justin Bieber|Kelly Clarkson|Aya Nakamura|Because Of You|Poker Face/i,
    query: /英文|英语|欧美/i,
  },
  {
    genre: '古风/国风',
    pattern: /古风|国风|戏腔|汉服|江湖|琵琶|古筝|笛|侠|长安|山河|故梦|清明上河图|牵丝戏|赤伶|九九八十一|万神纪/i,
    query: /古风|国风/i,
  },
  {
    genre: '说唱',
    pattern: /说唱|rap|rapper|嘻哈|R&B|melody|freestyle|押韵|beat/i,
    query: /说唱|rap/i,
  },
  {
    genre: '摇滚/乐队',
    pattern: /摇滚|乐队|贝斯|架子鼓|Live现场|现场版|Beyond|五月天|痛仰|新裤子|逃跑计划|草东|万能青年旅店/i,
    query: /摇滚|乐队/i,
  },
  {
    genre: '民谣/治愈',
    pattern: /民谣|治愈|温柔|抒情|钢琴|纯音乐|轻音乐|摇篮|安眠|吉他弹唱|木吉他/i,
    query: /民谣|治愈/i,
  },
  {
    genre: '电子/舞曲',
    pattern: /电子|电音|DJ|Remix|舞曲|Disco|House|Techno|劲爆|卡点|摇子|倍速|BPM|Mashup/i,
    query: /电子|舞曲|电音/i,
  },
  {
    genre: '流行',
    pattern: /华语|国语|中文|流行|热歌|抖音|经典|情歌|伤感|甜歌|OST|影视|电影|电视剧/i,
    query: /华语|流行|热歌/i,
  },
];

function classifyCoverGenre(song, videos) {
  const scores = new Map();
  const add = (genre, weight) => scores.set(genre, (scores.get(genre) || 0) + weight);
  for (const video of videos) {
    const text = `${video.title} ${(video.tags || []).join(' ')} ${video.query || ''}`;
    for (const rule of COVER_GENRE_RULES) {
      if (rule.query.test(video.query || '')) add(rule.genre, 4);
      if (rule.pattern.test(text)) add(rule.genre, 1);
    }
  }
  const songText = `${song.song} ${song.artist || ''}`;
  for (const rule of COVER_GENRE_RULES) {
    if (rule.pattern.test(songText)) add(rule.genre, 2);
  }
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  return ranked[0]?.[0] || '流行';
}

function aggregateCoverSongs(videos, source) {
  const songs = new Map();
  for (const video of videos) {
    for (const song of video.songs) {
      const key = songKey(song);
      if (!key) continue;
      const existing = songs.get(key) || {
        key,
        song: canonicalSongName(song),
        artist: ARTIST_BY_SONG_KEY.has(key) ? ARTIST_BY_SONG_KEY.get(key) : null,
        count: 0,
        views: 0,
        maxViews: 0,
        videos: [],
        kinds: new Map(),
        source,
      };
      existing.count += 1;
      existing.views += video.views;
      existing.maxViews = Math.max(existing.maxViews, video.views);
      existing.videos.push(video);
      existing.kinds.set(video.coverKind, (existing.kinds.get(video.coverKind) || 0) + 1);
      songs.set(key, existing);
    }
  }
  return [...songs.values()]
    .map((song) => {
      const topVideos = [...song.videos]
        .sort((a, b) => b.views - a.views)
        .slice(0, COVER_SONG_VIDEO_SAMPLES)
        .map((video) => ({
          bvid: video.bvid,
          title: video.title,
          cover: video.cover,
          author: video.author,
          views: video.views,
          likes: video.likes,
          duration: video.duration,
          pubdate: video.pubdate,
          url: video.url,
          coverKind: video.coverKind,
          tags: video.tags,
          query: video.query,
        }));
      const kindCount = [...song.kinds.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '翻唱';
      return {
        key: song.key,
        song: song.song,
        artist: song.artist,
        count: song.count,
        views: song.views,
        maxViews: song.maxViews,
        kind: kindCount,
        genre: classifyCoverGenre(song, song.videos),
        topVideo: topVideos[0] || null,
        videos: topVideos,
      };
    })
    .sort((a, b) => b.views - a.views);
}

function buildCoverData(allItems, vtuberItems, lookup) {
  const makeVideo = (item, query) => {
    const video = normalizeVideo(item, lookup, { query, requireCover: true });
    if (COVER_TAG_REJECT.test(video.tags.join(' '))) return null;
    const songs = extractSongNames(video.title, query, video.tags, lookup);
    if (!songs.length) return null;
    const text = `${video.title} ${video.tags.join(' ')} ${query}`;
    if (!isCoverText(text)) return null;
    return {
      ...video,
      songs,
      coverKind: isParodyText(text) ? '整活' : '翻唱',
    };
  };

  const allVideos = uniqueVideos(
    allItems
      .map((item) => makeVideo(item, item.__query || '翻唱'))
      .filter(Boolean)
      .filter((video) => video.views >= MIN_COVER_VIEWS)
      .filter((video) => video.pubdate >= cutoffSec && video.pubdate <= endSec + 300),
  ).sort((a, b) => b.views - a.views);

  const vtuberVideos = uniqueVideos(
    vtuberItems
      .map((item) => makeVideo(item, item.__query || '虚拟主播 歌回'))
      .filter(Boolean)
      .filter((video) => video.views >= MIN_VTUBER_COVER_VIEWS)
      .filter((video) => video.pubdate >= cutoffSec && video.pubdate <= endSec + 300)
      .filter((video) => {
        const text = `${video.title} ${video.tags.join(' ')} ${video.description}`;
        return isVirtualText(text) || Boolean(video.streamer);
      }),
  ).sort((a, b) => b.views - a.views);

  const allSongs = aggregateCoverSongs(allVideos, 'bilibili_all').slice(0, COVER_SONG_LIMIT);
  const vtuberSongs = aggregateCoverSongs(vtuberVideos, 'vtuber').slice(0, VTUBER_COVER_SONG_LIMIT);
  const genreStats = [...new Set([...COVER_GENRES, ...allSongs.map((song) => song.genre)])]
    .map((genre) => {
      const songs = allSongs.filter((song) => song.genre === genre);
      return {
        genre,
        songs: songs.length,
        count: songs.reduce((total, song) => total + song.count, 0),
        views: songs.reduce((total, song) => total + song.views, 0),
      };
    })
    .filter((item) => item.songs > 0)
    .sort((a, b) => b.songs - a.songs || b.views - a.views);

  return {
    allSongs,
    vtuberSongs,
    genreStats,
    allVideos: allVideos.slice(0, COVER_VIDEO_LIMIT),
    vtuberVideos: vtuberVideos.slice(0, VTUBER_COVER_VIDEO_LIMIT),
  };
}

// 用于从已缓存的封面视频重新聚合歌曲（不重新请求 B站）；
// 下一次完整刷新仍会走 buildCoverData。
function buildCoverDataFromVideos(allVideos, vtuberVideos) {
  const clean = (videos) =>
    videos
      .map((video) => {
        const tags = Array.isArray(video.tags) ? video.tags : [];
        if (COVER_TAG_REJECT.test(tags.join(' '))) return null;
        const songs = extractSongNames(video.title, video.query, tags, null);
        if (!songs.length) return null;
        const text = `${video.title} ${tags.join(' ')} ${video.query || ''}`;
        if (!isCoverText(text)) return null;
        return {
          ...video,
          songs,
          coverKind: isParodyText(text) ? '整活' : '翻唱',
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.views - a.views);

  const cleanAll = clean(allVideos);
  const cleanVtuber = clean(vtuberVideos);
  const allSongs = aggregateCoverSongs(cleanAll, 'bilibili_all').slice(0, COVER_SONG_LIMIT);
  const vtuberSongs = aggregateCoverSongs(cleanVtuber, 'vtuber').slice(0, VTUBER_COVER_SONG_LIMIT);
  const genreStats = [...new Set([...COVER_GENRES, ...allSongs.map((song) => song.genre)])]
    .map((genre) => {
      const songs = allSongs.filter((song) => song.genre === genre);
      return {
        genre,
        songs: songs.length,
        count: songs.reduce((total, song) => total + song.count, 0),
        views: songs.reduce((total, song) => total + song.views, 0),
      };
    })
    .filter((item) => item.songs > 0)
    .sort((a, b) => b.songs - a.songs || b.views - a.views);

  return {
    allSongs,
    vtuberSongs,
    genreStats,
    allVideos: cleanAll.slice(0, COVER_VIDEO_LIMIT),
    vtuberVideos: cleanVtuber.slice(0, VTUBER_COVER_VIDEO_LIMIT),
  };
}

function buildVtbsRising(lookup) {
  return lookup.usable
    .filter((item) => item.rise > 0)
    .sort((a, b) => b.rise - a.rise)
    .slice(0, 8)
    .map((item) => ({
      mid: item.mid,
      uname: item.uname,
      face: item.face,
      follower: item.follower,
      rise: item.rise,
      liveStatus: item.liveStatus,
      roomid: item.roomid,
      sign: item.sign,
      url: `https://space.bilibili.com/${item.mid}`,
      vtbsUrl: `https://vtbs.moe/detail/${item.mid}`,
    }));
}

function buildVtbsDropping(lookup) {
  return lookup.usable
    .filter((item) => item.rise < 0)
    .sort((a, b) => a.rise - b.rise)
    .slice(0, 8)
    .map((item) => ({
      mid: item.mid,
      uname: item.uname,
      face: item.face,
      follower: item.follower,
      rise: item.rise,
      liveStatus: item.liveStatus,
      roomid: item.roomid,
      sign: item.sign,
      url: `https://space.bilibili.com/${item.mid}`,
      vtbsUrl: `https://vtbs.moe/detail/${item.mid}`,
    }));
}

async function main() {
  log(`开始刷新，窗口：近 ${WINDOW_DAYS} 天，切片播放门槛：${MIN_CLIP_VIEWS}`);
  await initSession();

  let vtbsInfo = [];
  let vtbsInfoOk = false;
  try {
    vtbsInfo = await fetchVtbsInfo();
    vtbsInfoOk = true;
    log(`vtbs.moe /v1/info：${vtbsInfo.length} 条`);
  } catch (error) {
    log(`vtbs.moe 刷新失败，将从旧快照沿用主播数据：${error.message}`);
  }

  let previous = null;
  try {
    previous = JSON.parse(await fs.readFile(SNAPSHOT_PATH, 'utf8'));
  } catch {
    previous = null;
  }

  if (
    !vtbsInfo.length &&
    (previous?.vtbsRising?.length || previous?.vtbsDropping?.length)
  ) {
    // 没有新 vtbs 数据时，沿用旧的主播数据用于趋势榜和急下降榜。
    const seen = new Set();
    for (const item of [
      ...(previous.vtbsRising || []),
      ...(previous.vtbsDropping || []),
    ]) {
      if (!item?.mid || seen.has(item.mid)) continue;
      seen.add(item.mid);
      vtbsInfo.push({
        mid: item.mid,
        uname: item.uname,
        face: item.face,
        follower: item.follower,
        rise: item.rise,
        liveStatus: item.liveStatus,
        roomid: item.roomid,
        sign: item.sign,
      });
    }
  }
  const lookup = buildVtbsLookup(vtbsInfo);
  const vtbsTotal = vtbsInfoOk ? lookup.usable.length : Number(previous?.vtbsStats?.total ?? lookup.usable.length);
  const vtbsLiveNow = vtbsInfoOk
    ? lookup.usable.filter((item) => item.liveStatus === 1).length
    : Number(previous?.vtbsStats?.liveNow ?? 0);

  const clipQueryPlan = [
    { keyword: '虚拟主播 切片', pages: 2 },
    { keyword: '虚拟主播 歌切', pages: 1 },
    { keyword: '虚拟UP主 切片', pages: 1 },
    { keyword: 'VUP 切片', pages: 1 },
  ];
  const memeQueryPlan = [{ keyword: '虚拟主播 梗', pages: 1 }];

  const searchCache = new Map();
  async function getSearch(keyword, pages, windowOptions = null) {
    const rangeKey = windowOptions
      ? `${windowOptions.beginSec}-${windowOptions.endSec}`
      : 'default';
    const cacheKey = `${keyword}::${pages}::${rangeKey}`;
    if (searchCache.has(cacheKey)) return searchCache.get(cacheKey);
    const promise = searchMany(keyword, pages, windowOptions || {});
    searchCache.set(cacheKey, promise);
    return promise;
  }

  const clipResults = [];
  for (const query of clipQueryPlan) {
    try {
      const items = await getSearch(query.keyword, query.pages);
      clipResults.push({ keyword: query.keyword, items });
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`切片查询「${query.keyword}」失败：${error.message}`);
    }
  }

  const coverItemsAll = [];
  for (const query of COVER_GENRE_QUERY_PLAN) {
    try {
      const items = await getSearch(query.keyword, query.pages);
      coverItemsAll.push(...items.map((item) => ({ ...item, __query: query.keyword })));
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`翻唱查询「${query.keyword}」失败：${error.message}`);
    }
  }

  const vtuberCoverItemsRaw = [];
  for (const query of VTUBER_COVER_QUERY_PLAN) {
    try {
      const items = await getSearch(query.keyword, query.pages);
      vtuberCoverItemsRaw.push(...items.map((item) => ({ ...item, __query: query.keyword })));
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`V圈歌回查询「${query.keyword}」失败：${error.message}`);
    }
  }

  let memeItems = [];
  try {
    memeItems = await getSearch(memeQueryPlan[0].keyword, memeQueryPlan[0].pages);
    await sleep(REQUEST_GAP_MS);
  } catch (error) {
    log(`梗视频查询失败：${error.message}`);
  }

  let hotSearch = [];
  try {
    hotSearch = await fetchHotSearch();
    log(`Bilibili 热搜：${hotSearch.length} 条`);
  } catch (error) {
    log(`热搜刷新失败：${error.message}`);
  }

  const newsPromise = fetchAllNews().catch((error) => {
    log(`社区资讯刷新异常：${error.message}`);
    return [];
  });

  const clips = buildClips(clipResults, lookup);
  if (clips.length < 10) {
    throw new Error(`切片数据不足（仅 ${clips.length} 条），保留旧快照以避免展示坏数据`);
  }

  const clipSongItems = clipResults.find((result) => result.keyword === '虚拟主播 歌切')?.items || [];
  const vtuberCoverItems = [
    ...clipSongItems.map((item) => ({ ...item, __query: '虚拟主播 歌切' })),
    ...vtuberCoverItemsRaw,
  ];
  const covers = buildCoverData(coverItemsAll, vtuberCoverItems, lookup);
  const memeVideos = buildMemeVideos(memeItems, lookup);
  const trends = buildTrends(clips, memeVideos);
  const vtbsRising = buildVtbsRising(lookup);
  const vtbsDropping = vtbsInfoOk
    ? buildVtbsDropping(lookup)
    : previous?.vtbsDropping?.length
      ? previous.vtbsDropping
      : buildVtbsDropping(lookup);

  const burstNowSec = Math.floor(Date.now() / 1000);
  const burstRanges = Object.fromEntries(
    BURST_WINDOWS.map((window) => [
      window.id,
      {
        ...window,
        beginSec: burstNowSec - window.seconds,
        endSec: burstNowSec,
      },
    ]),
  );
  const burstResults = { '24h': [], '7d': [] };
  for (const query of BURST_QUERY_PLAN) {
    const range = burstRanges[query.window];
    try {
      const items = await getSearch(query.keyword, query.pages, range);
      burstResults[query.window].push({ keyword: query.keyword, items });
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`爆款查询「${query.window}/${query.keyword}」失败：${error.message}`);
    }
  }
  const burst24h = buildBurstVideos(burstResults['24h'], lookup, '24h', burstRanges['24h']);
  const burst7d = buildBurstVideos(burstResults['7d'], lookup, '7d', burstRanges['7d']);

  const netMemeRange = {
    beginSec: burstNowSec - NET_MEME_WINDOW_DAYS * 86400,
    endSec: burstNowSec,
  };
  const netMemeItems = [];
  for (const query of NET_MEME_QUERY_PLAN) {
    try {
      const items = await getSearch(query.keyword, query.pages, netMemeRange);
      netMemeItems.push(...items);
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`网络热梗查询「${query.keyword}」失败：${error.message}`);
    }
  }

  const animeRanges = Object.fromEntries(
    ANIME_WINDOWS.map((window) => [
      window.id,
      { ...window, beginSec: burstNowSec - window.seconds, endSec: burstNowSec },
    ]),
  );
  const animeResults = { '7d': [], '30d': [] };
  for (const query of ANIME_QUERY_PLAN) {
    const range = animeRanges[query.window];
    try {
      const items = await getSearch(query.keyword, query.pages, range);
      animeResults[query.window].push({ keyword: query.keyword, items });
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`二次元热点查询「${query.window}/${query.keyword}」失败：${error.message}`);
    }
  }

  const toolRange = {
    beginSec: burstNowSec - TOOL_WINDOW_DAYS * 86400,
    endSec: burstNowSec,
  };
  const toolResults = [];
  for (const query of TOOL_QUERY_PLAN) {
    try {
      const items = await getSearch(query.keyword, query.pages, toolRange);
      toolResults.push({ query, items });
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`直播工具/素材查询「${query.keyword}」失败：${error.message}`);
    }
  }

  const topVtuberRange = {
    beginSec: burstNowSec - TOP_VTUBER_WINDOW_DAYS * 86400,
    endSec: burstNowSec,
  };
  const topVtuberResults = [];
  for (const query of TOP_VTUBER_QUERY_PLAN) {
    try {
      const items = await getSearch(query.keyword, query.pages, topVtuberRange);
      topVtuberResults.push({ keyword: query.keyword, items });
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`VTuber Top100 查询「${query.keyword}」失败：${error.message}`);
    }
  }

  const remakeRanges = Object.fromEntries(
    REMAKE_WINDOWS.map((window) => [
      window.id,
      { ...window, beginSec: burstNowSec - window.seconds, endSec: burstNowSec },
    ]),
  );
  const remakeResults = { '7d': [], '30d': [] };
  for (const query of REMAKE_QUERY_PLAN) {
    const range = remakeRanges[query.window];
    try {
      const items = await getSearch(query.keyword, query.pages, range);
      remakeResults[query.window].push({ keyword: query.keyword, items });
      await sleep(REQUEST_GAP_MS);
    } catch (error) {
      log(`翻拍潜力查询「${query.window}/${query.keyword}」失败：${error.message}`);
    }
  }

  let biliPopularItems = [];
  try {
    biliPopularItems = await fetchBiliPopular();
    log(`B站热门：${biliPopularItems.length} 条`);
  } catch (error) {
    log(`B站热门获取失败：${error.message}`);
  }
  let douyinHot = [];
  try {
    douyinHot = await fetchDouyinHot();
    log(`抖音热榜：${douyinHot.length} 条`);
  } catch (error) {
    log(`抖音热榜获取失败：${error.message}`);
  }
  const douyinQueries = selectDouyinHotQueries(douyinHot, 4);
  if (biliPopularItems.length) {
    for (const window of REMAKE_WINDOWS) {
      remakeResults[window.id].push({ keyword: 'B站热门', source: 'B站热门', items: biliPopularItems });
    }
  }
  for (const window of REMAKE_WINDOWS) {
    for (const hot of douyinQueries) {
      const keyword = `${hot.word} 小剧场`;
      try {
        const items = await getSearch(keyword, 1, remakeRanges[window.id]);
        remakeResults[window.id].push({
          keyword: `抖音热词：${hot.word}`,
          source: '抖音热词',
          items,
        });
        await sleep(REQUEST_GAP_MS);
      } catch (error) {
        log(`抖音热词「${window.id}/${hot.word}」查询失败：${error.message}`);
      }
    }
  }

  const netMemes = buildNetMemes(netMemeItems, lookup);
  const anime = buildAnime(animeResults, lookup, hotSearch);
  const liveTools = buildTools(toolResults, lookup);
  const topVtuberData = buildTopVtuber(topVtuberResults, lookup);
  const topVtuber = topVtuberData.byViews;
  const topVtuberByLikes = topVtuberData.byLikes;
  const remake = buildRemake(remakeResults, lookup);
  remake.douyinHot = douyinHot.slice(0, 8);
  remake.douyinQueries = douyinQueries.map((item) => item.word);
  const news = await newsPromise;

  let memes = [];
  try {
    memes = JSON.parse(await fs.readFile(MEMES_PATH, 'utf8'));
  } catch (error) {
    log(`梗百科读取失败：${error.message}`);
  }

  const generatedAt = new Date();
  const streamerCount = new Set(
    clips.map((clip) => clip.streamer?.name || clip.author.name).filter(Boolean),
  ).size;

  const snapshot = {
    meta: {
      app: 'V圈雷达',
      version: 4,
      generatedAt: generatedAt.toISOString(),
      generatedAtLabel: formatGeneratedLabel(generatedAt),
      windowDays: WINDOW_DAYS,
      minClipViews: MIN_CLIP_VIEWS,
      minCoverViews: MIN_COVER_VIEWS,
      minVtuberCoverViews: MIN_VTUBER_COVER_VIEWS,
      minBurstViews: MIN_BURST_VIEWS,
      newsMaxAgeDays: NEWS_MAX_AGE_DAYS,
      timezone: 'Asia/Shanghai',
      note: 'B站公开接口仅提供当前总播放量。切片按“近30天发布、当前总播放≥1万”筛选；爆款按“近24小时/7天发布、当前总播放≥10万”筛选，二者都不是“新增播放量”。',
      burstNote:
        '爆款榜含主播账号发布、切片与二创；“当前总播放”来自 B站搜索接口，不是实时新增播放。',
      newsNote:
        '资讯为 NGA / 百度贴吧 公开帖子索引，附首帖摘要，来源逐条标注；不代表本工具证实内容。已过滤隐私/开盒相关词条。',
      netMemeNote:
        '网络热梗来自 B站近30天高播放的“网络热梗/热梗科普”视频，是内容雷达，不是全网完整梗词典。',
      animeNote:
        '二次元热点来自 B站近7天/30天高播放的二次元、动漫、新番相关视频；热搜为 B站全站热搜筛选，标签雷达统计近30天视频标签出现次数；不是官方榜单。',
      topVtuberNote:
        '仅统计上传者匹配 vtbs 主播库的近30天视频；可切换“按当前总播放”与“按当前点赞”两个独立 Top100；不限于切片；当前总播放不是窗口新增播放。',
      coverNote:
        '翻唱雷达按近30天发布视频的当前总播放聚合；全站翻唱 5,000+、V圈歌回 2,000+；已过滤明显不是歌曲的填词二创、游戏梗和合集标题。同一歌曲可能包含翻唱、歌回和二创版本；歌风由标题、标签与检索词启发式归类，不是官方音乐分类。',
      remakeNote:
        '翻拍潜力来自 B站近7天/30天高播放短视频搜索 + B站热门 + 抖音热榜热词；默认只展示 7天≥30万/30天≥100万播放、时长≤90秒、无舞蹈/大动作，且命中真人小剧场/剧情/整活/全网梗等内容信号的高传播选题；允许真人小剧场，不代表平台推荐。',
      toolsNote:
        '直播工具/素材来自 B站近3个月（90天）相关教程与展示视频；每个分类保留头部内容，按当前播放排序；并统计近3个月常发工具/素材的UP主。第三方插件与下载请自行确认安全。',
      uidNote:
        'UID 查询支持最多 20 位数字；资料来自 B站公开空间/直播间接口。弹幕分两层：当前开播直播间的 5 秒实时抽样，以及 TA 最近公开直播回放/投稿视频的弹幕哈希检索（可指定 BVID）。B站不公开按 UID 查询全站历史弹幕，检索结果只覆盖扫描到的公开视频；Laplace/Danmakus 入口保留。',
      refreshHint:
        '服务端每 30 分钟尝试自动刷新（一次全量约 12-15 分钟）；主播 UID 查询按需请求 B站公开接口；也可运行 node scripts/refresh.mjs',
    },
    stats: {
      clips: clips.length,
      streamers: streamerCount,
      clipQueries: clipQueryPlan.length,
      burstQueries: BURST_QUERY_PLAN.length,
      burst24h: burst24h.length,
      burst7d: burst7d.length,
      news: news.length,
      newsNga: news.filter((item) => item.platform === 'nga').length,
      newsTieba: news.filter((item) => item.platform === 'tieba').length,
      hotSearch: hotSearch.length,
      trendTerms: trends.length,
      coverSongs: covers.allSongs.length,
      vtuberCoverSongs: covers.vtuberSongs.length,
      coverGenres: covers.genreStats.length,
      netMemes: netMemes.length,
      anime7d: anime.windows['7d'].length,
      anime30d: anime.windows['30d'].length,
      toolVideos: liveTools.tools.length,
      toolAssets: liveTools.assets.length,
      toolAuthors: liveTools.toolAuthors.length,
      assetAuthors: liveTools.assetAuthors.length,
      topVtuber: topVtuber.length,
      topVtuberByLikes: topVtuberByLikes.length,
      remake7d: remake.windows['7d'].length,
      remake30d: remake.windows['30d'].length,
      remakeVtuber7d: remake.vtuberWindows['7d'].length,
      remakeVtuber30d: remake.vtuberWindows['30d'].length,
      douyinHot: douyinHot.length,
      vtbsTotal,
      vtbsLiveNow,
      vtbsRising: vtbsRising.length,
      vtbsDropping: vtbsDropping.length,
    },
    clips,
    hotSearch,
    trends,
    memeVideos,
    netMemes,
    anime,
    liveTools,
    topVtuber,
    topVtuberByLikes,
    remake,
    vtbsRising,
    vtbsDropping,
    vtbsStats: {
      total: vtbsTotal,
      liveNow: vtbsLiveNow,
      rising: vtbsRising.length,
      dropping: vtbsDropping.length,
      fresh: vtbsInfoOk,
      source: 'https://api.vtbs.moe/v1/info',
    },
    burst: {
      minViews: MIN_BURST_VIEWS,
      generatedAt: generatedAt.toISOString(),
      windows: {
        '24h': burst24h,
        '7d': burst7d,
      },
      note: '近24小时/7天发布且当前总播放≥10万；含主播账号发布、切片与二创。',
    },
    news,
    covers: {
      all: covers.allSongs,
      vtuber: covers.vtuberSongs,
      genreStats: covers.genreStats,
      videos: covers.allVideos,
      vtuberVideos: covers.vtuberVideos,
    },
    memes,
    sources: [
      {
        name: 'Bilibili 搜索公开接口',
        url: 'https://api.bilibili.com/x/web-interface/search/type',
        note: '切片、翻唱/V圈歌回、爆款榜、Top100（播放/点赞）、网络热梗、二次元热点、直播工具/素材与常发UP主、翻拍潜力与 B 站热搜',
      },
      {
        name: 'Bilibili 直播/空间公开接口',
        url: 'https://live.bilibili.com/',
        note: 'UID 查询当前直播状态、人气、本场数据与短时实时弹幕抽样；不是历史累计',
      },
      {
        name: 'vtbs.moe 开放 API',
        url: 'https://vtbs.moe/dd',
        note: '虚拟主播名单、24 小时粉丝变化、急上升与急下降榜（/v1/info）',
      },
      {
        name: 'NGA · Vtuber综合讨论区',
        url: 'https://nga.178.com/thread.php?fid=-60204499',
        note: '社区资讯标题、首帖摘要与链接，来源逐条标注',
      },
      {
        name: '百度贴吧 · V吧 / 虚拟主播吧',
        url: 'https://tieba.baidu.com/f?kw=v',
        note: '社区资讯标题、首帖摘要与链接，来源逐条标注',
      },
      {
        name: 'Laplace / Danmakus',
        url: 'https://laplace.live/',
        note: '统计 API 当前返回 410 / 域名无法访问；UID 查询改用 B站公开接口，入口保留',
        status: 'unavailable',
      },
    ],
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${SNAPSHOT_PATH}.tmp`;
  await fs.writeFile(tempPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  await fs.rename(tempPath, SNAPSHOT_PATH);
  log(
    `快照已写入：${clips.length} 条切片 / 24h 爆款 ${burst24h.length} / 7天爆款 ${burst7d.length} / 资讯 ${news.length} / 急上升 ${vtbsRising.length}+急下降 ${vtbsDropping.length} / 网络热梗 ${netMemes.length} / 二次元 7d ${anime.windows['7d'].length}+30d ${anime.windows['30d'].length} / 工具 ${liveTools.tools.length}+素材 ${liveTools.assets.length}（常发UP主 ${liveTools.toolAuthors.length}+${liveTools.assetAuthors.length}） / Top100 播放 ${topVtuber.length}+点赞 ${topVtuberByLikes.length} / 翻唱 全站 ${covers.allSongs.length}+V圈 ${covers.vtuberSongs.length}（实例 ${covers.allVideos.length}+${covers.vtuberVideos.length}，歌风 ${covers.genreStats.length}） / 翻拍 7d ${remake.windows['7d'].length}（V圈 ${remake.vtuberWindows['7d'].length}）+30d ${remake.windows['30d'].length}（V圈 ${remake.vtuberWindows['30d'].length}）`,
  );
  return snapshot;
}

export {
  main as refreshSnapshot,
  SNAPSHOT_PATH,
  extractSongNames,
  buildCoverDataFromVideos,
  isVtuberFriendlyRemake,
};

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((error) => {
    console.error(`[refresh] 刷新失败：${error.stack || error.message}`);
    process.exitCode = 1;
  });
}
