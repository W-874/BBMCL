'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const settings = require('../src/core/settings');

test('首次启动默认本地工作，保存配置和收藏不需要账号', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbmcl-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'settings.json');
  const initial = settings.load(file);
  assert.equal(initial.autoUpdate, false);
  assert.equal(initial.checkDownloads, false);
  assert.equal(initial.aiEnabled, false);
  assert.equal('launcherAccount' in initial, false);
  settings.save(file, { memoryMB: 4096, uiTheme: 'bmcl-light', saveFavorites: [{ id: '1', name: '本地' }] });
  const saved = settings.load(file);
  assert.equal(saved.memoryMB, 4096);
  assert.equal(saved.uiTheme, 'bmcl-light');
  assert.equal(saved.saveFavorites[0].name, '本地');
});

test('旧配置只导入一次，保留实例与壁纸，丢弃旧账号、密钥和联网偏好', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbmcl-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'BBMCLData', 'settings.json');
  const original = path.join(dir, 'settings.json');
  const old = JSON.stringify({
    launcherAccount: { token: 'old-secret', premium: true }, paymentOrder: 'old-secret',
    aiEnabled: true, aiApiKey: 'old-secret', curseForgeApiKey: 'old-secret',
    autoUpdate: true, checkDownloads: true, wallpaper: { type: 'video', path: 'D:/wall.webm' },
    gameDir: 'D:/MC', versionSettings: { demo: { memoryMB: 3072 } }
  });
  fs.writeFileSync(original, old);
  assert.ok(settings.migrate(file, [dir]));
  const data = settings.load(file);
  assert.equal(data.gameDir, 'D:/MC');
  assert.equal(data.wallpaper.type, 'video');
  assert.equal(data.wallpaper.path, 'D:/wall.webm');
  assert.equal(settings.forVersion(data, 'demo').memoryMB, 3072);
  assert.equal(data.autoUpdate || data.checkDownloads || data.aiEnabled, false);
  assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /old-secret|premium|launcherAccount/);
  assert.equal(settings.migrate(file, [dir]), false);
  assert.equal(fs.readFileSync(original, 'utf8'), old);
});

test('不再加载商业页面、管理上报或公共密钥', () => {
  const root = path.resolve(__dirname, '..');
  for (const name of ['src/core/admin.js', 'server/admin-server.js']) {
    assert.equal(fs.existsSync(path.join(root, name)), false);
  }
  for (const name of ['main.js', 'preload.js', 'renderer', 'src/core', 'build']) {
    const entry = path.join(root, name);
    const files = fs.statSync(entry).isDirectory() ? fs.readdirSync(entry).map(f => path.join(entry, f)) : [entry];
    for (const file of files.filter(f => /\.(js|css|html|json|nsh)$/.test(f))) {
      assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /launcherAccount|premiumUntil|requirePremium|loginWall|fxPayment|afdian|traesite|ipify|adminApi|reportLaunch|ai-key\.json|sk-[a-z0-9_-]{30,}|你正在使用 PCL CE/i, file);
    }
  }
});

test('版本、锁文件和分支更新资产名称一致', () => {
  const pkg = require('../package.json');
  const manifest = require('../launcher-version.json');
  const lock = require('../package-lock.json');
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[''].version, pkg.version);
  assert.equal(lock.packages[''].name, pkg.name);
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.tag, 'v' + pkg.version);
  assert.equal(manifest.pageUrl, 'https://github.com/W-874/BBMCL/releases');
  const name = pkg.build.portable.artifactName.replace('${version}', pkg.version);
  assert.equal(require('../src/core/updater').findUpdateAsset([{ name }]).name, name);
});
