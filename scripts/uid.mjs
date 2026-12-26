/**
 * UID 查询：B 站公开空间 / 直播间接口 + vtbs.moe 公开档案。
 *
 * 设计口径：
 * - 主播资料、粉丝数、投稿数来自 B 站公开空间接口；
 * - 直播状态、直播间在线人气、本场看过人数来自 B 站公开直播间接口；
 * - 弹幕只做「当前直播间实时抽样」，不是 Laplace / Danmakus 的跨场次累计统计；
 * - Laplace 的统计 API 当前返回 410，Danmakus 域名也无法访问，因此只保留入口，
 *   不在这里伪造累计弹幕/直播时长数据。
 */
import crypto from 'node:crypto';
import tls from 'node:tls';
import zlib from 'node:zlib';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const BILI_ORIGIN = 'https://api.bilibili.com';
const LIVE_ORIGIN = 'https://api.live.bilibili.com';
const VTBS_ORIGIN = 'https://api.vtbs.moe';
const DANMAKU_SAMPLE_MS = 5000;
const DANMAKU_CONNECT_TIMEOUT_MS = 4000;
const DANMAKU_MAX_MESSAGES = 24;
const UID_MAX_LENGTH = 20;
const DANMAKU_HISTORY_VIDEO_LIMIT = 3;
const DANMAKU_HISTORY_MESSAGE_LIMIT = 30;
const DANMAKU_HISTORY_XML_LIMIT = 20_000;
const DANMAKU_HISTORY_NOTE =
  'B站不提供按UID查询全站历史弹幕的公开接口；这里只扫描 TA 最近公开的直播回放/投稿视频弹幕（按UID哈希命中），也可指定一个 BVID 扫描。';
const LAPLACE_CHECK_NOTE =
  'Laplace 统计 API（ukamnads.icu/api/v2/channel）当前返回 HTTP 410，Danmakus 域名也无法访问；本查询已改用 B 站公开直播接口。';

const WBI_TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
  27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
  37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
  22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
];

let session = { cookie: '', expiresAt: 0 };
let wbi = { mixin: '', expiresAt: 0 };

class BiliError extends Error {
  constructor(message, { status = 502, code = null } = {}) {
    super(message);
    this.name = 'BiliError';
    this.status = status;
    this.code = code;
  }
}

function baseHeaders(referer) {
  return {
    'User-Agent': UA,
    'Referer': referer || 'https://www.bilibili.com/',
    'Accept': 'application/json, text/plain, */*',
    'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** B 站视频弹幕 XML 里的发送者 UID 是十进制 UID 的 CRC32（8 位 hex）。 */
function uidHash(rawUid) {
  let crc = 0xffffffff;
  const value = String(rawUid || '');
  for (let index = 0; index < value.length; index += 1) {
    crc ^= value.charCodeAt(index);
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc >>> 0).toString(16).padStart(8, '0');
}

function normalizeBvid(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const match = raw.match(/BV[0-9A-Za-z]{10}/i);
  if (!match) return '';
  const compact = match[0];
  return `BV${compact.slice(2)}`;
}

function decodeDanmakuText(value) {
  return String(value || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDanmakuClock(at) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

async function getSessionCookie(force = false) {
  if (!force && session.cookie && Date.now() < session.expiresAt) return session.cookie;
  try {
    const response = await fetch(`${BILI_ORIGIN}/x/frontend/finger/spi`, {
      headers: baseHeaders('https://www.bilibili.com/'),
      signal: AbortSignal.timeout(12_000),
    });
    const payload = await response.json();
    if (payload?.code === 0 && payload.data?.b_3) {
      session = {
        cookie: `buvid3=${payload.data.b_3}; buvid4=${encodeURIComponent(payload.data.b_4 || '')}`,
        expiresAt: Date.now() + 30 * 60 * 1000,
      };
    }
  } catch {
    // 访客 Cookie 失败不阻塞查询，B 站部分接口仍可匿名访问。
  }
  return session.cookie;
}

async function getWbiMixin(force = false) {
  if (!force && wbi.mixin && Date.now() < wbi.expiresAt) return wbi.mixin;
  const cookie = await getSessionCookie();
  const response = await fetch(`${BILI_ORIGIN}/x/web-interface/nav`, {
    headers: { ...baseHeaders('https://www.bilibili.com/'), ...(cookie ? { Cookie: cookie } : {}) },
    signal: AbortSignal.timeout(12_000),
  });
  const payload = await response.json();
  const imgUrl = payload?.data?.wbi_img?.img_url;
  const subUrl = payload?.data?.wbi_img?.sub_url;
  if (!imgUrl || !subUrl) {
    throw new BiliError('B 站 WBI 签名密钥获取失败', { status: 502 });
  }
  const imgKey = imgUrl.split('/').pop().split('.')[0];
  const subKey = subUrl.split('/').pop().split('.')[0];
  const mixin = WBI_TAB.map((index) => `${imgKey}${subKey}`[index]).join('').slice(0, 32);
  wbi = { mixin, expiresAt: Date.now() + 45 * 60 * 1000 };
  return mixin;
}

function signedQuery(params, mixin) {
  const all = { ...params, wts: Math.floor(Date.now() / 1000) };
  const query = Object.keys(all)
    .sort()
    .map(
      (key) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(all[key]).replace(/[!'()*]/g, ''))}`,
    )
    .join('&');
  const wRid = crypto.createHash('md5').update(query + mixin).digest('hex');
  return `${query}&w_rid=${wRid}`;
}

async function requestJson(url, { referer, allowFailure = false, retries = 1 } = {}) {
  const cookie = await getSessionCookie();
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { ...baseHeaders(referer), ...(cookie ? { Cookie: cookie } : {}) },
        signal: AbortSignal.timeout(15_000),
      });
      const text = await response.text();
      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        throw new BiliError(`B 站接口返回非 JSON（HTTP ${response.status}）`, {
          status: response.status === 404 ? 404 : 502,
        });
      }
      if (!response.ok) {
        throw new BiliError(`B 站接口 HTTP ${response.status}`, {
          status: response.status === 404 ? 404 : 502,
        });
      }
      if (payload && [-412, -509, -799, -352].includes(Number(payload.code))) {
        const error = new BiliError(`B 站风控/限流 code=${payload.code}`, {
          status: 412,
          code: Number(payload.code),
        });
        throw error;
      }
      if (!allowFailure && payload?.code !== 0) {
        const status = Number(payload?.code) === -404 ? 404 : 502;
        throw new BiliError(
          payload?.message || payload?.msg || `B 站接口返回 code=${payload?.code}`,
          { status, code: Number(payload?.code) },
        );
      }
      return payload;
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(error?.status === 412 ? 2500 : 800);
    }
  }
  throw lastError;
}

async function fetchAccount(mid) {
  const mixin = await getWbiMixin();
  const query = signedQuery(
    { mid: String(mid), platform: 'web', web_location: '1550101' },
    mixin,
  );
  return requestJson(`${BILI_ORIGIN}/x/space/wbi/acc/info?${query}`, {
    referer: `https://space.bilibili.com/${mid}`,
  });
}

async function fetchCard(mid) {
  return requestJson(`${BILI_ORIGIN}/x/web-interface/card?mid=${mid}`, {
    referer: `https://space.bilibili.com/${mid}`,
    allowFailure: true,
  });
}

async function fetchVtbsDetail(mid) {
  try {
    const response = await fetch(`${VTBS_ORIGIN}/v1/detail/${mid}`, {
      headers: baseHeaders('https://vtbs.moe/'),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) return null;
    const payload = await response.json();
    return payload && payload.mid ? payload : null;
  } catch {
    return null;
  }
}

async function fetchRoomInfo(roomId) {
  const referer = `https://live.bilibili.com/${roomId}`;
  try {
    const mixin = await getWbiMixin();
    const query = signedQuery({ room_id: String(roomId), web_location: '444.8' }, mixin);
    const payload = await requestJson(
      `${LIVE_ORIGIN}/xlive/web-room/v1/index/getInfoByRoom?${query}`,
      { referer, allowFailure: true },
    );
    if (payload?.code === 0 && payload.data?.room_info) {
      const data = payload.data;
      return {
        ...data.room_info,
        watched: Number(data.watched_show?.num) || 0,
        likes: Number(data.like_info_v3?.total_likes) || 0,
        guardCount: Number(data.guard_info?.count) || 0,
        attention: Number(data.anchor_info?.relation_info?.attention) || 0,
      };
    }
  } catch {
    // 回退到无需 WBI 的直播间基础接口
  }
  const payload = await requestJson(`${LIVE_ORIGIN}/room/v1/Room/get_info?room_id=${roomId}`, {
    referer,
    allowFailure: true,
  });
  if (payload?.code !== 0) return null;
  return payload.data || null;
}

function parseBiliDateTime(value) {
  if (!value) return 0;
  if (/^0{4}-0{2}-0{2}/.test(value)) return 0;
  const timestamp = Date.parse(`${value.replace(' ', 'T')}+08:00`);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function maskName(name) {
  const text = String(name || '').trim();
  if (!text) return '匿名';
  if (text.length <= 1) return `${text}*`;
  return `${text[0]}***`;
}

function buvidFromCookie(cookie) {
  return cookie.match(/buvid3=([^;]+)/)?.[1] || '';
}

function packet(operation, body) {
  const payload = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  const header = Buffer.alloc(16);
  header.writeUInt32BE(16 + payload.length, 0);
  header.writeUInt16BE(16, 4);
  header.writeUInt16BE(1, 6);
  header.writeUInt32BE(operation, 8);
  header.writeUInt32BE(1, 12);
  return Buffer.concat([header, payload]);
}

async function fetchDanmakuToken(roomId) {
  const mixin = await getWbiMixin();
  const query = signedQuery({ id: String(roomId), type: '0', web_location: '444.8' }, mixin);
  const payload = await requestJson(
    `${LIVE_ORIGIN}/xlive/web-room/v1/index/getDanmuInfo?${query}`,
    {
      referer: `https://live.bilibili.com/${roomId}`,
      retries: 1,
    },
  );
  return {
    token: payload?.data?.token || '',
    hosts: Array.isArray(payload?.data?.host_list) ? payload.data.host_list : [],
  };
}

function decodeDanmakuPackets(buffer, state, onJson) {
  let offset = 0;
  while (offset + 16 <= buffer.length) {
    const total = buffer.readUInt32BE(offset);
    const headerLength = buffer.readUInt16BE(offset + 4);
    const version = buffer.readUInt16BE(offset + 6);
    const operation = buffer.readUInt32BE(offset + 8);
    if (total < 16 || total > buffer.length - offset) break;
    const body = buffer.subarray(offset + headerLength, offset + total);
    if (operation === 5) {
      if (version === 2) {
        try {
          decodeDanmakuPackets(zlib.inflateSync(body), state, onJson);
        } catch {
          // 单包解压失败不影响其余包
        }
      } else if (version === 3) {
        try {
          decodeDanmakuPackets(zlib.brotliDecompressSync(body), state, onJson);
        } catch {
          // 单包解压失败不影响其余包
        }
      } else {
        try {
          onJson(JSON.parse(body.toString('utf8')));
        } catch {
          // 不是 JSON 的消息（例如二进制帧）忽略
        }
      }
    } else if (operation === 8) {
      state.authReply = body.toString('utf8');
    }
    offset += total;
  }
}

function handleDanmakuJson(json, state) {
  if (typeof json?.cmd !== 'string') return;
  if (json.cmd.startsWith('DANMU_MSG')) {
    const text = String(json.info?.[1] ?? '').trim();
    const user = String(json.info?.[2]?.[1] ?? '').trim();
    const uid = String(json.info?.[2]?.[0] ?? '').trim();
    const isSelf = Boolean(state.targetUid && uid && uid === state.targetUid);
    if (text) {
      const message = {
        at: Date.now(),
        user: isSelf ? 'TA' : maskName(user),
        text: text.slice(0, 120),
        self: isSelf,
      };
      if (state.messages.length < DANMAKU_MAX_MESSAGES) state.messages.push(message);
      if (isSelf) {
        state.selfCount += 1;
        if (state.selfMessages.length < 8) state.selfMessages.push(message);
      }
    }
  } else if (json.cmd === 'LIKE_INFO_V3_UPDATE') {
    state.likes = Number(json.data?.click_count) || state.likes;
  } else if (json.cmd === 'WATCHED_CHANGE') {
    state.watched = Number(json.data?.num) || state.watched;
  } else if (json.cmd === 'ONLINE_RANK_COUNT') {
    state.onlineCount = Number(json.data?.online_count) || state.onlineCount;
  }
}

function wsClientFrame(opcode, payload) {
  const body = Buffer.isBuffer(payload) ? payload : Buffer.from(String(payload));
  const length = body.length;
  let header;
  if (length < 126) {
    header = Buffer.from([0x80 | opcode, 0x80 | length]);
  } else if (length < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(length, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(length), 2);
  }
  const mask = crypto.randomBytes(4);
  const masked = Buffer.alloc(length);
  for (let index = 0; index < length; index += 1) {
    masked[index] = body[index] ^ mask[index % 4];
  }
  return Buffer.concat([header, mask, masked]);
}

/**
 * 直接用 TLS + RFC6455 帧连接 B 站弹幕服务器。
 * Node 内置 WebSocket 在调用 close() 后可能保留底层 TLS socket，导致服务进程
 * 无法及时释放连接；这里自己管理 socket，采样结束立即 destroy()。
 */
function connectDanmakuHost(host, { token, roomId, buvid, cookie, state }) {
  return new Promise((resolve) => {
    let settled = false;
    let socket;
    let timer;
    let buffer = Buffer.alloc(0);
    let handshakeDone = false;
    let fragmentOpcode = 0;
    let fragments = [];

    const finish = (note = '') => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (note) state.error = note;
      try {
        socket?.destroy();
      } catch {
        // 忽略关闭异常
      }
      resolve();
    };

    const processMessage = (opcode, payload) => {
      if (opcode === 0x1) {
        try {
          handleDanmakuJson(JSON.parse(payload.toString('utf8')), state);
          return;
        } catch {
          // 文本帧也可能是 B 站二进制包，继续按包解析
        }
      }
      decodeDanmakuPackets(payload, state, (json) => handleDanmakuJson(json, state));
    };

    const processFrames = () => {
      if (buffer.length > 8 * 1024 * 1024) {
        finish('弹幕数据过大，已中止');
        return;
      }
      while (buffer.length >= 2) {
        const first = buffer[0];
        const second = buffer[1];
        const final = (first & 0x80) !== 0;
        const opcode = first & 0x0f;
        const masked = (second & 0x80) !== 0;
        let length = second & 0x7f;
        let offset = 2;
        if (length === 126) {
          if (buffer.length < 4) return;
          length = buffer.readUInt16BE(2);
          offset = 4;
        } else if (length === 127) {
          if (buffer.length < 10) return;
          const bigLength = buffer.readBigUInt64BE(2);
          if (bigLength > 8n * 1024n * 1024n) {
            finish('弹幕帧过大，已中止');
            return;
          }
          length = Number(bigLength);
          offset = 10;
        }
        if (masked) offset += 4;
        if (buffer.length < offset + length) return;
        let payload = buffer.subarray(offset, offset + length);
        if (masked) {
          const mask = buffer.subarray(offset - 4, offset);
          payload = Buffer.from(payload);
          for (let index = 0; index < payload.length; index += 1) {
            payload[index] ^= mask[index % 4];
          }
        }
        buffer = buffer.subarray(offset + length);

        if (opcode === 0x8) {
          finish('');
          return;
        }
        if (opcode === 0x9) {
          try {
            socket.write(wsClientFrame(0xa, payload));
          } catch {
            // 心跳回包失败不影响采样结束
          }
          continue;
        }
        if (opcode === 0xa) continue;
        if (opcode === 0x1 || opcode === 0x2) {
          if (final) {
            processMessage(opcode, payload);
          } else {
            fragmentOpcode = opcode;
            fragments = [payload];
          }
        } else if (opcode === 0x0 && fragmentOpcode) {
          fragments.push(payload);
          if (final) {
            processMessage(fragmentOpcode, Buffer.concat(fragments));
            fragmentOpcode = 0;
            fragments = [];
          }
        }
      }
    };

    try {
      socket = tls.connect({
        host: host.host,
        port: Number(host.wss_port),
        servername: host.host,
        rejectUnauthorized: true,
      });
      socket.setNoDelay(true);
      socket.on('secureConnect', () => {
        const key = crypto.randomBytes(16).toString('base64');
        const lines = [
          'GET /sub HTTP/1.1',
          `Host: ${host.host}:${host.wss_port}`,
          'Upgrade: websocket',
          'Connection: Upgrade',
          `Sec-WebSocket-Key: ${key}`,
          'Sec-WebSocket-Version: 13',
          'Origin: https://live.bilibili.com',
          `User-Agent: ${UA}`,
        ];
        if (cookie) lines.push(`Cookie: ${cookie}`);
        lines.push('', '');
        socket.write(lines.join('\r\n'));
      });
      socket.on('data', (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);
        if (!handshakeDone) {
          const end = buffer.indexOf('\r\n\r\n');
          if (end < 0) {
            if (buffer.length > 16 * 1024) finish('弹幕握手响应过大');
            return;
          }
          const header = buffer.subarray(0, end).toString('utf8');
          buffer = buffer.subarray(end + 4);
          if (!/^HTTP\/1\.1 101/.test(header)) {
            finish('弹幕服务器握手失败');
            return;
          }
          handshakeDone = true;
          state.error = '';
          clearTimeout(timer);
          timer = setTimeout(() => finish(''), DANMAKU_SAMPLE_MS);
          try {
            const auth = {
              uid: 0,
              roomid: Number(roomId),
              protover: 2,
              buvid,
              support_ack: true,
              queue_uuid: `vradar-${Date.now()}`,
              scene: 'room',
              platform: 'web',
              type: 2,
              key: token,
            };
            socket.write(wsClientFrame(0x2, packet(7, JSON.stringify(auth))));
          } catch (error) {
            finish(`弹幕认证包发送失败：${error.message}`);
            return;
          }
        }
        processFrames();
      });
      socket.on('error', () => finish('实时弹幕连接失败'));
      socket.on('close', () => finish(''));
      timer = setTimeout(() => finish('弹幕服务器连接超时'), DANMAKU_CONNECT_TIMEOUT_MS);
    } catch (error) {
      finish(`实时弹幕连接异常：${error.message}`);
    }
  });
}

/**
 * 对当前直播间做短时弹幕抽样。
 * 抽样结果只表示「采样窗口内收到的公开弹幕」，不是整场弹幕数。
 */
async function sampleDanmaku(roomId, targetUid = '') {
  const state = {
    messages: [],
    selfMessages: [],
    selfCount: 0,
    targetUid: String(targetUid || ''),
    likes: null,
    watched: null,
    onlineCount: null,
    authReply: '',
    error: '',
  };
  const startedAt = Date.now();

  try {
    const { token, hosts } = await fetchDanmakuToken(roomId);
    if (!token || !hosts.length) {
      return {
        sampled: false,
        sampleSeconds: 0,
        count: 0,
        messages: [],
        selfCount: 0,
        selfMessages: [],
        note: 'B 站未返回弹幕连接信息，跳过实时抽样。',
      };
    }

    const candidateHosts = hosts
      .filter((item) => item?.host && item.wss_port)
      .slice(0, 2);
    if (!candidateHosts.length) {
      return {
        sampled: false,
        sampleSeconds: 0,
        count: 0,
        messages: [],
        selfCount: 0,
        selfMessages: [],
        note: 'B 站弹幕服务器列表为空，跳过实时抽样。',
      };
    }

    const cookie = await getSessionCookie();
    const buvid = buvidFromCookie(cookie);

    for (const host of candidateHosts) {
      await connectDanmakuHost(host, { token, roomId, buvid, cookie, state });
      if (state.messages.length || state.authReply) break;
    }

    const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const selfLabel = state.selfCount ? `；其中 TA 发言 ${state.selfCount} 条` : '';
    const note = state.messages.length
      ? `实时抽样 ${elapsed} 秒，捕获 ${state.messages.length} 条公开弹幕${selfLabel}；非整场/历史累计。`
      : state.error || `实时抽样 ${elapsed} 秒，未捕获到弹幕（房间较安静或连接被限制）。`;

    return {
      sampled: Boolean(state.authReply || state.messages.length),
      sampleSeconds: elapsed,
      count: state.messages.length,
      messages: state.messages,
      selfCount: state.selfCount,
      selfMessages: state.selfMessages,
      likes: state.likes,
      watched: state.watched,
      onlineCount: state.onlineCount,
      note,
    };
  } catch (error) {
    return {
      sampled: false,
      sampleSeconds: 0,
      count: 0,
      messages: [],
      selfCount: 0,
      selfMessages: [],
      note: `实时弹幕抽样失败：${error.message}`,
    };
  }
}

async function fetchLatestSpaceVideos(mid) {
  const referer = `https://space.bilibili.com/${mid}/video`;
  const mixin = await getWbiMixin();
  const query = signedQuery(
    {
      mid: String(mid),
      ps: 5,
      pn: 1,
      order: 'pubdate',
      tid: 0,
      keyword: '',
      platform: 'web',
      web_location: '1550101',
    },
    mixin,
  );
  const payload = await requestJson(`${BILI_ORIGIN}/x/space/wbi/arc/search?${query}`, {
    referer,
    allowFailure: true,
  });
  return (payload?.data?.list?.vlist || []).map((item) => ({
    bvid: item.bvid,
    title: item.title || '',
    pubdate: Number(item.pubdate) * 1000 || 0,
    duration: Number(item.length) || 0,
    source: 'B站投稿',
    replay: false,
  }));
}

async function fetchPublicVideoList(uid) {
  const referer = `https://space.bilibili.com/${uid}/video`;
  const videos = new Map();
  try {
    const payload = await requestJson(
      `${BILI_ORIGIN}/x/polymer/web-space/seasons_series_list?mid=${uid}&page_num=1&page_size=20`,
      { referer, allowFailure: true },
    );
    const lists = payload?.data?.items_lists || {};
    for (const list of [...(lists.series_list || []), ...(lists.seasons_list || [])]) {
      const name = String(list?.meta?.name || '').trim();
      const isReplay = /直播回放|回放|录播/.test(name);
      for (const item of Array.isArray(list?.archives) ? list.archives : []) {
        if (!item?.bvid) continue;
        const existing = videos.get(item.bvid);
        const candidate = {
          bvid: item.bvid,
          title: item.title || item.bvid,
          pubdate: Number(item.pubdate) * 1000 || 0,
          duration: Number(item.duration) || 0,
          source: name || '合集',
          replay: isReplay,
        };
        if (!existing || (candidate.replay && !existing.replay)) {
          videos.set(item.bvid, candidate);
        }
      }
    }
  } catch {
    // 合集接口失败时，回退到空间最新投稿。
  }

  if (videos.size < DANMAKU_HISTORY_VIDEO_LIMIT) {
    try {
      const latest = await fetchLatestSpaceVideos(uid);
      for (const item of latest) {
        if (item.bvid && !videos.has(item.bvid)) videos.set(item.bvid, item);
      }
    } catch {
      // 空间投稿接口也可能被风控，保留已有合集结果。
    }
  }

  const all = [...videos.values()].filter((item) => item.bvid);
  const replays = all.filter((item) => item.replay).sort((a, b) => b.pubdate - a.pubdate);
  const others = all.filter((item) => !item.replay).sort((a, b) => b.pubdate - a.pubdate);
  return [...replays, ...others];
}

async function fetchDanmakuXml(cid, referer) {
  const urls = [
    `${BILI_ORIGIN}/x/v1/dm/list.so?oid=${cid}`,
    `https://comment.bilibili.com/${cid}.xml`,
  ];
  let lastError = '';
  for (let attempt = 0; attempt < 2; attempt += 1) {
    for (const url of urls) {
      try {
        const response = await fetch(url, {
          headers: baseHeaders(referer),
          signal: AbortSignal.timeout(18_000),
        });
        const text = await response.text();
        if (response.ok && text.includes('<i>')) return text;
        lastError = `HTTP ${response.status}`;
      } catch (error) {
        lastError = error.message;
      }
    }
    if (attempt === 0) await sleep(5000);
  }
  throw new Error(`弹幕接口失败（${lastError || '未知错误'}）`);
}

async function scanVideoDanmakuForUid(video, uid, targetHash) {
  const bvid = video.bvid;
  const referer = `https://www.bilibili.com/video/${bvid}`;
  try {
    const view = await requestJson(`${BILI_ORIGIN}/x/web-interface/view?bvid=${bvid}`, {
      referer,
      allowFailure: true,
    });
    const cid = Number(view?.data?.cid) || 0;
    if (view?.code !== 0 || !cid) {
      throw new Error(view?.message || '视频信息获取失败');
    }
    const xml = await fetchDanmakuXml(cid, referer);
    const rows = [...xml.matchAll(/<d p="([^"]+)">([^<]*)<\/d>/g)].slice(0, DANMAKU_HISTORY_XML_LIMIT);
    const matches = [];
    for (const row of rows) {
      const fields = row[1].split(',');
      if (fields[6] !== targetHash) continue;
      const text = decodeDanmakuText(row[2]).slice(0, 120);
      if (!text) continue;
      const sentAt = Number(fields[4]) * 1000;
      matches.push({
        at: sentAt || Number(video.pubdate) || 0,
        user: 'TA',
        text,
        offsetSeconds: Number(fields[0]) || 0,
      });
      if (matches.length >= DANMAKU_HISTORY_MESSAGE_LIMIT) break;
    }
    return {
      ok: true,
      bvid,
      title: view?.data?.title || video.title || bvid,
      cid,
      rows: rows.length,
      matches,
      source: video.source,
      url: `https://www.bilibili.com/video/${bvid}`,
    };
  } catch (error) {
    return {
      ok: false,
      bvid,
      title: video.title || bvid,
      cid: 0,
      rows: 0,
      matches: [],
      source: video.source,
      url: `https://www.bilibili.com/video/${bvid}`,
      error: error.message,
    };
  }
}

async function fetchDanmakuHistory(uid, extraBvid = '') {
  const targetHash = uidHash(uid);
  const chosen = [];
  const seen = new Set();
  if (extraBvid) {
    chosen.push({ bvid: extraBvid, title: extraBvid, pubdate: 0, source: '指定BVID', replay: false });
    seen.add(extraBvid);
  }

  let publicVideos = [];
  try {
    publicVideos = await fetchPublicVideoList(uid);
  } catch (error) {
    return {
      scannedVideos: 0,
      scannedOkay: 0,
      matched: 0,
      messages: [],
      videos: [],
      extraBvid,
      targetHash,
      note: `${DANMAKU_HISTORY_NOTE} 公开视频列表获取失败：${error.message}`,
      scannedAt: new Date().toISOString(),
    };
  }

  for (const video of publicVideos) {
    if (chosen.length >= DANMAKU_HISTORY_VIDEO_LIMIT) break;
    if (!seen.has(video.bvid)) {
      chosen.push(video);
      seen.add(video.bvid);
    }
  }

  if (!chosen.length) {
    return {
      scannedVideos: 0,
      scannedOkay: 0,
      matched: 0,
      messages: [],
      videos: [],
      extraBvid,
      targetHash,
      note: `${DANMAKU_HISTORY_NOTE} 没有找到可扫描的公开视频/回放。`,
      scannedAt: new Date().toISOString(),
    };
  }

  const results = [];
  for (const video of chosen) {
    results.push(await scanVideoDanmakuForUid(video, uid, targetHash));
    if (results.length < chosen.length) await sleep(1500);
  }
  const totalMatched = results.reduce((total, result) => total + result.matches.length, 0);
  const messages = results
    .flatMap((result) =>
      result.matches.map((message) => ({
        ...message,
        bvid: result.bvid,
        title: result.title,
        url: result.url,
      })),
    )
    .sort((a, b) => (b.at || 0) - (a.at || 0))
    .slice(0, DANMAKU_HISTORY_MESSAGE_LIMIT);

  const scannedOkay = results.filter((result) => result.ok).length;
  const note = totalMatched
    ? `已扫描 ${chosen.length} 个公开视频/回放，命中 ${totalMatched} 条 TA 发送的弹幕。` +
      (extraBvid ? ' 包含指定 BVID。' : '') +
      ' B站不公开全站历史弹幕，结果仅覆盖这些公开视频。'
    : scannedOkay === 0 && chosen.length > 0
      ? `已尝试扫描 ${chosen.length} 个公开视频/回放，但弹幕接口均失败（可能是B站限流）。` +
        (extraBvid ? ' 已包含指定 BVID。' : '') +
        ' 请稍后重试。'
      : `已扫描 ${chosen.length} 个公开视频/回放，未命中 TA 的弹幕。` +
        (extraBvid ? ' 已包含指定 BVID。' : '') +
        ' 这不代表 TA 没发过，只说明这些公开视频的弹幕里没有；B站不公开全站历史弹幕。';

  return {
    scannedVideos: chosen.length,
    scannedOkay,
    matched: totalMatched,
    messages,
    videos: results.map((result) => ({
      bvid: result.bvid,
      title: result.title,
      url: result.url,
      rows: result.rows,
      matched: result.matches.length,
      ok: result.ok,
      error: result.error || '',
      source: result.source || '',
    })),
    extraBvid,
    targetHash,
    note,
    scannedAt: new Date().toISOString(),
  };
}

export async function fetchUidData(rawUid, rawBvid = '') {
  const uid = String(rawUid ?? '').replace(/\D/g, '');
  if (!uid || uid.length > UID_MAX_LENGTH) {
    throw new BiliError('UID 格式不正确（最多 20 位数字）', { status: 400 });
  }
  const extraBvid = normalizeBvid(rawBvid);
  if (String(rawBvid || '').trim() && !extraBvid) {
    throw new BiliError('BVID 格式不正确', { status: 400 });
  }

  const [accountResult, cardResult, vtbs] = await Promise.all([
    fetchAccount(uid).catch((error) => ({ error })),
    fetchCard(uid).catch(() => null),
    fetchVtbsDetail(uid),
  ]);

  const account = accountResult?.error ? null : accountResult?.data;
  const card = cardResult?.data;
  if (!account && !card?.card) {
    const notFound =
      accountResult?.error?.status === 404 ||
      Number(accountResult?.error?.code) === -404 ||
      Number(cardResult?.code) === -404;
    throw new BiliError(
      notFound ? '没有找到这个 UID' : 'B 站空间资料获取失败，请稍后重试',
      { status: notFound ? 404 : 502 },
    );
  }

  const profile = {
    uid,
    name: account?.name || card?.card?.name || vtbs?.uname || `UID ${uid}`,
    face: account?.face || card?.card?.face || vtbs?.face || '',
    sign: account?.sign || card?.card?.sign || vtbs?.sign || '',
    level: Number(account?.level || card?.card?.level_info?.current_level) || 0,
    fans: Number(card?.card?.fans ?? card?.follower ?? vtbs?.follower) || 0,
    following: Number(card?.card?.friend) || 0,
    archiveCount: Number(card?.archive_count) || 0,
    likeCount: Number(card?.like_num) || 0,
    officialTitle:
      account?.official?.title || card?.card?.Official?.title || card?.card?.official_verify?.desc || '',
  };

  const liveRoom = account?.live_room || null;
  const roomId = Number(liveRoom?.roomid || vtbs?.roomid) || 0;
  const roomInfo = roomId ? await fetchRoomInfo(roomId).catch(() => null) : null;

  const live = (() => {
    if (!roomId) return null;
    const isLive = Number(roomInfo?.live_status ?? liveRoom?.liveStatus) === 1;
    const liveStartTime =
      Number(roomInfo?.live_start_time) > 0
        ? Number(roomInfo.live_start_time) * 1000
        : parseBiliDateTime(roomInfo?.live_time);
    const watched = Number(roomInfo?.watched ?? liveRoom?.watched_show?.num) || 0;
    const likes = Number(roomInfo?.likes) || 0;
    return {
      roomId,
      isLive,
      statusLabel: isLive ? '直播中' : '未开播',
      title: roomInfo?.title || liveRoom?.title || vtbs?.title || '',
      area: roomInfo?.area_name || '',
      parentArea: roomInfo?.parent_area_name || '',
      online: Number(roomInfo?.online) || 0,
      attention: Number(roomInfo?.attention || card?.card?.fans || vtbs?.follower) || 0,
      watched,
      likes,
      guardCount: Number(roomInfo?.guardCount ?? vtbs?.guardNum) || 0,
      cover: roomInfo?.cover || roomInfo?.user_cover || roomInfo?.keyframe || liveRoom?.cover || '',
      liveStartTime,
      durationSeconds:
        isLive && liveStartTime
          ? Math.max(0, Math.floor((Date.now() - liveStartTime) / 1000))
          : 0,
      url: `https://live.bilibili.com/${roomId}`,
      source: 'Bilibili 公开直播间接口',
    };
  })();

  const historyPromise = fetchDanmakuHistory(uid, extraBvid).catch((error) => ({
    scannedVideos: 0,
    scannedOkay: 0,
    matched: 0,
    messages: [],
    videos: [],
    extraBvid,
    note: `${DANMAKU_HISTORY_NOTE} 检索失败：${error.message}`,
    scannedAt: new Date().toISOString(),
  }));

  let danmaku = {
    sampled: false,
    sampleSeconds: 0,
    count: 0,
    messages: [],
    selfCount: 0,
    selfMessages: [],
    likes: live?.likes ?? null,
    watched: live?.watched ?? null,
    note: '当前未开播，无法采样实时弹幕。',
  };
  if (live?.isLive) {
    danmaku = await sampleDanmaku(roomId, uid);
    if (!danmaku.likes) danmaku.likes = live.likes;
    if (!danmaku.watched) danmaku.watched = live.watched;
  }
  const history = await historyPromise;

  const vtbsProfile = vtbs
    ? {
        matched: true,
        uname: vtbs.uname || '',
        follower: Number(vtbs.follower) || 0,
        rise: Number(vtbs.rise) || 0,
        guardNum: Number(vtbs.guardNum) || 0,
        recordNum: Number(vtbs.recordNum) || 0,
        liveStatus: Number(vtbs.liveStatus) || 0,
        roomid: Number(vtbs.roomid) || 0,
        lastLiveAt: Number(vtbs.lastLive?.time) || 0,
        lastLiveOnline: Number(vtbs.lastLive?.online) || 0,
        url: 'https://vtbs.moe/detail/' + uid,
      }
    : null;

  return {
    ok: true,
    uid,
    generatedAt: new Date().toISOString(),
    profile,
    live,
    vtbs: vtbsProfile,
    danmaku: {
      sampled: Boolean(danmaku.sampled),
      sampleSeconds: Number(danmaku.sampleSeconds) || 0,
      count: Number(danmaku.count) || 0,
      selfCount: Number(danmaku.selfCount) || 0,
      selfMessages: Array.isArray(danmaku.selfMessages) ? danmaku.selfMessages : [],
      messages: Array.isArray(danmaku.messages) ? danmaku.messages : [],
      likes: Number(danmaku.likes) || 0,
      watched: Number(danmaku.watched) || 0,
      onlineCount: Number(danmaku.onlineCount) || 0,
      note: danmaku.note || '',
      history,
      historyNote: history.note || DANMAKU_HISTORY_NOTE,
      source: 'Bilibili 直播间实时弹幕抽样 + 公开视频弹幕检索',
    },
    links: {
      space: `https://space.bilibili.com/${uid}`,
      live: roomId ? `https://live.bilibili.com/${roomId}` : '',
      laplace: `https://laplace.live/stats/${uid}`,
      danmakus: `https://danmakus.com/channel/${uid}`,
    },
    laplace: {
      available: false,
      note: LAPLACE_CHECK_NOTE,
    },
    sources: [
      {
        name: 'Bilibili 空间公开接口',
        url: 'https://space.bilibili.com/' + uid,
        note: '主播资料、粉丝、投稿与获赞',
      },
      {
        name: 'Bilibili 直播间公开接口',
        url: roomId ? `https://live.bilibili.com/${roomId}` : 'https://live.bilibili.com/',
        note: '当前直播状态、在线人气、本场看过与实时弹幕抽样',
      },
      {
        name: 'Bilibili 公开视频弹幕',
        url: `https://space.bilibili.com/${uid}/video`,
        note: 'TA 的公开直播回放/投稿视频中以 UID 哈希检索弹幕',
      },
      {
        name: 'vtbs.moe 开放 API',
        url: 'https://vtbs.moe/',
        note: 'VTuber 档案、24小时粉丝变化、录播/舰长汇总',
      },
      {
        name: 'Laplace / Danmakus',
        url: `https://laplace.live/stats/${uid}`,
        note: '当前统计接口不可用，仅保留入口',
      },
    ],
  };
}

export const UID_SOURCE_NOTES = {
  laplace: LAPLACE_CHECK_NOTE,
  history: DANMAKU_HISTORY_NOTE,
};
