/* ============================================================
   BBMCL 2.2.0 · 仪表盘脚本
   - 玩家模型：LittleSkin 风格 3D 渲染（真实皮肤 + 待机动作）
   只在 BBMCL 主题下启动，PCL 主题不受影响。
   ============================================================ */
(function () {
  // 注意：不能在这里按主题直接 return —— 网页版启动时主题可能在设置加载后才切换，
  // 提前返回会让「实用页」的 3D 模型永远初始化不了。各渲染函数内部再判断即可。

  /* ---------- 玩家模型：LittleSkin 风格 3D 渲染 ---------- */
  var cv = document.getElementById('skinCanvas');
  if (!cv) return;

  var viewer = null;
  var loadedKey = '';
  var pending = false;

  function ensureViewer() {
    if (viewer) return viewer;
    if (!window.SkinViewer) return null;
    viewer = new window.SkinViewer(cv);
    if (!viewer.ok) {
      viewer = null;
      return null;
    }
    return viewer;
  }

  function currentPlayerName() {
    var el = document.getElementById('hmPlayer');
    var name = el ? String(el.textContent || '').trim() : '';
    if (!name || name === '未登录') return '';
    return name;
  }

  function fileUrl(p) {
    var raw = String(p || '');
    if (/^(data:|https?:|blob:)/i.test(raw)) return raw;
    var normalized = raw.replace(/\\/g, '/');
    return encodeURI('file:///' + normalized.replace(/^\/+/, ''));
  }

  async function loadSkin(force) {
    if (pending) return;
    var v = ensureViewer();
    if (!v) return;
    var name = currentPlayerName();
    if (!name && !loadedKey) return;
    pending = true;
    try {
      /* 优先用本地已保存的皮肤（和皮肤页用的是同一张图） */
      var info = null;
      try {
        if (window.bmcl && window.bmcl.skinCurrentFile) info = await window.bmcl.skinCurrentFile();
      } catch (e) { info = null; }
      if (info && info.file) {
        var localKey = 'local:' + info.file;
        if (force || localKey !== loadedKey) {
          await v.loadFromURL(fileUrl(info.file));
          loadedKey = localKey;
          v.start();
        }
        return;
      }
    } catch (e) {
      loadedKey = '';
    } finally {
      pending = false;
    }
  }

  window.bmclModelResize = function () {
    if (viewer) viewer.draw();
  };
  window.bmclModelRefresh = function () { loadSkin(true); };
  window.addEventListener('bmcl:player-change', function () { loadSkin(true); });
  window.addEventListener('resize', function () {
    if (viewer) viewer.draw();
  });

  var btnRotate = document.getElementById('btnRotate');
  if (btnRotate) {
    btnRotate.addEventListener('click', function () {
      var v = ensureViewer();
      if (!v) return;
      v.autoRotate = !v.autoRotate;
      if (v.autoRotate) v.start();
      this.textContent = '自动旋转：' + (v.autoRotate ? '开' : '关');
    });
  }

  setTimeout(function () { loadSkin(true); }, 200);
})();
