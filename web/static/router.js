// SPAの殻(index.html)の中で画面を差し替えるルーター。
// 画面は pages/ の ES module で、title・css・html と mount(ctx) を export する(作り方は docs/architecture.md の4節「SPAの殻とルーター」)。
// ここに無いURLへのリンクは横取りせず、ブラウザがページごと移る。

// パスと画面のモジュール。Go側の spaPaths(internal/handler/router.go)と同じものを並べる
const routes = {
  "/": () => import("/pages/quick-summary.js"),
  "/quick-summary": () => import("/pages/quick-summary.js"),
  "/inventory": () => import("/pages/inventory.js"),
  "/stats": () => import("/pages/stats.js"),
  "/import": () => import("/pages/import.js"),
  "/recipes": () => import("/pages/recipes.js"),
  "/recipe": () => import("/pages/recipe.js"),
  "/plans": () => import("/pages/plans.js"),
  "/summary": () => import("/pages/summary.js"),
};

// 上部の行(index.html の #main-bar)を出す画面。今いる画面のリンクに aria-current="page" を付ける
const MAIN_BAR_PATHS = ["/", "/quick-summary", "/plans", "/recipes", "/inventory", "/summary"];

const SITE_NAME = "kondate-supporter";
const SCROLL_KEY = "kondate.router.scroll";

const app = document.getElementById("app");
const pageStyle = document.createElement("style");
document.head.append(pageStyle);
const mainBar = document.getElementById("main-bar");
setupMainMenu(document.getElementById("menu-button"), document.getElementById("main-menu"), "left");
setupPageNav(document.getElementById("page-nav"));

function updateMainBar(path) {
  const active = path === "/" ? "/quick-summary" : path;
  mainBar.hidden = !MAIN_BAR_PATHS.includes(path);
  for (const a of mainBar.querySelectorAll("#page-nav a")) {
    if (a.getAttribute("href") === active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

// 履歴の項目ごとの、画面が残したい状態(ctx.saveState)。戻る・進むで同じ項目へ来たときに ctx.state で返す。
// 再読み込みや新しいタブでは引き継がない(開き直したときは既定の状態から始める)ので、文書の中だけに持つ
const pageStates = new Map();

// 今の画面。{ path, key(履歴の項目), idx(履歴の中の位置), cleanup, guard(離れる前に確認するか) }
let current = null;
// 離れるのを取りやめて元の項目へ戻すときの popstate を1回だけ無視する印
let ignoreNextPop = false;
const LEAVE_MESSAGE = "このページから移動しますか？ 行った変更が保存されない可能性があります。";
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
function currentIdx() {
  return (history.state && history.state.idx) || 0;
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
function createContext(root, from, restoring, scrollY, key) {
  const controller = new AbortController();
  const cleanups = [];
  const timers = new Set();
  // restoreScroll で戻すのは1回だけ。待つ間に利用者がスクロールの操作をしたら戻さない(操作した位置を優先する)
  let scrollRestored = false;
  let userScrolled = false;
  const onUserScroll = () => { userScrolled = true; };
  for (const type of ["wheel", "touchmove", "keydown"]) {
    window.addEventListener(type, onUserScroll, { passive: true, once: true, signal: controller.signal });
  }
  let guard = null;
  const ctx = {
    root,
    // この履歴の項目へ最初に来たときの前の画面のパス(殻を開いたときは同じオリジンの document.referrer のパス、無ければnull)。開き直しても変わらない
    from,
    // 戻る・進む・再読み込みで、前に開いた履歴の項目をもう一度出したか
    restoring,
    // この項目で覚えていたスクロール位置へ移す。読み込みの後に中身を出す画面が、中身を出した後に呼ぶ
    // (差し替えの直後は中身が短くて端で止まり、中身が入るとスクロールアンカリングでもずれるため)。効くのは最初の1回だけで、
    // それまでに利用者がホイール・タッチ・キーで操作していたら何もしない
    restoreScroll() {
      if (scrollRestored || controller.signal.aborted) return;
      scrollRestored = true;
      if (!userScrolled && scrollY) window.scrollTo(0, scrollY);
    },
    // この履歴の項目で前に saveState した状態。新しく移ったとき・再読み込みのときは null
    state: pageStates.has(key) ? pageStates.get(key) : null,
    // この履歴の項目の状態を覚える(戻る・進むで来たときに ctx.state で返す)。画面を離れる前(onCleanup の中)に呼んでよい
    saveState(state) {
      if (key) pageStates.set(key, state);
    },
    // 離れる前に確認するか(true で確認)を返す関数を登録する。殻の中での移動・戻る・進むで window.confirm を出す
    // (再読み込み・タブを閉じる・殻の外への移動は、画面が beforeunload で確認する)
    guardLeave(fn) {
      guard = fn;
    },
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
  const shouldConfirm = () => {
    try {
      return !!(guard && guard());
    } catch (err) {
      console.error(err);
      return false;
    }
  };
  return { ctx, cleanup, shouldConfirm };
}

function referrerPath() {
  try {
    const ref = new URL(document.referrer);
    return ref.origin === location.origin ? ref.pathname : null;
  } catch {
    return null;
  }
}

// 履歴の項目へ来たときの前の画面のパス。項目に覚えたもの(戻る・進む・再読み込みでも、その項目へ最初に来たときの画面)を使う
function entryFrom() {
  const state = history.state;
  return state && "from" in state ? state.from : referrerPath();
}

// 画面の差し替え。同じ文書の中ではクロスフェードを付ける。
// 動きを減らす設定・非対応のブラウザ・殻を開いたときは演出なしで差し替える
async function render(scrollY, animate, restoring) {
  const seq = ++navSeq;
  const path = location.pathname;
  const key = currentKey();
  const idx = currentIdx();
  const from = entryFrom();
  const load = routes[path];
  if (!load) {
    // 殻の外のURL。ページごと開き直す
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
    if (current) current.cleanup();
    const root = document.createElement("div");
    root.className = "page";
    root.innerHTML = page.html;
    pageStyle.textContent = page.css || "";
    document.title = page.title ? page.title + " - " + SITE_NAME : SITE_NAME;
    app.append(root);
    updateMainBar(path);
    const { ctx, cleanup, shouldConfirm } = createContext(root, from, restoring, scrollY, key);
    current = { path, key, idx, cleanup, guard: shouldConfirm };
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
  if (current && current.guard() && !window.confirm(LEAVE_MESSAGE)) return;
  rememberScroll();
  const from = current ? current.path : location.pathname;
  if (replace) history.replaceState({ key: newKey(), idx: currentIdx(), from: entryFrom() }, "", target.href);
  else history.pushState({ key: newKey(), idx: currentIdx() + 1, from }, "", target.href);
  render(0, true, false);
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
  if (ignoreNextPop) {
    ignoreNextPop = false;
    return;
  }
  // 離れるのを取りやめたら、元の項目へ戻す(戻した分の popstate は無視する)
  if (current && current.guard() && !window.confirm(LEAVE_MESSAGE)) {
    const delta = current.idx - currentIdx();
    if (delta !== 0) {
      ignoreNextPop = true;
      history.go(delta);
    }
    return;
  }
  // popstate の時点で history.state は移った先の項目なので、離れる項目の key は表示中の画面に覚えておいたものを使う
  if (current && current.key) scrollPositions[current.key] = window.scrollY;
  const key = currentKey();
  render(key && scrollPositions[key] || 0, true, true);
});

// 殻を開いたとき。項目に key があれば、前に開いた項目を再読み込み・戻るで開き直したもの
const reopened = !!currentKey();
if (!reopened) history.replaceState({ ...history.state, key: newKey(), idx: 0, from: referrerPath() }, "", location.href);
render(scrollPositions[currentKey()] || 0, false, reopened);
