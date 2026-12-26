#!/usr/bin/env node
/**
 * V圈雷达 本地服务
 *  - 静态托管 web/ 下的 PWA
 *  - /api/snapshot 提供已生成的快照
 *  - /api/uid 按需查询 B 站 UID 的公开直播/弹幕数据
 *  - 每 30 分钟尝试自动刷新一次快照，失败则保留旧快照
 */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { refreshSnapshot, SNAPSHOT_PATH } from './scripts/refresh.mjs';
import { fetchUidData } from './scripts/uid.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const WEB_ROOT = path.join(ROOT, 'web');
const APK_PATH = path.join(ROOT, 'dist', 'VRadar-android-1.0.0.apk');
const APK_NAME = 'VRadar-android-1.0.0.apk';
const PORT = Number(process.env.PORT) || 5178;
const HOST = process.env.HOST || '0.0.0.0';
const AUTO_REFRESH = process.env.VRADAR_NO_AUTO_REFRESH !== '1';
const TRUST_PROXY = process.env.VRADAR_TRUST_PROXY === '1';
const UID_RATE_LIMIT = positiveInt(process.env.VRADAR_UID_RATE_LIMIT, 6);
const API_RATE_LIMIT = positiveInt(process.env.VRADAR_API_RATE_LIMIT, 120);
const UID_MAX_INFLIGHT = positiveInt(process.env.VRADAR_UID_MAX_INFLIGHT, 3);
const RATE_WINDOW_MS = 60 * 1000;
const SNAPSHOT_TTL_MS = 30 * 60 * 1000;
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const UID_CACHE_TTL_MS = 2 * 60 * 1000;
const rateBuckets = new Map();
let uidInflight = 0;

const MIME = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
]);

let snapshot = null;
let snapshotLoadedAt = 0;
let refreshing = false;
let refreshTimer = null;
const uidCache = new Map();
const uidInFlight = new Map();

const now = () => Date.now();

function log(...args) {
  console.log(`[server] ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`, ...args);
}

function positiveInt(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

async function servePolicy(req, res, filename) {
  try {
    const raw = await fs.readFile(path.join(WEB_ROOT, filename), 'utf8');
    const email = String(process.env.VRADAR_CONTACT_EMAIL || '').trim();
    const contact = email
      ? `<a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`
      : '部署者尚未配置联系邮箱';
    const body = Buffer.from(raw.replaceAll('{{CONTACT}}', contact));
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': body.length,
      'Cache-Control': 'no-cache',
    });
    res.end(body);
  } catch {
    return sendText(res, 404, 'Policy page not found');
  }
}

function clientIp(req) {
  if (TRUST_PROXY) {
    // 只取代理追加的最后一段，避免客户端伪造 X-Forwarded-For 的第一段绕过限流。
    // Caddy、Cloudflare Tunnel、Tunnelmole 都会把真实客户端 IP 放在最后一段。
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const parts = String(forwarded)
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
      if (parts.length) return parts[parts.length - 1];
    }
  }
  return req.socket.remoteAddress || 'unknown';
}

function applySecurityHeaders(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; font-src 'self' data:; worker-src 'self'; manifest-src 'self'"
  );
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  if (proto === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  }
}

function rateLimit(req, res, name, limit, windowMs = RATE_WINDOW_MS) {
  const key = `${name}:${clientIp(req)}`;
  const current = now();
  let bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= current) {
    bucket = { count: 0, resetAt: current + windowMs };
    rateBuckets.set(key, bucket);
  }
  bucket.count += 1;

  const remaining = Math.max(0, limit - bucket.count);
  res.setHeader('X-RateLimit-Limit', String(limit));
  res.setHeader('X-RateLimit-Remaining', String(remaining));
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

  if (bucket.count > limit) {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil((bucket.resetAt - current) / 1000))));
    sendJson(res, 429, { ok: false, error: '请求太频繁，请稍后再试' });
    return false;
  }
  return true;
}

const rateCleanupTimer = setInterval(() => {
  const current = now();
  for (const [key, bucket] of rateBuckets) {
    if (bucket.resetAt <= current) rateBuckets.delete(key);
  }
}, 5 * 60 * 1000);
rateCleanupTimer.unref?.();

async function readSnapshot() {
  try {
    const raw = await fs.readFile(SNAPSHOT_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.clips)) throw new Error('快照缺少 clips');
    snapshot = parsed;
    snapshotLoadedAt = now();
    return parsed;
  } catch (error) {
    if (!snapshot) log(`读取快照失败：${error.message}`);
    return snapshot;
  }
}

function snapshotAge() {
  if (!snapshot?.meta?.generatedAt) return Infinity;
  const ts = Date.parse(snapshot.meta.generatedAt);
  return Number.isFinite(ts) ? now() - ts : Infinity;
}

async function maybeRefresh(force = false) {
  if (!AUTO_REFRESH || refreshing) return;
  if (!force && snapshotAge() < SNAPSHOT_TTL_MS) return;
  refreshing = true;
  log('开始后台刷新数据快照…');
  try {
    const fresh = await refreshSnapshot();
    snapshot = fresh;
    snapshotLoadedAt = now();
    log(`数据刷新完成：${fresh.meta.generatedAtLabel}`);
  } catch (error) {
    log(`自动刷新失败，继续使用旧快照：${error.message}`);
  } finally {
    refreshing = false;
  }
}

async function queryUid(uid, bvid = '') {
  const key = bvid ? `${uid}:${bvid}` : String(uid);
  const cached = uidCache.get(key);
  if (cached && cached.expiresAt > now()) return cached.data;
  if (uidInFlight.has(key)) return uidInFlight.get(key);
  if (uidInflight >= UID_MAX_INFLIGHT) {
    const busy = new Error('查询队列已满，请稍后再试');
    busy.status = 429;
    throw busy;
  }

  uidInflight += 1;
  const pending = fetchUidData(uid, bvid)
    .then((data) => {
      uidCache.set(key, { data, expiresAt: now() + UID_CACHE_TTL_MS });
      for (const [cacheKey, entry] of uidCache) {
        if (uidCache.size <= 60) break;
        if (entry.expiresAt <= now() || uidCache.size > 60) uidCache.delete(cacheKey);
      }
      return data;
    })
    .finally(() => {
      uidInflight -= 1;
      uidInFlight.delete(key);
    });
  uidInFlight.set(key, pending);
  return pending;
}

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload));
  const acceptsGzip = /gzip/i.test(res.req.headers['accept-encoding'] || '');
  if (acceptsGzip) {
    const compressed = zlib.gzipSync(body);
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': compressed.length,
      'Content-Encoding': 'gzip',
      'Cache-Control': 'no-store',
      'Vary': 'Accept-Encoding',
    });
    res.end(compressed);
  } else {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': body.length,
      'Cache-Control': 'no-store',
    });
    res.end(body);
  }
}

function sendText(res, status, text, contentType = 'text/plain; charset=utf-8') {
  const body = Buffer.from(text);
  res.writeHead(status, {
    'Content-Type': contentType,
    'Content-Length': body.length,
    'Cache-Control': 'no-cache',
  });
  res.end(body);
}

function safeStaticPath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const relative = decoded.replace(/^\/+/, '');
  const resolved = path.resolve(WEB_ROOT, relative);
  if (resolved !== WEB_ROOT && !resolved.startsWith(`${WEB_ROOT}${path.sep}`)) return null;
  return resolved;
}

async function serveStatic(req, res, url) {
  let pathname = url.pathname;
  if (pathname === '/') pathname = '/index.html';

  let filePath = safeStaticPath(pathname);
  if (!filePath) return sendText(res, 400, 'Bad request');

  let stat;
  try {
    stat = await fs.stat(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stat = await fs.stat(filePath);
    }
  } catch {
    // 允许 /clips 这类前端路由回退到 index.html。
    if (!path.extname(pathname)) {
      filePath = path.join(WEB_ROOT, 'index.html');
      try {
        stat = await fs.stat(filePath);
      } catch {
        return sendText(res, 404, 'Not found');
      }
    } else {
      return sendText(res, 404, 'Not found');
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME.get(ext) || 'application/octet-stream';
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag });
    return res.end();
  }

  let body = await fs.readFile(filePath);
  const headers = {
    'Content-Type': contentType,
    'ETag': etag,
    'Cache-Control':
      ext === '.html' ||
      ext === '.js' ||
      ext === '.mjs' ||
      ext === '.css' ||
      ext === '.webmanifest' ||
      filePath.endsWith('sw.js')
        ? 'no-cache'
        : 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };

  const isText = /^(text\/|application\/json|application\/manifest|image\/svg)/.test(contentType);
  const acceptsGzip = /gzip/i.test(req.headers['accept-encoding'] || '');
  if (isText && acceptsGzip) {
    body = zlib.gzipSync(body);
    headers['Content-Encoding'] = 'gzip';
    headers['Vary'] = 'Accept-Encoding';
  }
  headers['Content-Length'] = body.length;

  if (req.method === 'HEAD') {
    res.writeHead(200, headers);
    return res.end();
  }
  res.writeHead(200, headers);
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    applySecurityHeaders(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    }
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/api/health') {
      if (!rateLimit(req, res, 'health', 60)) return;
      return sendJson(res, 200, {
        ok: true,
        refreshing,
        clips: snapshot?.clips?.length || 0,
        news: snapshot?.news?.length || 0,
        burst24h: snapshot?.burst?.windows?.['24h']?.length || 0,
        burst7d: snapshot?.burst?.windows?.['7d']?.length || 0,
        netMemes: snapshot?.netMemes?.length || 0,
        anime7d: snapshot?.anime?.windows?.['7d']?.length || 0,
        anime30d: snapshot?.anime?.windows?.['30d']?.length || 0,
        tools: snapshot?.liveTools?.tools?.length || 0,
        assets: snapshot?.liveTools?.assets?.length || 0,
        toolAuthors: snapshot?.liveTools?.toolAuthors?.length || 0,
        assetAuthors: snapshot?.liveTools?.assetAuthors?.length || 0,
        topVtuber: snapshot?.topVtuber?.length || 0,
        topVtuberByLikes: snapshot?.topVtuberByLikes?.length || 0,
        remake7d: snapshot?.remake?.windows?.['7d']?.length || 0,
        remake30d: snapshot?.remake?.windows?.['30d']?.length || 0,
        remakeVtuber7d: snapshot?.remake?.vtuberWindows?.['7d']?.length || 0,
        remakeVtuber30d: snapshot?.remake?.vtuberWindows?.['30d']?.length || 0,
        coverSongs: snapshot?.covers?.all?.length || 0,
        vtuberCoverSongs: snapshot?.covers?.vtuber?.length || 0,
        coverGenres: snapshot?.covers?.genreStats?.length || 0,
        vtbsRising: snapshot?.vtbsRising?.length || 0,
        vtbsDropping: snapshot?.vtbsDropping?.length || 0,
        version: snapshot?.meta?.version || null,
        generatedAt: snapshot?.meta?.generatedAt || null,
        generatedAtLabel: snapshot?.meta?.generatedAtLabel || null,
        snapshotAgeMinutes: Number.isFinite(snapshotAge()) ? Math.round(snapshotAge() / 60000) : null,
        autoRefresh: AUTO_REFRESH,
        refreshMinutes: Math.round(SNAPSHOT_TTL_MS / 60000),
        uidCacheSize: uidCache.size,
        uidInflight,
        uidMaxInflight: UID_MAX_INFLIGHT,
        rateLimitPerMinute: UID_RATE_LIMIT,
      });
    }

    if (url.pathname === '/api/uid') {
      if (!rateLimit(req, res, 'uid', UID_RATE_LIMIT)) return;
      const uid = (url.searchParams.get('uid') || '').replace(/\D/g, '');
      if (!uid) {
        return sendJson(res, 400, { ok: false, error: '请输入 B 站 UID' });
      }
      if (uid.length > 20) {
        return sendJson(res, 400, { ok: false, error: 'UID 格式不正确（最多 20 位数字）' });
      }
      const bvidRaw = (url.searchParams.get('bvid') || '').trim();
      const bvidMatch = bvidRaw.match(/BV[0-9A-Za-z]{10}/i);
      const bvid = bvidMatch ? `BV${bvidMatch[0].slice(2)}` : '';
      if (bvidRaw && !bvid) {
        return sendJson(res, 400, { ok: false, error: 'BVID 格式不正确' });
      }
      try {
        const data = await queryUid(uid, bvid);
        return sendJson(res, 200, data);
      } catch (error) {
        const status = [400, 404, 429].includes(Number(error?.status)) ? Number(error.status) : 502;
        if (status === 429) res.setHeader('Retry-After', '10');
        log(`UID 查询失败：${error.message}`);
        return sendJson(res, status, {
          ok: false,
          error: status >= 400 && status < 500 ? error.message : '查询失败，请稍后重试',
        });
      }
    }

    if (url.pathname === '/api/snapshot') {
      if (!rateLimit(req, res, 'snapshot', API_RATE_LIMIT)) return;
      if (!snapshot) {
        return sendJson(res, 503, {
          ok: false,
          error: '数据快照尚未准备好，请稍后重试',
        });
      }
      return sendJson(res, 200, { ok: true, ...snapshot });
    }

    if (url.pathname === '/download/app.apk' || url.pathname === `/download/${APK_NAME}`) {
      if (!rateLimit(req, res, 'download', 20)) return;
      try {
        const stat = await fs.stat(APK_PATH);
        const body = await fs.readFile(APK_PATH);
        res.writeHead(200, {
          'Content-Type': 'application/vnd.android.package-archive',
          'Content-Length': stat.size,
          'Content-Disposition': `attachment; filename="${APK_NAME}"`,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        return res.end(body);
      } catch {
        return sendText(res, 404, 'APK not found');
      }
    }

    if (url.pathname.startsWith('/api/')) {
      if (!rateLimit(req, res, 'api', API_RATE_LIMIT)) return;
      return sendJson(res, 404, { ok: false, error: 'Not found' });
    }

    if (url.pathname === '/privacy' || url.pathname === '/privacy.html') {
      return await servePolicy(req, res, 'privacy.html');
    }
    if (url.pathname === '/terms' || url.pathname === '/terms.html') {
      return await servePolicy(req, res, 'terms.html');
    }

    return await serveStatic(req, res, url);
  } catch (error) {
    console.error('[server] 请求异常', error);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Server error');
    } else {
      res.end();
    }
  }
});

function lanAddresses() {
  const addresses = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const item of list || []) {
      if (item.family === 'IPv4' && !item.internal) addresses.push(item.address);
    }
  }
  return [...new Set(addresses)];
}

async function start() {
  await readSnapshot();
  if (!snapshot) {
    log('未找到数据快照，尝试先刷新一次（可能需要约 5-8 分钟）…');
    try {
      snapshot = await refreshSnapshot();
      snapshotLoadedAt = now();
    } catch (error) {
      log(`首次刷新失败：${error.message}`);
    }
  } else {
    log(`已加载快照：${snapshot.meta?.generatedAtLabel || '未知时间'}，${snapshot.clips.length} 条切片`);
    setTimeout(() => maybeRefresh(), 1200);
  }

  if (AUTO_REFRESH) {
    refreshTimer = setInterval(() => maybeRefresh(), CHECK_INTERVAL_MS);
    refreshTimer.unref?.();
  }

  server.listen(PORT, HOST, () => {
    log(`V圈雷达已启动：http://127.0.0.1:${PORT}`);
    const addrs = lanAddresses();
    if (HOST === '0.0.0.0' && addrs.length) {
      for (const addr of addrs) log(`手机/局域网可访问：http://${addr}:${PORT}`);
    }
    log(`自动刷新：${AUTO_REFRESH ? '开启（30 分钟）' : '关闭'}`);
  });
}

process.on('SIGINT', () => {
  log('收到 SIGINT，关闭服务');
  server.close(() => process.exit(0));
});
process.on('SIGTERM', () => {
  log('收到 SIGTERM，关闭服务');
  server.close(() => process.exit(0));
});

start().catch((error) => {
  console.error('[server] 启动失败', error);
  process.exit(1);
});
