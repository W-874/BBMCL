'use strict';

// Run the real main process, preload and renderer with an isolated, empty profile.
const { app, session, dialog } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const root = path.resolve(__dirname, '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbmcl-smoke-'));
app.setPath('userData', dir);
app.setAppPath(root);
app.commandLine.appendSwitch("disable-background-networking");
const attempts = [];
const errors = [];
global.fetch = async url => {
  attempts.push(new URL(url).hostname);
  throw new Error('offline');
};
for (const protocol of ['http', 'https']) {
  const transport = require('node:' + protocol);
  transport.get = transport.request = () => {
    attempts.push(protocol);
    throw new Error('offline');
  };
}
app.whenReady().then(() => {
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (request, done) => {
    attempts.push(new URL(request.url).hostname);
    done({ cancel: true });
  });
});
function finish(code) {
  console.log('BBMCL smoke', { code, attempts, errors });
  app.exit(code);
}
setTimeout(() => finish(1), 30000);
app.on('browser-window-created', (event, win) => {
  const page = win.webContents;
  page.on('console-message', (event, level, message, line) => {
    if (level === 3 || event.level === 'error') errors.push([message, line]);
  });
  page.once('did-finish-load', async () => {
    if (!page.getURL().endsWith('index.html')) return;
    try {
      const run = script => page.executeJavaScript(script);
      for (let i = 0; i < 100 && !win.isVisible(); i++) await delay(100);
      await delay(500);
      assert.ok(win.isVisible());
      assert.equal(await run('document.querySelector(".page.active").id'), 'page-launch');
      assert.equal(await run('document.querySelector("#sideVersion").textContent'), 'v' + require('../package.json').version);
      assert.equal(await run('bmcl.getActiveAccount()'), null);
      assert.equal(await run('document.querySelector("#btnStop").offsetWidth'), 0);
      assert.ok(await run('document.querySelector("#btnLaunch").offsetWidth > 0'));
      assert.equal(await run('document.querySelector("#fxAiSend").disabled'), true);
      const result = await run('bmcl.preflight()');
      assert.equal(result.selfCheck.ok, true);
      assert.equal(result.crash, null);
      if (process.env.BBMCL_CAPTURE) fs.writeFileSync(process.env.BBMCL_CAPTURE, (await page.capturePage()).toPNG());
      const versionDir = path.join(dir, 'game', 'versions', 'demo');
      fs.mkdirSync(versionDir, { recursive: true });
      fs.writeFileSync(path.join(versionDir, 'demo.json'), JSON.stringify({ id: 'demo', type: 'release' }));
      await run('bmcl.setGameDir(' + JSON.stringify(path.join(dir, 'game')) + ')');
      assert.equal(await run('bmcl.listInstalled().then(s => s.versions[0].id)'), 'demo');
      await run('document.querySelector("#btnInstanceSelect").click()');
      await delay(300);
      assert.ok(await run('document.querySelector("#instanceList [data-use=demo]").offsetWidth > 0'));
      await run('document.querySelector("#instanceList [data-use=demo]").click()');
      assert.equal(await run('bmcl.getSettings().then(s => s.versionId)'), 'demo');
      await run('bmcl.saveSettings({memoryMB: 3072})');
      assert.equal(await run('bmcl.getSettings().then(s => s.memoryMB)'), 3072);
      await run('bmcl.addAccount("LocalTest")');
      assert.equal(await run('bmcl.getActiveAccount().then(a => a.type)'), 'offline');
      const file = path.join(dir, 'sample.webm');
      // Record a silent local WebM fixture with Chromium's own encoder.
      const bytes = await run(`(async () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 64;
        const context = canvas.getContext('2d');
        const recorder = new MediaRecorder(canvas.captureStream(10), { mimeType: 'video/webm;codecs=vp8' });
        const blob = new Promise(resolve => { recorder.ondataavailable = e => resolve(e.data); });
        recorder.start();
        for (let i = 0; i < 8; i++) {
          context.fillRect(i, i, 8, 8);
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        recorder.stop();
        return Array.from(new Uint8Array(await (await blob).arrayBuffer()));
      })()`);
      fs.writeFileSync(file, Buffer.from(bytes));
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [file] });
      await run('document.querySelector("#fxWallPick").click()');
      await delay(800);
      const imported = await run('bmcl.getSettings().then(s => s.wallpaper)');
      assert.equal(imported.type, 'video');
      assert.ok(fs.existsSync(imported.path));
      assert.ok(await run('document.querySelector("#fxWall video[muted][autoplay][loop]") !== null'));
      assert.ok(await run('document.querySelector("#fxWall video").currentTime > 0'));
      await run('document.querySelector("#fxWallClear").click()');
      await delay(300);
      assert.equal(fs.existsSync(imported.path), false);
      await run('document.querySelector("[data-page=fx]").click()');
      assert.equal(await run('document.querySelector(".page.active").id'), 'page-fx');
      const providers = await run('Array.from(document.querySelectorAll("#fxAiProvider option"), o => [o.textContent, o.value])');
      assert.ok(providers.some(([name, url]) => name === 'MiniMax' && url.includes('minimaxi.com')));
      assert.ok(providers.some(([name, url]) => name.includes('豆包') && url.includes('volces.com')));
      assert.ok(providers.some(([name, url]) => name === 'DeepSeek' && url.includes('deepseek.com')));
      await delay(2400);
      assert.deepEqual(attempts, []);
      assert.deepEqual(errors, []);
      finish(0);
    } catch (err) {
      console.error(err);
      finish(1);
    }
  });
});
require('../main');
