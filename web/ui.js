const ICON_PATHS = {
  home: '<path d="M3 10.8 12 3l9 7.8"/><path d="M5.5 9.7V20h13V9.7"/><path d="M9.8 20v-5.6h4.4V20"/>',
  clips: '<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  hot: '<path d="M12 22c4.2 0 7-2.7 7-6.6 0-3.2-2.3-5.1-3.8-7.3-.9-1.3-1.4-2.6-1.2-4.1-2.8 1.5-4.5 3.8-4.5 6.2 0 .7.1 1.2.3 1.8-1.1-.3-1.9-1-2.5-1.9C5.8 12 5 13.5 5 15.4 5 19.3 7.8 22 12 22Z"/>',
  covers: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c.8-4 3.6-6 7.5-6s6.7 2 7.5 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bookmark:
    '<path d="M6.5 4.5h11a1 1 0 0 1 1 1V21l-6.5-4.2L5.5 21V5.5a1 1 0 0 1 1-1Z"/>',
  play: '<path d="m8.5 6.5 9 5.5-9 5.5v-11Z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  message:
    '<path d="M21 11.5a8.5 8.5 0 0 1-9.5 8.4H8l-4 2v-4.2A8.5 8.5 0 0 1 12 3h.5A8.5 8.5 0 0 1 21 11.5Z"/>',
  heart:
    '<path d="M20.8 5.9a5.2 5.2 0 0 0-7.4 0L12 7.3l-1.4-1.4a5.2 5.2 0 0 0-7.4 7.4L12 22l8.8-8.7a5.2 5.2 0 0 0 0-7.4Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  external:
    '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  sparkle:
    '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
  refresh:
    '<path d="M20 11a8 8 0 0 0-14.7-4.6L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0 0 14.7 4.6L21 15"/><path d="M21 20v-5h-5"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  arrowUp: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h7"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/>',
  install: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 14h10l1-14"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.1 7.5 9.5 4.4-1.4 7.5-5.1 7.5-9.5V6L12 3Z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/>',
  radio:
    '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4"/><path d="M4.9 4.9a10 10 0 0 0 0 14.2"/><path d="M19.1 4.9a10 10 0 0 1 0 14.2"/>',
  bolt: '<path d="M13 2 5 13.5h6L10 22l8-11.5h-6L13 2Z"/>',
  tools:
    '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.8 2.8-2.1-2.1 2.8-2.8Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m4.9 19.1 1.4-1.4"/><path d="m17.7 6.3 1.4-1.4"/>',
  moon: '<path d="M20.5 15.2A8.5 8.5 0 0 1 8.8 3.5 8.5 8.5 0 1 0 20.5 15.2Z"/>',
};

export const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function icon(name, className = '', filled = false) {
  const body = ICON_PATHS[name] || '';
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function brandMark(className = 'brand-mark') {
  return `<span class="${className}" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none">
    <circle cx="24" cy="24" r="18" stroke="currentColor" stroke-opacity=".18"/>
    <circle cx="24" cy="24" r="11" stroke="currentColor" stroke-opacity=".13"/>
    <path d="M17 13.5 23 34.5" stroke="#d7ff62" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M31 13.5 25 34.5" stroke="#f5f7fb" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="34.5" cy="16" r="2.2" fill="#ff6fb7"/>
  </svg></span>`;
}

export function safeUrl(value, fallback = '') {
  if (!value) return fallback;
  try {
    const url = new URL(value, window.location.origin);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    // 忽略无效地址
  }
  return fallback;
}

export function formatCount(value) {
  const number = Number(value) || 0;
  if (number >= 100_000_000) return `${(number / 100_000_000).toFixed(1).replace(/\.0$/, '')}亿`;
  if (number >= 10_000) {
    const tenThousand = number / 10_000;
    const digits = tenThousand >= 1000 ? 0 : 1;
    return `${tenThousand.toFixed(digits).replace(/\.0$/, '')}万`;
  }
  return number.toLocaleString('zh-CN');
}

export function formatRise(value) {
  const number = Number(value) || 0;
  return `${number >= 0 ? '+' : ''}${number.toLocaleString('zh-CN')}`;
}

export function formatDate(timestamp) {
  const ms = Number(timestamp) > 1e12 ? Number(timestamp) : Number(timestamp) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return '时间未知';
  const date = new Date(ms);
  const currentYear = new Date().getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return date.getFullYear() === currentYear ? `${month}月${day}日` : `${date.getFullYear()}年${month}月${day}日`;
}

export function formatDateTime(timestamp) {
  const ms = Number(timestamp) > 1e12 ? Number(timestamp) : Number(timestamp) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return '时间未知';
  const date = new Date(ms);
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${formatDate(ms)} ${hour}:${minute}`;
}

export function timeAgo(timestamp, nowMs = Date.now()) {
  const ms = Number(timestamp) * 1000;
  if (!Number.isFinite(ms) || ms <= 0) return '时间未知';
  const diff = Math.max(0, nowMs - ms);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < 10 * minute) return '刚刚';
  if (diff < hour) return `${Math.floor(diff / minute)}分钟前`;
  if (diff < day) return `${Math.floor(diff / hour)}小时前`;
  if (diff < 7 * day) return `${Math.floor(diff / day)}天前`;
  return formatDate(ms);
}

export function relativeIso(iso, nowMs = Date.now()) {
  const ms = Date.parse(iso || '');
  if (!Number.isFinite(ms)) return '';
  return timeAgo(ms / 1000, nowMs);
}

export function ageInHours(iso, nowMs = Date.now()) {
  const ms = Date.parse(iso || '');
  if (!Number.isFinite(ms)) return Infinity;
  return (nowMs - ms) / 3_600_000;
}

export function todayLabel(date = new Date()) {
  const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
  return `${date.getMonth() + 1}月${date.getDate()}日 · 周${weekdays[date.getDay()]}`;
}

export function avatar(src, name = 'V', size = 'sm') {
  const fallbackLetter = escapeHtml((name || 'V').trim().slice(0, 1).toUpperCase() || 'V');
  const image = src
    ? `<img src="${escapeHtml(safeUrl(src))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
    : '';
  return `<span class="avatar avatar-${size}${src ? '' : ' avatar-empty'}">${image || fallbackLetter}</span>`;
}

export function imageTag(src, alt = '', className = '', eager = false) {
  const safe = safeUrl(src);
  if (!safe) return `<span class="media-empty ${className}" aria-hidden="true"></span>`;
  return `<img class="${className}" src="${escapeHtml(safe)}" alt="${escapeHtml(alt)}" ${eager ? '' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer">`;
}
