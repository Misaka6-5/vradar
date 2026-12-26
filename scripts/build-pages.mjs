#!/usr/bin/env node
/**
 * 生成 GitHub Pages 静态版站点。
 *
 * 与完整 Node 版的区别：
 * - 前端改为读取 ./data/snapshot.json，不再请求 /api/snapshot；
 * - 隐藏依赖后端的“查主播 / 历史弹幕”和 Android APK 下载；
 * - 隐私政策、使用条款中的 {{CONTACT}} 会被替换为用户配置的联系方式。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB_DIR = path.join(ROOT, 'web');
const DATA_DIR = path.join(ROOT, 'data');
const SNAPSHOT_PATH = path.join(DATA_DIR, 'snapshot.json');
const OUT_DIR = path.join(ROOT, 'dist-pages');

const STATIC_MARKER = '<script>window.VRADAR_STATIC = false;</script>';
const STATIC_SCRIPT = '<script>window.VRADAR_STATIC = true;</script>';
const SW_MARKER = 'const STATIC = false;';
const SW_SCRIPT = 'const STATIC = true;';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

async function main() {
  await fs.access(SNAPSHOT_PATH);
  const snapshot = JSON.parse(await fs.readFile(SNAPSHOT_PATH, 'utf8'));
  if (!snapshot || !Array.isArray(snapshot.clips)) {
    throw new Error('data/snapshot.json 格式异常：缺少 clips');
  }

  // 目标目录是固定路径，确保不会误删工作区之外的内容。
  if (!OUT_DIR.startsWith(ROOT + path.sep)) {
    throw new Error(`拒绝清理非项目目录：${OUT_DIR}`);
  }
  await fs.rm(OUT_DIR, { recursive: true, force: true });
  await fs.mkdir(OUT_DIR, { recursive: true });

  await fs.cp(WEB_DIR, OUT_DIR, { recursive: true });
  await fs.mkdir(path.join(OUT_DIR, 'data'), { recursive: true });
  await fs.copyFile(SNAPSHOT_PATH, path.join(OUT_DIR, 'data', 'snapshot.json'));

  const indexPath = path.join(OUT_DIR, 'index.html');
  let index = await fs.readFile(indexPath, 'utf8');
  if (!index.includes(STATIC_MARKER)) {
    throw new Error('index.html 中未找到静态模式标记');
  }
  index = index.replace(STATIC_MARKER, STATIC_SCRIPT);
  index = index.replace(
    '、急上升/急下降/爆款/社区资讯与 UID 查主播。',
    '、急上升/急下降/爆款/社区资讯（GitHub Pages 静态版不提供查主播）。',
  );
  await fs.writeFile(indexPath, index);

  const swPath = path.join(OUT_DIR, 'sw.js');
  let sw = await fs.readFile(swPath, 'utf8');
  if (!sw.includes(SW_MARKER)) {
    throw new Error('sw.js 中未找到静态模式标记');
  }
  sw = sw.replace(SW_MARKER, SW_SCRIPT);
  await fs.writeFile(swPath, sw);

  const manifestPath = path.join(OUT_DIR, 'manifest.webmanifest');
  let manifest = await fs.readFile(manifestPath, 'utf8');
  manifest = manifest.replace('UID 查主播+历史弹幕检索', 'GitHub Pages 静态版');
  await fs.writeFile(manifestPath, manifest);

  const contactEmail = String(process.env.VRADAR_CONTACT_EMAIL || '').trim();
  const contactUrl = String(
    process.env.VRADAR_CONTACT_URL ||
      `https://github.com/${process.env.GITHUB_REPOSITORY || 'Misaka6-5/vradar'}/issues`,
  ).trim();
  const contact = contactEmail
    ? `<a href="mailto:${escapeHtml(contactEmail)}">${escapeHtml(contactEmail)}</a>`
    : `<a href="${escapeHtml(contactUrl)}">GitHub Issues</a>`;
  for (const name of ['privacy.html', 'terms.html']) {
    const filePath = path.join(OUT_DIR, name);
    let content = await fs.readFile(filePath, 'utf8');
    content = content.replaceAll('{{CONTACT}}', contact);
    await fs.writeFile(filePath, content);
  }

  for (const name of ['privacy.html', 'terms.html']) {
    const content = await fs.readFile(path.join(OUT_DIR, name), 'utf8');
    if (content.includes('{{CONTACT}}')) {
      throw new Error(`${name} 仍包含未替换的 {{CONTACT}}`);
    }
  }

  await fs.writeFile(path.join(OUT_DIR, '.nojekyll'), '');
  await fs.writeFile(path.join(OUT_DIR, 'build-info.json'), `${JSON.stringify({
    mode: 'github-pages',
    builtAt: new Date().toISOString(),
    snapshotAt: snapshot.meta?.generatedAt || null,
    snapshotLabel: snapshot.meta?.generatedAtLabel || null,
    contactConfigured: Boolean(contactEmail),
    contactFallback: contactEmail ? 'email' : 'issues',
  }, null, 2)}\n`);

  console.log(
    `[pages] 已生成 ${OUT_DIR}，快照 ${snapshot.meta?.generatedAtLabel || '未知'}，` +
      `切片 ${snapshot.clips.length} 条；联系邮箱${contactEmail ? '已配置' : '未配置（使用 GitHub Issues）'}`,
  );
}

main().catch((error) => {
  console.error('[pages] 构建失败：', error?.message || error);
  process.exitCode = 1;
});
