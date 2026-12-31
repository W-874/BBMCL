'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const updater = require('../src/core/updater');

test('更新白名单只允许启动器文件', () => {
  assert.strictEqual(updater.isPathAllowedForUpdate('main.js'), true);
  assert.strictEqual(updater.isPathAllowedForUpdate('renderer/app.js'), true);
  assert.strictEqual(updater.isPathAllowedForUpdate('src/core/launcher.js'), true);
  assert.strictEqual(updater.isPathAllowedForUpdate('launcher-version.json'), true);

  const forbidden = [
    'saves/level.dat',
    '.minecraft/options.txt',
    'options.txt',
    'mods/foo.jar',
    'versions/1.20.1/1.20.1.jar',
    'libraries/com/a.jar',
    'assets/objects/ab/cd',
    'logs/latest.log',
    'crash-reports/crash-1.txt',
    '../../Windows/system32/evil.dll',
    '/etc/passwd',
    'renderer/../../saves/x'
  ];
  for (const p of forbidden) {
    assert.strictEqual(updater.isPathAllowedForUpdate(p), false, '应拒绝 ' + p);
  }
});

test('版本号比较', () => {
  assert.strictEqual(updater.compareVersions('1.2.3', '1.2.2'), 1);
  assert.strictEqual(updater.compareVersions('v1.2.0', '1.2.0'), 0);
  assert.strictEqual(updater.compareVersions('1.0.1', '1.1'), -1);
  assert.strictEqual(updater.compareVersions('1.10', '1.9'), 1);
});

test('BBMCL 预发布序号按数值比较', () => {
  assert.equal(updater.compareVersions('3.1.6-bbmcl.10', '3.1.6-bbmcl.2'), 1);
  assert.equal(updater.compareVersions('3.1.6-bbmcl.1', '3.1.6'), -1);
});

test('仅检查分支 Releases，忽略草稿、旧标签、其他项目及安装版资产', async () => {
  const tag = 'v3.1.6-bbmcl.2';
  const name = 'BBMCL-Portable-' + tag.slice(1) + '.exe';
  const url = 'https://github.com/W-874/BBMCL/releases/download/' + tag + '/' + name;
  const fetchImpl = async endpoint => {
    assert.equal(endpoint, 'https://api.github.com/repos/W-874/BBMCL/releases');
    return Response.json([
      { tag_name: 'v4.0.0', draft: true }, { tag_name: 'v3.1.5' }, { tag_name: 'invalid' },
      { tag_name: tag, assets: [
        { name: 'BBMCL-Setup-3.1.6-bbmcl.2.exe', browser_download_url: url },
        { name, browser_download_url: 'https://example.org/' + name },
        { name, browser_download_url: url }
      ] }
    ]);
  };
  const update = await updater.checkForUpdate({ currentVersion: '3.1.6-bbmcl.1', fetchImpl });
  assert.ok(update.hasUpdate);
  assert.equal(update.asset.url, url);
  assert.equal(update.release.assets.length, 1);
  assert.equal((await updater.checkForUpdate({ currentVersion: tag, fetchImpl })).hasUpdate, false);
});

test('空仓库无更新，GitHub 失败不请求镜像或上游', async () => {
  const empty = await updater.checkForUpdate({ fetchImpl: async () => Response.json([]) });
  assert.equal(empty.hasUpdate, false);
  let count = 0;
  await assert.rejects(updater.checkForUpdate({ fetchImpl: async () => {
    count++;
    throw new Error('offline');
  } }), /offline/);
  assert.equal(count, 1);
});

test('validateUpdateTree 拒绝包含游戏文件的更新包', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bmcl-up-'));
  fs.mkdirSync(path.join(dir, 'renderer'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'saves'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'renderer', 'app.js'), 'ok');
  fs.writeFileSync(path.join(dir, 'main.js'), 'ok');
  fs.writeFileSync(path.join(dir, 'saves', 'level.dat'), 'game data');

  const audit = updater.validateUpdateTree(dir);
  assert.strictEqual(audit.ok, false);
  assert.deepStrictEqual(audit.blocked, ['saves/level.dat']);
});

test('applyUpdateTree 在校验失败时整次中止', async () => {
  const src = fs.mkdtempSync(path.join(os.tmpdir(), 'bmcl-src-'));
  const appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bmcl-app-'));
  fs.writeFileSync(path.join(src, 'main.js'), 'new');
  fs.mkdirSync(path.join(src, 'saves'), { recursive: true });
  fs.writeFileSync(path.join(src, 'saves', 'level.dat'), 'evil');
  fs.writeFileSync(path.join(appDir, 'main.js'), 'old');

  await assert.rejects(updater.applyUpdateTree(src, appDir), /更新被拒绝/);
  assert.strictEqual(fs.readFileSync(path.join(appDir, 'main.js'), 'utf8'), 'old', '更新中止后原文件不能被修改');
});

test('applyUpdateTree 正常覆盖启动器文件', async () => {
  const src = fs.mkdtempSync(path.join(os.tmpdir(), 'bmcl-src-ok-'));
  const appDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bmcl-app-ok-'));
  fs.writeFileSync(path.join(src, 'main.js'), 'new');
  fs.mkdirSync(path.join(src, 'renderer'), { recursive: true });
  fs.writeFileSync(path.join(src, 'renderer', 'app.js'), 'new app');
  fs.writeFileSync(path.join(appDir, 'main.js'), 'old');

  const result = await updater.applyUpdateTree(src, appDir);
  assert.strictEqual(result.updated, 2);
  assert.strictEqual(fs.readFileSync(path.join(appDir, 'main.js'), 'utf8'), 'new');
});

test('assetUrls 合并直链与镜像并去重', () => {
  const urls = updater.assetUrls({
    url: 'https://github.com/a.exe',
    mirrors: ['https://gh-proxy.com/https://github.com/a.exe', 'https://github.com/a.exe']
  });
  assert.deepStrictEqual(urls, [
    'https://github.com/a.exe',
    'https://gh-proxy.com/https://github.com/a.exe'
  ]);
});

test('downloadAsset 直链失败后改用镜像，并校验大小', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bmcl-dl-'));
  const dest = path.join(dir, 'update.exe');
  const data = Buffer.from('MZ' + 'x'.repeat(2046));
  const tried = [];
  const fetchImpl = async (url) => {
    tried.push(url);
    if (String(url).includes('github.com')) throw new Error('ECONNRESET');
    return {
      ok: true,
      status: 200,
      headers: { get: () => String(data.length) },
      arrayBuffer: async () => data
    };
  };
  const result = await updater.downloadAsset(
    { url: 'https://github.com/a.exe', mirrors: ['https://mirror/a.exe'], size: data.length },
    dest,
    { fetchImpl }
  );
  assert.strictEqual(result.url, 'https://mirror/a.exe');
  assert.strictEqual(fs.readFileSync(dest).length, data.length);
  assert.deepStrictEqual(tried, ['https://github.com/a.exe', 'https://mirror/a.exe']);
});

test('downloadAsset 大小不符时不会写入文件', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bmcl-dl-bad-'));
  const dest = path.join(dir, 'bad.exe');
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    headers: { get: () => '10' },
    arrayBuffer: async () => Buffer.from('short')
  });
  await assert.rejects(
    () => updater.downloadAsset({ url: 'https://x/a.exe', size: 100 }, dest, { fetchImpl }),
    /文件大小不符/
  );
  assert.strictEqual(fs.existsSync(dest), false);
});

test('checkDownloadAllowed：网络异常判定为被禁止，正常响应判定为可用', async () => {
  const failFetch = async () => {
    throw new Error('ECONNREFUSED');
  };
  const blocked = await updater.checkDownloadAllowed({ fetchImpl: failFetch, urls: ['https://x'] });
  assert.strictEqual(blocked.allowed, false);

  const okFetch = async () => ({ status: 200 });
  const allowed = await updater.checkDownloadAllowed({ fetchImpl: okFetch, urls: ['https://x'] });
  assert.strictEqual(allowed.allowed, true);
});

test('更新包摘要错误时不落盘', async () => {
  const asset = { url: 'https://example.org/test.exe', digest: 'sha256:bad' };
  await assert.rejects(updater.downloadAsset(asset, 'unused', {
    fetchImpl: async () => new Response('MZ')
  }), /SHA-256/);
});
