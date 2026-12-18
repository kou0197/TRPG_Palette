(() => {
  'use strict';
  const button = document.getElementById('pwaInstall');
  const help = document.getElementById('pwaHelp');
  const advice = document.getElementById('pwaInstructions');
  const status = document.getElementById('pwaStatus');
  if (!button || !help || !advice || !status) return;

  const standalone = window.matchMedia('(display-mode: standalone)');
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const edge = /Edg\//i.test(ua);
  const canHost = window.isSecureContext && /^https?:$/.test(location.protocol);
  let pendingPrompt = null;
  let installedHere = false;
  let ready = false;
  let registrationError = false;
  let busy = false;

  function runningAsApp() { return standalone.matches || navigator.standalone === true; }
  function update() {
    const installed = runningAsApp() || installedHere;
    button.hidden = installed;
    button.disabled = busy;
    button.textContent = busy ? '確認中…' : pendingPrompt ? 'アプリをインストール' : 'アプリの追加方法';
    button.setAttribute('aria-expanded', String(!help.hidden));
    advice.textContent = !canHost
      ? 'GitHub PagesなどのHTTPS公開URLをブラウザで開いてから、アプリとして追加してください。'
      : ios
        ? 'Safariでこのページを開き、共有メニューから「ホーム画面に追加」を選択します。「ウェブアプリとして開く」が表示される場合はオンにして追加してください。'
        : android
          ? 'Chromeの右上メニューから「ホーム画面に追加」または「アプリをインストール」を選びます。'
          : edge
            ? 'Edgeのアドレスバーのインストールアイコン、または右上メニューの「その他のツール」→「アプリ」からインストールします。'
            : 'Chromeの場合は右上メニューの「キャスト、保存、共有」→「ページをアプリとしてインストール」を選びます。MacのSafariでは「ファイル」→「Dockに追加」が利用できる場合があります。対応しないブラウザの場合はChromeまたはEdgeをお試しください。';
    const mode = runningAsApp() ? 'アプリとして起動中' : installedHere ? 'インストール済み' : 'ブラウザで利用中';
    const offline = !canHost ? '公開URLでインストールできます'
      : !('serviceWorker' in navigator) ? 'このブラウザではオフライン起動に対応していません'
      : registrationError ? 'オフライン準備に失敗しました。オンラインで再読み込みしてください'
      : ready ? (navigator.onLine ? 'オフライン起動の準備完了' : 'オフラインで利用中')
      : 'オフライン起動を準備中…';
    status.textContent = mode + ' ／ ' + offline;
    if (installed) help.hidden = true;
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pendingPrompt = event;
    update();
  });
  window.addEventListener('appinstalled', () => {
    pendingPrompt = null;
    installedHere = true;
    help.hidden = true;
    update();
  });
  button.addEventListener('click', async () => {
    if (!pendingPrompt) {
      help.hidden = !help.hidden;
      update();
      return;
    }
    const prompt = pendingPrompt;
    pendingPrompt = null;
    busy = true;
    update();
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result?.outcome === 'accepted') {
        // Acceptance is not yet the completed installation; appinstalled confirms it.
        help.hidden = true;
      }
    } catch (error) {
      // The browser can withdraw the prompt; always provide manual instructions.
      help.hidden = false;
    } finally {
      busy = false;
      update();
    }
  });

  if (standalone.addEventListener) standalone.addEventListener('change', update);
  else if (standalone.addListener) standalone.addListener(update);
  window.addEventListener('online', update);
  window.addEventListener('offline', update);

  // Match the existing app's chosen theme without altering its preferences.
  const lightTheme = '#f6f5f2';
  const darkTheme = '#202124';
  const meta = document.querySelector('meta[name="theme-color"]');
  function syncTheme() {
    if (meta) meta.content = document.documentElement.dataset.theme === 'dark' ? darkTheme : lightTheme;
  }
  new MutationObserver(syncTheme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
  syncTheme();
  update();

  if (!canHost || !('serviceWorker' in navigator)) return;
  const scopeURL = new URL('./', location.href);
  const prefix = 'expression-palette-pwa:' + scopeURL.href + '|';
  async function checkCache() {
    try {
      const names = (await caches.keys()).filter(name => name.startsWith(prefix));
      const results = await Promise.all(names.map(async name => {
        const cache = await caches.open(name);
        return (await cache.match(new URL('index.html', scopeURL).href)) &&
               (await cache.match(new URL('pwa.js', scopeURL).href));
      }));
      ready = results.some(Boolean);
      if (ready) registrationError = false;
      update();
    } catch { registrationError = true; update(); }
  }
  async function register() {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
      if (registration.scope !== scopeURL.href) throw new Error('Unexpected service worker scope');
      const observe = worker => {
        if (!worker) return;
        const changed = () => {
          if (worker.state === 'activated') checkCache();
          if (worker.state === 'redundant' && !registration.active) {
            registrationError = true;
            update();
          }
        };
        worker.addEventListener('statechange', changed);
        changed();
      };
      registration.addEventListener('updatefound', () => observe(registration.installing));
      observe(registration.installing || registration.waiting || registration.active);
      navigator.serviceWorker.addEventListener('controllerchange', checkCache);
      if (registration.active) await checkCache();
    } catch {
      registrationError = true;
      update();
    }
  }
  // Re-check if the app resumes after its cache has been evicted.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && navigator.serviceWorker.controller) checkCache();
  });
  register();
})();
