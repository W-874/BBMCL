'use strict';

/**
 * 更新器：GitHub Releases 检查 + 只覆盖启动器自有文件。
 *
 * 安全红线：任何游戏文件（saves / .minecraft / options.txt / mods /
 * versions / libraries / assets …）都不可能进入更新白名单。
 */

const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');

const REPO = 'W-874/BBMCL';

/** 允许被更新覆盖的启动器文件 / 目录 */
const LAUNCHER_UPDATE_WHITELIST = [
  'main.js',
  'preload.js',
  'package.json',
  'README.md',
  'launcher-version.json',
  'src/',
  'renderer/'
];

/** 明确禁止：游戏文件所在目录 */
const GAME_PATH_PATTERN =
  /(^|\/)(\.minecraft|saves|mods|resourcepacks|shaderpacks|crash-reports|logs|versions|libraries|assets|options\.txt|servers\.dat|optionsof\.txt)(\/|$)/i;

function toPosix(p) {
  return String(p).replace(/\\/g, '/');
}

function normalizeRelative(p) {
  return toPosix(p).replace(/^\.\//, '').replace(/^\/+/, '');
}

/** 判断某个相对路径是否可以由更新覆盖 */
function isPathAllowedForUpdate(relativePath) {
  const rel = normalizeRelative(relativePath);
  if (!rel) return false;
  if (rel.includes('..')) return false;
  if (GAME_PATH_PATTERN.test(rel)) return false;
  return LAUNCHER_UPDATE_WHITELIST.some((entry) => {
    if (entry.endsWith('/')) return rel.startsWith(entry);
    return rel === entry;
  });
}

// 分支使用 vX.Y.Z-bbmcl.N，正式版高于同一基线的预发布版。
function compareVersions(a, b) {
  const parts = value => {
    const [base, serial] = String(value).replace(/^v/, '').split('-bbmcl.');
    const [major, minor, patch = 0] = base.split('.').map(Number);
    return [major, minor, patch, serial == null ? Infinity : Number(serial)];
  };
  const left = parts(a);
  const right = parts(b);
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) return left[i] > right[i] ? 1 : -1;
  }
  return 0;
}

function parseRelease(json) {
  if (!json || json.draft || !/^v\d+\.\d+\.\d+(?:-bbmcl\.\d+)?$/.test(json.tag_name)) return null;
  const tag = json.tag_name;
  const version = tag.slice(1);
  const base = 'https://github.com/' + REPO + '/releases';
  const assets = (json.assets || []).filter(a =>
    a.name === 'BBMCL-Portable-' + version + '.exe' &&
    a.browser_download_url === base + '/download/' + tag + '/' + a.name
  ).map(a => ({ name: a.name, url: a.browser_download_url, size: a.size, digest: a.digest }));
  return { tag, version, notes: json.body || '', htmlUrl: base + '/tag/' + tag, assets };
}

function findUpdateAsset(assets) {
  return assets?.find(a => /^BBMCL-Portable-\d+\.\d+\.\d+(?:-bbmcl\.\d+)?\.exe$/.test(a.name)) || null;
}

/** 一个更新包的候选下载地址：直链 + 清单里的镜像，去重后按顺序尝试 */
function assetUrls(asset) {
  if (!asset) return [];
  const out = [];
  const push = (url) => {
    const value = String(url || '').trim();
    if (/^https?:\/\//i.test(value) && !out.includes(value)) out.push(value);
  };
  push(asset.url);
  (asset.mirrors || []).forEach(push);
  return out;
}

/**
 * 下载更新包，逐个线路尝试；成功返回 {url,size}。
 * 镜像地址在部分网络下比 github.com 直链更可靠。
 */
async function downloadAsset(asset, destPath, options = {}) {
  const urls = assetUrls(asset);
  if (!urls.length) throw new Error('更新包没有可用的下载地址');
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const onProgress = options.onProgress || function () {};
  const expected = Number(asset.size) || 0;
  const errors = [];
  for (const url of urls) {
    try {
      const res = await fetchImpl(url, {
        headers: { 'User-Agent': 'BBMCL-updater' }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const total = Number(res.headers.get('content-length')) || expected;
      let received = 0;
      const chunks = [];
      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        for (;;) {
          const step = await reader.read();
          if (step.done) break;
          const chunk = Buffer.from(step.value);
          chunks.push(chunk);
          received += chunk.length;
          onProgress({ stage: 'download', url, received, total, percent: total ? Math.min(99, Math.round((received / total) * 100)) : 0 });
        }
      } else {
        const buffer = Buffer.from(await res.arrayBuffer());
        chunks.push(buffer);
        received = buffer.length;
        onProgress({ stage: 'download', url, received, total: received, percent: 99 });
      }
      const data = Buffer.concat(chunks);
      if (!data.length) throw new Error('下载内容为空');
      if (asset.digest && asset.digest !== 'sha256:' + require('node:crypto').createHash('sha256').update(data).digest('hex')) {
        throw new Error('更新包 SHA-256 不匹配');
      }
      if (expected && data.length !== expected) {
        throw new Error('文件大小不符（期望 ' + expected + '，实际 ' + data.length + '）');
      }
      await fsp.mkdir(path.dirname(destPath), { recursive: true });
      const tmp = destPath + '.part';
      await fsp.writeFile(tmp, data);
      await fsp.rename(tmp, destPath);
      onProgress({ stage: 'done', url, received: data.length, total: data.length, percent: 100 });
      return { url, size: data.length };
    } catch (err) {
      errors.push(url + '：' + (err && err.message ? err.message : '未知错误'));
      onProgress({ stage: 'retry', url, message: String(err && err.message || '') });
    }
  }
  const error = new Error('更新包下载失败（' + errors.join('；') + '）');
  error.errors = errors;
  throw error;
}

async function fetchJson(url, fetchImpl, headers, timeoutMs) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, Object.assign(
      { headers },
      controller ? { signal: controller.signal } : {}
    ));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function checkForUpdate(options = {}) {
  const currentVersion = options.currentVersion || '0.0.0';
  const list = await fetchJson('https://api.github.com/repos/' + REPO + '/releases',
    options.fetchImpl || globalThis.fetch,
    { Accept: 'application/vnd.github+json', 'User-Agent': 'BBMCL-updater' },
    options.timeoutMs || 8000);
  if (!Array.isArray(list)) throw new Error('GitHub 返回的版本列表无效');
  const release = list.map(parseRelease).filter(Boolean)
    .sort((a, b) => compareVersions(b.version, a.version))[0] || null;
  return {
    hasUpdate: !!release && compareVersions(release.version, currentVersion) > 0,
    currentVersion, release, asset: findUpdateAsset(release?.assets), source: 'GitHub Releases'
  };
}

/**
 * 「有没有被禁止下载」检测：
 * 只要发出请求并收到任意 HTTP 响应，就说明网络通路正常；
 * 全部超时 / 网络错误则判定为被禁止（或网络不可用）。
 */
async function checkDownloadAllowed(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const urls = options.urls || [
    'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json',
    'https://bmclapi2.bangbang93.com/mc/game/version_manifest_v2.json'
  ];
  if (typeof fetchImpl !== 'function') return { allowed: false, reason: '当前环境不支持网络请求' };
  const timeoutMs = options.timeoutMs || 10000;
  const reasons = [];
  for (const url of urls) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetchImpl(url, controller ? { signal: controller.signal } : {});
      if (res && typeof res.status === 'number') {
        return { allowed: true, url, status: res.status };
      }
      reasons.push(url + '：无响应');
    } catch (err) {
      reasons.push(url + '：' + (err && err.message ? err.message : '网络错误'));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return { allowed: false, reason: reasons.join('；') };
}

/** 递归列出目录内所有相对路径 */
function listRelativeFiles(rootDir) {
  const out = [];
  if (!rootDir || !fs.existsSync(rootDir)) return out;
  (function walk(dir, prefix) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? prefix + '/' + entry.name : entry.name;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), rel);
      else out.push(rel);
    }
  })(rootDir, '');
  return out;
}

/** 校验一个解压后的更新目录，返回被拒绝的文件清单 */
function validateUpdateTree(rootDir) {
  const files = listRelativeFiles(rootDir);
  const blocked = files.filter((rel) => !isPathAllowedForUpdate(rel));
  return { ok: blocked.length === 0, files, blocked };
}

/**
 * 应用更新：复制前先整体校验，任何一个越界文件都会让整次更新中止。
 */
async function applyUpdateTree(sourceDir, appDir, options = {}) {
  const audit = validateUpdateTree(sourceDir);
  if (!audit.ok) {
    const err = new Error('更新被拒绝：包含非启动器文件（' + audit.blocked.join(', ') + '）');
    err.blocked = audit.blocked;
    throw err;
  }
  const onProgress = options.onProgress || function () {};
  let done = 0;
  for (const rel of audit.files) {
    const from = path.join(sourceDir, rel);
    const to = path.join(appDir, rel);
    await fsp.mkdir(path.dirname(to), { recursive: true });
    await fsp.copyFile(from, to);
    done++;
    onProgress({ done, total: audit.files.length, file: rel });
  }
  return { updated: done, files: audit.files };
}

module.exports = {
  REPO,
  LAUNCHER_UPDATE_WHITELIST,
  isPathAllowedForUpdate,
  compareVersions,
  parseRelease,
  findUpdateAsset,
  assetUrls,
  downloadAsset,
  checkForUpdate,
  checkDownloadAllowed,
  listRelativeFiles,
  validateUpdateTree,
  applyUpdateTree
};
