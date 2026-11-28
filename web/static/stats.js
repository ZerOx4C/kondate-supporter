"use strict";

// 一覧・献立・集計・クイックサマリ・在庫から来たときだけブラウザの戻るで戻る(絞り込み条件や期間、スクロール位置を残すため)
const cameFromMainPage = (() => {
  try {
    const ref = new URL(document.referrer);
    return ref.origin === location.origin
      && ["/recipes.html", "/plans.html", "/summary.html", "/quick-summary.html", "/inventory.html"].includes(ref.pathname);
  } catch {
    return false;
  }
})();

$("back-link").addEventListener("click", (e) => {
  if (!cameFromMainPage) return; // 直接開いたときは href のクイックサマリへ移る
  e.preventDefault();
  history.back();
});

// レシピ一覧を読み、作った回数が1以上のレシピを数えて出す
async function loadStats() {
  $("stats-error").textContent = "";
  try {
    const recipes = await api("GET", "/api/recipes");
    const count = recipes.filter((r) => r.cooked_count >= 1).length;
    $("cooked-recipes").textContent = "作ったことのあるレシピ：" + count + "件";
    $("cooked-recipes").hidden = false;
  } catch (err) {
    $("cooked-recipes").hidden = true;
    $("stats-error").textContent = "統計を読み込めませんでした: " + err.message;
  }
}

loadStats();
window.addEventListener("pageshow", (e) => {
  if (e.persisted) loadStats();
});
