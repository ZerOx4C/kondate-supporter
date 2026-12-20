// SPAの殻(index.html)の中で画面を差し替えるルーター。
// 画面は pages/ の ES module で、title・css・html と mount(ctx) を export する(作り方は docs/architecture.md の4節「SPAの殻とルーター」)。
// ここに無いURLへのリンクは横取りせず、ブラウザがページごと移る(旧HTMLの画面)。

// パスと画面のモジュール。Go側の spaPaths(internal/handler/router.go)と同じものを並べる
const routes = {
  "/": () => import("/pages/quick-summary.js"),
  "/quick-summary": () => import("/pages/quick-summary.js"),
  "/inventory": () => import("/pages/inventory.js"),
  "/stats": () => import("/pages/stats.js"),
  "/import": () => import("/pages/import.js"),
};

const SITE_NAME = "kondate-supporter";
const SCROLL_KEY = "kondate.router.scroll";

const app = document.getElementById("app");
const pageStyle = document.createElement("style");
document.head.append(pageStyle);

// 今の画面。{ path, key(履歴の項目), cleanup }
let current = null;
// 遅れて読み込みが終わった古い移動を捨てるための番号
let navSeq = 0;

// 履歴の項目ごとのスクロール位置。項目は history.state.key で見分ける。再読み込みでも戻せるよう sessionStorage に写す
history.scrollRestoration = "manual";
const scrollPositions = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_KEY)) || {};
  } catch {
    return {};
  }
})();
function newKey() {
  return Math.random().toString(36).slice(2, 10);
}
function currentKey() {
  return history.state && history.state.key;
}
function rememberScroll() {
  const key = currentKey();
  if (key) scrollPositions[key] = window.scrollY;
}
window.addEventListener("pagehide", () => {
  rememberScroll();
  try {
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(scrollPositions));
  } catch {
    // 保存できなくても画面は使える
  }
});

// 画面を離れるときの片付け。ctx で付けたリスナー・タイマー・onCleanup の処理を外し、開いたダイアログを閉じる
function createContext(root, from) {
  const controller = new AbortController();
  const cleanups = [];
  const timers = new Set();
  const ctx = {
    root,
    // 前の画面のパス。殻を開いたときは同じオリジンの document.referrer のパス、無ければnull
    from,
    signal: controller.signal,
    // window・document・root の外の要素へのリスナーはこれで付ける(画面を離れると外れる)
    listen(target, type, handler, options) {
      target.addEventListener(type, handler, { ...options, signal: controller.signal });
    },
    setTimeout(fn, ms) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    },
    setInterval(fn, ms) {
      const id = window.setInterval(fn, ms);
      timers.add(id);
      return id;
    },
    clearTimer(id) {
      window.clearTimeout(id);
      window.clearInterval(id);
      timers.delete(id);
    },
    onCleanup(fn) {
      cleanups.push(fn);
    },
    navigate,
  };
  const cleanup = () => {
    controller.abort();
    for (const id of timers) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    timers.clear();
    for (const fn of cleanups.reverse()) {
      try {
        fn();
      } catch (err) {
        console.error(err);
      }
    }
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    root.remove();
  };
  return { ctx, cleanup };
}

function referrerPath() {
  try {
    const ref = new URL(document.referrer);
    return ref.origin === location.origin ? ref.pathname : null;
  } catch {
    return null;
  }
}

// 画面の差し替え。同じ文書の中ではクロスフェード(base.css の @view-transition と同じ既定の演出)を付ける。
// 動きを減らす設定・非対応のブラウザ・殻を開いたときは演出なしで差し替える
async function render(scrollY, animate) {
  const seq = ++navSeq;
  const path = location.pathname;
  const key = currentKey();
  const load = routes[path];
  if (!load) {
    // 殻の外の画面(旧HTMLなど)。ページごと開き直す
    location.reload();
    return;
  }
  let page;
  try {
    page = await load();
  } catch (err) {
    console.error(err);
    if (seq === navSeq) location.reload();
    return;
  }
  if (seq !== navSeq) return;

  const swap = () => {
    const from = current ? current.path : referrerPath();
    if (current) current.cleanup();
    const root = document.createElement("div");
    root.className = "page";
    root.innerHTML = page.html;
    pageStyle.textContent = page.css || "";
    document.title = page.title ? page.title + " - " + SITE_NAME : SITE_NAME;
    app.append(root);
    const { ctx, cleanup } = createContext(root, from);
    current = { path, key, cleanup };
    try {
      const unmount = page.mount(ctx);
      if (typeof unmount === "function") ctx.onCleanup(unmount);
    } catch (err) {
      console.error(err);
    }
    window.scrollTo(0, scrollY);
  };

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animate && !reduce && typeof document.startViewTransition === "function") {
    document.startViewTransition(swap);
  } else {
    swap();
  }
}

// 殻の中の画面へ移る。殻の外の画面ならページごと移る
export function navigate(url, { replace = false } = {}) {
  const target = new URL(url, location.href);
  if (target.origin !== location.origin || !routes[target.pathname]) {
    if (replace) location.replace(target.href);
    else location.assign(target.href);
    return;
  }
  rememberScroll();
  const state = { key: newKey() };
  if (replace) history.replaceState(state, "", target.href);
  else history.pushState(state, "", target.href);
  render(0, true);
}

// 殻の中の画面へのリンクを横取りする。新しいタブ・修飾キー・ダウンロード・画面のJSが止めたクリックは横取りしない
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest("a[href]");
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
  const target = new URL(a.href, location.href);
  if (target.origin !== location.origin || !routes[target.pathname]) return;
  e.preventDefault();
  if (target.pathname === location.pathname && target.search === location.search) return;
  navigate(target.href);
});

window.addEventListener("popstate", () => {
  // popstate の時点で history.state は移った先の項目なので、離れる項目の key は表示中の画面に覚えておいたものを使う
  if (current && current.key) scrollPositions[current.key] = window.scrollY;
  const key = currentKey();
  render(key && scrollPositions[key] || 0, true);
});

if (!currentKey()) history.replaceState({ ...history.state, key: newKey() }, "", location.href);
render(scrollPositions[currentKey()] || 0, false);
